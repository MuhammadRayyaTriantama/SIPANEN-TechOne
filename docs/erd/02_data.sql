-- ==========================================
-- SIPANEN - DATA CONTOH (02_data.sql)
-- PABW PERTEMUAN 21
-- ==========================================

USE sipanen;

-- 1. DATA KABUPATEN (6 baris; id 6 sengaja tanpa lahan & harga)
INSERT INTO kabupaten (id_kabupaten, nama_kabupaten) VALUES
(1, 'Sleman'),
(2, 'Bantul'),
(3, 'Kulon Progo'),
(4, 'Gunungkidul'),
(5, 'Kota Yogyakarta'),
(6, 'Magelang');

-- 2. DATA KOMODITAS (6 baris; id 6 sengaja belum pernah dipanen)
INSERT INTO komoditas (id_komoditas, nama_komoditas, satuan) VALUES
(1, 'Padi Ciherang', 'kg'),
(2, 'Cabai Rawit Merah', 'kg'),
(3, 'Bawang Merah', 'kg'),
(4, 'Jagung Hibrida', 'kg'),
(5, 'Kedelai Edamame', 'kg'),
(6, 'Melon Golden', 'kg');

-- 3. DATA PENGGUNA (7 baris; id 5, 6 & 7 bukan pemilik lahan)
INSERT INTO pengguna (id_pengguna, nama, email, password_hash, peran, id_kabupaten) VALUES
(1, 'Budi Santoso', 'budi.petani@sipanen.id', '$2y$10$yvBf1zjyeQ3knU1w12Smaux2OEeKAurQnKPDxxbKfGDWfs82FpCPm', 'petani', 1),
(2, 'Siti Aminah', 'siti.petani@sipanen.id', '$2y$10$yvBf1zjyeQ3knU1w12Smaux2OEeKAurQnKPDxxbKfGDWfs82FpCPm', 'petani', 2),
(3, 'Ahmad Fauzi', 'ahmad.petani@sipanen.id', '$2y$10$yvBf1zjyeQ3knU1w12Smaux2OEeKAurQnKPDxxbKfGDWfs82FpCPm', 'petani', 3),
(4, 'Rina Kusuma', 'rina.petani@sipanen.id', '$2y$10$yvBf1zjyeQ3knU1w12Smaux2OEeKAurQnKPDxxbKfGDWfs82FpCPm', 'petani', 4),
(5, 'Hendra Wijaya', 'hendra.penyuluh@sipanen.id', '$2y$10$yvBf1zjyeQ3knU1w12Smaux2OEeKAurQnKPDxxbKfGDWfs82FpCPm', 'penyuluh', 1),
(6, 'Dewi Kartika', 'dewi.admin@sipanen.id', '$2y$10$yvBf1zjyeQ3knU1w12Smaux2OEeKAurQnKPDxxbKfGDWfs82FpCPm', 'admin', 5),
(7, 'Agus Prasetyo', 'agus.pemda@sipanen.id', '$2y$10$yvBf1zjyeQ3knU1w12Smaux2OEeKAurQnKPDxxbKfGDWfs82FpCPm', 'pemda', 5);

-- 4. DATA LAHAN (6 baris; id 6 sengaja belum memiliki sensor)
INSERT INTO lahan (id_lahan, nama_lahan, luas_hektar, latitude, longitude, id_kabupaten, id_pengguna) VALUES
(1, 'Sawah Pakem Sejahtera', 2.50, -7.6667000, 110.4167000, 1, 1),
(2, 'Kebun Cabai Imogiri', 1.20, -7.9167000, 110.3833000, 2, 2),
(3, 'Lahan Bawang Sanden', 1.80, -7.9833000, 110.2667000, 2, 2),
(4, 'Ladang Jagung Wates', 3.00, -7.8583000, 110.1583000, 3, 3),
(5, 'Kebun Kedelai Wonosari', 2.10, -7.9667000, 110.6000000, 4, 4),
(6, 'Lahan Hortikultura Kalasan', 0.85, -7.7667000, 110.4667000, 1, 1);

-- 5. DATA HARGA KOMODITAS (8 baris)
INSERT INTO harga_komoditas (id_harga, tanggal, harga_per_kg, id_komoditas, id_kabupaten) VALUES
(1, '2026-11-01', 7200.00, 1, 1),
(2, '2026-11-01', 45000.00, 2, 2),
(3, '2026-11-01', 32000.00, 3, 2),
(4, '2026-11-01', 5800.00, 4, 3),
(5, '2026-11-01', 11500.00, 5, 4),
(6, '2026-11-15', 7500.00, 1, 1),
(7, '2026-11-15', 52000.00, 2, 2),
(8, '2026-11-15', 30000.00, 3, 2);

