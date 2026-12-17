.const db = require('../config/db');
const { ok, fail } = require('../utils/response');

exports.listUsers = async (req, res) => {
  const q = '%' + (req.query.search || '') + '%';
  const [rows] = await db.query(
    'SELECT id,name,email,role,phone,shop_name,address,avatar FROM users WHERE name LIKE ? OR email LIKE ? ORDER BY created_at DESC',
    [q, q]);
  return ok(res, rows);
};

exports.updateRole = async (req, res) => {
  const { role } = req.body;
  if (!['renter', 'owner', 'admin'].includes(role)) return fail(res, 'Peran tidak valid');
  if (Number(req.params.id) === req.user.id) return fail(res, 'Tidak bisa mengubah perannya sendiri');
  const [r] = await db.query('UPDATE users SET role=? WHERE id=?', [role, req.params.id]);
  if (!r.affectedRows) return fail(res, 'Pengguna tidak ditemukan', 404);
  return ok(res, null, 'Peran diperbarui');
};

exports.removeUser = async (req, res) => {
  if (Number(req.params.id) === req.user.id) return fail(res, 'Tidak bisa menghapus akunmu sendiri');
  try {
    const [r] = await db.query('DELETE FROM users WHERE id=?', [req.params.id]);
    if (!r.affectedRows) return fail(res, 'Pengguna tidak ditemukan', 404);
    return ok(res, null, 'Pengguna dihapus');
  } catch (e) {
    if (e.code === 'ER_ROW_IS_REFERENCED_2') return fail(res, 'Pengguna masih memiliki data terkait (alat/pesanan)', 409);
    throw e;
  }
};
