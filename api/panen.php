
<?php

header('Content-Type: application/json; charset=utf-8');

try {
    require __DIR__ . '/../config/database.php';
    require __DIR__ . '/../models/panen.php';

    $data = daftarPanen($pdo);

    http_response_code(200);

    echo json_encode([
        'status' => 'success',
        'total' => count($data),
        'data' => $data
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

} catch (Throwable $e) {
    error_log($e->getMessage());

    http_response_code(500);

    echo json_encode([
        'status' => 'error',
        'message' => 'Gagal mengambil data panen'
    ], JSON_UNESCAPED_UNICODE);
}