-- 6. DATA ESTIMASI HARGA (6 baris)
INSERT INTO estimasi_harga (id_estimasi, tanggal_estimasi, harga_estimasi, arah_perubahan, id_komoditas, id_kabupaten) VALUES
(1, '2026-12-01', 7800.00, 'Naik', 1, 1),
(2, '2026-12-01', 56000.00, 'Naik', 2, 2),
(3, '2026-12-01', 28500.00, 'Turun', 3, 2),
(4, '2026-12-01', 6000.00, 'Stabil', 4, 3),
(5, '2026-12-01', 12000.00, 'Naik', 5, 4),
(6, '2026-12-01', 18000.00, 'Stabil', 6, 1);

-- 7. DATA SENSOR (6 baris; id 6 berstatus Nonaktif dan tanpa pembacaan_sensor)
INSERT INTO sensor (id_sensor, kode_sensor, tanggal_pasang, status, id_lahan) VALUES
(1, 'SNS-SLM-001', '2026-08-01', 'Aktif', 1),
(2, 'SNS-BTL-001', '2026-08-05', 'Aktif', 2),
(3, 'SNS-BTL-002', '2026-08-10', 'Aktif', 3),
(4, 'SNS-KLP-001', '2026-08-15', 'Aktif', 4),
(5, 'SNS-GNK-001', '2026-08-20', 'Maintenance', 5),
(6, 'SNS-SLM-002', '2026-09-01', 'Nonaktif', 1);

-- 8. DATA PANEN (8 baris)
INSERT INTO panen (id_panen, tanggal_panen, jumlah_kg, id_lahan, id_komoditas) VALUES
(1, '2026-09-15', 12500.00, 1, 1),
(2, '2026-09-20', 1800.00, 2, 2),
(3, '2026-10-05', 3200.00, 3, 3),
(4, '2026-10-12', 9500.00, 4, 4),
(5, '2026-10-18', 4100.00, 5, 5),
(6, '2026-11-10', 13200.00, 1, 1),
(7, '2026-11-12', 2100.00, 2, 2),
(8, '2026-11-20', 2900.00, 3, 3);

UPDATE panen SET dibuat_pada = tanggal_panen;

-- 9. DATA PEMBACAAN SENSOR (10 baris)
INSERT INTO pembacaan_sensor (id_pembacaan, waktu_baca, kelembapan_tanah, ph_tanah, suhu, kelembapan_udara, cuaca, id_sensor) VALUES
(1, '2026-11-25 07:00:00', 68.50, 6.40, 26.50, 82.00, 'Cerah Berawan', 1),
(2, '2026-11-25 13:00:00', 62.00, 6.35, 31.20, 65.00, 'Cerah', 1),
(3, '2026-11-25 07:00:00', 55.00, 6.10, 27.00, 78.00, 'Berawan', 2),
(4, '2026-11-25 13:00:00', 48.50, 6.05, 32.50, 60.00, 'Cerah', 2),
(5, '2026-11-25 07:00:00', 58.00, 6.20, 27.20, 79.00, 'Berawan', 3),
(6, '2026-11-25 13:00:00', 51.00, 6.15, 32.00, 62.00, 'Hujan Ringan', 3),
(7, '2026-11-25 07:00:00', 60.00, 6.50, 26.80, 80.00, 'Cerah Berawan', 4),
(8, '2026-11-25 13:00:00', 54.00, 6.45, 31.80, 64.00, 'Cerah', 4),
(9, '2026-11-25 07:00:00', 42.00, 5.80, 28.00, 72.00, 'Cerah', 5),
(10, '2026-11-26 07:00:00', 70.00, 6.42, 25.90, 85.00, 'Hujan', 1);

-- 10. DATA PREDIKSI PANEN (6 baris; id 4 & 6 sengaja tanpa peringatan_dini)
INSERT INTO prediksi_panen (id_prediksi, tanggal_prediksi, estimasi_hasil_kg, tingkat_risiko, id_lahan, id_komoditas) VALUES
(1, '2026-12-15', 13500.00, 'Rendah', 1, 1),
(2, '2026-12-18', 1650.00, 'Tinggi', 2, 2),
(3, '2026-12-20', 3000.00, 'Sedang', 3, 3),
(4, '2026-12-22', 9800.00, 'Rendah', 4, 4),
(5, '2026-12-25', 3400.00, 'Tinggi', 5, 5),
(6, '2026-12-28', 4200.00, 'Sedang', 6, 6);

-- 11. DATA PERINGATAN DINI (5 baris)
INSERT INTO peringatan_dini (id_peringatan, waktu_peringatan, pesan, id_prediksi) VALUES
(1, '2026-11-26 08:00:00', 'Kelembapan tanah turun di bawah 50%, segera lakukan irigasi pada kebun cabai.', 2),
(2, '2026-11-26 09:15:00', 'Potensi serangan hama patek meningkat akibat perubahan suhu ekstrem.', 2),
(3, '2026-11-26 10:00:00', 'pH tanah agak asam (5.8), disarankan pemberian kapur dolomit.', 5),
(4, '2026-11-27 07:30:00', 'Curah hujan tinggi diprediksi minggu depan, periksa saluran drainase sawah.', 1),
(5, '2026-11-27 11:00:00', 'Waspada fluktuasi kelembapan udara pada fase pertumbuhan umbi bawang.', 3);