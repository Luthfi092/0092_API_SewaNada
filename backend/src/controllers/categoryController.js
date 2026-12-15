const db = require('../config/db');
const { ok, fail } = require('../utils/response');

exports.list = async (req, res) => {
  const q = '%' + (req.query.search || '') + '%';
  const [rows] = await db.query('SELECT * FROM categories WHERE name LIKE ? ORDER BY name', [q]);
  return ok(res, rows);
};

exports.create = async (req, res) => {
  const { name, description } = req.body;
  if (!name || !name.trim()) return fail(res, 'Nama kategori wajib diisi');
  const [dup] = await db.query('SELECT id FROM categories WHERE name=?', [name.trim()]);
  if (dup.length) return fail(res, 'Nama kategori sudah ada', 409);
  const [r] = await db.query('INSERT INTO categories (name,description) VALUES (?,?)', [name.trim(), description || null]);
  return ok(res, { id: r.insertId, name: name.trim(), description: description || null }, 'Kategori dibuat', 201);
};

exports.update = async (req, res) => {
  const { name, description } = req.body;
  if (!name || !name.trim()) return fail(res, 'Nama kategori wajib diisi');
  const [dup] = await db.query('SELECT id FROM categories WHERE name=? AND id<>?', [name.trim(), req.params.id]);
  if (dup.length) return fail(res, 'Nama kategori sudah ada', 409);
  const [r] = await db.query('UPDATE categories SET name=?, description=? WHERE id=?', [name.trim(), description || null, req.params.id]);
  if (!r.affectedRows) return fail(res, 'Kategori tidak ditemukan', 404);
  return ok(res, null, 'Kategori diperbarui');
};

exports.remove = async (req, res) => {
  const [[c]] = await db.query('SELECT COUNT(*) AS n FROM instruments WHERE category_id=?', [req.params.id]);
  if (c.n > 0) return fail(res, 'Kategori masih dipakai oleh alat', 409);
  const [r] = await db.query('DELETE FROM categories WHERE id=?', [req.params.id]);
  if (!r.affectedRows) return fail(res, 'Kategori tidak ditemukan', 404);
  return ok(res, null, 'Kategori dihapus');
};
