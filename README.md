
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





