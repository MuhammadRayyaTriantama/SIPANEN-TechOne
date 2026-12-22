<?php
function env($kunci) {
    static $isi = null;
    if ($isi === null) {
        $isi = [];
        $file = __DIR__ . '/../.env';
        if (file_exists($file)) {
            foreach (file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $baris) {
                if (str_starts_with(trim($baris), '#')) continue;
                [$k, $v] = array_pad(explode('=', $baris, 2), 2, '');
                $isi[trim($k)] = trim($v);
            }
        }
    }
    return getenv($kunci) !== false ? getenv($kunci) : ($isi[$kunci] ?? '');
}

$dsn = 'mysql:host=' . env('DB_HOST') . ';dbname=' . env('DB_NAME') . ';charset=utf8mb4';

try {
    $pdo = new PDO($dsn, env('DB_USER'), env('DB_PASSWORD'), [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
} catch (PDOException $e) {
    // detail error hanya dicatat di log server, tidak ditampilkan ke pengguna
    error_log($e->getMessage());
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Database tidak dapat dihubungi.', 'code' => 'DB_UNAVAILABLE'], JSON_UNESCAPED_UNICODE);
    exit;
}
