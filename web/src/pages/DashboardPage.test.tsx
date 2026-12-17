import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../contexts/AuthContext';
import { setMockSessionByUsername } from '../mocks/state';
import { AppRoutes } from '../router';

function renderDashboard() {
  return render(
    <MemoryRouter
      initialEntries={['/dashboard']}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Halaman Dashboard Wilayah (T-07 / F-02)', () => {
  it('menampilkan ringkasan lengkap Sleman, banner Risiko Tinggi, label simulasi, tanpa banner tinjauan untuk Petani', async () => {
    setMockSessionByUsername('petani_sleman_1');
    renderDashboard();

    expect(await screen.findByRole('heading', { name: 'Dashboard Wilayah' })).toBeTruthy();
    expect(await screen.findByText(/Peringatan Risiko Tinggi/i)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Lihat Peringatan' }).getAttribute('href')).toBe(
      '/peringatan',
    );
    // Petani tidak melihat banner hasil sedang diperiksa
    expect(screen.queryByText(/hasil sedang diperiksa/i)).toBeNull();

    // Empat kartu utama beserta catatan wajib
    expect(screen.getByText(/Estimasi sederhana, bukan jaminan hasil panen/i)).toBeTruthy();
    expect(screen.getByText(/Estimasi, bukan jaminan harga; tidak ada transaksi/i)).toBeTruthy();
    expect(screen.getAllByText('Data simulasi').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Data per .* WIB/).length).toBeGreaterThan(0);
    // Status perlu_ditinjau (Cabai merah di Sleman) tampil lencana Sedang diperiksa
    expect(screen.getAllByText('Sedang diperiksa').length).toBeGreaterThan(0);
    // Tidak ada tombol beli/jual/tawar (F-05 d)
    expect(screen.queryByRole('button', { name: /beli|jual|tawar/i })).toBeNull();
  });

  it('menyembunyikan banner Risiko Tinggi di Bantul (hanya Perhatian) dan menangani status ditarik serta Kota Yogyakarta (TC-ANL-05)', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('pemda_diy');
    renderDashboard();

    const regionSelect = await screen.findByLabelText('Pilih Wilayah DIY');
    expect(await screen.findByText(/Peringatan Risiko Tinggi/i)).toBeTruthy();

    // Pindah ke Bantul -> tidak ada peringatan Risiko Tinggi, banner hilang, hasil ditarik tanpa angka
    await user.selectOptions(regionSelect, 'reg-bantul');
    expect(
      await screen.findByText(/Rata-rata titik sensor aktif di Kabupaten Bantul/),
    ).toBeTruthy();
    expect(screen.queryByText(/Peringatan Risiko Tinggi/i)).toBeNull();
    expect(screen.getAllByText('Hasil ditarik, sedang diperiksa').length).toBeGreaterThan(0);

    // Pindah ke Kota Yogyakarta -> 3 kartu pertanian menampilkan "Belum ada data untuk wilayah ini", cuaca tetap tampil
    await user.selectOptions(regionSelect, 'reg-kota-yk');
    const emptyMessages = await screen.findAllByText('Belum ada data untuk wilayah ini');
    expect(emptyMessages).toHaveLength(3);
    expect(
      screen.getByText(/Kondisi terkini dan prakiraan 3 hari di Kota Yogyakarta/),
    ).toBeTruthy();
    expect(screen.getByText(/28,4 °C/)).toBeTruthy();
    // Pemda juga tidak melihat banner hasil sedang diperiksa
    expect(screen.queryByText(/Ada \d+ hasil sedang diperiksa/i)).toBeNull();
  });

  it('menampilkan banner terpisah "Ada N hasil sedang diperiksa" untuk Penyuluh dan Admin', async () => {
    setMockSessionByUsername('penyuluh_sleman');
    const viewPenyuluh = renderDashboard();
    expect(await screen.findByText('Ada 2 hasil sedang diperiksa')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Tinjau Hasil' }).getAttribute('href')).toBe(
      '/laporan?tab=tinjau',
    );
    // Banner Risiko Tinggi tetap tampil terpisah di Sleman
    expect(screen.getByText(/Peringatan Risiko Tinggi/i)).toBeTruthy();
    viewPenyuluh.unmount();

    setMockSessionByUsername('admin_sipanen');
    renderDashboard();
    expect(await screen.findByText('Ada 4 hasil sedang diperiksa')).toBeTruthy();
  });
});
