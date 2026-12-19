<?php
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/../../config/database.php';

// Mengirim data sukses dalam format yang diharapkan frontend: { data, meta }
function kirim($data, $status = 200, $meta = ['data_simulasi' => false]) {
    http_response_code($status);
    echo json_encode(['data' => $data, 'meta' => $meta], JSON_UNESCAPED_UNICODE);
    exit;
}

// Mengirim error dalam format yang diharapkan frontend: { error, code }
function gagal($pesan, $kode, $status) {
    http_response_code($status);
    echo json_encode(['error' => $pesan, 'code' => $kode], JSON_UNESCAPED_UNICODE);
    exit;
}

// 🆕 Query dasar data panen, dipakai bersama oleh daftar dan detail panen
const SQL_PANEN = 'SELECT p.id_panen, p.tanggal_panen, p.jumlah_kg,
                          l.luas_hektar, kab.id_kabupaten, kab.nama_kabupaten,
                          k.id_komoditas, k.nama_komoditas, u.nama AS nama_petani
                   FROM panen p
                   JOIN lahan l       ON p.id_lahan = l.id_lahan
                   JOIN kabupaten kab ON l.id_kabupaten = kab.id_kabupaten
                   JOIN komoditas k   ON p.id_komoditas = k.id_komoditas
                   JOIN pengguna u    ON l.id_pengguna = u.id_pengguna';

// 🆕 Mengubah satu baris panen dari database menjadi format yang dipakai frontend
function formatPanen(array $r): array {
    return [
        'id'             => (string) $r['id_panen'],
        'region_id'      => (string) $r['id_kabupaten'],
        'region_name'    => $r['nama_kabupaten'],
        'commodity_id'   => (string) $r['id_komoditas'],
        'commodity_code' => 'KOM-' . $r['id_komoditas'],
        'commodity_name' => $r['nama_komoditas'],
        'harvest_date'   => $r['tanggal_panen'],
        'area_ha'        => (float) $r['luas_hektar'],
        'quantity_kg'    => (float) $r['jumlah_kg'],
        'notes'          => null,
        'created_at'     => $r['tanggal_panen'] . 'T00:00:00+07:00',
        'data_at'        => $r['tanggal_panen'] . 'T00:00:00+07:00',
        'farmer_name'    => $r['nama_petani'],
    ];
}

// Ambil bagian alamat setelah /api/v1, misalnya "/commodities"
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$path = substr($path, strpos($path, '/api/v1') + strlen('/api/v1'));
$method = $_SERVER['REQUEST_METHOD'];

try {
    // GET /api/v1/commodities → daftar komoditas dari tabel komoditas
    if ($method === 'GET' && $path === '/commodities') {
        $rows = $pdo->query('SELECT id_komoditas, nama_komoditas, satuan
                             FROM komoditas ORDER BY nama_komoditas')->fetchAll();

        // Ubah nama kolom database (Indonesia) ke nama yang dipakai frontend (Inggris)
        $data = array_map(fn($r) => [
            'id'        => (string) $r['id_komoditas'],
            'code'      => 'KOM-' . $r['id_komoditas'],
            'name'      => $r['nama_komoditas'],
            'unit'      => $r['satuan'],
            'available' => true,
        ], $rows);

        kirim($data);
    }

    // 🆕 GET /api/v1/production-records → riwayat panen per halaman, bisa difilter komoditas
    if ($method === 'GET' && $path === '/production-records') {
        $page     = max(1, (int) ($_GET['page'] ?? 1));
        $pageSize = min(100, max(1, (int) ($_GET['page_size'] ?? 20)));
        $offset   = ($page - 1) * $pageSize;

        $where  = '';
        $params = [];
        if (!empty($_GET['commodity_id'])) {
            $where    = ' WHERE p.id_komoditas = ?';
            $params[] = (int) $_GET['commodity_id'];
        }

        // Hitung total data (untuk tombol halaman berikutnya)
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM panen p' . $where);
        $stmt->execute($params);
        $total = (int) $stmt->fetchColumn();

        // Ambil data halaman ini saja
        $stmt = $pdo->prepare(SQL_PANEN . $where .
            " ORDER BY p.tanggal_panen DESC, p.id_panen DESC LIMIT $pageSize OFFSET $offset");
        $stmt->execute($params);
        $data = array_map('formatPanen', $stmt->fetchAll());

        kirim($data, 200, [
            'data_simulasi' => false,
            'page'          => $page,
            'page_size'     => $pageSize,
            'total'         => $total,
        ]);
    }

    // 🆕 GET /api/v1/production-records/{id} → detail satu catatan panen
    if ($method === 'GET' && preg_match('#^/production-records/(\d+)$#', $path, $cocok)) {
        $stmt = $pdo->prepare(SQL_PANEN . ' WHERE p.id_panen = ?');
        $stmt->execute([(int) $cocok[1]]);
        $row = $stmt->fetch();

        if (!$row) {
            gagal('Catatan panen tidak ditemukan.', 'NOT_FOUND', 404);
        }
        kirim(formatPanen($row));
    }

    gagal('Endpoint tidak ditemukan.', 'NOT_FOUND', 404);

} catch (Throwable $e) {
    error_log($e->getMessage());
    gagal('Terjadi kesalahan pada server.', 'INTERNAL_ERROR', 500);
}