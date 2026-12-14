const jwt = require('jsonwebtoken');
const { fail } = require('../utils/response');

exports.verifyToken = (req, res, next) => {
  const token = (req.headers.authorization || '').split(' ')[1];
  if (!token) return fail(res, 'Token tidak ada', 401);
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, role }
    next();
  } catch (e) {
    return fail(res, 'Token tidak valid atau kedaluwarsa', 401);
  }
};

exports.requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : fail(res, 'Akses ditolak untuk peran ini', 403);
