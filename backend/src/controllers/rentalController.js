const db = require('../config/db');
const { ok, fail } = require('../utils/response');
const { publicPath } = require('../middleware/upload');

const DAY = 86400000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Jumlah unit yang terpakai pada rentang tanggal yang bentrok
async function usedQty(conn, instrumentId, start, end, excludeId = 0) {
  const [[r]] = await conn.query(
    `SELECT COALESCE(SUM(quantity),0) AS used FROM rentals
     WHERE instrument_id=? AND status IN ('approved','ongoing')
       AND start_date<=? AND end_date>=? AND id<>?`,
    [instrumentId, end, start, excludeId]
  );
  return Number(r.used);
}

exports.create = async (req, res) => {
  const { instrument_id, quantity, start_date, end_date, note } = req.body;
  const qty = parseInt(quantity, 10);
  if (!instrument_id || !(qty >= 1)) return fail(res, 'Alat dan jumlah wajib diisi');
  if (!DATE_RE.test(start_date || '') || !DATE_RE.test(end_date || '')) return fail(res, 'Format tanggal harus yyyy-MM-dd');
  const s = new Date(start_date + 'T00:00:00');
  const e = new Date(end_date + 'T00:00:00');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (s < today) return fail(res, 'Tanggal mulai tidak boleh di masa lalu');
  if (e < s) return fail(res, 'Tanggal selesai tidak boleh sebelum tanggal mulai');
  const days = Math.round((e - s) / DAY) + 1;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[ins]] = await conn.query(
      'SELECT id, owner_id, stock, price_per_day, is_active FROM instruments WHERE id=? FOR UPDATE', [instrument_id]);
    if (!ins || !ins.is_active) { await conn.rollback(); return fail(res, 'Alat tidak ditemukan', 404); }
    if (ins.owner_id === req.user.id) { await conn.rollback(); return fail(res, 'Tidak boleh menyewa alat sendiri'); }
    const used = await usedQty(conn, ins.id, start_date, end_date);
    const left = ins.stock - used;
    if (left < qty) {
      await conn.rollback();
      return fail(res, `Stok tidak tersedia pada tanggal tersebut (sisa ${Math.max(left, 0)})`, 409);
    }
    const total = days * qty * Number(ins.price_per_day); // dihitung di server
    const [r] = await conn.query(
      `INSERT INTO rentals (renter_id,instrument_id,quantity,start_date,end_date,total_days,total_price,note)
       VALUES (?,?,?,?,?,?,?,?)`,
      [req.user.id, ins.id, qty, start_date, end_date, days, total, note || null]
    );
    await conn.commit();
    return ok(res, { id: r.insertId, total_days: days, total_price: total }, 'Pesanan dibuat', 201);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

const SELECT = `
  SELECT r.*, i.name AS instrument_name, i.photo, i.price_per_day, u.name AS renter_name,
         EXISTS(SELECT 1 FROM reviews rv WHERE rv.rental_id=r.id) AS has_review
  FROM rentals r
  JOIN instruments i ON i.id=r.instrument_id
  JOIN users u ON u.id=r.renter_id`;

exports.mine = async (req, res) => {
  let sql = SELECT + ' WHERE r.renter_id=?';
  const p = [req.user.id];
  if (req.query.status) { sql += ' AND r.status=?'; p.push(req.query.status); }
  const [rows] = await db.query(sql + ' ORDER BY r.created_at DESC', p);
  return ok(res, rows);
};

exports.incoming = async (req, res) => {
  let sql = SELECT + ' WHERE i.owner_id=?';
  const p = [req.user.id];
  if (req.query.status) { sql += ' AND r.status=?'; p.push(req.query.status); }
  const [rows] = await db.query(sql + ' ORDER BY r.created_at DESC', p);
  return ok(res, rows);
};

exports.getOne = async (req, res) => {
  const [rows] = await db.query(SELECT + ' WHERE r.id=?', [req.params.id]);
  if (!rows.length) return fail(res, 'Pesanan tidak ditemukan', 404);
  const [[owner]] = await db.query('SELECT owner_id FROM instruments WHERE id=?', [rows[0].instrument_id]);
  if (rows[0].renter_id !== req.user.id && owner.owner_id !== req.user.id) return fail(res, 'Akses ditolak', 403);
  return ok(res, rows[0]);
};

