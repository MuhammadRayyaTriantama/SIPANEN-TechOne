import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../contexts/AuthContext';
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

describe('Penyempurnaan Aksesibilitas, 360px, dan Halaman 403/404 (T-17)', () => {
  it('merender halaman /403 dengan pesan persis spesifikasi dan tautan adaptif sesuai status login', async () => {
    const guestView = renderAt('/403');
    expect(await screen.findByRole('heading', { name: 'Akses Ditolak (403)' })).toBeTruthy();
    expect(screen.getByText('Anda tidak punya izin membuka halaman ini')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ke Halaman Masuk' }).getAttribute('href')).toBe(
      '/login',
    );
    expect(screen.queryByText('Data simulasi')).toBeNull();
    guestView.unmount();

    setMockSessionByUsername('pemda_diy');
    renderAt('/input-panen');
    expect(await screen.findByRole('heading', { name: 'Akses Ditolak (403)' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Kembali ke Dashboard' }).getAttribute('href')).toBe(
      '/dashboard',
    );
  });

  it('merender halaman /404 untuk rute tidak dikenal dengan landmark tunggal dan tautan kembali', async () => {
    setMockSessionByUsername('petani_sleman_1');
    const { container } = renderAt('/rute-tidak-tersedia-404');

    expect(
      await screen.findByRole('heading', { name: 'Halaman Tidak Ditemukan (404)' }),
    ).toBeTruthy();
    expect(screen.getByText('Halaman tidak ditemukan.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Kembali ke Dashboard' }).getAttribute('href')).toBe(
      '/dashboard',
    );

    // Landmark tunggal dan tautan skip-to-content tersedia untuk pengguna keyboard
    expect(screen.getAllByRole('banner').length).toBe(1);
    expect(screen.getAllByRole('main').length).toBe(1);
    expect(screen.getAllByRole('contentinfo').length).toBe(1);
    expect(screen.getByRole('link', { name: 'Lewati ke konten utama' }).getAttribute('href')).toBe(
      '#main-content',
    );

    // Pembungkus memakai overflow-x-clip agar layar 360px bebas gulir horizontal tanpa mematahkan sticky
    expect(container.querySelector('.overflow-x-clip')).toBeTruthy();
  });

  it('menutup dropdown Admin dan menu seluler pada Navbar melalui tombol Escape serta klik di luar', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('admin_sipanen');
    renderAt('/dashboard');

    const adminToggle = await screen.findByRole('button', { name: 'Admin' });
    expect(adminToggle.getAttribute('aria-haspopup')).toBe('true');
    expect(adminToggle.getAttribute('aria-expanded')).toBe('false');

    await user.click(adminToggle);
    expect(adminToggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('link', { name: 'Pengguna' })).toBeTruthy();

    // Tekan Escape -> dropdown Admin tertutup
    await user.keyboard('{Escape}');
    expect(adminToggle.getAttribute('aria-expanded')).toBe('false');

    // Buka lagi lalu klik di luar -> dropdown Admin tertutup
    await user.click(adminToggle);
    expect(adminToggle.getAttribute('aria-expanded')).toBe('true');
    await user.click(screen.getByRole('main'));
    expect(adminToggle.getAttribute('aria-expanded')).toBe('false');

    // Buka menu seluler lalu tutup dengan Escape
    const mobileToggle = screen.getByRole('button', { name: 'Buka menu navigasi' });
    await user.click(mobileToggle);
    expect(mobileToggle.getAttribute('aria-expanded')).toBe('true');
    await user.keyboard('{Escape}');
    expect(mobileToggle.getAttribute('aria-expanded')).toBe('false');
  });
});
