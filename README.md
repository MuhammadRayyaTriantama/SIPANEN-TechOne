# SIPANEN — Sistem Informasi Pertanian Berbasis Wilayah

## Proses Bisnis

SIPANEN dibuat untuk memudahkan petani dan pemerintah daerah melihat informasi pertanian berdasarkan wilayah. Pengguna bisa memilih wilayah, lalu melihat kondisi lahan, prediksi hasil panen, perkiraan perubahan harga komoditas, dan risiko gagal panen.

## Masalah

Informasi tentang kondisi lahan, hasil panen, dan harga komoditas pertanian masih tersebar di berbagai sumber. Hal ini membuat pengguna kesulitan melihat kondisi pertanian secara keseluruhan.

## Pelaku

- **Petani:** melihat kondisi lahan, menginput hasil panen, dan melihat informasi yang membantu keputusan pertanian.
- **Penyuluh:** menginput dan mengoreksi data panen petani di kabupaten tugasnya.
- **Pemerintah daerah:** melihat informasi pertanian berdasarkan wilayah untuk membantu menentukan tindakan yang sesuai.
- **Administrator:** mengelola akun pengguna dan data panen.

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

## Struktur Proyek

| Folder / file | Isi |
| --- | --- |
| `web/` | Frontend React + TypeScript (Vite) |
| `api/v1/index.php` | Backend REST API yang dipakai frontend React |
| `api/v1/.htaccess` | Mengarahkan semua alamat `/api/v1/...` ke `index.php` |
| `config/database.php` | Koneksi PDO ke MySQL/MariaDB, membaca `.env` |
| `models/panen.php` | Fungsi simpan dan tampil data panen |
| `docs/erd/` | Skema database, data contoh, query, dan ERD |
| `panen/index.php`, `api/komoditas.php`, `api/panen.php` | Halaman dan API PHP versi awal |

## Cara Menjalankan

### 1. Menyiapkan database (Laragon)

1. Simpan proyek di folder server: `C:\laragon\www\SIPANEN-TechOne` (Laragon) atau `C:\xampp\htdocs\SIPANEN-TechOne` (XAMPP). Butuh PHP 8 atau lebih baru.
2. Nyalakan Laragon (**Start All**) atau XAMPP (**Start** Apache dan MySQL), lalu buka http://localhost/phpmyadmin (user `root`, password kosong).
3. Buka tab **Import**, lalu impor `docs/erd/01_skema.sql`, setelah itu impor `docs/erd/02_data.sql`.
4. Salin `.env.example` menjadi `.env` di folder utama proyek:
   ```
   cp .env.example .env
   ```
5. Uji backend di browser: http://127.0.0.1/SIPANEN-TechOne/api/v1/me harus menampilkan `{"error":"Sesi berakhir, silakan masuk lagi","code":"UNAUTHENTICATED"}`.

Database terdiri dari 12 tabel. Struktur tabel dan relasinya ada di `docs/erd/skema-relasional.md` dan `docs/erd/SIPANEN-ERD.pdf`.

### 2. Menjalankan frontend React

Butuh Node.js versi 20 atau lebih baru.

```
cd web
cp .env.example .env
npm install
npm run dev
```

Buka http://localhost:5173. Isi `web/.env`:

```
VITE_API_PROXY_TARGET=http://127.0.0.1/SIPANEN-TechOne
VITE_ENABLE_MOCKS=true
```

Bila `web/.env` diubah, hentikan `npm run dev` (Ctrl+C) lalu jalankan lagi. Bila Apache memakai port selain 80 (misalnya 8080), tulis portnya: `http://127.0.0.1:8080/SIPANEN-TechOne`.

`VITE_API_PROXY_TARGET` mengarahkan permintaan `/api/...` dari React ke backend PHP di Laragon. Endpoint yang sudah dibuat di backend memakai data asli; endpoint lain masih memakai data simulasi (MSW) dan ditandai label *data simulasi*. Daftar endpoint asli ada di `web/src/mocks/browser.ts` (`ENDPOINT_ASLI`).

