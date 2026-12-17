import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { GLOSSARY_ENTRIES } from '../content/glossary';
import { AuthProvider } from '../contexts/AuthContext';
import { AppRoutes } from '../router';

function renderPublicRoute(initialPath: string) {
  return render(
    <MemoryRouter
      initialEntries={[initialPath]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Halaman Publik Tentang, Panduan, dan Kebijakan Privasi (T-16 / TC-UI-10)', () => {
  it('membuka /tentang tanpa login dengan header hanya teks SIPANEN (tanpa logo/nama tim) dan tanpa data pertanian', async () => {
    renderPublicRoute('/tentang');

    expect(await screen.findByRole('heading', { name: 'Tentang SIPANEN' })).toBeTruthy();

    // Header hanya memuat teks SIPANEN (tanpa img logo) dan tombol Masuk
    const banner = screen.getByRole('banner');
    expect(within(banner).getByText('SIPANEN')).toBeTruthy();
    expect(within(banner).queryByRole('img')).toBeNull();
    expect(within(banner).getByRole('link', { name: 'Masuk' }).getAttribute('href')).toBe('/login');

    // Lima pokok isi Bagian 8.1 tampil, tanpa data sensor/panen nyata
    expect(screen.getByRole('heading', { name: 'Siapa yang Memakai SIPANEN' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Cakupan Wilayah dan Komoditas' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Sumber Data' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Batas Sistem' })).toBeTruthy();
    expect(screen.getByText(/Kota Yogyakarta.*belum memiliki data pertanian/i)).toBeTruthy();
    expect(screen.queryByText(/SNS-01/i)).toBeNull();
  });

  it('membuka /panduan tanpa login lengkap dengan panduan peran, contoh pengisian, dan 21 jangkar glosarium 8.2', async () => {
    const { container } = renderPublicRoute('/panduan#ph-tanah');

    expect(await screen.findByRole('heading', { name: 'Panduan Pengguna' })).toBeTruthy();
    expect(
      screen.getByText(/Lupa password\? Hubungi kantor terdekat untuk pemulihan akun\./i),
    ).toBeTruthy();
    expect(screen.getByText('Contoh Pengisian Form Input Panen')).toBeTruthy();
    expect(screen.getByText('Arti Status Laporan Data')).toBeTruthy();
    expect(screen.getByRole('heading', { name: '7. Daftar Istilah Teknis' })).toBeTruthy();

    // Seluruh 21 istilah Bagian 8.2 memiliki elemen jangkar #id yang cocok dengan TermHint
    for (const entry of GLOSSARY_ENTRIES) {
      const anchor = container.querySelector(`[id="${entry.id}"]`);
      expect(anchor).toBeTruthy();
      expect(anchor?.textContent).toContain(entry.term);
      expect(anchor?.textContent).toContain(entry.short);
    }
  });

  it('membuka /kebijakan-privasi tanpa login sesuai Bagian 16 termasuk cookie sesi dan retensi sementara', async () => {
    renderPublicRoute('/kebijakan-privasi');

    expect(await screen.findByRole('heading', { name: 'Kebijakan Privasi' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Data Pribadi yang Disimpan' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Siapa yang Boleh Melihat Data' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Penggunaan Cookie' })).toBeTruthy();
    expect(screen.getByText(/cookie httpOnly/i)).toBeTruthy();
    expect(screen.getByText(/tidak ada penghapusan data secara otomatis/i)).toBeTruthy();
    expect(screen.getByText(/Undang-Undang Nomor 27 Tahun 2022/i)).toBeTruthy();
  });
});
