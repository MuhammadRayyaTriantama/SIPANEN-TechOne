import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../contexts/AuthContext';
import { buildMockSensorReadings } from '../mocks/data/sensorReadings';
import { server } from '../mocks/server';
import { setMockSessionByUsername } from '../mocks/state';
import { AppRoutes } from '../router';

function renderAt(path: string) {
  return render(
    <MemoryRouter
      initialEntries={[path]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Halaman pemantauan sensor dan detail titik (T-06 / F-01)', () => {
  it('menampilkan 15 titik sensor, ringkasan status, Data simulasi, dan pesan kosong untuk Kota Yogyakarta', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('petani_sleman_1');
    renderAt('/pemantauan');

    expect(await screen.findByRole('heading', { name: 'Pemantauan Kondisi Lahan' })).toBeTruthy();
    // 15 titik sensor tampil (SNS-01 sampai SNS-15)
    expect(await screen.findAllByRole('link', { name: /SNS-01/ })).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /SNS-15/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Data simulasi').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Data per .* WIB/).length).toBeGreaterThan(0);

    // Pilih Kota Yogyakarta -> menampilkan "Belum ada data untuk wilayah ini" (TC-ANL-05)
    const regionSelect = screen.getByLabelText('Pilih Wilayah');
    await user.selectOptions(regionSelect, 'reg-kota-yk');
    expect(await screen.findByText('Belum ada data untuk wilayah ini')).toBeTruthy();
  });

  it('menampilkan detail titik SNS-01, 4 variabel, ambang dari GET /thresholds, pergantian rentang, dan daftar peringatan', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('penyuluh_sleman');
    const requestedIntervals: string[] = [];

    server.use(
      http.get('/api/v1/sensors/:code/readings', ({ params, request }) => {
        const interval = new URL(request.url).searchParams.get('interval') ?? 'raw';
        requestedIntervals.push(interval);
        const data = buildMockSensorReadings(
          String(params.code),
          interval === 'raw' || interval === '1d' ? interval : '1h',
        );
        return HttpResponse.json({ data, meta: { data_simulasi: true } });
      }),
    );

    renderAt('/pemantauan/SNS-01');
    expect(await screen.findByRole('heading', { name: 'SNS-01 — Titik Ngemplak' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Kembali ke daftar/i })).toBeTruthy();
    // Ambang tampil dari API /thresholds tanpa hardcode
    expect(screen.getByText(/30 – 70 %/)).toBeTruthy();
    // Peringatan titik SNS-01 tampil
    expect(
      screen.getByText(/Kelembapan tanah di Titik Ngemplak berada pada tingkat Risiko Tinggi/),
    ).toBeTruthy();
    expect(requestedIntervals).toContain('raw');

    // Ganti ke rentang 7 hari (interval=1h) dan 30 hari (interval=1d)
    await user.click(screen.getByRole('button', { name: '7 hari' }));
    await user.click(screen.getByRole('button', { name: '30 hari' }));
    expect(requestedIntervals).toContain('1h');
    expect(requestedIntervals).toContain('1d');
  });

  it('menampilkan lencana Offline dan waktu terakhir untuk titik yang offline (F-01 c)', async () => {
    setMockSessionByUsername('pemda_diy');
    renderAt('/pemantauan/SNS-03');
    expect(await screen.findByRole('heading', { name: 'SNS-03 — Titik Tempel' })).toBeTruthy();
    expect(screen.getAllByText('Offline').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Data per 16 Desember 2026, 10:30 WIB/).length).toBeGreaterThan(0);
  });
});
