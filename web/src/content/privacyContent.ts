// Draf konten halaman /kebijakan-privasi sesuai Bagian 5, 14, 16, dan 25 spesifikasi

export const PRIVACY_INTRO =
  'Halaman ini menjelaskan secara ringkas data pribadi apa saja yang disimpan SIPANEN, siapa yang berwenang melihatnya, bagaimana cookie digunakan, dan kebijakan retensi yang berlaku saat ini.';

export const PRIVACY_STORED_DATA: string[] = [
  'Identitas akun: nama lengkap, username, peran, dan wilayah asal (kabupaten/kota).',
  'Nomor telepon (opsional), hanya untuk profil pemilik akun sendiri.',
  'Catatan produksi hasil panen per petani (komoditas, tanggal panen, luas panen, jumlah panen, dan catatan opsional).',
  'Laporan ketidaksesuaian data yang dikirim petani beserta potret data saat dilaporkan dan catatan penanganan.',
  'Riwayat revisi koreksi catatan panen (nilai lama, nilai baru, pelaku koreksi, waktu, dan alasan wajib).',
  'Catatan teknis keamanan pada audit log: pelaku, aksi, waktu kejadian, alamat IP, dan informasi peramban (user agent). Password, token, dan kunci perangkat tidak pernah dicatat dalam log.',
];

export const PRIVACY_ACCESS_RULES = [
  {
    group: 'Data Agregat Wilayah',
    access:
      'Semua pengguna yang telah masuk dapat melihat ringkasan kondisi lahan, cuaca, hasil panen bulanan, prediksi, estimasi harga, peringatan, dan peta wilayah. Data agregat tidak pernah menampilkan nama, username, nomor telepon, atau catatan per petani; catatan individual hanya masuk ke agregat bulanan jika terdapat minimal 3 petani berbeda.',
  },
  {
    group: 'Data Pribadi & Catatan Individual',
    access:
      'Petani hanya dapat melihat catatan panen dan laporan miliknya sendiri (tanpa riwayat revisi). Penyuluh hanya dapat melihat nama petani, catatan panen, dan laporan di kabupaten penugasannya. Pemerintah Daerah (Pemda) hanya menerima data agregat wilayah dan tidak mengakses catatan pribadi petani.',
  },
  {
    group: 'Nomor Telepon',
    access:
      'Nomor telepon hanya dapat dilihat oleh pemilik akun sendiri melalui halaman Akun Saya. Penyuluh, Pemda, maupun daftar pengguna Administrator tidak menampilkan nomor telepon pengguna lain.',
  },
  {
    group: 'Audit Log, Revisi, dan Operasional',
    access:
      'Hanya dapat diakses oleh Administrator Sistem untuk pemeliharaan dan pengawasan. Data dimiliki oleh pemberi pekerjaan dan diproses sesuai kebutuhan operasional SIPANEN; Administrator dilarang menggunakan atau membagikan data di luar SIPANEN.',
  },
];

export const PRIVACY_COOKIES =
  'SIPANEN hanya menggunakan cookie httpOnly untuk menyimpan sesi login (access token dan refresh token) sebagai kebutuhan teknis autentikasi. Situs ini tidak menggunakan cookie pelacakan, iklan, maupun analitik pihak ketiga sehingga tidak memerlukan banner persetujuan cookie.';

export const PRIVACY_RETENTION =
  'Kebijakan retensi permanen untuk data pribadi dan catatan panen belum ditetapkan secara formal oleh instansi pemilik sistem. Sementara waktu, tidak ada penghapusan data secara otomatis; penghapusan catatan panen oleh Penyuluh atau Administrator bersifat hapus lunak (disembunyikan dari tampilan dan perhitungan agregat, namun tetap tersimpan untuk jejak audit).';

export const PRIVACY_LEGAL_NOTE =
  'Pengelolaan data pribadi pada SIPANEN dirancang untuk diselaraskan dengan Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi serta kebijakan instansi pemilik sistem setelah ditetapkan secara resmi.';
