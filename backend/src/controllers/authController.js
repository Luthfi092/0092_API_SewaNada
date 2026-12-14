const bcrypt = require('bcrypt');
const db = require('../config/db');
const { signAccess, signRefresh, verifyRefresh } = require('../utils/token');
const { ok, fail } = require('../utils/response');
const { publicPath } = require('../middleware/upload');

const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role,
  phone: u.phone, shop_name: u.shop_name, address: u.address, avatar: u.avatar,
});

exports.register = async (req, res) => {
  const { name, email, password, phone, role, shop_name, address } = req.body;
  if (!name || !email || !password) return fail(res, 'Nama, email, dan sandi wajib diisi');
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail(res, 'Format email tidak valid');
  if (password.length < 8) return fail(res, 'Sandi minimal 8 karakter');
  const finalRole = role === 'owner' ? 'owner' : 'renter'; // admin tidak bisa mendaftar sendiri
  const [exist] = await db.query('SELECT id FROM users WHERE email=?', [email]);
  if (exist.length) return fail(res, 'Email sudah terdaftar', 409);
  const hash = await bcrypt.hash(password, 10);
  const [r] = await db.query(
    'INSERT INTO users (name,email,password,role,phone,shop_name,address) VALUES (?,?,?,?,?,?,?)',
    [name, email, hash, finalRole, phone || null, shop_name || null, address || null]
  );
  return ok(res, { id: r.insertId, name, email, role: finalRole }, 'Registrasi berhasil', 201);
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return fail(res, 'Email dan sandi wajib diisi');
  const [rows] = await db.query('SELECT * FROM users WHERE email=?', [email]);
  const u = rows[0];
  if (!u || !(await bcrypt.compare(password, u.password))) return fail(res, 'Email atau sandi salah', 401);
  const access = signAccess(u);
  const refresh = signRefresh(u);
  await db.query(
    'INSERT INTO refresh_tokens (user_id,token,expires_at) VALUES (?,?,DATE_ADD(NOW(), INTERVAL 7 DAY))',
    [u.id, refresh]
  );
  return ok(res, { access_token: access, refresh_token: refresh, user: publicUser(u) }, 'Login berhasil');
};

exports.refresh = async (req, res) => {
  const { refresh_token } = req.body;
  if (!refresh_token) return fail(res, 'Refresh token wajib diisi', 401);
  try { verifyRefresh(refresh_token); } catch (e) { return fail(res, 'Refresh token tidak valid', 401); }
  const [rows] = await db.query(
    'SELECT u.* FROM refresh_tokens t JOIN users u ON u.id=t.user_id WHERE t.token=? AND t.expires_at>NOW()',
    [refresh_token]
  );
  if (!rows.length) return fail(res, 'Refresh token sudah dicabut atau kedaluwarsa', 401);
  return ok(res, { access_token: signAccess(rows[0]), refresh_token }, 'Token diperbarui');
};

exports.logout = async (req, res) => {
  const { refresh_token } = req.body;
  if (refresh_token) await db.query('DELETE FROM refresh_tokens WHERE token=?', [refresh_token]);
  return ok(res, null, 'Logout berhasil');
};

exports.me = async (req, res) => {
  const [rows] = await db.query('SELECT * FROM users WHERE id=?', [req.user.id]);
  if (!rows.length) return fail(res, 'Pengguna tidak ditemukan', 404);
  return ok(res, publicUser(rows[0]));
};

exports.updateMe = async (req, res) => {
  const { name, phone, shop_name, address } = req.body;
  if (!name) return fail(res, 'Nama wajib diisi');
  await db.query('UPDATE users SET name=?, phone=?, shop_name=?, address=? WHERE id=?',
    [name, phone || null, shop_name || null, address || null, req.user.id]);
  const [rows] = await db.query('SELECT * FROM users WHERE id=?', [req.user.id]);
  return ok(res, publicUser(rows[0]), 'Profil diperbarui');
};

exports.uploadAvatar = async (req, res) => {
  if (!req.file) return fail(res, 'File foto wajib dikirim');
  const path = publicPath(req.file);
  await db.query('UPDATE users SET avatar=? WHERE id=?', [path, req.user.id]);
  return ok(res, { avatar: path }, 'Foto profil diperbarui');
};
