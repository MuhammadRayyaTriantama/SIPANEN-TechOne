import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../contexts/AuthContext';
import { setMockSessionByUsername } from '../mocks/state';
import { AppRoutes } from '../router';

function renderPricePage() {
  return render(
    <MemoryRouter
      initialEntries={['/harga']}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Halaman Estimasi Harga Komoditas (T-10 / F-05)', () => {
  it('menampilkan estimasi harga, grafik 52 minggu, arah ikon+teks, pagar kewajaran, dan tanpa tombol transaksi', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('petani_sleman_1');
    renderPricePage();

    expect(await screen.findByRole('heading', { name: 'Estimasi Harga Komoditas' })).toBeTruthy();
    expect(
      await screen.findByRole('region', { name: 'Grafik harga 52 minggu Padi (gabah)' }),
    ).toBeTruthy();

    expect(
      screen.getAllByText(/Estimasi, bukan jaminan harga; tidak ada transaksi/i).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText('Data simulasi').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Data per .* WIB/).length).toBeGreaterThan(0);

    const table = screen.getByRole('table');
    expect(within(table).getByText('Padi (gabah)')).toBeTruthy();
    expect(within(table).getAllByText(/regresi_linear_8_minggu_v1/).length).toBeGreaterThan(0);
    expect(within(table).getAllByText(/Naik \(|Turun \(|Stabil \(/).length).toBeGreaterThan(0);
    // Cabai merah di Sleman berstatus perlu_ditinjau
    expect(within(table).getAllByText('Sedang diperiksa').length).toBeGreaterThan(0);

    // Tidak ada tombol beli/jual/tawar maupun input manual (F-05 d)
    expect(screen.queryByRole('button', { name: /beli|jual|tawar/i })).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();

    // Pindah grafik ke komoditas kedua (Jagung)
    const lihatGrafikButtons = within(table).getAllByRole('button', { name: 'Lihat grafik' });
    await user.click(lihatGrafikButtons[0]!);
    expect(
      await screen.findByRole('region', { name: 'Grafik harga 52 minggu Jagung' }),
    ).toBeTruthy();
  });

  it('menangani status ditarik di Bantul, fallback Kota Yogyakarta, dan tautan tinjauan untuk Penyuluh', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('penyuluh_sleman');
    renderPricePage();

    const reviewLink = await screen.findByRole('link', { name: 'Buka Hasil Perlu Ditinjau' });
    expect(reviewLink.getAttribute('href')).toBe('/laporan?tab=tinjau');

    // Pindah ke Bantul -> Bawang merah berstatus ditarik tanpa angka
    await user.selectOptions(screen.getByLabelText('Pilih Wilayah'), 'reg-bantul');
    const table = await screen.findByRole('table');
    expect(within(table).getByText('Bawang merah')).toBeTruthy();
    expect(within(table).getAllByText('Ditarik').length).toBeGreaterThan(0);
    expect(within(table).getByText('Hasil ditarik, sedang diperiksa')).toBeTruthy();

    // Pindah ke Kota Yogyakarta -> Belum ada data untuk wilayah ini (TC-ANL-05)
    await user.selectOptions(screen.getByLabelText('Pilih Wilayah'), 'reg-kota-yk');
    expect(await screen.findByText('Belum ada data untuk wilayah ini')).toBeTruthy();
  });
});
