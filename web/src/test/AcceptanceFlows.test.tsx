import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../contexts/AuthContext';
import { MOCK_DEMO_PASSWORD } from '../mocks/data/users';
import { setMockSessionByUsername } from '../mocks/state';
import { AppRoutes } from '../router';

function renderApp(initialPath: string) {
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

describe('Alur Penerimaan Terintegrasi FE Bagian 23 (T-18)', () => {
  it('Alur 1: / -> /login -> /dashboard -> klik banner Risiko Tinggi -> /peringatan tanpa bunyi/notifikasi (TC-AUT-01, TC-UI-11)', async () => {
    const user = userEvent.setup();
    const notificationSpy = vi.fn();
    const originalNotification = globalThis.Notification;
    Object.defineProperty(globalThis, 'Notification', {
      configurable: true,
      writable: true,
      value: notificationSpy,
    });

    try {
      renderApp('/');

      // Pengunjung diarahkan ke /login
      expect(await screen.findByRole('heading', { name: 'Masuk ke SIPANEN' })).toBeTruthy();
      await user.type(screen.getByLabelText('Username'), 'petani_sleman_1');
      await user.type(screen.getByLabelText('Password'), MOCK_DEMO_PASSWORD);
      await user.click(screen.getByRole('button', { name: 'Masuk' }));

      // Masuk /dashboard, lihat banner Risiko Tinggi Sleman, lalu klik tautan ke /peringatan
      expect(await screen.findByRole('heading', { name: 'Dashboard Wilayah' })).toBeTruthy();
      const alertLink = await screen.findByRole('link', { name: /Lihat Peringatan/i });
      await user.click(alertLink);

      expect(await screen.findByRole('heading', { name: 'Peringatan Dini' })).toBeTruthy();
      expect(screen.getAllByText('Risiko Tinggi').length).toBeGreaterThan(0);

      // Peringatan hanya banner dan daftar, tidak pernah memicu Notification browser (TC-UI-11)
      expect(notificationSpy).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(globalThis, 'Notification', {
        configurable: true,
        writable: true,
        value: originalNotification,
      });
    }
  });

  it('Alur 2: Petani input panen -> riwayat tanpa Ubah/Hapus/revisi -> kirim laporan -> tampil di /laporan (F-03, TC-AKS-15, TC-AKS-22)', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('petani_sleman_1');
    renderApp('/input-panen');

    expect(await screen.findByRole('heading', { name: 'Input Data Panen' })).toBeTruthy();
    await user.selectOptions(screen.getByLabelText('Komoditas'), 'com-padi');
    await user.clear(screen.getByLabelText('Tanggal Panen'));
    await user.type(screen.getByLabelText('Tanggal Panen'), '2026-12-12');
    await user.type(screen.getByLabelText(/Luas Panen/i), '0,85');
    await user.type(screen.getByLabelText(/Jumlah Hasil Panen/i), '4600');
    await user.click(screen.getByRole('button', { name: 'Kirim Data' }));

    expect(await screen.findByText('Data panen berhasil dikirim')).toBeTruthy();

    // Pindah ke Riwayat Input: data tampil, tanpa tombol Ubah/Hapus, tanpa riwayat revisi
    await user.click(screen.getByRole('link', { name: /Riwayat Input/i }));
    expect(await screen.findByRole('heading', { name: 'Riwayat Input Panen' })).toBeTruthy();
    const table = await screen.findByRole('table');
    expect(within(table).getByText(/4\.600/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Hapus' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Ubah' })).toBeNull();
    expect(screen.queryByText(/old_values|new_values|Revisi Catatan/i)).toBeNull();
  });

  it('Alur 3 + regression-2026-12-16-mandatory-password-footer-lock: Admin atur password sementara -> /akun?wajib=1 terkunci penuh termasuk footer -> ganti password -> /dashboard (TC-AUT-06)', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('admin_sipanen');
    renderApp('/admin/pengguna');

    expect(await screen.findByRole('heading', { name: 'Admin: Pengguna' })).toBeTruthy();
    const table = await screen.findByRole('table');
    const farmerRow = within(table).getByText('Petani Demo Sleman 1').closest('tr');
    expect(farmerRow).toBeTruthy();

    // Admin mengatur password sementara untuk petani_sleman_1
    await user.click(
      within(farmerRow as HTMLElement).getByRole('button', { name: 'Password Sementara' }),
    );
    const modal = await screen.findByRole('dialog');
    await user.type(within(modal).getByLabelText('Password Sementara Baru'), 'Sementara1');
    await user.click(within(modal).getByRole('button', { name: 'Simpan Perubahan' }));
    expect(await screen.findByText(/Password sementara berhasil diatur/i)).toBeTruthy();

    // Admin keluar lalu pengguna login memakai password sementara
    await user.click(screen.getByRole('button', { name: 'Keluar' }));
    expect(await screen.findByRole('heading', { name: 'Masuk ke SIPANEN' })).toBeTruthy();

    await user.type(screen.getByLabelText('Username'), 'petani_sleman_1');
    await user.type(screen.getByLabelText('Password'), 'Sementara1');
    await user.click(screen.getByRole('button', { name: 'Masuk' }));

    // Terkunci di /akun?wajib=1: semua menu navbar & tautan footer tertutup, hanya Keluar yang tersedia
    expect(await screen.findByRole('heading', { name: 'Wajib Ganti Password' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Dashboard' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Tentang' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Panduan' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Kebijakan Privasi' })).toBeNull();
    expect(screen.queryByText('Data simulasi')).toBeNull();
    expect(screen.getByRole('button', { name: 'Keluar' })).toBeTruthy();

    // Ganti password -> terbuka kembali ke /dashboard
    await user.type(screen.getByLabelText('Password Saat Ini'), 'Sementara1');
    await user.type(screen.getByLabelText('Password Baru'), 'PasswordBaru9');
    await user.type(screen.getByLabelText('Konfirmasi Password Baru'), 'PasswordBaru9');
    await user.click(screen.getByRole('button', { name: 'Simpan Password Baru' }));

    expect(await screen.findByRole('heading', { name: 'Dashboard Wilayah' })).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Dashboard' }).length).toBeGreaterThan(0);
  });
});
