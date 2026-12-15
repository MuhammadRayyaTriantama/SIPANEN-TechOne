<?php
header('Content-Type: application/json; charset=utf-8');

try {
    require __DIR__ . '/../config/database.php';

    if (isset($_GET['id'])) {
        $stmt = $pdo->prepare('SELECT id_komoditas, nama_komoditas, satuan
                               FROM komoditas WHERE id_komoditas = ?');
        $stmt->execute([(int) $_GET['id']]);
        $data = $stmt->fetch();

        if (!$data) {
            http_response_code(404);
            echo json_encode(['status' => 'error', 'pesan' => 'Komoditas tidak ditemukan']);
            exit;
        }
    } else {
        $data = $pdo->query('SELECT id_komoditas, nama_komoditas, satuan
                             FROM komoditas ORDER BY id_komoditas')->fetchAll();
    }

    echo json_encode(['status' => 'sukses', 'data' => $data],
                     JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'pesan' => 'Gagal mengambil data']);
}