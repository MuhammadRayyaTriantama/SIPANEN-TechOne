<?php
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/../../config/database.php';
require __DIR__ . '/../../models/panen.php';
date_default_timezone_set('Asia/Jakarta');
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

// Pasangan id kabupaten di database dengan id wilayah yang dipakai frontend
const PETA_WILAYAH = [
    1 => 'reg-sleman',
    2 => 'reg-bantul',
    3 => 'reg-kulon-progo',
    4 => 'reg-gunungkidul',
    5 => 'reg-kota-yk',
];

// Mengubah id kabupaten di database menjadi id wilayah yang dipakai frontend
function idWilayah($idKabupaten) {
    return PETA_WILAYAH[(int) $idKabupaten] ?? 'reg-lain-' . $idKabupaten;
}

// Jembatan sementara: halaman yang masih data simulasi (MSW) perlu tahu peran yang login
const AKUN_SIMULASI = [
    'petani'   => 'u-petani-sleman-1',
    'penyuluh' => 'u-penyuluh-sleman',
    'pemda'    => 'u-pemda-1',
    'admin'    => 'u-admin-1',
];

// Mengubah data pengguna dari database menjadi format yang dipakai frontend
function formatPengguna(array $u): array {
    // Admin dan pemda bekerja untuk seluruh DIY, jadi tidak terikat satu wilayah
    $seluruhDiy = in_array($u['peran'], ['admin', 'pemda'], true);
    $wilayah    = $seluruhDiy ? null : idWilayah($u['id_kabupaten']);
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

// Batas data panen yang boleh dilihat sesuai peran (kontrol akses berbasis peran)
function syaratAkses(array $u): array {
    if ($u['peran'] === 'petani') {
        return ['l.id_pengguna = ?', [$u['id_pengguna']]];      // hanya lahan miliknya
    }
    if ($u['peran'] === 'penyuluh') {
        return ['l.id_kabupaten = ?', [$u['id_kabupaten']]];    // hanya kabupaten tugasnya
    }
    return ['1 = 1', []];                                        // admin dan pemda melihat semua
}

// Memeriksa isian data panen; berhenti dengan 400 kalau ada yang salah
function cekIsianPanen(PDO $pdo, int $idKomoditas, string $tanggal, float $jumlah): void {
    $tgl = DateTime::createFromFormat('Y-m-d', $tanggal);
    if (!$tgl || $tgl->format('Y-m-d') !== $tanggal) {
        gagal('Tanggal panen tidak valid.', 'VALIDATION_ERROR', 400);
    }
    if ($tanggal > date('Y-m-d')) {
        gagal('Tanggal panen tidak boleh di masa depan.', 'VALIDATION_ERROR', 400);
    }
    if ($jumlah <= 0) {
        gagal('Jumlah hasil panen harus lebih dari 0', 'VALIDATION_ERROR', 400);
    }
    $stmt = $pdo->prepare('SELECT COUNT(*) FROM komoditas WHERE id_komoditas = ?');
    $stmt->execute([$idKomoditas]);
    if (!$stmt->fetchColumn()) {
        gagal('Komoditas tidak ditemukan.', 'VALIDATION_ERROR', 400);
    }
}

// Memeriksa alasan koreksi/hapus: wajib, 5 sampai 500 karakter
function cekAlasan(array $body): string {
    $alasan = trim((string) ($body['reason'] ?? ''));
    if (mb_strlen($alasan) < 5 || mb_strlen($alasan) > 500) {
        gagal('Alasan wajib diisi (minimal 5 karakter)', 'VALIDATION_ERROR', 400);
    }
    return $alasan;
}

// Mengambil satu baris panen yang boleh diubah/dihapus oleh penyuluh atau admin
function ambilPanenUntukDiubah(PDO $pdo, array $u, int $idPanen, string $aksi): array {
    // Hanya penyuluh dan admin yang boleh mengoreksi; petani dan pemda ditolak
    if (!in_array($u['peran'], ['penyuluh', 'admin'], true)) {
        gagal("Anda tidak dapat $aksi catatan panen.", 'FORBIDDEN', 403);
    }
    [$syarat, $params] = syaratAkses($u);
    $stmt = $pdo->prepare("SELECT p.id_panen, p.tanggal_panen, p.jumlah_kg, p.id_komoditas, p.id_lahan
                           FROM panen p JOIN lahan l ON p.id_lahan = l.id_lahan
                           WHERE p.id_panen = ? AND $syarat");
    $stmt->execute(array_merge([$idPanen], $params));
    $row = $stmt->fetch();
    if (!$row) {
        gagal('Catatan panen tidak ditemukan.', 'NOT_FOUND', 404);
    }
    return $row;
}

// Mencatat perubahan ke tabel riwayat_panen (siapa, kapan, alasan, data sebelum diubah)
function catatRiwayat(PDO $pdo, array $lama, string $aksi, string $alasan, int $idPengguna): void {
    $stmt = $pdo->prepare('INSERT INTO riwayat_panen (id_panen, aksi, alasan, data_lama, id_pengguna)
                           VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$lama['id_panen'], $aksi, $alasan, json_encode($lama), $idPengguna]);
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

    // GET /api/v1/production-records → riwayat panen sesuai hak akses, per halaman
    if ($method === 'GET' && $path === '/production-records') {
        $u = wajibLogin($pdo);

        $page     = max(1, (int) ($_GET['page'] ?? 1));
        $pageSize = min(100, max(1, (int) ($_GET['page_size'] ?? 20)));
        $offset   = ($page - 1) * $pageSize;

        // Syarat hak akses selalu dipasang, filter komoditas hanya kalau dikirim
        [$syarat, $params] = syaratAkses($u);
        $where = " WHERE $syarat";
        if (!empty($_GET['commodity_id'])) {
            $where   .= ' AND p.id_komoditas = ?';
            $params[] = (int) $_GET['commodity_id'];
        }

        // Hitung total data (untuk tombol halaman berikutnya)
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM panen p
                               JOIN lahan l ON p.id_lahan = l.id_lahan' . $where);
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

    // GET /api/v1/production-records/{id} → detail satu catatan panen (kalau boleh dilihat)
    if ($method === 'GET' && preg_match('#^/production-records/(\d+)$#', $path, $cocok)) {
        $u = wajibLogin($pdo);
        [$syarat, $params] = syaratAkses($u);

        $stmt = $pdo->prepare(SQL_PANEN . " WHERE p.id_panen = ? AND $syarat");
        $stmt->execute(array_merge([(int) $cocok[1]], $params));
        $row = $stmt->fetch();

        if (!$row) {
            gagal('Catatan panen tidak ditemukan.', 'NOT_FOUND', 404);
        }
        kirim(formatPanen($row));
    }

    // POST /api/v1/production-records → simpan data panen baru
    if ($method === 'POST' && $path === '/production-records') {
        $u = wajibLogin($pdo);
        if (!in_array($u['peran'], ['petani', 'penyuluh'], true)) {
            gagal('Anda tidak punya izin menginput data panen.', 'FORBIDDEN', 403);
        }
        $body = bacaJson();

        // 1. Periksa isian form
        $idKomoditas = (int) ($body['commodity_id'] ?? 0);
        $tanggal     = (string) ($body['harvest_date'] ?? '');
        $jumlah      = (float) ($body['quantity_kg'] ?? 0);
        cekIsianPanen($pdo, $idKomoditas, $tanggal, $jumlah);

        // 2. Tentukan petani pemilik data
        if ($u['peran'] === 'petani') {
            $idPetani = (int) $u['id_pengguna'];                 // petani: dirinya sendiri
        } else {
            $idPetani = (int) ($body['farmer_id'] ?? 0);        // penyuluh: petani yang dipilih
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM pengguna
                                   WHERE id_pengguna = ? AND peran = 'petani' AND id_kabupaten = ?");
            $stmt->execute([$idPetani, $u['id_kabupaten']]);
            if (!$stmt->fetchColumn()) {
                gagal('Petani wajib dipilih dan harus berada di kabupaten penugasan Anda.', 'VALIDATION_ERROR', 400);
            }
        }

        // 3. Tentukan lahan: pakai land_id kalau dikirim, kalau tidak pakai lahan pertama milik petani
        if (!empty($body['land_id'])) {
            $stmt = $pdo->prepare('SELECT id_lahan FROM lahan WHERE id_lahan = ? AND id_pengguna = ?');
            $stmt->execute([(int) $body['land_id'], $idPetani]);
        } else {
            $stmt = $pdo->prepare('SELECT id_lahan FROM lahan WHERE id_pengguna = ? ORDER BY id_lahan LIMIT 1');
            $stmt->execute([$idPetani]);
        }
        $idLahan = (int) $stmt->fetchColumn();
        if (!$idLahan) {
            gagal('Lahan tidak ditemukan untuk petani ini.', 'VALIDATION_ERROR', 400);
        }

        // 4. Simpan memakai fungsi yang sudah ada di models/panen.php
        tambahPanen($pdo, $tanggal, $jumlah, $idLahan, $idKomoditas);
        kirim(['id' => (string) $pdo->lastInsertId()], 201);
    }

    // PATCH /api/v1/production-records/{id} → koreksi data panen (penyuluh/admin, wajib alasan)
    if ($method === 'PATCH' && preg_match('#^/production-records/(\d+)$#', $path, $cocok)) {
        $u    = wajibLogin($pdo);
        $lama = ambilPanenUntukDiubah($pdo, $u, (int) $cocok[1], 'mengubah');
        $body = bacaJson();
        $alasan = cekAlasan($body);

        // Nilai yang tidak dikirim tetap memakai nilai lama
        $idKomoditas = (int) ($body['commodity_id'] ?? $lama['id_komoditas']);
        $tanggal     = (string) ($body['harvest_date'] ?? $lama['tanggal_panen']);
        $jumlah      = (float) ($body['quantity_kg'] ?? $lama['jumlah_kg']);
        cekIsianPanen($pdo, $idKomoditas, $tanggal, $jumlah);

        // Transaksi: catat riwayat dan ubah data harus berhasil berdua, atau batal berdua
        $pdo->beginTransaction();
        catatRiwayat($pdo, $lama, 'ubah', $alasan, (int) $u['id_pengguna']);
        $stmt = $pdo->prepare('UPDATE panen SET tanggal_panen = ?, jumlah_kg = ?, id_komoditas = ?
                               WHERE id_panen = ?');
        $stmt->execute([$tanggal, $jumlah, $idKomoditas, $lama['id_panen']]);
        $pdo->commit();

        kirim(['ok' => true]);
    }

    // DELETE /api/v1/production-records/{id} → hapus data panen (penyuluh/admin, wajib alasan)
    if ($method === 'DELETE' && preg_match('#^/production-records/(\d+)$#', $path, $cocok)) {
        $u    = wajibLogin($pdo);
        $lama = ambilPanenUntukDiubah($pdo, $u, (int) $cocok[1], 'menghapus');
        $alasan = cekAlasan(bacaJson());

        $pdo->beginTransaction();
        catatRiwayat($pdo, $lama, 'hapus', $alasan, (int) $u['id_pengguna']);
        $stmt = $pdo->prepare('DELETE FROM panen WHERE id_panen = ?');
        $stmt->execute([$lama['id_panen']]);
        $pdo->commit();

        kirim(['ok' => true]);
    }

    // GET /api/v1/farmers → daftar petani (penyuluh: kabupaten tugasnya saja, admin: semua)
    if ($method === 'GET' && $path === '/farmers') {
        $u = wajibLogin($pdo);
        if (!in_array($u['peran'], ['penyuluh', 'admin'], true)) {
            gagal('Anda tidak punya izin melihat daftar petani.', 'FORBIDDEN', 403);
        }

        $sql    = "SELECT id_pengguna, nama, id_kabupaten FROM pengguna WHERE peran = 'petani'";
        $params = [];

        // Penyuluh hanya boleh melihat petani di kabupaten tugasnya
        if ($u['peran'] === 'penyuluh') {
            $sql     .= ' AND id_kabupaten = ?';
            $params[] = $u['id_kabupaten'];
        }

        // Filter wilayah dari frontend (contoh: reg-sleman), diubah dulu ke id kabupaten
        if (!empty($_GET['region_id'])) {
            $idKab = array_search($_GET['region_id'], PETA_WILAYAH, true);
            if ($idKab === false) {
                gagal('Wilayah tidak ditemukan.', 'VALIDATION_ERROR', 400);
            }
            if ($u['peran'] === 'penyuluh' && $idKab !== (int) $u['id_kabupaten']) {
                gagal('Wilayah di luar penugasan penyuluh.', 'FORBIDDEN', 403);
            }
            $sql     .= ' AND id_kabupaten = ?';
            $params[] = $idKab;
        }

        $stmt = $pdo->prepare($sql . ' ORDER BY nama');
        $stmt->execute($params);

        $data = array_map(fn($r) => [
            'id'        => (string) $r['id_pengguna'],
            'full_name' => $r['nama'],
            'region_id' => idWilayah($r['id_kabupaten']),
        ], $stmt->fetchAll());

        kirim($data);
    }

    gagal('Endpoint tidak ditemukan.', 'NOT_FOUND', 404);

} catch (Throwable $e) {
    // Kalau error terjadi di tengah transaksi, batalkan semua perubahan
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log($e->getMessage());
    gagal('Terjadi kesalahan pada server.', 'INTERNAL_ERROR', 500);
}
