import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../contexts/AuthContext';
import { setMockSessionByUsername } from '../mocks/state';
import { AppRoutes } from '../router';

function renderPredictionPage() {
  return render(
    <MemoryRouter
      initialEntries={['/prediksi']}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Halaman Prediksi Hasil Panen (T-09 / F-04)', () => {
  it('menampilkan prediksi 3 bulan, rentang, metode, catatan non-jaminan, status perlu_ditinjau, dan tanpa input manual', async () => {
    setMockSessionByUsername('petani_sleman_1');
    renderPredictionPage();

    expect(await screen.findByRole('heading', { name: 'Prediksi Hasil Panen dan Harga' })).toBeTruthy();
    expect(
      screen.getAllByText(/Estimasi sederhana, bukan jaminan hasil panen/i).length,
    ).toBeGreaterThan(0);
    // 3 bulan kalender setelah Desember 2026
    const padiSection = await screen.findByRole('region', { name: 'Prediksi Padi (gabah)' });
    expect(screen.getAllByText('Data simulasi').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Data per .* WIB/).length).toBeGreaterThan(0);
    expect(within(padiSection).getAllByText('Januari 2027').length).toBeGreaterThan(0);
    expect(within(padiSection).getAllByText('Februari 2027').length).toBeGreaterThan(0);
    expect(within(padiSection).getAllByText('Maret 2027').length).toBeGreaterThan(0);
    expect(within(padiSection).getAllByText(/Rentang:/).length).toBeGreaterThan(0);
    expect(
      within(padiSection).getByText(/rata_rata_musiman_x_tren_x_kondisi_lahan_v1/),
    ).toBeTruthy();

    // Cabai merah Sleman berstatus perlu_ditinjau -> lencana Sedang diperiksa + hasil sebelumnya
    const cabaiSection = screen.getByRole('region', { name: 'Prediksi Cabai merah' });
    expect(within(cabaiSection).getAllByText('Sedang diperiksa').length).toBeGreaterThan(0);
    expect(
      within(cabaiSection).getAllByText(
        /Hasil terbaru sedang diperiksa\. Yang tampil adalah hasil sebelumnya/i,
      ).length,
    ).toBeGreaterThan(0);

    // Tidak ada input ketik nilai manual dan Petani tidak melihat banner tinjauan
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('spinbutton')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Buka Hasil Perlu Ditinjau' })).toBeNull();
  });

  it('menangani status ditarik di Bantul, filter komoditas, fallback Kota Yogyakarta, dan tautan tinjauan untuk Penyuluh', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('penyuluh_sleman');
    renderPredictionPage();

    // Penyuluh melihat tautan tinjauan saat ada item perlu_ditinjau di Sleman
    const reviewLink = await screen.findByRole('link', { name: 'Buka Hasil Perlu Ditinjau' });
    expect(reviewLink.getAttribute('href')).toBe('/laporan?tab=tinjau');

    // Filter satu komoditas
    await user.selectOptions(screen.getByLabelText('Filter Komoditas'), 'com-padi');
    expect(await screen.findByRole('region', { name: 'Prediksi Padi (gabah)' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Prediksi Cabai merah' })).toBeNull();

    // Pindah ke Bantul -> Bawang merah berstatus ditarik tanpa angka
    await user.selectOptions(screen.getByLabelText('Pilih Wilayah'), 'reg-bantul');
    const bawangSection = await screen.findByRole('region', { name: 'Prediksi Bawang merah' });
    expect(within(bawangSection).getAllByText('Ditarik').length).toBeGreaterThan(0);
    expect(
      within(bawangSection).getAllByText('Hasil ditarik, sedang diperiksa').length,
    ).toBeGreaterThan(0);

    // Pindah ke Kota Yogyakarta -> Belum ada data untuk wilayah ini (TC-ANL-05)
    await user.selectOptions(screen.getByLabelText('Pilih Wilayah'), 'reg-kota-yk');
    expect(await screen.findByText('Belum ada data untuk wilayah ini')).toBeTruthy();
  });
});
