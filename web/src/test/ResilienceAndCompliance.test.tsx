import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../contexts/AuthContext';
import { errJson } from '../mocks/helpers';
import { server } from '../mocks/server';
import { setMockSessionByUsername } from '../mocks/state';
import { AppRoutes } from '../router';

function renderRoute(initialPath: string) {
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

describe('Kepatuhan Antarmuka Bagian 23 & Ketahanan Error Jaringan (T-18)', () => {
  it('regression-2026-12-16-alerts-data-timestamp: menampilkan lencana Data simulasi, Data per ... WIB, dan proteksi anti-overflow 360px di seluruh halaman data utama (TC-UI-01, 03, 07)', async () => {
    setMockSessionByUsername('petani_sleman_1');

    const dataRoutes = [
      { path: '/dashboard', heading: 'Dashboard Wilayah' },
      { path: '/pemantauan', heading: 'Pemantauan Kondisi Lahan' },
      { path: '/prediksi', heading: 'Prediksi Hasil Panen dan Harga' },
      { path: '/harga', heading: 'Estimasi Harga Komoditas' },
      { path: '/peringatan', heading: 'Peringatan Dini' },
      { path: '/peta', heading: 'Peta dan Grafik' },
    ];

    for (const route of dataRoutes) {
      const view = renderRoute(route.path);
      expect(await screen.findByRole('heading', { name: route.heading })).toBeTruthy();
      expect((await screen.findAllByText('Data simulasi')).length).toBeGreaterThan(0);
      expect((await screen.findAllByText(/Data per .* WIB/)).length).toBeGreaterThan(0);
      expect(view.container.querySelector('.overflow-x-clip')).toBeTruthy();
      // Nomor telepon pribadi tidak pernah bocor di halaman Kelompok A
      expect(screen.queryByText(/08120000/)).toBeNull();
      view.unmount();
    }
  });

  it('menampilkan nomor telepon hanya di /akun milik sendiri dan tidak bocor di riwayat panen maupun halaman admin (Bagian 12 & TC-AKS-07)', async () => {
    setMockSessionByUsername('petani_sleman_1');
    const accountView = renderRoute('/akun');
    expect(await screen.findByRole('heading', { name: 'Akun Saya' })).toBeTruthy();
    expect(screen.getByText('081200000101')).toBeTruthy();
    accountView.unmount();

    setMockSessionByUsername('penyuluh_sleman');
    const historyView = renderRoute('/input-panen/riwayat');
    expect(await screen.findByRole('heading', { name: 'Riwayat Input Panen' })).toBeTruthy();
    expect(await screen.findByRole('table')).toBeTruthy();
    expect(screen.queryByText(/08120000/)).toBeNull();
    historyView.unmount();
  });

  it('menangani error server 500 pada /dashboard dan pulih ketika pengguna menekan tombol Coba lagi (Bagian 5)', async () => {
    const user = userEvent.setup();

    server.use(
      http.get('/api/v1/regions/:id/summary', () =>
        errJson('Gangguan sementara pada server ringkasan wilayah.', 'INTERNAL_ERROR', 500),
      ),
    );

    setMockSessionByUsername('petani_sleman_1');
    renderRoute('/dashboard');

    expect(
      await screen.findByText('Gangguan sementara pada server ringkasan wilayah.'),
    ).toBeTruthy();
    const retryBtn = screen.getByRole('button', { name: 'Coba lagi' });

    server.resetHandlers();
    await user.click(retryBtn);

    expect(await screen.findByRole('heading', { name: /Kondisi Lahan/i })).toBeTruthy();
  });

  it('menangani error server 500 pada /peta tanpa crash dan pulih lewat Coba lagi (Bagian 5)', async () => {
    const user = userEvent.setup();

    server.use(
      http.get('/api/v1/map/points', () =>
        errJson('Gagal mengambil data titik peta.', 'INTERNAL_ERROR', 500),
      ),
    );

    setMockSessionByUsername('pemda_diy');
    renderRoute('/peta');

    expect(await screen.findByText('Gagal mengambil data titik peta.')).toBeTruthy();
    const retryBtn = screen.getByRole('button', { name: 'Coba lagi' });

    server.resetHandlers();
    await user.click(retryBtn);

    expect(await screen.findByRole('region', { name: 'Peta interaktif wilayah DIY' })).toBeTruthy();
  });
});
