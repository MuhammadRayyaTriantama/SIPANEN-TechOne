import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from './contexts/AuthContext';
import { setMockSessionByUsername } from './mocks/state';
import { AppRoutes } from './router';
import { apiFetch } from './services/apiClient';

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

describe('Kerangka aplikasi SIPANEN (T-01)', () => {
  it('mengarahkan rute beranda / ke /login dengan header SIPANEN', async () => {
    renderAt('/');
    expect(await screen.findByRole('heading', { name: 'Masuk ke SIPANEN' })).toBeTruthy();
    expect(screen.getByText('SIPANEN')).toBeTruthy();
  });

  it('merender parameter rute detail titik sensor untuk pengguna yang sudah login', async () => {
    setMockSessionByUsername('petani_sleman_1');
    renderAt('/pemantauan/SNS-01');
    expect(await screen.findByRole('heading', { name: 'SNS-01 — Titik Ngemplak' })).toBeTruthy();
  });

  it('menampilkan halaman 403 dengan teks persis dari spesifikasi', async () => {
    renderAt('/403');
    expect(await screen.findByText('Anda tidak punya izin membuka halaman ini')).toBeTruthy();
  });

  it('menampilkan halaman 404 untuk rute tidak dikenal', async () => {
    renderAt('/halaman-tidak-ada');
    expect(
      await screen.findByRole('heading', { name: 'Halaman Tidak Ditemukan (404)' }),
    ).toBeTruthy();
  });

  it('memanggil API memakai path relatif dan menerima respons MSW', async () => {
    const result = await apiFetch<{ status: string; db: string }>('/health');
    expect(result.data).toEqual({ status: 'ok', db: 'ok' });
    expect(result.meta.data_simulasi).toBe(false);
  });
});