### 3. Akun demo

Semua akun memakai password `sipanen123`. Username boleh ditulis lengkap (`budi.petani@sipanen.id`) atau tanpa `@sipanen.id` (`budi.petani`).

| Username | Peran | Wilayah |
| --- | --- | --- |
| `budi.petani@sipanen.id` | Petani | Sleman |
| `siti.petani@sipanen.id` | Petani | Bantul |
| `ahmad.petani@sipanen.id` | Petani | Kulon Progo |
| `rina.petani@sipanen.id` | Petani | Gunungkidul |
| `hendra.penyuluh@sipanen.id` | Penyuluh | Sleman |
| `dewi.admin@sipanen.id` | Admin | Seluruh DIY |
| `agus.pemda@sipanen.id` | Pemerintah Daerah | Seluruh DIY |

Akun baru dibuat oleh Admin melalui menu **Admin → Pengguna**. Tidak ada pendaftaran mandiri.

## Menjalankan dengan Docker

Sistem dapat dijalankan sebagai tiga container yang terhubung dalam satu network Docker.

| Container | Fungsi | Image | Port (host → container) |
| --- | --- | --- | --- |
| `sipanen-web` | Web server Apache + PHP 8.2, melayani frontend React dan REST API | dibangun dari `docker/web/Dockerfile` | `8080 → 80` |
| `sipanen-db` | Database server MariaDB 11.4 | `mariadb:11.4` | tidak dibuka ke host |
| `sipanen-nagios` | Monitoring web (PING, HTTP) dan database (PING, port 3306) | `jasonrivers/nagios` | `8081 → 80` |

- Network: `sipanennetwork` (bridge). Container saling memanggil dengan nama service (`web`, `db`), bukan IP.
- Volume: `sipanen_mariadb_data` menyimpan data MariaDB agar tidak hilang saat container dihapus.
- Kredensial dibaca dari file `.env` yang tidak disimpan di repository.

### File Docker

| File | Isi |
| --- | --- |
| `docker-compose.yml` | Definisi container, network, dan volume |
| `docker/web/Dockerfile` | Build frontend (Node 20) lalu web server Apache + PHP 8.2 |
| `docker/web/apache.conf` | Virtual host Apache |
| `docker/nagios/sipanen.cfg` | Host dan service yang dipantau Nagios |
| `.dockerignore` | File yang tidak ikut ke image (misalnya `.env` dan `node_modules`) |
| `.env.example` | Contoh isi `.env` tanpa password |

### Langkah menjalankan

Butuh Docker Desktop yang sudah menyala.

1. Clone repository lalu masuk ke folder proyek: `git clone https://github.com/MuhammadRayyaTriantama/SIPANEN-TechOne.git` lalu `cd SIPANEN-TechOne`.
2. Salin `.env.example` menjadi `.env` dengan `cp .env.example .env`, lalu isi `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`, dan `NAGIOS_ADMIN_PASSWORD`.
3. Build dan jalankan semua container: `docker compose up -d --build`. Saat pertama kali dijalankan, database dibuat otomatis dari `docs/erd/01_skema.sql` dan `docs/erd/02_data.sql`.
4. Cek dengan `docker ps` sampai `sipanen-db` berstatus `healthy`.
5. Buka di browser:
   - Aplikasi SIPANEN: http://localhost:8080 (akun demo ada di bagian **Akun demo**)
   - Nagios: http://localhost:8081 (username `nagiosadmin`, password sesuai `NAGIOS_ADMIN_PASSWORD`)

### Perintah lain

| Perintah | Fungsi |
| --- | --- |
| `docker compose logs web` | Melihat log container web (ganti `web` dengan `db` atau `nagios`) |
| `docker compose stop` | Menghentikan semua container |
| `docker compose start` | Menyalakan lagi container yang dihentikan |
| `docker compose down` | Menghapus container dan network, data database tetap ada |
| `docker compose down -v` | Menghapus container beserta volume, data database ikut terhapus |

