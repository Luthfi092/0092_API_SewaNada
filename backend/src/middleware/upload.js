const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { fail } = require('../utils/response');

const dir = path.join(__dirname, '../../uploads');
fs.mkdirSync(dir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: dir,
    filename: (req, file, cb) =>
      cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + path.extname(file.originalname || '.jpg').toLowerCase()),
  }),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (req, file, cb) =>
    /image\/(jpeg|png)/.test(file.mimetype) ? cb(null, true) : cb(new Error('Hanya file JPG atau PNG')),
});

// Middleware yang membalas JSON rapi jika upload gagal
exports.single = (field) => (req, res, next) =>
  upload.single(field)(req, res, (err) => (err ? fail(res, err.message) : next()));

exports.publicPath = (file) => (file ? '/uploads/' + file.filename : null);
