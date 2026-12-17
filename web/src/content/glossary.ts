// Glosarium 21 istilah teknis untuk kartu ⓘ (TermHint) dan bagian bawah /panduan.
// Seluruh teks diambil persis dari Bagian 8.2 spesifikasi (TC-UI-06).

export interface GlossaryEntry {
  id: GlossaryTermId;
  term: string;
  short: string;
  more?: string;
}

export type GlossaryTermId =
  | 'ph-tanah'
  | 'kelembapan-tanah'
  | 'kelembapan-udara'
  | 'suhu'
  | 'curah-hujan'
  | 'sensor'
  | 'status-aman'
  | 'status-perhatian'
  | 'status-risiko-tinggi'
  | 'offline'
  | 'sedang-diperiksa'
  | 'ambang'
  | 'peringatan-dini'
  | 'agregat'
  | 'prediksi-panen'
  | 'estimasi-harga'
  | 'luas-panen'
  | 'komoditas'
  | 'gabah'
  | 'data-simulasi'
  | 'laporan-data';

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    id: 'ph-tanah',
    term: 'pH tanah',
    short:
      'Ukuran tingkat keasaman tanah pada skala 0 sampai 14. Di bawah 7 berarti asam, di atas 7 berarti basa, dan 7 netral.',
  },
  {
    id: 'kelembapan-tanah',
    term: 'Kelembapan tanah',
    short: 'Persentase kandungan air di dalam tanah di sekitar sensor.',
  },
  {
    id: 'kelembapan-udara',
    term: 'Kelembapan udara',
    short:
      'Persentase uap air di udara dibandingkan jumlah maksimum yang bisa ditampung udara pada suhu itu.',
  },
  {
    id: 'suhu',
    term: 'Suhu',
    short: 'Tingkat panas udara di sekitar titik sensor, dalam derajat Celsius (°C).',
  },
  {
    id: 'curah-hujan',
    term: 'Curah hujan (mm)',
    short: 'Tebal air hujan yang terkumpul. 1 mm sama dengan 1 liter air per meter persegi.',
  },
  {
    id: 'sensor',
    term: 'Sensor / titik pemantauan',
    short:
      'Alat pengukur kondisi tanah dan udara di satu lokasi. Titik pemantauan bukan lahan milik orang tertentu.',
  },
  {
    id: 'status-aman',
    term: 'Status Aman',
    short: 'Semua pengukuran di titik itu masih dalam batas yang ditetapkan sebagai aman.',
  },
  {
    id: 'status-perhatian',
    term: 'Status Perhatian',
    short: 'Ada pengukuran yang mulai keluar dari batas aman dan perlu dipantau.',
  },
  {
    id: 'status-risiko-tinggi',
    term: 'Status Risiko Tinggi',
    short: 'Ada pengukuran yang jauh dari batas aman dan berpotensi mengganggu tanaman.',
  },
  {
    id: 'offline',
    term: 'Offline',
    short:
      'Titik sensor tidak mengirim data dalam waktu cukup lama, sehingga nilai terbaru tidak tersedia.',
  },
  {
    id: 'sedang-diperiksa',
    term: 'Sedang diperiksa',
    short:
      'Hasil prediksi atau harga terbaru belum lolos pemeriksaan otomatis. Yang tampil adalah hasil sebelumnya sampai pemeriksaan selesai.',
  },
  {
    id: 'ambang',
    term: 'Ambang',
    short:
      'Batas nilai yang dipakai untuk menentukan status Aman, Perhatian, atau Risiko Tinggi. Saat ini masih nilai sementara.',
  },
  {
    id: 'peringatan-dini',
    term: 'Peringatan dini',
    short:
      'Pemberitahuan di dalam situs bahwa kondisi lahan atau perkiraan panen berpotensi bermasalah.',
  },
  {
    id: 'agregat',
    term: 'Agregat',
    short:
      'Gabungan data banyak sumber menjadi satu ringkasan wilayah, tanpa menampilkan data per orang.',
  },
  {
    id: 'prediksi-panen',
    term: 'Prediksi panen',
    short:
      'Perkiraan jumlah panen beberapa bulan ke depan dari pola panen sebelumnya dan kondisi lahan. Bukan jaminan.',
  },
  {
    id: 'estimasi-harga',
    term: 'Estimasi harga',
    short:
      'Perkiraan arah dan besar perubahan harga beberapa minggu ke depan dari harga yang sudah lewat. Bukan jaminan.',
  },
  {
    id: 'luas-panen',
    term: 'Luas panen (hektar)',
    short: 'Luas lahan yang dipanen. 1 hektar sama dengan 10.000 meter persegi.',
  },
  {
    id: 'komoditas',
    term: 'Komoditas',
    short: 'Jenis hasil pertanian, misalnya padi atau cabai merah.',
  },
  {
    id: 'gabah',
    term: 'Gabah',
    short: 'Padi yang sudah dipisahkan dari tangkainya tetapi masih berkulit.',
  },
  {
    id: 'data-simulasi',
    term: 'Data simulasi',
    short:
      'Data contoh yang dibuat sistem untuk percobaan, bukan hasil pengukuran atau pencatatan nyata di lapangan.',
  },
  {
    id: 'laporan-data',
    term: 'Laporan data',
    short:
      'Pesan dari petani bahwa data di website berbeda dengan kenyataan, untuk diperiksa penyuluh.',
  },
];

export const GLOSSARY_BY_ID: Record<GlossaryTermId, GlossaryEntry> = GLOSSARY_ENTRIES.reduce(
  (acc, entry) => {
    acc[entry.id] = entry;
    return acc;
  },
  {} as Record<GlossaryTermId, GlossaryEntry>,
);