Di Git Bash Windows, perintah `docker exec` yang berisi alamat diawali `/` perlu diberi `MSYS_NO_PATHCONV=1` di depannya, misalnya `MSYS_NO_PATHCONV=1 docker exec sipanen-nagios /opt/nagios/bin/nagios -v /opt/nagios/etc/nagios.cfg`.

## Fitur yang Memakai Data Asli

| Fitur | Halaman | Tabel |
| --- | --- | --- |
| Login, profil, logout | Masuk | `pengguna` |
| Input, riwayat, koreksi, dan hapus panen | Input Panen, Riwayat Panen, Data Panen | `panen`, `riwayat_panen` |
| Daftar petani untuk penyuluh | Input Panen | `pengguna` |
| Kelola pengguna (buat akun, ubah peran, nonaktifkan, password sementara, penugasan) | Admin → Pengguna | `pengguna` |
| Peringatan dini | Peringatan | `peringatan_dini`, `prediksi_panen` |
| Prediksi panen per wilayah | Prediksi | `prediksi_panen` |
| Estimasi dan riwayat harga | Harga | `estimasi_harga`, `harga_komoditas` |
| Kondisi lahan dari sensor | Pemantauan | `sensor`, `pembacaan_sensor` |
| Ringkasan wilayah | Dashboard | `panen`, `sensor`, `prediksi_panen`, `estimasi_harga`, `peringatan_dini` |
| Titik sensor dan grafik panen bulanan | Peta | `sensor`, `panen` |
| Ganti password | Akun Saya | `pengguna` |
| Log koreksi panen | Admin → Audit | `riwayat_panen` |

Prakiraan cuaca, laporan, ulasan, log aktivitas, status layanan, dan kunci sensor masih memakai data simulasi.

## REST API v1

Alamat dasar: `http://localhost/SIPANEN-TechOne/api/v1`

Semua respons berformat JSON. Respons berhasil berbentuk `{ "data": ..., "meta": { "data_simulasi": false } }`. Respons gagal berbentuk `{ "error": "pesan", "code": "KODE" }`.

| Kode HTTP | Arti |
| --- | --- |
| 200 | Berhasil |
| 201 | Data baru berhasil dibuat |
| 400 | Isian tidak valid (`VALIDATION_ERROR`) |
| 401 | Belum login atau sesi berakhir (`UNAUTHENTICATED`) |
| 403 | Peran tidak diizinkan (`FORBIDDEN`) |
| 404 | Data atau endpoint tidak ditemukan (`NOT_FOUND`) |
| 500 | Kesalahan server (`INTERNAL_ERROR`) |

Autentikasi memakai sesi PHP (cookie `PHPSESSID`). Kecuali login, logout, dan daftar komoditas, semua endpoint wajib login.

### Autentikasi

| Method | Endpoint | Fungsi | Peran |
| --- | --- | --- | --- |
| POST | `/auth/login` | Login dengan `{ "username", "password" }` | Semua |
| POST | `/auth/logout` | Keluar dan hapus sesi | Semua |
| POST | `/auth/refresh` | Cek sesi masih berlaku | Semua yang login |
| GET | `/me` | Profil pengguna yang login | Semua yang login |

Contoh login:

```
POST /api/v1/auth/login
{ "username": "budi.petani", "password": "sipanen123" }
```

```json
{
  "data": {
    "user": {
      "id": "1",
      "username": "budi.petani@sipanen.id",
      "full_name": "Budi Santoso",
      "role": "petani",
      "region_id": "reg-sleman",
      "must_change_password": false,
      "assigned_region_ids": [],
      "phone": null
    }
  },
  "meta": { "data_simulasi": false }
}
```

### Panen

