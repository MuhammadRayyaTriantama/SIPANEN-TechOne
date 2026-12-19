import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../contexts/AuthContext';
import { MOCK_DEMO_PASSWORD } from '../mocks/data/users';
import { mockStore, setMockSessionByUsername } from '../mocks/state';
import { AppRoutes } from '../router';
import { PASSWORD_RULE_MESSAGE } from '../utils/password';

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="current-url">{`${location.pathname}${location.search}`}</output>;
}

function renderAppAt(path: string) {
  return render(
    <MemoryRouter
      initialEntries={[path]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider>
        <AppRoutes />
        <LocationProbe />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Autentikasi, ganti password, dan penjaga rute SIPANEN (T-03)', () => {
  it('menampilkan teks lupa password, tautan publik, dan tanpa tombol daftar di /login (TC-AUT-05)', async () => {
    renderAppAt('/login');
    expect(
        await screen.findByText('Belum punya akun? Hubungi Administrator. | Lupa password? Hubungi Administrator.'),
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Tentang' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Panduan' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Kebijakan Privasi' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /daftar/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /daftar/i })).toBeNull();
  });

  it('menangani login sukses tanpa menyimpan token di storage, salah password, dan kunci akun 5x (TC-AUT-01)', async () => {
    const user = userEvent.setup();
    renderAppAt('/login');

    const usernameInput = await screen.findByLabelText('Username');
    const passwordInput = screen.getByLabelText('Password');
    const submitBtn = screen.getByRole('button', { name: 'Masuk' });

    // 4 kali salah -> pesan standar tanpa membocorkan mana yang salah
    for (let i = 0; i < 4; i += 1) {
      await user.clear(usernameInput);
      await user.clear(passwordInput);
      await user.type(usernameInput, 'petani_sleman_1');
      await user.type(passwordInput, 'salah1234');
      await user.click(submitBtn);
      expect(await screen.findByText('Username atau password salah')).toBeTruthy();
    }

    // Gagal ke-5 -> akun terkunci (423)
    await user.click(submitBtn);
    expect(await screen.findByText(/Akun terkunci sementara/i)).toBeTruthy();

    // Login dengan akun valid lain -> masuk /dashboard tanpa localStorage/sessionStorage
    await user.clear(usernameInput);
    await user.clear(passwordInput);
    await user.type(usernameInput, 'petani_sleman_2');
    await user.type(passwordInput, MOCK_DEMO_PASSWORD);
    await user.click(submitBtn);

    expect(await screen.findByRole('heading', { name: 'Dashboard Wilayah' })).toBeTruthy();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('mengarahkan pengguna ke /login dengan pesan sesi berakhir saat membuka halaman terproteksi tanpa sesi (TC-AUT-02)', async () => {
    renderAppAt('/dashboard');
    expect(await screen.findByRole('heading', { name: 'Masuk ke SIPANEN' })).toBeTruthy();
    expect(screen.getByText('Sesi berakhir, silakan masuk lagi')).toBeTruthy();
  });

  it('menolak password baru lemah dan menerima password valid pada /akun (TC-AUT-04)', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('petani_sleman_1');
    renderAppAt('/akun');

    expect(await screen.findByRole('heading', { name: 'Akun Saya' })).toBeTruthy();
    const currentInput = screen.getByLabelText('Password Saat Ini');
    const newInput = screen.getByLabelText('Password Baru');
    const confirmInput = screen.getByLabelText('Konfirmasi Password Baru');
    const saveBtn = screen.getByRole('button', { name: 'Simpan Password Baru' });

    for (const weak of ['abcdefgh', '12345678', 'abc123']) {
      await user.clear(currentInput);
      await user.clear(newInput);
      await user.clear(confirmInput);
      await user.type(currentInput, MOCK_DEMO_PASSWORD);
      await user.type(newInput, weak);
      await user.type(confirmInput, weak);
      await user.click(saveBtn);
      expect(await screen.findByRole('alert')).toBeTruthy();
      expect(screen.getByRole('alert').textContent).toContain(PASSWORD_RULE_MESSAGE);
    }

    await user.clear(currentInput);
    await user.clear(newInput);
    await user.clear(confirmInput);
    await user.type(currentInput, MOCK_DEMO_PASSWORD);
    await user.type(newInput, 'abcd1234');
    await user.type(confirmInput, 'abcd1234');
    await user.click(saveBtn);
    expect(await screen.findByText('Password berhasil diperbarui.')).toBeTruthy();
  });

  it('memaksa pengguna must_change_password ke /akun?wajib=1, menutup menu lain kecuali Keluar, lalu membuka akses setelah ganti password (TC-AUT-06)', async () => {
    const user = userEvent.setup();
    const target = mockStore.users.find((u) => u.username === 'petani_sleman_1');
    if (target) target.must_change_password = true;

    renderAppAt('/login');
    await user.type(await screen.findByLabelText('Username'), 'petani_sleman_1');
    await user.type(screen.getByLabelText('Password'), MOCK_DEMO_PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Masuk' }));

    expect(await screen.findByRole('heading', { name: 'Wajib Ganti Password' })).toBeTruthy();
    expect(screen.getByTestId('current-url').textContent).toBe('/akun?wajib=1');
    expect(screen.queryByRole('link', { name: 'Dashboard' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Akun Saya' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Keluar' })).toBeTruthy();

    await user.type(screen.getByLabelText('Password Saat Ini'), MOCK_DEMO_PASSWORD);
    await user.type(screen.getByLabelText('Password Baru'), 'sandiBaru9');
    await user.type(screen.getByLabelText('Konfirmasi Password Baru'), 'sandiBaru9');
    await user.click(screen.getByRole('button', { name: 'Simpan Password Baru' }));

    expect(await screen.findByRole('heading', { name: 'Dashboard Wilayah' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Akun Saya' })).toBeTruthy();
  });

  it('menegakkan penjaga rute sesuai matriks peran Bagian 5 (TC-UI-05)', async () => {
    // Pemda membuka /input-panen -> /403 (TC-UI-05)
    setMockSessionByUsername('pemda_diy');
    const view1 = renderAppAt('/input-panen');
    expect(await screen.findByText('Anda tidak punya izin membuka halaman ini')).toBeTruthy();
    expect(screen.getByTestId('current-url').textContent).toBe('/403');
    view1.unmount();

    // Petani membuka /input-panen/rec-01/ubah -> /403
    setMockSessionByUsername('petani_sleman_1');
    const view2 = renderAppAt('/input-panen/rec-01/ubah');
    expect(await screen.findByText('Anda tidak punya izin membuka halaman ini')).toBeTruthy();
    view2.unmount();

    // Penyuluh membuka /laporan/baru atau /admin/pengguna -> /403
    setMockSessionByUsername('penyuluh_sleman');
    const view3 = renderAppAt('/laporan/baru');
    expect(await screen.findByText('Anda tidak punya izin membuka halaman ini')).toBeTruthy();
    view3.unmount();

    // Admin membuka /input-panen -> /403, tetapi boleh membuka /admin/pengguna
    setMockSessionByUsername('admin_sipanen');
    const view4 = renderAppAt('/input-panen');
    expect(await screen.findByText('Anda tidak punya izin membuka halaman ini')).toBeTruthy();
    view4.unmount();

    renderAppAt('/admin/pengguna');
    expect(await screen.findByRole('heading', { name: 'Admin: Pengguna' })).toBeTruthy();
  });
});
