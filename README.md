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

## REST API

### GET /api/komoditas.php
Mengambil semua komoditas.

Contoh respons:
```json
{
    "status": "sukses",
    "data": [
        {
            "id_komoditas": 1,
            "nama_komoditas": "Padi Ciherang",
            "satuan": "kg"
        },
        {
            "id_komoditas": 2,
            "nama_komoditas": "Cabai Rawit Merah",
            "satuan": "kg"
        },
        {
            "id_komoditas": 3,
            "nama_komoditas": "Bawang Merah",
            "satuan": "kg"
        },
        {
            "id_komoditas": 4,
            "nama_komoditas": "Jagung Hibrida",
            "satuan": "kg"
        },
        {
            "id_komoditas": 5,
            "nama_komoditas": "Kedelai Edamame",
            "satuan": "kg"
        },
        {
            "id_komoditas": 6,
            "nama_komoditas": "Melon Golden",
            "satuan": "kg"
        }
    ]
}
```

### GET /api/komoditas.php?id={id}
Mengambil satu komoditas berdasarkan id.
- `200` → data ditemukan
- `404` → `{ "status": "error", "pesan": "Komoditas tidak ditemukan" }`


## API Data Panen

Endpoint ini digunakan untuk mengambil seluruh data panen yang tersimpan di database SIPANEN.

- **URL:** `http://localhost/SIPANEN-TechOne/api/panen.php`
- **Method:** `GET`
- **Format:** JSON
- **Status:** Berhasil diuji

### Contoh Response

```json
{
  "status": "success",
  "total": 9,
  "data": [
    {
      "id_panen": 9,
      "tanggal_panen": "2026-12-17",
      "jumlah_kg": "5000.00",
      "nama_lahan": "Sawah Pakem Sejahtera",
      "nama_komoditas": "Padi Ciherang"
    }
  ]
}
```
