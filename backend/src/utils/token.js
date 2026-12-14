const jwt = require('jsonwebtoken');
const crypto = require('crypto');

exports.signAccess = (u) =>
  jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.ACCESS_TTL || '15m',
  });

exports.signRefresh = (u) =>
  jwt.sign({ id: u.id, jti: crypto.randomUUID() }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: '7d',
  });

exports.verifyRefresh = (t) => jwt.verify(t, process.env.JWT_REFRESH_SECRET);
