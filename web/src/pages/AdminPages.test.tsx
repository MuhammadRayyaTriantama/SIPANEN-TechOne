import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../contexts/AuthContext';
import { setMockSessionByUsername } from '../mocks/state';
import { AppRoutes } from '../router';

function renderAdminRoute(initialPath: string) {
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

describe('Halaman Administrasi SIPANEN (T-15 / F-08)', () => {
  it('mengelola akun pengguna tanpa menampilkan nomor telepon, validasi password F-08 f, dan atur penugasan penyuluh', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('admin_sipanen');
    renderAdminRoute('/admin/pengguna');

    expect(await screen.findByRole('heading', { name: 'Admin: Pengguna' })).toBeTruthy();
    const table = await screen.findByRole('table');

    // Nomor telepon tidak pernah muncul pada daftar pengguna Admin (TC-AKS-07)
    expect(within(table).getByText('Penyuluh Demo Sleman')).toBeTruthy();
    expect(within(table).queryByText(/08120000/)).toBeNull();

    // Buat akun baru -> password lemah ditolak pesan persis F-08 f, lalu password valid berhasil
    await user.click(screen.getByRole('button', { name: 'Buat Akun Baru' }));
    const createDialog = await screen.findByRole('dialog');
    await user.type(within(createDialog).getByLabelText('Username'), 'petani_baru_01');
    await user.type(within(createDialog).getByLabelText('Nama Lengkap'), 'Petani Baru Uji');
    await user.selectOptions(within(createDialog).getByLabelText(/Wilayah Asal/), 'reg-sleman');
    await user.type(within(createDialog).getByLabelText('Password Sementara'), 'abcdefgh');
    await user.click(within(createDialog).getByRole('button', { name: 'Simpan Akun' }));

    expect(
      await within(createDialog).findByText(
        'Password minimal 8 karakter dan harus memuat huruf dan angka',
      ),
    ).toBeTruthy();

    await user.clear(within(createDialog).getByLabelText('Password Sementara'));
    await user.type(within(createDialog).getByLabelText('Password Sementara'), 'Baru1234');
    await user.click(within(createDialog).getByRole('button', { name: 'Simpan Akun' }));

    expect(await screen.findByText(/Akun petani_baru_01 berhasil dibuat/i)).toBeTruthy();
    expect(within(screen.getByRole('table')).getByText('Petani Baru Uji')).toBeTruthy();

    // Atur penugasan penyuluh Sleman agar ditambah Bantul
    await user.selectOptions(screen.getByLabelText('Peran'), 'penyuluh');
    const penyuluhRow = (await screen.findAllByText('Penyuluh Demo Sleman'))[0]?.closest('tr');
    expect(penyuluhRow).toBeTruthy();
    await user.click(within(penyuluhRow as HTMLElement).getByRole('button', { name: 'Penugasan' }));

    const assignDialog = await screen.findByRole('dialog');
    await user.click(within(assignDialog).getByLabelText('Kabupaten Bantul'));
    await user.click(within(assignDialog).getByRole('button', { name: 'Simpan Perubahan' }));

    expect(await screen.findByText('Wilayah penugasan penyuluh berhasil diperbarui.')).toBeTruthy();
  });

  it('menampilkan 15 sensor teknis dan memutar ulang kunci perangkat lewat konfirmasi sekali tampil (/admin/sensor)', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('admin_sipanen');
    renderAdminRoute('/admin/sensor');

    expect(
      await screen.findByRole('heading', { name: 'Admin: Status Teknis Sensor' }),
    ).toBeTruthy();
    const table = await screen.findByRole('table');
    const bodyRows = within(table).getAllByRole('row').slice(1);
    expect(bodyRows.length).toBe(15);

    const sns01Row = within(table).getByText('SNS-01').closest('tr');
    expect(sns01Row).toBeTruthy();
    await user.click(
      within(sns01Row as HTMLElement).getByRole('button', { name: 'Putar ulang kunci' }),
    );

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Konfirmasi Putar Ulang Kunci')).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'Ya, Putar Ulang Kunci' }));

    expect(await within(dialog).findByText('Kunci Perangkat Baru Dibuat')).toBeTruthy();
    expect(within(dialog).getByText(/sk_sns-01_rot_/i)).toBeTruthy();
    expect(within(dialog).getByText(/hanya tampil sekali/i)).toBeTruthy();

    await user.click(within(dialog).getByRole('button', { name: /Selesai/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('menampilkan tab Audit Log & Revisi Catatan Panen (/admin/audit) serta status layanan & backup (/admin/layanan)', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('admin_sipanen');
    renderAdminRoute('/admin/audit');

    expect(
      await screen.findByRole('heading', { name: 'Admin: Audit Log & Revisi Data' }),
    ).toBeTruthy();
    const auditTable = await screen.findByRole('table');
    expect(within(auditTable).getByText('record.update')).toBeTruthy();

    // Pindah ke tab Revisi Catatan Panen
    await user.click(screen.getByRole('tab', { name: 'Revisi Catatan Panen' }));
    const revTable = await screen.findByRole('table');
    expect(within(revTable).getByText('rec-01')).toBeTruthy();
    expect(
      within(revTable).getByText('Penyesuaian hasil timbangan ulang di kelompok tani'),
    ).toBeTruthy();
  });

  it('menampilkan status database, ingest terakhir, job terjadwal, backup harian (/admin/layanan), dan menolak non-admin ke /403', async () => {
    setMockSessionByUsername('admin_sipanen');
    const first = renderAdminRoute('/admin/layanan');

    expect(await screen.findByRole('heading', { name: 'Admin: Status Layanan' })).toBeTruthy();
    expect(await screen.findByText('Terhubung')).toBeTruthy();
    expect(screen.getByText('Backup Terakhir')).toBeTruthy();
    expect(within(screen.getByRole('table')).getByText('db_backup_daily')).toBeTruthy();
    expect(screen.getAllByText(/WIB/).length).toBeGreaterThan(0);

    first.unmount();

    // Non-admin (Penyuluh) diarahkan ke /403 saat membuka /admin/audit (TC-AKS-23)
    setMockSessionByUsername('penyuluh_sleman');
    renderAdminRoute('/admin/audit');
    expect(await screen.findByText('Anda tidak punya izin membuka halaman ini')).toBeTruthy();
  });
});
