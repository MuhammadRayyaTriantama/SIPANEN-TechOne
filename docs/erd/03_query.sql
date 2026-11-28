-- ==========================================
-- SIPANEN - DAFTAR QUERY APLIKASI (03_query.sql)
-- PABW PERTEMUAN 21
-- ==========================================

USE sipanen;

-- ------------------------------------------
-- Query 1 (Uji Jalur ERD & JOIN 5 Tabel)
-- Pertanyaan bisnis: Riwayat hasil panen apa saja yang tercatat beserta nama lahan, kabupaten, nama petani pemilik lahan, dan nama komoditasnya?
-- Halaman/Fitur: Halaman Riwayat & Laporan Panen (Dashboard Petani & Admin)
-- Jumlah baris hasil: 8 baris
-- ------------------------------------------
SELECT
    p.id_panen,
    p.tanggal_panen,
    k.nama_komoditas,
    p.jumlah_kg,
    k.satuan,
    l.nama_lahan,
    kab.nama_kabupaten,
    u.nama AS nama_petani
FROM panen p
JOIN lahan l ON p.id_lahan = l.id_lahan
JOIN komoditas k ON p.id_komoditas = k.id_komoditas
JOIN kabupaten kab ON l.id_kabupaten = kab.id_kabupaten
JOIN pengguna u ON l.id_pengguna = u.id_pengguna
ORDER BY p.tanggal_panen DESC;

-- ------------------------------------------
-- Query 2 (LEFT JOIN dengan IS NULL)
-- Pertanyaan bisnis: Komoditas apa saja yang sudah terdaftar di sistem tetapi belum pernah memiliki catatan panen sama sekali?
-- Halaman/Fitur: Halaman Monitoring Komoditas Belum Panen (Dashboard Dinas Pertanian)
-- Jumlah baris hasil: 1 baris (Melon Golden)
-- ------------------------------------------
SELECT
    k.id_komoditas,
    k.nama_komoditas,
    k.satuan
FROM komoditas k
LEFT JOIN panen p ON k.id_komoditas = p.id_komoditas
WHERE p.id_panen IS NULL;

-- ------------------------------------------
-- Query 3 (JOIN Multi-Tabel + LEFT JOIN dengan IS NULL)
-- Pertanyaan bisnis: Lahan pertanian mana saja yang belum dipasangi perangkat sensor IoT?
-- Halaman/Fitur: Halaman Manajemen Perangkat & Pemasangan Sensor IoT
-- Jumlah baris hasil: 1 baris (Lahan Hortikultura Kalasan)
-- ------------------------------------------
SELECT
    l.id_lahan,
    l.nama_lahan,
    l.luas_hektar,
    kab.nama_kabupaten,
    u.nama AS pemilik_lahan
FROM lahan l
JOIN kabupaten kab ON l.id_kabupaten = kab.id_kabupaten
JOIN pengguna u ON l.id_pengguna = u.id_pengguna
LEFT JOIN sensor s ON l.id_lahan = s.id_lahan
WHERE s.id_sensor IS NULL;

-- ------------------------------------------
-- Query 4 (JOIN 3 Tabel + GROUP BY dengan HAVING)
-- Pertanyaan bisnis: Kabupaten mana saja yang memiliki total hasil panen kumulatif lebih dari 5.000 kg?
-- Halaman/Fitur: Halaman Statistik Produktivitas Wilayah (Grafik Rekapitulasi Kabupaten)
-- Jumlah baris hasil: 3 baris (Sleman, Bantul, Kulon Progo)
-- ------------------------------------------
SELECT
    kab.nama_kabupaten,
    COUNT(p.id_panen) AS frekuensi_panen,
    SUM(p.jumlah_kg) AS total_panen_kg,
    ROUND(AVG(p.jumlah_kg), 2) AS rata_rata_panen_kg
