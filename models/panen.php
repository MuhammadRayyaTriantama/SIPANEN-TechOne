<?php
// Menyimpan satu data panen baru
function tambahPanen(PDO $pdo, string $tanggal, float $jumlahKg, int $idLahan, int $idKomoditas): bool {
    $stmt = $pdo->prepare('INSERT INTO panen (tanggal_panen, jumlah_kg, id_lahan, id_komoditas)
                           VALUES (?, ?, ?, ?)');
    return $stmt->execute([$tanggal, $jumlahKg, $idLahan, $idKomoditas]);
}

// Mengambil riwayat panen lengkap dengan nama lahan dan komoditas
function daftarPanen(PDO $pdo): array {
    return $pdo->query('SELECT p.id_panen, p.tanggal_panen, p.jumlah_kg,
                               l.nama_lahan, k.nama_komoditas
                        FROM panen p
                        JOIN lahan l ON p.id_lahan = l.id_lahan
                        JOIN komoditas k ON p.id_komoditas = k.id_komoditas
                        ORDER BY p.tanggal_panen DESC')->fetchAll();
}