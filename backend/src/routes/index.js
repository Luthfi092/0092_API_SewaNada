const router = require('express').Router();
const { verifyToken, requireRole } = require('../middleware/auth');
const { wrap } = require('../utils/response');
const upload = require('../middleware/upload');

const auth = require('../controllers/authController');
const cat = require('../controllers/categoryController');
const ins = require('../controllers/instrumentController');
const rent = require('../controllers/rentalController');
const rev = require('../controllers/reviewController');
const admin = require('../controllers/adminController');

const login = verifyToken;
const only = (...roles) => [verifyToken, requireRole(...roles)];

// Auth & profil
router.post('/auth/register', wrap(auth.register));
router.post('/auth/login', wrap(auth.login));
router.post('/auth/refresh', wrap(auth.refresh));
router.post('/auth/logout', wrap(auth.logout));
router.get('/users/me', login, wrap(auth.me));
router.put('/users/me', login, wrap(auth.updateMe));
router.post('/users/me/avatar', login, upload.single('photo'), wrap(auth.uploadAvatar));

// Kategori
router.get('/categories', login, wrap(cat.list));
router.post('/categories', ...only('admin'), wrap(cat.create));
router.put('/categories/:id', ...only('admin'), wrap(cat.update));
router.delete('/categories/:id', ...only('admin'), wrap(cat.remove));

// Alat  (/mine harus sebelum /:id)
router.get('/instruments', login, wrap(ins.list));
router.get('/instruments/mine', ...only('owner'), wrap(ins.mine));
router.get('/instruments/:id', login, wrap(ins.getOne));
router.get('/instruments/:id/reviews', login, wrap(rev.listByInstrument));
router.post('/instruments', ...only('owner'), upload.single('photo'), wrap(ins.create));
router.put('/instruments/:id', ...only('owner'), upload.single('photo'), wrap(ins.update));
router.delete('/instruments/:id', ...only('owner', 'admin'), wrap(ins.remove));

// Transaksi
router.post('/rentals', ...only('renter'), wrap(rent.create));
router.get('/rentals/mine', ...only('renter'), wrap(rent.mine));
router.get('/rentals/incoming', ...only('owner'), wrap(rent.incoming));
router.get('/rentals/:id', login, wrap(rent.getOne));
router.get('/rentals/:id/receipt', login, wrap(rent.receipt));
router.patch('/rentals/:id/status', ...only('owner'), wrap(rent.updateStatus));
router.patch('/rentals/:id/cancel', ...only('renter'), wrap(rent.cancel));
router.post('/rentals/:id/return-photo', ...only('owner'), upload.single('photo'), wrap(rent.returnPhoto));

// Review
router.post('/reviews', ...only('renter'), wrap(rev.create));
router.put('/reviews/:id', ...only('renter'), wrap(rev.update));
router.delete('/reviews/:id', ...only('renter', 'admin'), wrap(rev.remove));

// Admin
router.get('/admin/users', ...only('admin'), wrap(admin.listUsers));
router.patch('/admin/users/:id/role', ...only('admin'), wrap(admin.updateRole));
router.delete('/admin/users/:id', ...only('admin'), wrap(admin.removeUser));

module.exports = router;
