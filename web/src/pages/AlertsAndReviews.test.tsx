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

describe('Halaman Peringatan dan Tab Hasil Perlu Ditinjau (T-13)', () => {
  it('menampilkan peringatan aktif, riwayat selesai, filter wilayah, dan ikon+teks pada /peringatan (F-06 d, TC-UI-11)', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('petani_sleman_1');
    renderAt('/peringatan');

    expect(await screen.findByRole('heading', { name: 'Peringatan Dini' })).toBeTruthy();
    const activeTable = await screen.findByRole('table');
    expect(within(activeTable).getByText(/Titik Ngemplak/i)).toBeTruthy();
    expect(within(activeTable).getByText(/Titik Kretek/i)).toBeTruthy();
    expect(within(activeTable).getByText(/Prediksi panen Jagung/i)).toBeTruthy();
    expect(within(activeTable).getAllByText('Risiko Tinggi').length).toBeGreaterThan(0);

    // Pindah ke tab Riwayat (Selesai)
    await user.click(screen.getByRole('tab', { name: 'Riwayat (Selesai)' }));
    const historyTable = await screen.findByRole('table');
    expect(within(historyTable).getByText(/Titik Temon/i)).toBeTruthy();

    // Filter Kota Yogyakarta -> kosong
    await user.selectOptions(screen.getByLabelText('Filter Wilayah'), 'reg-kota-yk');
    expect(
      await screen.findByText('Belum ada riwayat peringatan yang selesai untuk wilayah ini.'),
    ).toBeTruthy();
  });

  it('menyembunyikan tab tinjauan dari Petani dan membatasi aksi Penyuluh hanya ke Hitung ulang (TC-AKS-24)', async () => {
    const user = userEvent.setup();

    // Petani mengakses /laporan?tab=tinjau -> tetap melihat Laporan Saya tanpa tab tinjauan
    setMockSessionByUsername('petani_sleman_1');
    const viewPetani = renderAt('/laporan?tab=tinjau');
    expect(await screen.findByRole('heading', { name: 'Laporan Saya' })).toBeTruthy();
    expect(screen.queryByRole('tab', { name: 'Hasil perlu ditinjau' })).toBeNull();
    viewPetani.unmount();

    // Penyuluh Sleman melihat hanya item Sleman + Hitung ulang, tanpa Tarik kembali / Loloskan / status Normal
    setMockSessionByUsername('penyuluh_sleman');
    renderAt('/laporan?tab=tinjau');
    expect(await screen.findByRole('heading', { name: 'Hasil Perlu Ditinjau' })).toBeTruthy();

    const table = await screen.findByRole('table');
    expect(within(table).getAllByText('Kabupaten Sleman').length).toBeGreaterThan(0);
    expect(within(table).queryByText('Kabupaten Bantul')).toBeNull();
    expect(within(table).queryByRole('button', { name: 'Tarik kembali' })).toBeNull();
    expect(within(table).queryByRole('button', { name: 'Loloskan' })).toBeNull();
    expect(screen.getByLabelText('Status Tinjauan').textContent).not.toContain('Normal');

    // Klik Hitung ulang pada baris pertama
    const recalcButtons = within(table).getAllByRole('button', { name: 'Hitung ulang' });
    await user.click(recalcButtons[0]!);
    expect(await screen.findByText(/telah dijalankan dengan rumus tetap/i)).toBeTruthy();
  });

  it('memungkinkan Admin Tarik kembali dan Loloskan hasil dengan alasan wajib >= 5 karakter (TC-ANL-08, 09)', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('admin_sipanen');
    renderAt('/laporan?tab=tinjau');

    const table = await screen.findByRole('table');
    expect(within(table).getAllByText('Kabupaten Sleman').length).toBeGreaterThan(0);
    expect(within(table).getAllByText('Kabupaten Bantul').length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Status Tinjauan').textContent).toContain('Normal');

    // 1. Tarik kembali dengan validasi alasan wajib (TC-ANL-08)
    const withdrawButtons = within(table).getAllByRole('button', { name: 'Tarik kembali' });
    await user.click(withdrawButtons[0]!);

    const withdrawDialog = await screen.findByRole('dialog', {
      name: 'Tarik Kembali Hasil Analitik',
    });
    await user.click(within(withdrawDialog).getByRole('button', { name: 'Tarik Kembali' }));
    expect(within(withdrawDialog).getByText(HARVEST_ERRORS.reasonRequired)).toBeTruthy();

    await user.type(
      within(withdrawDialog).getByLabelText('Alasan penarikan kembali'),
      'Anomali input sementara sedang diperiksa tim penyuluh.',
    );
    await user.click(within(withdrawDialog).getByRole('button', { name: 'Tarik Kembali' }));
    expect(await screen.findByText(/berhasil ditarik kembali/i)).toBeTruthy();

    // 2. Loloskan hasil dengan alasan wajib (TC-ANL-09)
    const updatedTable = await screen.findByRole('table');
    const approveButtons = within(updatedTable).getAllByRole('button', { name: 'Loloskan' });
    await user.click(approveButtons[0]!);

    const approveDialog = await screen.findByRole('dialog', { name: 'Loloskan Hasil Analitik' });
    await user.type(
      within(approveDialog).getByLabelText('Alasan pelolosan hasil'),
      'Hasil ekstrem terkonfirmasi sesuai laporan lapangan.',
    );
    await user.click(within(approveDialog).getByRole('button', { name: 'Loloskan Hasil' }));
    expect(await screen.findByText(/berhasil diloloskan menjadi Normal/i)).toBeTruthy();
  });
});
