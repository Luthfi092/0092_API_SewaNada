 ZXx// Data awal untuk demo. Jalankan: npm run seed  (setelah schema.sql diimpor)
require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('./src/config/db');

(async () => {
  const hash = await bcrypt.hash('password123', 10);
  const users = [
    ['Admin SewaNada', 'admin@sewanada.com', 'admin', null],
    ['Toko Nada Jaya', 'owner1@sewanada.com', 'owner', 'Toko Nada Jaya'],
    ['Studio Harmoni', 'owner2@sewanada.com', 'owner', 'Studio Harmoni'],
    ['Budi Penyewa', 'renter1@sewanada.com', 'renter', null],
    ['Sari Penyewa', 'renter2@sewanada.com', 'renter', null],
  ];
  for (const [n, e, r, s] of users)
    await db.query('INSERT IGNORE INTO users (name,email,password,role,shop_name,phone) VALUES (?,?,?,?,?,?)',
      [n, e, hash, r, s, '081234567890']);

  for (const c of ['Gitar', 'Bass', 'Drum', 'Keyboard', 'Gesek', 'Tiup'])
    await db.query('INSERT IGNORE INTO categories (name) VALUES (?)', [c]);

  const [[cnt]] = await db.query('SELECT COUNT(*) AS n FROM instruments');
  if (cnt.n === 0) {
    const [[o1]] = await db.query("SELECT id FROM users WHERE email='owner1@sewanada.com'");
    const [[o2]] = await db.query("SELECT id FROM users WHERE email='owner2@sewanada.com'");
    const cat = async (n) => (await db.query('SELECT id FROM categories WHERE name=?', [n]))[0][0].id;
    const items = [
      [o1.id, 'Gitar', 'Yamaha F310', 'Yamaha', 'Gitar akustik pemula, nyaman dimainkan.', 50000, 3, 'baik'],
      [o1.id, 'Gitar', 'Fender Stratocaster', 'Fender', 'Gitar elektrik klasik untuk manggung.', 120000, 2, 'baik'],
      [o1.id, 'Bass', 'Ibanez GSR200', 'Ibanez', 'Bass elektrik 4 senar.', 100000, 1, 'baik'],
      [o1.id, 'Keyboard', 'Yamaha PSR-E373', 'Yamaha', 'Keyboard 61 tuts dengan stand.', 90000, 2, 'baru'],
      [o2.id, 'Drum', 'Pearl Roadshow Drum Set', 'Pearl', 'Drum set lengkap 5 piece.', 250000, 1, 'baik'],
      [o2.id, 'Gesek', 'Biola 4/4 Cremona', 'Cremona', 'Biola lengkap dengan bow dan case.', 80000, 2, 'cukup'],
      [o2.id, 'Tiup', 'Saksofon Alto Yamaha', 'Yamaha', 'Saksofon alto siap pakai.', 200000, 1, 'baik'],
      [o2.id, 'Keyboard', 'Roland FP-30X', 'Roland', 'Piano digital 88 tuts.', 180000, 1, 'baru'],
    ];
    for (const [o, c, n, b, d, p, s, k] of items)
      await db.query(
        'INSERT INTO instruments (owner_id,category_id,name,brand,description,price_per_day,stock,`condition`) VALUES (?,?,?,?,?,?,?,?)',
        [o, await cat(c), n, b, d, p, s, k]);
  }
  console.log('Seed selesai. Semua akun memakai sandi: password123');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