const TRANSITIONS = {
  pending: ['approved', 'rejected'],
  approved: ['ongoing', 'cancelled'],
  ongoing: ['returned'],
};

exports.updateStatus = async (req, res) => {
  const { status, payment_status } = req.body;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(
      `SELECT r.*, i.owner_id FROM rentals r JOIN instruments i ON i.id=r.instrument_id WHERE r.id=? FOR UPDATE`,
      [req.params.id]);
    const r = rows[0];
    if (!r) { await conn.rollback(); return fail(res, 'Pesanan tidak ditemukan', 404); }
    if (r.owner_id !== req.user.id) { await conn.rollback(); return fail(res, 'Bukan pesanan untuk alatmu', 403); }

    if (status) {
      if (!(TRANSITIONS[r.status] || []).includes(status)) {
        await conn.rollback();
        return fail(res, `Status tidak bisa diubah dari ${r.status} ke ${status}`);
      }
      if (status === 'approved') { // cek ulang stok agar tidak overbooking
        const [[ins]] = await conn.query('SELECT stock FROM instruments WHERE id=? FOR UPDATE', [r.instrument_id]);
        const used = await usedQty(conn, r.instrument_id, r.start_date, r.end_date, r.id);
        if (ins.stock - used < r.quantity) {
          await conn.rollback();
          return fail(res, 'Stok sudah tidak cukup untuk menyetujui pesanan ini', 409);
        }
      }
      await conn.query('UPDATE rentals SET status=? WHERE id=?', [status, r.id]);
    }
    if (payment_status) {
      if (!['unpaid', 'paid'].includes(payment_status)) { await conn.rollback(); return fail(res, 'Status pembayaran tidak valid'); }
      await conn.query('UPDATE rentals SET payment_status=? WHERE id=?', [payment_status, r.id]);
    }
    await conn.commit();
    return ok(res, null, 'Status diperbarui');
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

exports.cancel = async (req, res) => {
  const [rows] = await db.query('SELECT * FROM rentals WHERE id=?', [req.params.id]);
  if (!rows.length) return fail(res, 'Pesanan tidak ditemukan', 404);
  if (rows[0].renter_id !== req.user.id) return fail(res, 'Bukan pesananmu', 403);
  if (rows[0].status !== 'pending') return fail(res, 'Hanya pesanan pending yang dapat dibatalkan', 409);
  await db.query("UPDATE rentals SET status='cancelled' WHERE id=?", [req.params.id]);
  return ok(res, null, 'Pesanan dibatalkan');
};

exports.returnPhoto = async (req, res) => {
  if (!req.file) return fail(res, 'File foto wajib dikirim');
  const [rows] = await db.query(
    'SELECT r.id FROM rentals r JOIN instruments i ON i.id=r.instrument_id WHERE r.id=? AND i.owner_id=?',
    [req.params.id, req.user.id]);
  if (!rows.length) return fail(res, 'Pesanan tidak ditemukan', 404);
  await db.query('UPDATE rentals SET return_photo=? WHERE id=?', [publicPath(req.file), req.params.id]);
  return ok(res, null, 'Bukti pengembalian disimpan');
};

exports.receipt = async (req, res) => {
  const [rows] = await db.query(
    `SELECT r.id, r.quantity, r.start_date, r.end_date, r.total_days, r.total_price, r.status,
            r.payment_status, r.created_at, r.renter_id,
            i.name AS instrument_name, i.price_per_day, i.owner_id,
            ru.name AS renter_name, ow.name AS owner_name, ow.shop_name
     FROM rentals r
     JOIN instruments i ON i.id=r.instrument_id
     JOIN users ru ON ru.id=r.renter_id
     JOIN users ow ON ow.id=i.owner_id
     WHERE r.id=?`, [req.params.id]);
  if (!rows.length) return fail(res, 'Pesanan tidak ditemukan', 404);
  const r = rows[0];
  if (r.renter_id !== req.user.id && r.owner_id !== req.user.id) return fail(res, 'Akses ditolak', 403);
  delete r.renter_id; delete r.owner_id;
  return ok(res, r);
};
