const db = require('../config/db');
const { ok, fail } = require('../utils/response');
const { publicPath } = require('../middleware/upload');

const BASE = `
  SELECT i.id, i.owner_id, i.category_id, i.name, i.brand, i.description, i.price_per_day,
         i.stock, i.\`condition\`, i.photo, i.is_active,
         c.name AS category_name, u.shop_name, u.name AS owner_name,
         (SELECT ROUND(AVG(rv.rating),1) FROM reviews rv WHERE rv.instrument_id=i.id) AS avg_rating
  FROM instruments i
  JOIN categories c ON c.id=i.category_id
  JOIN users u ON u.id=i.owner_id`;

exports.list = async (req, res) => {
  const { search, category, min_price, max_price, available_from, available_to } = req.query;
  let sql = BASE + ' WHERE i.is_active=1';
  const p = [];
  if (search) { sql += ' AND (i.name LIKE ? OR i.brand LIKE ? OR c.name LIKE ?)'; p.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  if (category) { sql += ' AND i.category_id=?'; p.push(category); }
  if (min_price) { sql += ' AND i.price_per_day>=?'; p.push(min_price); }
  if (max_price) { sql += ' AND i.price_per_day<=?'; p.push(max_price); }
  if (available_from && available_to) {
    sql += ` AND (i.stock - (SELECT COALESCE(SUM(r.quantity),0) FROM rentals r
             WHERE r.instrument_id=i.id AND r.status IN ('approved','ongoing')
             AND r.start_date<=? AND r.end_date>=?)) > 0`;
    p.push(available_to, available_from);
  }
  sql += ' ORDER BY i.created_at DESC';
  const [rows] = await db.query(sql, p);
  return ok(res, rows);
};

exports.mine = async (req, res) => {
  const [rows] = await db.query(BASE + ' WHERE i.owner_id=? AND i.is_active=1 ORDER BY i.created_at DESC', [req.user.id]);
  return ok(res, rows);
};

exports.getOne = async (req, res) => {
  const [rows] = await db.query(BASE + ' WHERE i.id=?', [req.params.id]);
  if (!rows.length) return fail(res, 'Alat tidak ditemukan', 404);
  return ok(res, rows[0]);
};

function parseBody(b) {
  const price = parseFloat(b.price_per_day);
  const stock = parseInt(b.stock, 10);
  if (!b.name || !b.name.trim()) return { error: 'Nama alat wajib diisi' };
  if (!b.category_id) return { error: 'Kategori wajib dipilih' };
  if (!(price > 0)) return { error: 'Harga per hari harus lebih dari 0' };
  if (!(stock >= 1)) return { error: 'Stok minimal 1' };
  const condition = ['baru', 'baik', 'cukup'].includes(b.condition) ? b.condition : 'baik';
  return { price, stock, condition };
}

exports.create = async (req, res) => {
  const b = req.body;
  const v = parseBody(b);
  if (v.error) return fail(res, v.error);
  const [cat] = await db.query('SELECT id FROM categories WHERE id=?', [b.category_id]);
  if (!cat.length) return fail(res, 'Kategori tidak ditemukan', 404);
  const [r] = await db.query(
    'INSERT INTO instruments (owner_id,category_id,name,brand,description,price_per_day,stock,`condition`,photo) VALUES (?,?,?,?,?,?,?,?,?)',
    [req.user.id, b.category_id, b.name.trim(), b.brand || null, b.description || null, v.price, v.stock, v.condition, publicPath(req.file)]
  );
  return ok(res, { id: r.insertId }, 'Alat ditambahkan', 201);
};

exports.update = async (req, res) => {
  const [rows] = await db.query('SELECT owner_id FROM instruments WHERE id=?', [req.params.id]);
  if (!rows.length) return fail(res, 'Alat tidak ditemukan', 404);
  if (rows[0].owner_id !== req.user.id) return fail(res, 'Bukan alat milikmu', 403);
  const b = req.body;
  const v = parseBody(b);
  if (v.error) return fail(res, v.error);
  await db.query(
    'UPDATE instruments SET category_id=?, name=?, brand=?, description=?, price_per_day=?, stock=?, `condition`=?, photo=COALESCE(?,photo) WHERE id=?',
    [b.category_id, b.name.trim(), b.brand || null, b.description || null, v.price, v.stock, v.condition, publicPath(req.file), req.params.id]
  );
  return ok(res, null, 'Alat diperbarui');
};

exports.remove = async (req, res) => {
  const [rows] = await db.query('SELECT owner_id FROM instruments WHERE id=?', [req.params.id]);
  if (!rows.length) return fail(res, 'Alat tidak ditemukan', 404);
  if (req.user.role !== 'admin' && rows[0].owner_id !== req.user.id) return fail(res, 'Bukan alat milikmu', 403);
  const [[active]] = await db.query(
    "SELECT COUNT(*) AS n FROM rentals WHERE instrument_id=? AND status IN ('pending','approved','ongoing')", [req.params.id]);
  if (active.n > 0) return fail(res, 'Alat masih memiliki pesanan aktif', 409);
  const [[hist]] = await db.query('SELECT COUNT(*) AS n FROM rentals WHERE instrument_id=?', [req.params.id]);
  if (hist.n > 0) {
    await db.query('UPDATE instruments SET is_active=0 WHERE id=?', [req.params.id]); // ada riwayat: nonaktifkan
  } else {
    await db.query('DELETE FROM instruments WHERE id=?', [req.params.id]);
  }
  return ok(res, null, 'Alat dihapus');
};
