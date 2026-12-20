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

// Kode wilayah yang dipakai frontend untuk setiap id kabupaten
const KODE_WILAYAH = [
    1 => 'SLEMAN',
    2 => 'BANTUL',
    3 => 'KULON_PROGO',
    4 => 'GUNUNGKIDUL',
    5 => 'KOTA_YK',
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

// Menghentikan permintaan dengan 403 kalau peran pengguna tidak termasuk yang diizinkan
function wajibPeran(array $u, array $peranBoleh): void {
    if (!in_array($u['peran'], $peranBoleh, true)) {
        gagal('Anda tidak punya izin untuk tindakan ini.', 'FORBIDDEN', 403);
    }
}

// Batas nilai sensor, sama dengan ambang di frontend: [aman_min, aman_max, perhatian_min, perhatian_max]
const AMBANG_SENSOR = [
    'soil_moisture' => [30, 70, 20, 85],
    'soil_ph'       => [5.5, 7.5, 5.0, 8.0],
    'temperature'   => [20, 32, 18, 36],
    'air_humidity'  => [50, 90, 40, 95],
];

// Menilai satu angka sensor: aman, perhatian, atau risiko_tinggi
function statusNilai(string $variabel, float $nilai): string {
    [$amanMin, $amanMax, $perhatianMin, $perhatianMax] = AMBANG_SENSOR[$variabel];
    if ($nilai >= $amanMin && $nilai <= $amanMax) {
        return 'aman';
    }
    if ($nilai >= $perhatianMin && $nilai <= $perhatianMax) {
        return 'perhatian';
    }
    return 'risiko_tinggi';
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

        // Username tanpa @ (contoh: budi.petani) dianggap email @sipanen.id
        if ($email !== '' && !str_contains($email, '@')) {
            $email .= '@sipanen.id';
        }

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

    // GET /api/v1/admin/users → daftar akun untuk halaman Kelola Pengguna (khusus admin)
    if ($method === 'GET' && $path === '/admin/users') {
        $u = wajibLogin($pdo);
        wajibPeran($u, ['admin']);

        $page     = max(1, (int) ($_GET['page'] ?? 1));
        $pageSize = min(100, max(1, (int) ($_GET['page_size'] ?? 20)));
        $offset   = ($page - 1) * $pageSize;

        $where  = '';
        $params = [];
        if (!empty($_GET['role'])) {
            $where    = ' WHERE u.peran = ?';
            $params[] = (string) $_GET['role'];
        }
        // Database belum punya kolom status aktif, jadi semua akun dianggap aktif
        if (($_GET['is_active'] ?? '') === 'false') {
            kirim([], 200, ['data_simulasi' => false, 'page' => $page, 'page_size' => $pageSize, 'total' => 0]);
        }

        $stmt = $pdo->prepare('SELECT COUNT(*) FROM pengguna u' . $where);
        $stmt->execute($params);
        $total = (int) $stmt->fetchColumn();

        $stmt = $pdo->prepare('SELECT u.id_pengguna, u.nama, u.email, u.peran, u.id_kabupaten, k.nama_kabupaten
                               FROM pengguna u
                               JOIN kabupaten k ON u.id_kabupaten = k.id_kabupaten' . $where .
                              " ORDER BY u.id_pengguna LIMIT $pageSize OFFSET $offset");
        $stmt->execute($params);

        $data = array_map(function ($r) {
            $seluruhDiy = in_array($r['peran'], ['admin', 'pemda'], true);
            $wilayah    = $seluruhDiy ? null : idWilayah($r['id_kabupaten']);
            return [
                'id'                  => (string) $r['id_pengguna'],
                'username'            => $r['email'],
                'full_name'           => $r['nama'],
                'role'                => $r['peran'],
                'region_id'           => $wilayah,
                'region_name'         => $seluruhDiy ? null : $r['nama_kabupaten'],
                'is_active'           => true,
                'assigned_region_ids' => $r['peran'] === 'penyuluh' ? [$wilayah] : [],
                'last_login_at'       => null,
                'created_at'          => null,
            ];
        }, $stmt->fetchAll());

        kirim($data, 200, ['data_simulasi' => false, 'page' => $page, 'page_size' => $pageSize, 'total' => $total]);
    }

    // POST /api/v1/admin/users → admin membuat akun baru (FR-09), password disimpan sebagai hash
    if ($method === 'POST' && $path === '/admin/users') {
        $u = wajibLogin($pdo);
        wajibPeran($u, ['admin']);
        $body = bacaJson();

        $username = strtolower(trim((string) ($body['username'] ?? '')));
        $nama     = trim((string) ($body['full_name'] ?? ''));
        $peran    = (string) ($body['role'] ?? '');
        $password = (string) ($body['temp_password'] ?? '');

        // 1. Periksa isian
        if (!preg_match('/^[a-z0-9_.]{4,32}$/', $username)) {
            gagal('Username harus 4–32 karakter (huruf kecil, angka, atau garis bawah).', 'VALIDATION_ERROR', 400);
        }
        if (mb_strlen($nama) < 2 || mb_strlen($nama) > 100) {
            gagal('Nama lengkap wajib diisi.', 'VALIDATION_ERROR', 400);
        }
        if (!in_array($peran, ['petani', 'penyuluh', 'pemda', 'admin'], true)) {
            gagal('Peran tidak dikenal.', 'VALIDATION_ERROR', 400);
        }
        if (strlen($password) < 8 || !preg_match('/[A-Za-z]/', $password) || !preg_match('/\d/', $password)) {
            gagal('Password minimal 8 karakter dan harus memuat huruf dan angka', 'VALIDATION_ERROR', 400);
        }

        // 2. Tentukan kabupaten: dari pilihan wilayah, atau Kota Yogyakarta (kantor DIY) kalau kosong
        $idKab = 5;
        if (!empty($body['region_id'])) {
            $idKab = array_search($body['region_id'], PETA_WILAYAH, true);
            if ($idKab === false) {
                gagal('Wilayah tidak ditemukan.', 'VALIDATION_ERROR', 400);
            }
        } elseif ($peran === 'petani') {
            gagal('Wilayah asal wajib dipilih untuk peran Petani.', 'VALIDATION_ERROR', 400);
        }

        // 3. Username menjadi email @sipanen.id dan harus belum dipakai
        $email = $username . '@sipanen.id';
        $stmt  = $pdo->prepare('SELECT COUNT(*) FROM pengguna WHERE email = ?');
        $stmt->execute([$email]);
        if ($stmt->fetchColumn()) {
            gagal('Username sudah digunakan.', 'VALIDATION_ERROR', 400);
        }

        // 4. Simpan, password di-hash dulu (tidak pernah disimpan apa adanya)
        $stmt = $pdo->prepare('INSERT INTO pengguna (nama, email, password_hash, peran, id_kabupaten)
                               VALUES (?, ?, ?, ?, ?)');
        $stmt->execute([$nama, $email, password_hash($password, PASSWORD_DEFAULT), $peran, $idKab]);

        kirim(['id' => (string) $pdo->lastInsertId()], 201);
    }

    // GET /api/v1/alerts → peringatan dini dari tabel peringatan_dini (semua pengguna yang login)
    if ($method === 'GET' && $path === '/alerts') {
        wajibLogin($pdo);

        $page     = max(1, (int) ($_GET['page'] ?? 1));
        $pageSize = min(100, max(1, (int) ($_GET['page_size'] ?? 20)));
        $offset   = ($page - 1) * $pageSize;
        $meta     = ['data_simulasi' => false, 'page' => $page, 'page_size' => $pageSize];

        // Database belum mencatat kapan peringatan selesai, jadi semua peringatan berstatus aktif
        if (($_GET['status'] ?? '') === 'selesai') {
            kirim([], 200, $meta + ['total' => 0]);
        }

        $where  = '';
        $params = [];
        if (!empty($_GET['region_id'])) {
            $idKab = array_search($_GET['region_id'], PETA_WILAYAH, true);
            if ($idKab === false) {
                kirim([], 200, $meta + ['total' => 0]);   // wilayah tanpa data di database
            }
            $where    = ' WHERE l.id_kabupaten = ?';
            $params[] = $idKab;
        }

        $dari = ' FROM peringatan_dini pd
                  JOIN prediksi_panen pp ON pd.id_prediksi = pp.id_prediksi
                  JOIN lahan l           ON pp.id_lahan = l.id_lahan
                  JOIN kabupaten kab     ON l.id_kabupaten = kab.id_kabupaten
                  JOIN komoditas k       ON pp.id_komoditas = k.id_komoditas';

        $stmt = $pdo->prepare('SELECT COUNT(*)' . $dari . $where);
        $stmt->execute($params);
        $total = (int) $stmt->fetchColumn();

        $stmt = $pdo->prepare('SELECT pd.id_peringatan, pd.waktu_peringatan, pd.pesan,
                                      pp.tingkat_risiko, pp.estimasi_hasil_kg,
                                      kab.id_kabupaten, kab.nama_kabupaten,
                                      k.id_komoditas, k.nama_komoditas' . $dari . $where .
                              " ORDER BY pd.waktu_peringatan DESC LIMIT $pageSize OFFSET $offset");
        $stmt->execute($params);

        $data = array_map(function ($r) {
            $waktu = date('c', strtotime($r['waktu_peringatan']));   // format ISO, contoh 2026-11-26T08:00:00+07:00
            return [
                'id'             => (string) $r['id_peringatan'],
                'type'           => 'prediksi_panen',
                'severity'       => $r['tingkat_risiko'] === 'Tinggi' ? 'risiko_tinggi' : 'perhatian',
                'region_id'      => idWilayah($r['id_kabupaten']),
                'region_code'    => KODE_WILAYAH[(int) $r['id_kabupaten']] ?? null,
                'region_name'    => $r['nama_kabupaten'],
                'sensor_code'    => null,
                'commodity_id'   => (string) $r['id_komoditas'],
                'commodity_name' => $r['nama_komoditas'],
                'variable'       => null,
                'value'          => (float) $r['estimasi_hasil_kg'],
                'message'        => $r['pesan'],
                'opened_at'      => $waktu,
                'resolved_at'    => null,
                'data_at'        => $waktu,
            ];
        }, $stmt->fetchAll());

        kirim($data, 200, $meta + ['total' => $total]);
    }

    // GET /api/v1/harvest/predictions → prediksi panen per wilayah, komoditas, dan bulan
    if ($method === 'GET' && $path === '/harvest/predictions') {
        wajibLogin($pdo);

        $syarat = [];
        $params = [];
        if (!empty($_GET['region_id'])) {
            $idKab = array_search($_GET['region_id'], PETA_WILAYAH, true);
            if ($idKab === false) {
                kirim([]);                                // wilayah tanpa data di database
            }
            $syarat[] = 'l.id_kabupaten = ?';
            $params[] = $idKab;
        }
        if (!empty($_GET['commodity_id'])) {
            $syarat[] = 'pp.id_komoditas = ?';
            $params[] = (int) $_GET['commodity_id'];
        }
        $where = $syarat ? ' WHERE ' . implode(' AND ', $syarat) : '';

        // Prediksi per lahan dijumlahkan menjadi prediksi per wilayah;
        // tingkat risiko diambil yang paling tinggi (Tinggi = 3, Sedang = 2, Rendah = 1)
        $stmt = $pdo->prepare("SELECT kab.id_kabupaten, kab.nama_kabupaten,
                                      k.id_komoditas, k.nama_komoditas,
                                      DATE_FORMAT(pp.tanggal_prediksi, '%Y-%m-01') AS bulan,
                                      SUM(pp.estimasi_hasil_kg) AS total_kg,
                                      MAX(CASE pp.tingkat_risiko WHEN 'Tinggi' THEN 3
                                                                 WHEN 'Sedang' THEN 2 ELSE 1 END) AS risiko
                               FROM prediksi_panen pp
                               JOIN lahan l       ON pp.id_lahan = l.id_lahan
                               JOIN kabupaten kab ON l.id_kabupaten = kab.id_kabupaten
                               JOIN komoditas k   ON pp.id_komoditas = k.id_komoditas" . $where . "
                               GROUP BY kab.id_kabupaten, kab.nama_kabupaten, k.id_komoditas, k.nama_komoditas, bulan
                               ORDER BY k.nama_komoditas, bulan");
        $stmt->execute($params);

        $namaRisiko = [3 => 'Tinggi', 2 => 'Sedang', 1 => 'Rendah'];
        $data = array_map(fn($r) => [
            'id'             => 'pred-' . $r['id_kabupaten'] . '-' . $r['id_komoditas'] . '-' . substr($r['bulan'], 0, 7),
            'region_id'      => idWilayah($r['id_kabupaten']),
            'region_name'    => $r['nama_kabupaten'],
            'commodity_id'   => (string) $r['id_komoditas'],
            'commodity_code' => 'KOM-' . $r['id_komoditas'],
            'commodity_name' => $r['nama_komoditas'],
            'target_month'   => $r['bulan'],
            'predicted_kg'   => (float) $r['total_kg'],
            'range_low_kg'   => null,
            'range_high_kg'  => null,
            'method'         => 'data_prediksi_sipanen',
            'review_status'  => 'normal',
            'display_note'   => 'Tingkat risiko gagal panen: ' . $namaRisiko[(int) $r['risiko']],
            'last_good_at'   => null,
            'data_at'        => date('c'),
        ], $stmt->fetchAll());

        kirim($data);
    }

    // GET /api/v1/prices/estimates → estimasi harga terbaru per komoditas di satu wilayah
    if ($method === 'GET' && $path === '/prices/estimates') {
        wajibLogin($pdo);

        $idKab = array_search($_GET['region_id'] ?? '', PETA_WILAYAH, true);
        if ($idKab === false) {
            kirim([]);                                    // wilayah tanpa data di database
        }

        // Subquery: ambil estimasi paling baru per komoditas, lalu harga pasar terakhirnya
        $stmt = $pdo->prepare('SELECT e.id_estimasi, e.tanggal_estimasi, e.harga_estimasi, e.arah_perubahan,
                                      k.id_komoditas, k.nama_komoditas, kab.id_kabupaten, kab.nama_kabupaten,
                                      (SELECT h.harga_per_kg FROM harga_komoditas h
                                       WHERE h.id_komoditas = e.id_komoditas AND h.id_kabupaten = e.id_kabupaten
                                       ORDER BY h.tanggal DESC LIMIT 1) AS harga_terakhir,
                                      (SELECT MAX(h.tanggal) FROM harga_komoditas h
                                       WHERE h.id_komoditas = e.id_komoditas AND h.id_kabupaten = e.id_kabupaten) AS tanggal_harga
                               FROM estimasi_harga e
                               JOIN komoditas k   ON e.id_komoditas = k.id_komoditas
                               JOIN kabupaten kab ON e.id_kabupaten = kab.id_kabupaten
                               WHERE e.id_kabupaten = ?
                                 AND e.tanggal_estimasi = (SELECT MAX(e2.tanggal_estimasi) FROM estimasi_harga e2
                                                           WHERE e2.id_komoditas = e.id_komoditas
                                                             AND e2.id_kabupaten = e.id_kabupaten)
                               ORDER BY k.nama_komoditas');
        $stmt->execute([$idKab]);

        $data = array_map(function ($r) {
            $sekarang = $r['harga_terakhir'] !== null ? (float) $r['harga_terakhir'] : null;
            $estimasi = (float) $r['harga_estimasi'];

            // Persentase perubahan dan jarak minggu hanya bisa dihitung kalau ada harga pasar
            $persen = $sekarang ? round(($estimasi - $sekarang) / $sekarang * 100, 1) : null;
            $minggu = $r['tanggal_harga']
                ? max(1, (int) round((strtotime($r['tanggal_estimasi']) - strtotime($r['tanggal_harga'])) / 604800))
                : 4;

            return [
                'id'              => (string) $r['id_estimasi'],
                'region_id'       => idWilayah($r['id_kabupaten']),
                'region_name'     => $r['nama_kabupaten'],
                'commodity_id'    => (string) $r['id_komoditas'],
                'commodity_code'  => 'KOM-' . $r['id_komoditas'],
                'commodity_name'  => $r['nama_komoditas'],
                'horizon_weeks'   => $minggu,
                'current_price'   => $sekarang,
                'estimated_price' => $estimasi,
                'change_pct'      => $persen,
                'direction'       => strtolower($r['arah_perubahan']),   // Naik → naik
                'range_low'       => null,
                'range_high'      => null,
                'method'          => 'data_estimasi_sipanen',
                'review_status'   => 'normal',
                'display_note'    => $sekarang ? null : 'Belum ada data harga pasar untuk komoditas ini.',
                'last_good_at'    => null,
                'data_at'         => date('c'),
            ];
        }, $stmt->fetchAll());

        kirim($data);
    }

    // GET /api/v1/prices/series → riwayat harga pasar satu komoditas di satu wilayah (untuk grafik)
    if ($method === 'GET' && $path === '/prices/series') {
        wajibLogin($pdo);

        $idKab = array_search($_GET['region_id'] ?? '', PETA_WILAYAH, true);
        if ($idKab === false) {
            kirim([]);
        }
        $minggu = min(104, max(1, (int) ($_GET['weeks'] ?? 52)));
        $mulai  = date('Y-m-d', strtotime("-$minggu weeks"));

        $stmt = $pdo->prepare('SELECT tanggal, harga_per_kg FROM harga_komoditas
                               WHERE id_kabupaten = ? AND id_komoditas = ? AND tanggal >= ?
                               ORDER BY tanggal');
        $stmt->execute([$idKab, (int) ($_GET['commodity_id'] ?? 0), $mulai]);

        $data = array_map(fn($r) => [
            'week_start'   => $r['tanggal'],
            'price_per_kg' => (float) $r['harga_per_kg'],
            'data_at'      => $r['tanggal'] . 'T00:00:00+07:00',
        ], $stmt->fetchAll());

        kirim($data);
    }

    // GET /api/v1/sensors → daftar titik sensor beserta pembacaan terakhirnya
    if ($method === 'GET' && $path === '/sensors') {
        wajibLogin($pdo);

        $where  = '';
        $params = [];
        if (!empty($_GET['region_id'])) {
            $idKab = array_search($_GET['region_id'], PETA_WILAYAH, true);
            if ($idKab === false) {
                kirim([]);
            }
            $where    = ' WHERE l.id_kabupaten = ?';
            $params[] = $idKab;
        }

        // Subquery mengambil pembacaan paling baru milik setiap sensor
        $stmt = $pdo->prepare('SELECT s.id_sensor, s.kode_sensor, s.status, l.nama_lahan, l.latitude, l.longitude,
                                      kab.id_kabupaten, kab.nama_kabupaten,
                                      b.waktu_baca, b.kelembapan_tanah, b.ph_tanah, b.suhu, b.kelembapan_udara
                               FROM sensor s
                               JOIN lahan l       ON s.id_lahan = l.id_lahan
                               JOIN kabupaten kab ON l.id_kabupaten = kab.id_kabupaten
                               LEFT JOIN pembacaan_sensor b
                                      ON b.id_pembacaan = (SELECT b2.id_pembacaan FROM pembacaan_sensor b2
                                                           WHERE b2.id_sensor = s.id_sensor
                                                           ORDER BY b2.waktu_baca DESC, b2.id_pembacaan DESC LIMIT 1)'
                               . $where . ' ORDER BY kab.nama_kabupaten, s.kode_sensor');
        $stmt->execute($params);

        $data = array_map(function ($r) {
            $latest = null;
            $titik  = 'offline';
            $waktu  = null;

            // Sensor dianggap aktif kalau statusnya Aktif dan sudah punya pembacaan
            if ($r['status'] === 'Aktif' && $r['waktu_baca'] !== null) {
                $nilai = [
                    'soil_moisture' => (float) $r['kelembapan_tanah'],
                    'soil_ph'       => (float) $r['ph_tanah'],
                    'temperature'   => (float) $r['suhu'],
                    'air_humidity'  => (float) $r['kelembapan_udara'],
                ];
                $statusPerVariabel = [];
                foreach ($nilai as $variabel => $angka) {
                    $statusPerVariabel[$variabel] = statusNilai($variabel, $angka);
                }
                $latest = $nilai + ['variable_status' => $statusPerVariabel];

                // Status titik = status variabel yang paling buruk
                $titik = in_array('risiko_tinggi', $statusPerVariabel, true) ? 'risiko_tinggi'
                       : (in_array('perhatian', $statusPerVariabel, true) ? 'perhatian' : 'aman');
                $waktu = date('c', strtotime($r['waktu_baca']));
            }

            return [
                'id'                        => (string) $r['id_sensor'],
                'code'                      => $r['kode_sensor'],
                'label'                     => $r['nama_lahan'] . ' (' . $r['kode_sensor'] . ')',
                'region_id'                 => idWilayah($r['id_kabupaten']),
                'region_code'               => KODE_WILAYAH[(int) $r['id_kabupaten']] ?? null,
                'region_name'               => $r['nama_kabupaten'],
                'lat'                       => (float) $r['latitude'],
                'lng'                       => (float) $r['longitude'],
                'status'                    => $titik,
                'is_offline'                => $titik === 'offline',
                'is_simulated'              => false,
                'expected_interval_seconds' => 21600,             // data contoh dibaca sekitar tiap 6 jam
                'latest'                    => $latest,
                'measured_at'               => $waktu,
                'data_at'                   => $waktu,
            ];
        }, $stmt->fetchAll());

        kirim($data);
    }

    // GET /api/v1/sensors/{kode}/readings → riwayat pembacaan satu sensor untuk grafik
    if ($method === 'GET' && preg_match('#^/sensors/([A-Za-z0-9-]+)/readings$#', $path, $cocok)) {
        wajibLogin($pdo);

        $stmt = $pdo->prepare('SELECT s.id_sensor, s.kode_sensor, l.nama_lahan
                               FROM sensor s JOIN lahan l ON s.id_lahan = l.id_lahan
                               WHERE s.kode_sensor = ?');
        $stmt->execute([$cocok[1]]);
        $sensor = $stmt->fetch();
        if (!$sensor) {
            gagal('Titik sensor tidak ditemukan.', 'NOT_FOUND', 404);
        }

        // Rentang waktu dari frontend (format ISO), diubah ke format MySQL
        $dari   = date('Y-m-d H:i:s', strtotime($_GET['from'] ?? '-1 day'));
        $sampai = date('Y-m-d H:i:s', strtotime($_GET['to'] ?? 'now'));

        // Interval: raw = setiap pembacaan, 1h = rata-rata per jam, 1d = rata-rata per hari
        $interval  = in_array($_GET['interval'] ?? '', ['raw', '1h', '1d'], true) ? $_GET['interval'] : '1h';
        $kelompok  = [
            'raw' => 'waktu_baca',
            '1h'  => "DATE_FORMAT(waktu_baca, '%Y-%m-%d %H:00:00')",
            '1d'  => "DATE_FORMAT(waktu_baca, '%Y-%m-%d 00:00:00')",
        ][$interval];

        $stmt = $pdo->prepare("SELECT $kelompok AS waktu,
                                      AVG(kelembapan_tanah) AS tanah, AVG(ph_tanah) AS ph,
                                      AVG(suhu) AS suhu, AVG(kelembapan_udara) AS udara
                               FROM pembacaan_sensor
                               WHERE id_sensor = ? AND waktu_baca BETWEEN ? AND ?
                               GROUP BY waktu ORDER BY waktu");
        $stmt->execute([$sensor['id_sensor'], $dari, $sampai]);

        $titik = array_map(fn($r) => [
            't'             => date('c', strtotime($r['waktu'])),
            'soil_moisture' => round((float) $r['tanah'], 2),
            'soil_ph'       => round((float) $r['ph'], 2),
            'temperature'   => round((float) $r['suhu'], 2),
            'air_humidity'  => round((float) $r['udara'], 2),
        ], $stmt->fetchAll());

        kirim([
            'sensor'   => ['code' => $sensor['kode_sensor'], 'label' => $sensor['nama_lahan'] . ' (' . $sensor['kode_sensor'] . ')'],
            'interval' => $interval,
            'points'   => $titik,
        ]);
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
