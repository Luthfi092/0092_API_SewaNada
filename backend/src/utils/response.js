exports.ok = (res, data = null, message = 'OK', status = 200) =>
  res.status(status).json({ success: true, message, data });

exports.fail = (res, message = 'Permintaan tidak valid', status = 400) =>
  res.status(status).json({ success: false, message, data: null });

// Membungkus handler async agar error masuk ke error handler Express
exports.wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
