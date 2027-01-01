# Mobile App

Aplikasi mobile lintas platform (Android, iOS, dan Web) berbasis **React Native + Expo** dengan sistem autentikasi Laravel Sanctum, manajemen RBAC, banner iklan dinamis, dan design system terpusat.

### Dibuat Dengan

![React Native](https://img.shields.io/badge/React_Native-0.88-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo-SDK_58-000020?style=for-the-badge&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Expo Router](https://img.shields.io/badge/Expo_Router-File_Based-2E74FA?style=for-the-badge&logo=expo&logoColor=white)
![Reanimated](https://img.shields.io/badge/Reanimated-4.7-7C3AED?style=for-the-badge&logo=react&logoColor=white)
[![Laravel API](https://img.shields.io/badge/Laravel_Sanctum_API-Backend-FF2D20?style=for-the-badge&logo=laravel&logoColor=white)](https://github.com/Masmas99/api-mobile-app)

---

## Fitur Utama

### 1. Autentikasi & Keamanan Sesi
- **Login Email & Password** (`POST /api/login`) dengan validasi field, toggle lihat/sembunyikan password, serta penanganan error kredensial (`401`), validasi (`422`), dan rate limit (`429`).
- **Toggle *Remember Me*** yang berfungsi penuh: menyimpan Bearer token Sanctum secara aman di perangkat menggunakan `expo-secure-store` (dan `localStorage` di Web) agar sesi tetap aktif saat aplikasi dibuka kembali, atau hanya sementara di memori jika dinonaktifkan.
- **Verifikasi Sesi Otomatis** (`GET /api/user`) saat aplikasi dibuka dengan pembersihan token otomatis jika sesi sudah kedaluwarsa (`401`).

### 2. Lupa Password via OTP (3 Langkah)
- **Kirim Kode OTP 6 Digit** (`POST /api/forgot-password`) ke email terdaftar dengan hitung mundur cooldown 60 detik.
- **Verifikasi OTP 6 Kotak Beranimasi** (`POST /api/verify-otp`) — 1 digit per kotak dengan animasi *spring*, kursor berkedip, dukungan *paste/autofill*, animasi getar (*shake*) saat salah, tombol kirim ulang OTP, serta pengalihan otomatis ke login jika salah 3 kali.
- **Reset Password Baru** (`POST /api/reset-password`) dengan validasi minimal 8 karakter dan konfirmasi password.

### 3. Beranda (Home)
- **Header Gradasi Dinamis** dengan sapaan otomatis berdasarkan waktu (*Selamat Pagi / Siang / Sore / Malam*), avatar inisial, nama pengguna, dan badge role (**Superadmin** / **User**).
- **Banner Carousel Iklan Dinamis** (`GET /api/ads/active`) yang otomatis berganti slide setiap 4 detik, mendukung *swipe* manual, *pull-to-refresh*, indikator titik interaktif, dan membuka tautan iklan di browser saat diketuk.
- **Menu Utama Berbasis Role** dengan grid ikon ilustrasi lingkaran datar sesuai standar design system.

### 4. Role-Based Access Control (RBAC)
- Mendukung 2 role (**Superadmin** dan **User**) beserta pengecekan *permission* (`users.*`, `ads.*`, `roles.view`, `permissions.view`).
- Menu administratif (**Kelola Pengguna** & **Kelola Iklan**) serta tombol edit profil hanya ditampilkan untuk role yang memiliki izin terkait dan disembunyikan dari pengguna biasa.

### 5. Kelola Pengguna — CRUD (Khusus Superadmin)
- **Daftar Pengguna Berpaginasi** (`GET /api/users`) lengkap dengan badge role dan penanda akun sendiri (**Anda**).
- **Tambah & Edit Pengguna** (`POST /api/users`, `PUT /api/users/{id}`) lewat *bottom sheet* putih bersih yang responsif terhadap keyboard, termasuk pemilihan role dari API (`GET /api/roles`).
- **Hapus Pengguna** (`DELETE /api/users/{id}`) dengan dialog konfirmasi dan perlindungan agar tidak menghapus akun sendiri.

### 6. Kelola Iklan / Banner — CRUD (Khusus Superadmin)
- **Daftar Iklan Berpaginasi** (`GET /api/ads`) dengan fitur pencarian (`search`) dan filter status (**Semua**, **Aktif**, **Nonaktif**).
- **Upload Gambar Banner dari Galeri** menggunakan `expo-image-picker` (crop `16:7`) yang dikirim lewat `multipart/form-data` (`POST /api/ads` dan `POST /api/ads/{id}` dengan `_method=PATCH`).
- **Sinkronisasi Otomatis**: setiap penambahan, perubahan, atau penghapusan iklan (`DELETE /api/ads/{id}`) langsung memperbarui carousel di halaman Beranda.

### 7. Pengaturan (Setting) & Profil
- **Menu Profile (Halaman Penuh)**: menampilkan detail lengkap akun, tombol edit nama/email (khusus `superadmin`), serta form **Ubah Password** langsung di dalam halaman profil.
- **Tentang Aplikasi**: menampilkan informasi singkat mengenai aplikasi.
- **Versi Aplikasi**: menampilkan platform dan nomor versi aplikasi secara dinamis.
- **Keluar (Logout)**: keluar dari akun dengan dialog konfirmasi.

### 8. Pengalaman Pengguna & Design System
- **Popup Message Kustom Beranimasi**: notifikasi global untuk status **Berhasil**, **Gagal**, dan **Konfirmasi** di seluruh alur aplikasi.
- **Design System Terpusat**: seluruh palet warna biru-putih, gradasi, radius, header bersama, dan standar ikon terdokumentasi di `DESIGN_SYSTEM.md`.
- **Deteksi IP API Otomatis (Mode Dev)**: otomatis menyesuaikan IP LAN aktif dari Expo host saat development agar tetap terhubung saat IP Wi-Fi berubah.

---

## Cara Menjalankan

> **Backend API**: Pastikan server backend sudah berjalan — repo API tersedia di [Masmas99/api-mobile-app](https://github.com/Masmas99/api-mobile-app).

1. **Instal dependensi**:
   ```bash
   npm install
   ```
2. **Atur URL API di `.env`**:
   ```env
   EXPO_PUBLIC_API_URL=http://192.168.1.8:8000
   ```
3. **Jalankan Expo**:
   ```bash
   npx expo start -c
   ```
   Scan QR code menggunakan aplikasi **Expo Go** di Android/iOS, atau tekan `w` untuk membuka di Web.
