// Draf konten halaman /panduan sesuai kerangka Bagian 8.1 spesifikasi

export interface GuideStepGroup {
  id: string;
  title: string;
  intro: string;
  steps: string[];
}

export const GUIDE_LOGIN_SECTION = {
  title: '1. Cara Masuk dan Lupa Password',
  points: [
    'Masuk menggunakan username dan password yang diberikan Administrator (tidak memakai email dan tidak ada pendaftaran mandiri).',
    'Aturan password baru: minimal 8 karakter dan harus memuat huruf dan angka.',
    'Sesi login bertahan panjang hingga 30 hari selama digunakan secara berkala agar pengguna di HP tidak sering diminta masuk ulang.',
    'Jika Administrator memberi password sementara, Anda akan diminta mengganti password tersebut terlebih dahulu sebelum membuka halaman lain.',
    'Lupa password? Hubungi kantor terdekat untuk pemulihan akun.',
  ],
};

export const GUIDE_FARMER_EXAMPLE = {
  commodity: 'Padi (gabah)',
  harvestDate: '10 Desember 2026 (tidak di masa depan dan maksimal 365 hari lalu)',
  areaHa: '0,75 hektar (rentang yang diterima: 0,01 sampai 100 hektar)',
  quantityKg: '4.100 kg (harus lebih dari 0)',
  notes: 'Panen musim hujan, kondisi gabah baik (opsional)',
};

export const GUIDE_REPORT_STATUSES = [
  {
    name: 'Baru',
    meaning: 'Laporan berhasil dikirim dan menunggu diperiksa oleh penyuluh kabupaten terkait.',
  },
  {
    name: 'Ditinjau',
    meaning: 'Penyuluh atau Administrator sedang memeriksa kesesuaian data di sistem dan lapangan.',
  },
  {
    name: 'Selesai',
    meaning: 'Pemeriksaan selesai dan tindak lanjut sudah dicatat pada catatan penanganan.',
  },
  {
    name: 'Ditutup tanpa perubahan',
    meaning:
      'Laporan telah diperiksa dan dinyatakan tidak memerlukan perubahan data, disertai penjelasan pada catatan penanganan.',
  },
];

