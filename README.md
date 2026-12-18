
# SewaNada - Marketplace Sewa Alat Musik

Aplikasi Android untuk menyewa dan menyewakan alat musik. Penyewa mencari dan memesan alat berdasarkan rentang tanggal, pemilik toko mengelola alat dan pesanan masuk, dan admin mengelola kategori serta pengguna.

**Penyusun:** Luthfi Alqorni (NIM 20240140092)
**Project:** Project Akhir Pengembangan Aplikasi Mobile 2026

## 1. Teknologi

| Bagian | Teknologi |
|---|---|
| Android | Kotlin, Jetpack Compose (Material 3), Navigation Compose, MVVM (ViewModel + StateFlow) |
| Jaringan | Retrofit, Gson, OkHttp (Interceptor + Authenticator untuk auto-refresh JWT) |
| Penyimpanan klien | DataStore (sesi), Coil (cache gambar), berkas lokal (nota TXT) |
| Backend | Node.js, Express, JWT, bcrypt, multer |
| Database | MySQL (tanpa Room) |

## 2. Struktur Repository

```
4NIMBelakang_SewaNada/
├── backend/    REST API (Node.js + Express + MySQL)
├── android/    Aplikasi Android (Jetpack Compose)
└── README.md
```

## 3. Cara Menjalankan

**Backend**

1. Nyalakan MySQL, lalu impor `backend/schema.sql`.
2. Di folder `backend`: `npm install`, salin `.env.example` menjadi `.env` dan isi (termasuk `DB_PORT` bila bukan 3306).
3. `npm run seed` (sekali saja), lalu `npm start`. API aktif di `http://localhost:3000`.
4. netstat -ano | findstr :3000
5. & "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" reverse tcp:3000 tcp:3000

**Android**

1. Buka folder `android` di Android Studio, lalu Sync Gradle.
2. Emulator: jalankan `adb reverse tcp:3000 tcp:3000` (ulangi setiap emulator di-restart) dan pakai `BASE_URL = http://localhost:3000/` di `Config.kt`. Alternatif tanpa adb: `http://10.0.2.2:3000/`.
3. Run aplikasi.

**Akun demo** (sandi semuanya `password123`)

| Peran | Email |
|---|---|
| Admin | admin@sewanada.com |
| Owner | owner1@sewanada.com, owner2@sewanada.com |
| Renter | renter1@sewanada.com, renter2@sewanada.com |

## 4. Progress Mingguan (Weekly Progress)


### Minggu 1 ([26/11/26] - [06/12/26])

- **Initial commit, struktur repository, `.gitignore`, dan README awal.
- **Dokumen Perancangan** SRS mengikuti template, use case, activity, class diagram, dan ERD.
- **Menambakan db.js(pool mysql)

### Minggu 2 ([14/12/26] - [16/12/26])

- **Skema Database & Koneksi**: Perancangan skema MySQL enam tabel (users, refresh_tokens, categories, instruments, rentals, reviews) lengkap dengan relasi foreign key, serta konfigurasi koneksi database memakai connection pool.
- **Fondasi Backend**: Pembuatan helper respons JSON yang seragam (sukses dan galat) dan helper pembuatan serta verifikasi token JWT dan refresh token.
- **Sistem Autentikasi**: Implementasi register dengan hash password bcrypt, login, pembaruan access token lewat refresh token, logout, serta lihat dan ubah profil pengguna.
- **Otorisasi Berbasis Peran**: Middleware verifikasi token JWT dan pembatasan akses endpoint untuk tiga peran (renter, owner, admin).
- **CRUD Kategori**: Endpoint kategori alat musik khusus admin dengan pencarian nama dan validasi nama unik.
- **CRUD Alat Musik**: Endpoint alat milik owner dengan pengecekan kepemilikan, pencarian nama/merek/kategori, filter ketersediaan berdasarkan rentang tanggal, dan penghapusan aman bila alat masih punya pesanan aktif.
- **Unggah Foto**: Middleware multer untuk unggah foto alat (JPG/PNG, maksimal 2 MB) dan penyiapan folder `uploads`.
- **Entry Point Server**: Server Express dengan CORS, parser JSON, penyajian berkas unggahan, dan penanganan galat terpusat.

### Minggu 3 ([17/12/26] - [18/12/26])

- **Transaksi Sewa**: Pemesanan dengan pengecekan stok bentrok di dalam transaksi database, total harga dihitung oleh server, alur status (pending, approved, ongoing, returned, rejected, cancelled), pembatalan oleh penyewa, pencatatan status pembayaran oleh owner, dan endpoint nota.
- **Review & Rating**: CRUD review yang hanya boleh dibuat untuk pesanan berstatus returned, satu review per pesanan, dengan perhitungan rating rata-rata alat.
- **Administrasi Pengguna**: Daftar dan pencarian pengguna, ubah peran, dan hapus pengguna oleh admin.
- **Routing API**: Pemetaan seluruh endpoint REST beserta pembatasan peran pada tiap rute.
- **Data Awal & Dependensi**: Skrip seed berisi akun demo tiga peran, kategori, dan alat musik, serta dependensi dan skrip npm untuk backend.
