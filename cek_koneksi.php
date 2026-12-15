<?php
require 'config/database.php';
$jumlah = $pdo->query('SELECT COUNT(*) FROM kabupaten')->fetchColumn();
echo "Koneksi berhasil. Jumlah kabupaten: $jumlah";