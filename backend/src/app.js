require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.get('/', (req, res) => res.json({ success: true, message: 'SewaNada API berjalan' }));
app.use('/', require('./routes'));

app.use((req, res) => res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan', data: null }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Kesalahan server', data: null });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => console.log(`SewaNada API di http://localhost:${PORT}`));
 