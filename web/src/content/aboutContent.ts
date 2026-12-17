// Draf konten halaman /tentang sesuai kerangka Bagian 8.1 spesifikasi (tanpa data pertanian)

export interface AboutRoleItem {
  role: string;
  description: string;
}

export interface AboutDataSourceItem {
  name: string;
  detail: string;
}

export const ABOUT_SUMMARY =
  'SIPANEN (Sistem Informasi Pemantauan Panen dan Harga Komoditas Pertanian) adalah website responsif untuk membantu memantau kondisi lahan, hasil panen, perkiraan panen, perkiraan harga komoditas, serta peringatan dini risiko gagal panen di Daerah Istimewa Yogyakarta (DIY).';

export const ABOUT_ROLES: AboutRoleItem[] = [
  {
    role: 'Petani',
    description:
      'Memantau ringkasan kondisi lahan, cuaca, prediksi panen, harga, dan peringatan wilayah, menginput data hasil panen miliknya, serta melaporkan jika data di website berbeda dengan kenyataan di lapangan.',
  },
  {
    role: 'Penyuluh Pertanian',
    description:
      'Mendampingi pendataan panen di kabupaten penugasan, memeriksa laporan ketidaksesuaian data, mengoreksi catatan panen dengan alasan wajib, dan menjalankan hitung ulang prediksi/estimasi dengan rumus tetap.',
  },
  {
    role: 'Pemerintah Daerah (Pemda)',
    description:
      'Memantau ringkasan kondisi pertanian, peta, hasil panen, prediksi, harga, dan peringatan lintas kabupaten di DIY sebagai bahan informasi dan pengambilan keputusan.',
  },
  {
    role: 'Administrator Sistem',
    description:
      'Mengelola akun pengguna dan peran, memantau status 15 titik sensor, audit log, revisi data, dan layanan sistem, serta menjaga kelancaran operasional SIPANEN.',
  },
];

export const ABOUT_COVERAGE = {
  activeRegions: [
    'Kabupaten Sleman',
    'Kabupaten Bantul',
    'Kabupaten Kulon Progo',
    'Kabupaten Gunungkidul',
  ],
  emptyRegionNote:
    'Kota Yogyakarta tercakup dalam peta administrasi DIY, namun belum memiliki data pertanian maupun titik sensor pemantauan.',
  commoditiesNote:
    'Komoditas yang dipantau menyesuaikan karakter pertanian DIY: padi (gabah), jagung, kedelai, kacang tanah, ubi kayu (singkong), cabai merah, dan bawang merah.',
};

export const ABOUT_DATA_SOURCES: AboutDataSourceItem[] = [
  {
    name: 'Sensor kondisi lahan',
    detail:
      'Mengukur kelembapan tanah, pH tanah, suhu, dan kelembapan udara pada 15 titik pemantauan wilayah (saat ini masih menggunakan simulator sensor, bukan perangkat fisik lapangan).',
  },
  {
    name: 'Data hasil panen',
    detail:
      'Berasal dari catatan panen yang diinput petani dan penyuluh serta data historis contoh (simulasi) untuk membangun ringkasan agregat wilayah.',
  },
  {
    name: 'Data cuaca wilayah',
    detail:
      'Menampilkan kondisi saat ini dan prakiraan 3 hari untuk 5 wilayah DIY (saat ini masih menggunakan penyedia data simulasi/dummy).',
  },
  {
    name: 'Data harga komoditas',
    detail:
      'Menyajikan deret harga mingguan dan estimasi arah harga 4 minggu ke depan (saat ini masih menggunakan data contoh simulasi, bukan statistik pasar resmi).',
  },
];

export const ABOUT_LIMITATIONS: string[] = [
  'Tidak menyediakan transaksi jual beli, penawaran harga, maupun distribusi hasil panen.',
  'Tidak digunakan untuk mengelola lahan petani secara langsung dan tidak menampilkan lokasi rinci lahan petani di peta.',
  'Prediksi hasil panen dan estimasi harga bersifat perkiraan sederhana berdasarkan pola data yang ada, bukan jaminan hasil panen maupun jaminan harga.',
  'Angka ambang status kondisi lahan pada tahap ini masih bersifat sementara untuk kebutuhan demo dan belum ditetapkan secara resmi oleh pihak pertanian.',
];