export const GUIDE_ROLE_SECTIONS: GuideStepGroup[] = [
  {
    id: 'panduan-petani',
    title: '2. Panduan untuk Petani',
    intro:
      'Petani dapat memantau ringkasan agregat seluruh wilayah DIY yang tersedia, mengirim catatan hasil panen miliknya, dan melaporkan ketidaksesuaian data.',
    steps: [
      'Membaca Dashboard & memilih wilayah: buka menu Dashboard, pilih kabupaten DIY yang ingin dipantau pada pemilih wilayah, lalu baca kondisi lahan, cuaca, hasil panen, prediksi, estimasi harga, dan banner Risiko Tinggi (jika ada).',
      'Memahami status kondisi: setiap status selalu disertai ikon dan teks — Aman (dalam batas aman), Perhatian (mulai keluar batas aman), Risiko Tinggi (jauh dari batas aman dan berpotensi mengganggu tanaman), serta Offline (titik sensor lama tidak mengirim data).',
      'Mengisi data panen: buka menu Input Panen, pilih komoditas, tanggal panen, luas panen (hektar), jumlah hasil panen (kg), dan catatan opsional, lalu tekan "Kirim Data". Data yang terkirim dapat dilihat di Riwayat Input.',
      'Melaporkan data tidak sesuai: petani tidak mengubah atau menghapus data panen setelah terkirim. Jika data di website berbeda dengan kenyataan di lapangan, buka menu Laporan lalu pilih buat laporan baru, tuliskan "Yang tampil di website" dan "Kondisi sebenarnya di lapangan" (minimal 10 karakter), lalu pantau statusnya di halaman Laporan.',
    ],
  },
  {
    id: 'panduan-penyuluh',
    title: '3. Panduan untuk Penyuluh Pertanian',
    intro:
      'Penyuluh memiliki kewenangan pendataan dan koreksi khusus pada kabupaten penugasannya tanpa melihat nomor telepon petani.',
    steps: [
      'Memeriksa laporan data: buka menu Laporan untuk melihat laporan petani di kabupaten penugasan, bandingkan keterangan petani dengan potret data saat dilaporkan, ubah status laporan, dan isi catatan penanganan (wajib saat Selesai atau Ditutup tanpa perubahan).',
      'Mengoreksi catatan panen: pada Riwayat Input, gunakan tombol Ubah atau Hapus dengan mengisi alasan wajib minimal 5 karakter. Penghapusan bersifat lunak dan setiap koreksi langsung menghitung ulang prediksi wilayah.',
      'Menjalankan Hitung ulang: pada detail laporan atau tab "Hasil perlu ditinjau", tekan tombol "Hitung ulang" untuk menjalankan ulang rumus tetap tanpa mengetik angka manual.',
      'Menginput data panen atas nama petani: pada menu Input Panen, pilih nama petani yang berada di kabupaten penugasan lalu isi formulir panen seperti biasa.',
    ],
  },
  {
    id: 'panduan-pemda',
    title: '4. Panduan untuk Pemerintah Daerah (Pemda)',
    intro:
      'Pemda memakai data agregat lintas wilayah DIY untuk pemantauan dan bahan pertimbangan keputusan.',
    steps: [
      'Bandingkan kondisi lahan, cuaca, hasil panen, prediksi, dan estimasi harga antar kabupaten pada halaman Dashboard, Pemantauan, Prediksi, dan Harga.',
      'Gunakan halaman Peta untuk melihat sebaran status kabupaten DIY, 15 titik pemantauan, serta grafik tren panen bulanan, harga 52 minggu, dan tren sensor.',
      'Pantau halaman Peringatan untuk melihat daftar peringatan aktif dan riwayat selesai di seluruh wilayah DIY.',
    ],
  },
  {
    id: 'panduan-admin',
    title: '5. Panduan untuk Administrator Sistem',
    intro:
      'Administrator mengelola operasional teknis akun, sensor, audit log, layanan sistem, serta keputusan akhir peninjauan hasil analitik.',
    steps: [
      'Kelola pengguna (/admin/pengguna): buat akun baru, ubah peran, aktifkan/nonaktifkan akun, atur password sementara bagi pengguna yang lupa password, dan atur kabupaten penugasan penyuluh.',
      'Pantau sensor (/admin/sensor): cek status aktif/offline ke-15 titik pemantauan, waktu kirim terakhir, dan putar ulang kunci perangkat (kunci baru hanya tampil sekali).',
      'Audit log & revisi (/admin/audit): periksa jejak aktivitas sistem dan riwayat perubahan/penghapusan lunak catatan panen beserta alasan dan nilai lama/barunya.',
      'Status layanan (/admin/layanan) & tinjauan analitik (/laporan?tab=tinjau): cek kesehatan database, job terjadwal, dan backup harian; gunakan aksi Tarik kembali atau Loloskan (dengan alasan wajib) pada hasil analitik yang gagal pagar kewajaran.',
    ],
  },
];

export const GUIDE_BADGES_SECTION = {
  title: '6. Arti Label "Data simulasi" dan Tanda ⓘ',
  items: [
    'Lencana biru "Data simulasi" menandakan bahwa data yang sedang ditampilkan berasal dari simulator sensor, data cuaca dummy, atau data contoh (seed) untuk percobaan — bukan pengukuran atau statistik lapangan resmi. Lencana ini baru hilang jika seluruh data yang tampil berasal dari sumber nyata.',
    'Tanda ikon informasi ⓘ di samping istilah teknis (seperti pH tanah, ambang, agregat, prediksi, atau estimasi) dapat disentuh, diklik, atau difokus lewat keyboard untuk membuka kartu penjelasan singkat. Tekan tombol Esc atau sentuh di luar kartu untuk menutup, atau pilih "Selengkapnya" untuk melompat ke daftar istilah di bawah ini.',
  ],
};
