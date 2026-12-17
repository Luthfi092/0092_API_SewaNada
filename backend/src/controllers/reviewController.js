const db = require('../config/db');
const { ok, fail } = require('../utils/response');

exports.listByInstrument = async (req, res) => {
  const [rows] = await db.query(
    `SELECT rv.id, rv.renter_id AS user_id, u.name AS user_name, rv.rating, rv.comment, rv.created_at
     FROM reviews rv JOIN users u ON u.id=rv.renter_id
     WHERE rv.instrument_id=? ORDER BY rv.created_at DESC`, [req.params.id]);
  return ok(res, rows);
};

const validRating = (n) => Number.isInteger(n) && n >= 1 && n <= 5;

exports.create = async (req, res) => {
  const rating = parseInt(req.body.rating, 10);
  const { rental_id, comment } = req.body;
  if (!rental_id) return fail(res, 'rental_id wajib diisi');
  if (!validRating(rating)) return fail(res, 'Rating harus 1 sampai 5');
  const [rows] = await db.query('SELECT * FROM rentals WHERE id=?', [rental_id]);
  const r = rows[0];
  if (!r || r.renter_id !== req.user.id) return fail(res, 'Pesanan tidak ditemukan', 404);
  if (r.status !== 'returned') return fail(res, 'Review hanya untuk pesanan yang sudah dikembalikan', 409);
  const [dup] = await db.query('SELECT id FROM reviews WHERE rental_id=?', [rental_id]);
  if (dup.length) return fail(res, 'Pesanan ini sudah direview', 409);
  const [ins] = await db.query(
    'INSERT INTO reviews (rental_id,renter_id,instrument_id,rating,comment) VALUES (?,?,?,?,?)',
    [rental_id, req.user.id, r.instrument_id, rating, comment || null]);
  return ok(res, { id: ins.insertId }, 'Review disimpan', 201);
};

exports.update = async (req, res) => {
  const rating = parseInt(req.body.rating, 10);
  if (!validRating(rating)) return fail(res, 'Rating harus 1 sampai 5');
  const [rows] = await db.query('SELECT renter_id FROM reviews WHERE id=?', [req.params.id]);
  if (!rows.length) return fail(res, 'Review tidak ditemukan', 404);
  if (rows[0].renter_id !== req.user.id) return fail(res, 'Bukan reviewmu', 403);
  await db.query('UPDATE reviews SET rating=?, comment=? WHERE id=?', [rating, req.body.comment || null, req.params.id]);
  return ok(res, null, 'Review diperbarui');
};

exports.remove = async (req, res) => {
  const [rows] = await db.query('SELECT renter_id FROM reviews WHERE id=?', [req.params.id]);
  if (!rows.length) return fail(res, 'Review tidak ditemukan', 404);
  if (req.user.role !== 'admin' && rows[0].renter_id !== req.user.id) return fail(res, 'Bukan reviewmu', 403);
  await db.query('DELETE FROM reviews WHERE id=?', [req.params.id]);
  return ok(res, null, 'Review dihapus');
};