FROM kabupaten kab
JOIN lahan l ON kab.id_kabupaten = l.id_kabupaten
JOIN panen p ON l.id_lahan = p.id_lahan
GROUP BY kab.id_kabupaten, kab.nama_kabupaten
HAVING SUM(p.jumlah_kg) > 5000
ORDER BY total_panen_kg DESC;

-- ------------------------------------------
-- Query 5 (JOIN + Subquery Skalar di WHERE)
-- Pertanyaan bisnis: Transaksi panen mana saja yang jumlah hasilnya melampaui rata-rata seluruh catatan panen?
-- Halaman/Fitur: Fitur Analisis Panen Unggulan (Dashboard Analitik)
-- Jumlah baris hasil: 3 baris (rata-rata keseluruhan = 6.162,50 kg)
-- ------------------------------------------
SELECT
    p.id_panen,
    p.tanggal_panen,
    k.nama_komoditas,
    l.nama_lahan,
    p.jumlah_kg
FROM panen p
JOIN komoditas k ON p.id_komoditas = k.id_komoditas
JOIN lahan l ON p.id_lahan = l.id_lahan
WHERE p.jumlah_kg > (
    SELECT AVG(jumlah_kg)
    FROM panen
)
ORDER BY p.jumlah_kg DESC;

-- ------------------------------------------
-- Query 6 (Uji Jalur Peringatan Dini: JOIN 6 Tabel + Subquery IN)
-- Pertanyaan bisnis: Peringatan dini apa saja yang muncul pada lahan dengan prediksi panen berisiko 'Tinggi', beserta lokasi lahan, komoditas, dan nama petaninya?
-- Halaman/Fitur: Halaman Notifikasi & Peringatan Dini (Early Warning System)
-- Jumlah baris hasil: 3 baris
-- ------------------------------------------
SELECT
    pd.waktu_peringatan,
    u.nama AS nama_petani,
    l.nama_lahan,
    kab.nama_kabupaten,
    k.nama_komoditas,
    pp.tanggal_prediksi,
    pp.tingkat_risiko,
    pd.pesan
FROM peringatan_dini pd
JOIN prediksi_panen pp ON pd.id_prediksi = pp.id_prediksi
JOIN lahan l ON pp.id_lahan = l.id_lahan
JOIN kabupaten kab ON l.id_kabupaten = kab.id_kabupaten
JOIN pengguna u ON l.id_pengguna = u.id_pengguna
JOIN komoditas k ON pp.id_komoditas = k.id_komoditas
WHERE pp.id_prediksi IN (
    SELECT id_prediksi
    FROM prediksi_panen
    WHERE tingkat_risiko = 'Tinggi'
)
ORDER BY pd.waktu_peringatan DESC;

-- ------------------------------------------
-- Query 7 (JOIN 4 Tabel + Agregasi GROUP BY)
-- Pertanyaan bisnis: Bagaimana rata-rata kelembapan tanah, pH tanah, dan suhu udara pada setiap sensor yang aktif merekam data?
-- Halaman/Fitur: Halaman Monitoring Real-time Sensor IoT
-- Jumlah baris hasil: 5 baris
-- ------------------------------------------
SELECT
    s.kode_sensor,
    l.nama_lahan,
    kab.nama_kabupaten,
    COUNT(ps.id_pembacaan) AS jumlah_rekaman,
    ROUND(AVG(ps.kelembapan_tanah), 2) AS avg_kelembapan_tanah,
    ROUND(AVG(ps.ph_tanah), 2) AS avg_ph_tanah,
    ROUND(AVG(ps.suhu), 2) AS avg_suhu_c
FROM sensor s
JOIN lahan l ON s.id_lahan = l.id_lahan
JOIN kabupaten kab ON l.id_kabupaten = kab.id_kabupaten
JOIN pembacaan_sensor ps ON s.id_sensor = ps.id_sensor
GROUP BY s.id_sensor, s.kode_sensor, l.nama_lahan, kab.nama_kabupaten
ORDER BY s.kode_sensor ASC;