| Method | Endpoint | Fungsi | Peran |
| --- | --- | --- | --- |
| GET | `/commodities` | Daftar komoditas | Semua |
| GET | `/farmers?region_id=` | Daftar petani | Penyuluh (kabupatennya), admin |
| GET | `/production-records?page=&page_size=&commodity_id=` | Riwayat panen | Petani (miliknya), penyuluh (kabupatennya), admin dan pemda (semua) |
| GET | `/production-records/{id}` | Detail satu panen | Sama dengan riwayat |
| POST | `/production-records` | Simpan panen baru | Petani, penyuluh |
| PATCH | `/production-records/{id}` | Koreksi panen, alasan wajib | Penyuluh, admin |
| DELETE | `/production-records/{id}` | Hapus panen, alasan wajib | Penyuluh, admin |

Contoh simpan panen (login sebagai petani):

```
POST /api/v1/production-records
{ "commodity_id": "4", "harvest_date": "2026-12-20", "quantity_kg": 750 }
```

```json
{ "data": { "id": "9" }, "meta": { "data_simulasi": false } }
```

Setiap koreksi dan penghapusan dicatat di tabel `riwayat_panen` (siapa, kapan, alasan, dan data sebelum diubah) dalam satu transaksi.

### Informasi pertanian

| Method | Endpoint | Fungsi | Peran |
| --- | --- | --- | --- |
| GET | `/alerts?region_id=&status=` | Peringatan dini | Semua yang login |
| GET | `/harvest/predictions?region_id=&commodity_id=` | Prediksi panen per wilayah, komoditas, dan bulan | Semua yang login |
| GET | `/prices/estimates?region_id=` | Estimasi harga per komoditas | Semua yang login |
| GET | `/prices/series?region_id=&commodity_id=&weeks=` | Riwayat harga pasar untuk grafik | Semua yang login |
| GET | `/sensors?region_id=` | Daftar sensor dan pembacaan terakhir | Semua yang login |
| GET | `/sensors/{kode}/readings?interval=&from=&to=` | Riwayat pembacaan sensor (`raw`, `1h`, `1d`) | Semua yang login |

### Kelola pengguna

| Method | Endpoint | Fungsi | Peran |
| --- | --- | --- | --- |
| GET | `/admin/users?role=&page=&page_size=` | Daftar akun | Admin |
| POST | `/admin/users` | Buat akun baru, password disimpan sebagai hash bcrypt | Admin |

Contoh buat akun:

```
POST /api/v1/admin/users
{ "username": "joko_petani", "full_name": "Joko Susilo", "role": "petani", "region_id": "reg-bantul", "temp_password": "panen2026" }
```

Username disimpan sebagai email `joko_petani@sipanen.id`.

## Keamanan

- Password disimpan sebagai hash bcrypt (`password_hash`) dan dicek dengan `password_verify`.
- Setiap login membuat ID sesi baru (`session_regenerate_id`).
- Semua query yang menerima input memakai prepared statement (PDO).
- Hak akses dicek di backend sesuai peran, bukan hanya di tampilan.
- Kredensial database disimpan di `.env`, dan `.env` tidak masuk repository.

## API PHP Versi Awal

Endpoint di bawah ini dibuat sebelum frontend React dan masih bisa dipakai.

### GET /api/komoditas.php
Mengambil semua komoditas.

```json
{
    "status": "sukses",
    "data": [
        { "id_komoditas": 1, "nama_komoditas": "Padi Ciherang", "satuan": "kg" },
        { "id_komoditas": 2, "nama_komoditas": "Cabai Rawit Merah", "satuan": "kg" }
    ]
}
```

### GET /api/komoditas.php?id={id}
Mengambil satu komoditas berdasarkan id.
- `200` → data ditemukan
- `404` → `{ "status": "error", "pesan": "Komoditas tidak ditemukan" }`

### GET /api/panen.php
Mengambil seluruh data panen.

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
