<?php

header('Content-Type: application/json; charset=utf-8');

try {
    require __DIR__ . '/config/database.php';

    $jumlah = (int) $pdo
        ->query('SELECT COUNT(*) FROM kabupaten')
        ->fetchColumn();

    http_response_code(200);

    echo json_encode([
        'status' => 'success',
        'message' => 'Koneksi database berhasil',
        'jumlah_kabupaten' => $jumlah
    ], JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    error_log($e->getMessage());

    http_response_code(500);

    echo json_encode([
        'status' => 'error',
        'message' => 'Koneksi database gagal'
    ], JSON_UNESCAPED_UNICODE);
}