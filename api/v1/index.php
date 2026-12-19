<?php
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/../../config/database.php';
session_start();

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

// Mengubah id kabupaten di database menjadi id wilayah yang dipakai frontend
function idWilayah($idKabupaten) {
    $peta = [1 => 'reg-sleman', 2 => 'reg-bantul', 3 => 'reg-kulon-progo',
             4 => 'reg-gunungkidul', 5 => 'reg-kota-yk'];
    return $peta[(int) $idKabupaten] ?? 'reg-lain-' . $idKabupaten;
}

// Jembatan sementara: halaman yang masih data simulasi (MSW) perlu tahu peran yang login
const AKUN_SIMULASI = [
    'petani'   => 'u-petani-sleman-1',
    'penyuluh' => 'u-penyuluh-sleman',
    'admin'    => 'u-admin-1',
];

// Mengubah data pengguna dari database menjadi format yang dipakai frontend
function formatPengguna(array $u): array {
    $wilayah = idWilayah($u['id_kabupaten']);
    return [
        'id'                   => (string) $u['id_pengguna'],
        'username'             => $u['email'],
        'full_name'            => $u['nama'],
        'role'                 => $u['peran'],
        'region_id'            => $wilayah,
        'must_change_password' => false,
        'assigned_region_ids'  => $u['peran'] === 'penyuluh' ? [$wilayah] : [],
        'phone'                => null,
    ];
}

// Mengambil data pengguna yang sedang login dari sesi, atau null kalau belum login
function penggunaLogin(PDO $pdo): ?array {
    if (empty($_SESSION['id_pengguna'])) {
        return null;
    }
    $stmt = $pdo->prepare('SELECT id_pengguna, nama, email, peran, id_kabupaten
                           FROM pengguna WHERE id_pengguna = ?');
    $stmt->execute([$_SESSION['id_pengguna']]);
    return $stmt->fetch() ?: null;
}

// Menghentikan permintaan dengan 401 kalau belum login
function wajibLogin(PDO $pdo): array {
    $u = penggunaLogin($pdo);
    if (!$u) {
        gagal('Sesi berakhir, silakan masuk lagi', 'UNAUTHENTICATED', 401);
    }
    return $u;
}

// Membaca isi permintaan berformat JSON (dari fetch frontend) menjadi array PHP
function bacaJson(): array {
    $isi = json_decode(file_get_contents('php://input'), true);
    return is_array($isi) ? $isi : [];
}

// Query dasar data panen, dipakai bersama oleh daftar dan detail panen
const SQL_PANEN = 'SELECT p.id_panen, p.tanggal_panen, p.jumlah_kg,
                          l.luas_hektar, kab.id_kabupaten, kab.nama_kabupaten,
                          k.id_komoditas, k.nama_komoditas, u.nama AS nama_petani
                   FROM panen p
                   JOIN lahan l       ON p.id_lahan = l.id_lahan
                   JOIN kabupaten kab ON l.id_kabupaten = kab.id_kabupaten
                   JOIN komoditas k   ON p.id_komoditas = k.id_komoditas
                   JOIN pengguna u    ON l.id_pengguna = u.id_pengguna';

// Mengubah satu baris panen dari database menjadi format yang dipakai frontend
function formatPanen(array $r): array {
    return [
        'id'             => (string) $r['id_panen'],
        'region_id'      => idWilayah($r['id_kabupaten']),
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
    // POST /api/v1/auth/login → cek email dan password ke tabel pengguna
    if ($method === 'POST' && $path === '/auth/login') {
        $body     = bacaJson();
        $email    = strtolower(trim($body['username'] ?? ''));
        $password = $body['password'] ?? '';

        $stmt = $pdo->prepare('SELECT id_pengguna, nama, email, password_hash, peran, id_kabupaten
                               FROM pengguna WHERE email = ?');
        $stmt->execute([$email]);
        $u = $stmt->fetch();

        // Pesan dibuat sama untuk email salah maupun password salah
        if (!$u || !password_verify($password, $u['password_hash'])) {
            gagal('Username atau password salah', 'UNAUTHENTICATED', 401);
        }

        session_regenerate_id(true);
        $_SESSION['id_pengguna'] = $u['id_pengguna'];
        setcookie('sipanen_mock_uid', AKUN_SIMULASI[$u['peran']] ?? '', ['path' => '/', 'samesite' => 'Lax']);

        kirim(['user' => formatPengguna($u)]);
    }

    // GET /api/v1/me → profil pengguna yang sedang login
    if ($method === 'GET' && $path === '/me') {
        kirim(formatPengguna(wajibLogin($pdo)));
    }

    // POST /api/v1/auth/refresh → cek apakah sesi masih berlaku
    if ($method === 'POST' && $path === '/auth/refresh') {
        wajibLogin($pdo);
        kirim(['ok' => true]);
    }

    // POST /api/v1/auth/logout → hapus sesi dan cookie jembatan simulasi
    if ($method === 'POST' && $path === '/auth/logout') {
        $_SESSION = [];
        session_destroy();
        setcookie('sipanen_mock_uid', '', ['expires' => time() - 3600, 'path' => '/', 'samesite' => 'Lax']);
        kirim(['ok' => true]);
    }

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

    // GET /api/v1/production-records → riwayat panen per halaman, bisa difilter komoditas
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

    // GET /api/v1/production-records/{id} → detail satu catatan panen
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