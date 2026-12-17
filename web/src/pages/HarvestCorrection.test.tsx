import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../contexts/AuthContext';
import { setMockSessionByUsername } from '../mocks/state';
import { AppRoutes } from '../router';
import { HARVEST_ERRORS } from '../utils/harvestValidation';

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

describe('Koreksi catatan panen oleh Penyuluh dan Admin (T-11 / F-03 e-h)', () => {
  it('mewajibkan alasan >= 5 karakter saat Penyuluh mengubah catatan dan memperbarui nilai di riwayat (TC-AKS-17, 18)', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('penyuluh_sleman');
    renderAt('/input-panen/riwayat');

    const table = await screen.findByRole('table');
    const ubahLinks = within(table).getAllByRole('link', { name: 'Ubah' });
    await user.click(ubahLinks[0]!);

    expect(await screen.findByRole('heading', { name: 'Ubah Catatan Panen' })).toBeTruthy();

    const qtyInput = await screen.findByLabelText(/Jumlah Hasil Panen/i);
    const reasonInput = screen.getByLabelText('Alasan perubahan');
    const saveBtn = screen.getByRole('button', { name: 'Simpan Perubahan' });

    // Alasan kurang dari 5 karakter ditolak dengan pesan persis F-03 f
    await user.type(reasonInput, 'abc');
    await user.click(saveBtn);
    expect(screen.getByText(HARVEST_ERRORS.reasonRequired)).toBeTruthy();

    // Ubah nilai panen dan masukkan alasan valid
    await user.clear(qtyInput);
    await user.type(qtyInput, '4750');
    await user.clear(reasonInput);
    await user.type(reasonInput, 'Koreksi sesuai catatan timbangan ulang kelompok tani');
    await user.click(saveBtn);

    expect(await screen.findByText(/Perubahan catatan panen berhasil disimpan/i)).toBeTruthy();
    const updatedTable = await screen.findByRole('table');
    expect(within(updatedTable).getByText('4.750 kg')).toBeTruthy();
  });

  it('menampilkan 404 saat Penyuluh membuka catatan di luar kabupaten penugasan (TC-AKS-19)', async () => {
    setMockSessionByUsername('penyuluh_sleman');
    renderAt('/input-panen/rec-04/ubah');

    expect(
      await screen.findByRole('heading', { name: 'Catatan Panen Tidak Ditemukan' }),
    ).toBeTruthy();
    expect(
      screen.getByText(/Catatan panen tidak ditemukan atau berada di luar wilayah penugasan Anda/i),
    ).toBeTruthy();
  });

  it('menghapus lunak catatan lewat modal beralasan wajib dan menghilangkan baris dari daftar (TC-AKS-21)', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('admin_sipanen');
    renderAt('/input-panen/riwayat');

    expect(await screen.findByText('Total catatan: 6')).toBeTruthy();
    const table = screen.getByRole('table');
    const hapusButtons = within(table).getAllByRole('button', { name: 'Hapus' });
    await user.click(hapusButtons[0]!);

    const dialog = await screen.findByRole('dialog', { name: 'Hapus Catatan Panen' });
    const confirmBtn = within(dialog).getByRole('button', { name: 'Hapus Catatan' });

    // Tolak alasan kosong
    await user.click(confirmBtn);
    expect(within(dialog).getByText(HARVEST_ERRORS.reasonRequired)).toBeTruthy();

    // Isi alasan valid dan konfirmasi hapus lunak
    await user.type(
      within(dialog).getByLabelText('Alasan penghapusan'),
      'Catatan ganda yang diinput dua kali oleh petani',
    );
    await user.click(confirmBtn);

    expect(await screen.findByText(/Catatan panen berhasil dihapus/i)).toBeTruthy();
    expect(await screen.findByText('Total catatan: 5')).toBeTruthy();
  });

  it('menyembunyikan tombol Ubah/Hapus bagi Petani dan mengarahkan akses ubah ke /403 (TC-AKS-15)', async () => {
    setMockSessionByUsername('petani_sleman_1');
    const view1 = renderAt('/input-panen/riwayat');
    await screen.findByRole('table');
    expect(screen.queryByRole('link', { name: 'Ubah' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Hapus' })).toBeNull();
    view1.unmount();

    renderAt('/input-panen/rec-01/ubah');
    expect(await screen.findByText('Anda tidak punya izin membuka halaman ini')).toBeTruthy();
  });
});
