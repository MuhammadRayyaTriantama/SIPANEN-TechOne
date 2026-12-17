
<?php
require_once "../config/database.php";
require_once "../models/panen.php";

$pesan = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $tanggal = $_POST["tanggal_panen"] ?? "";
    $jumlah = (float) ($_POST["jumlah_kg"] ?? 0);
    $idLahan = (int) ($_POST["id_lahan"] ?? 0);
    $idKomoditas = (int) ($_POST["id_komoditas"] ?? 0);

    if ($tanggal && $jumlah > 0 && $idLahan > 0 && $idKomoditas > 0) {
        if (tambahPanen($pdo, $tanggal, $jumlah, $idLahan, $idKomoditas)) {
            header("Location: index.php?status=success");
            exit;
        }
    }

    $pesan = "Data tidak valid atau gagal disimpan.";
}

$lahan = $pdo->query(
    "SELECT id_lahan, nama_lahan FROM lahan ORDER BY nama_lahan"
)->fetchAll();

$komoditas = $pdo->query(
    "SELECT id_komoditas, nama_komoditas FROM komoditas ORDER BY nama_komoditas"
)->fetchAll();

$records = daftarPanen($pdo);
?>

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Data Panen SIPANEN</title>
</head>
<body>

<h1>Input Data Panen SIPANEN</h1>

<?php if (isset($_GET["status"])): ?>
    <p>Data panen berhasil disimpan!</p>
<?php endif; ?>

<?php if ($pesan): ?>
    <p><?= htmlspecialchars($pesan) ?></p>
<?php endif; ?>

<form method="POST">

    <label>Tanggal Panen:</label><br>
    <input type="date" name="tanggal_panen" required>
    <br><br>

    <label>Jumlah Panen (Kg):</label><br>
    <input type="number" name="jumlah_kg" min="0.01" step="any" required>
    <br><br>

    <label>Lahan:</label><br>
    <select name="id_lahan" required>
        <option value="">Pilih Lahan</option>
        <?php foreach ($lahan as $item): ?>
            <option value="<?= $item["id_lahan"] ?>">
                <?= htmlspecialchars($item["nama_lahan"]) ?>
            </option>
        <?php endforeach; ?>
    </select>
    <br><br>

    <label>Komoditas:</label><br>
    <select name="id_komoditas" required>
        <option value="">Pilih Komoditas</option>
        <?php foreach ($komoditas as $item): ?>
            <option value="<?= $item["id_komoditas"] ?>">
                <?= htmlspecialchars($item["nama_komoditas"]) ?>
            </option>
        <?php endforeach; ?>
    </select>
    <br><br>

    <button type="submit">Simpan Data Panen</button>

</form>

<hr>

<h2>Riwayat Data Panen</h2>

<table border="1" cellpadding="8" cellspacing="0">
    <tr>
        <th>No</th>
        <th>Tanggal</th>
        <th>Jumlah (Kg)</th>
        <th>Lahan</th>
        <th>Komoditas</th>
    </tr>

    <?php foreach ($records as $i => $record): ?>
        <tr>
            <td><?= $i + 1 ?></td>
            <td><?= htmlspecialchars($record["tanggal_panen"]) ?></td>
            <td><?= htmlspecialchars($record["jumlah_kg"]) ?></td>
            <td><?= htmlspecialchars($record["nama_lahan"]) ?></td>
            <td><?= htmlspecialchars($record["nama_komoditas"]) ?></td>
        </tr>
    <?php endforeach; ?>
</table>

</body>
</html>
