# SIPANEN — Sistem Informasi Pertanian Berbasis Wilayah

## Proses Bisnis

SIPANEN dibuat untuk memudahkan petani dan pemerintah daerah melihat informasi pertanian berdasarkan wilayah. Pengguna bisa memilih wilayah, lalu melihat kondisi lahan, prediksi hasil panen, perkiraan perubahan harga komoditas, dan risiko gagal panen.

## Masalah

Informasi tentang kondisi lahan, hasil panen, dan harga komoditas pertanian masih tersebar di berbagai sumber. Hal ini membuat pengguna kesulitan melihat kondisi pertanian secara keseluruhan.

## Pelaku

- **Petani:** melihat kondisi lahan dan informasi yang bisa membantu dalam mengambil keputusan pertanian.
- **Pemerintah daerah:** melihat informasi pertanian berdasarkan wilayah untuk membantu menentukan tindakan yang sesuai.

## Anggota Kelompok

Nama: Ananda Farrel Saputra
NIM: 25523192
Peran: Project Manager

Nama: Rafi Adzkaulhuda Nasution
NIM: 25523092
Peran: Frontend dan UI/UX

Nama: Duta Rayyan Habibie
NIM: 25523273
Peran: Backend dan Database

Nama: Muhammad Rayya Triantama
NIM: 25523278
Peran: Network dan IoT

## Menyiapkan Database (Laragon)

1. Buka Aplikasi Laragon → Start All.
2. Setelah itu Buka http://localhost/phpmyadmin (user `root`, password kosong).
3. Buka Tab **Import** ->  Lalu import `docs/erd/01_skema.sql`, Setelah itu import `docs/erd/02_data.sql`.
4. Salin `.env.example` menjadi `.env`:
   ```
   cp .env.example .env
   ```
5. Akun contoh untuk login: `budi.petani@sipanen.id`, password `sipanen123`.

Struktur tabel dan relasinya ada di `docs/erd/skema-relasional.md` dan `docs/erd/SIPANEN-ERD.pdf`.