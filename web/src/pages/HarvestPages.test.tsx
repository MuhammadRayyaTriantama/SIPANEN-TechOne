import { fireEvent, render, screen, within } from '@testing-library/react';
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

describe('Halaman Input Panen dan Riwayat Input (T-08 / F-03 a-d)', () => {
  it('menampilkan seluruh pesan validasi F-03 b secara persis pada setiap kondisi gagal (TC-UI-04)', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('petani_sleman_1');
    renderAt('/input-panen');

    const submitBtn = await screen.findByRole('button', { name: 'Kirim Data' });
    await user.click(submitBtn);

    expect(screen.getByText(HARVEST_ERRORS.commodity)).toBeTruthy();
    expect(screen.getByText(HARVEST_ERRORS.areaHa)).toBeTruthy();
    expect(screen.getByText(HARVEST_ERRORS.quantityKg)).toBeTruthy();

    // Uji tanggal masa depan, luas > 100 ha, dan jumlah bukan angka
    const dateInput = screen.getByLabelText('Tanggal Panen');
    fireEvent.change(dateInput, { target: { value: '2099-01-01' } });
    await user.type(screen.getByLabelText(/Luas Panen/i), '101');
    await user.type(screen.getByLabelText(/Jumlah Hasil Panen/i), 'abc');
    await user.click(submitBtn);

    expect(screen.getByText(HARVEST_ERRORS.harvestDate)).toBeTruthy();
    expect(screen.getByText(HARVEST_ERRORS.areaHa)).toBeTruthy();
    expect(screen.getByText(HARVEST_ERRORS.quantityKg)).toBeTruthy();

    // Uji tanggal lebih dari 365 hari lalu, luas 0, dan jumlah 0
    fireEvent.change(dateInput, { target: { value: '2020-01-01' } });
    await user.clear(screen.getByLabelText(/Luas Panen/i));
    await user.type(screen.getByLabelText(/Luas Panen/i), '0');
    await user.clear(screen.getByLabelText(/Jumlah Hasil Panen/i));
    await user.type(screen.getByLabelText(/Jumlah Hasil Panen/i), '0');
    await user.click(submitBtn);

    expect(screen.getByText(HARVEST_ERRORS.harvestDate)).toBeTruthy();
    expect(screen.getByText(HARVEST_ERRORS.areaHa)).toBeTruthy();
    expect(screen.getByText(HARVEST_ERRORS.quantityKg)).toBeTruthy();
  });

  it('mengirim data panen Petani dengan desimal koma lalu menampilkan riwayat tanpa tombol Ubah/Hapus atau nama petani lain', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('petani_sleman_1');
    renderAt('/input-panen');

    await user.selectOptions(await screen.findByLabelText(/Komoditas/i), 'com-jagung');
    await user.type(screen.getByLabelText(/Luas Panen/i), '0,75');
    await user.type(screen.getByLabelText(/Jumlah Hasil Panen/i), '3500');
    await user.type(screen.getByLabelText(/Catatan/i), 'Panen jagung kering');
    await user.click(screen.getByRole('button', { name: 'Kirim Data' }));

    expect(await screen.findByText('Data panen berhasil dikirim')).toBeTruthy();

    // Pindah ke halaman riwayat
    await user.click(screen.getByRole('link', { name: 'Buka Riwayat' }));
    expect(await screen.findByRole('heading', { name: 'Riwayat Input Panen' })).toBeTruthy();
    expect((await screen.findAllByText('Jagung')).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Dikirim: .* WIB/).length).toBeGreaterThan(0);

    // Petani tidak melihat tombol Ubah/Hapus dan tidak melihat data petani lain (TC-AKS-15)
    expect(screen.queryByRole('button', { name: /ubah|hapus/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /ubah/i })).toBeNull();
    expect(screen.queryByText('Petani Demo Bantul 1')).toBeNull();
  });

  it('memungkinkan Penyuluh memilih petani di kabupaten penugasan saja, mengirim data, dan menyaring riwayat per komoditas', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('penyuluh_sleman');
    renderAt('/input-panen');

    const farmerSelect = await screen.findByLabelText(/Pilih Petani/i);
    // Hanya petani Sleman, bukan Bantul, dan tanpa nomor telepon
    expect(farmerSelect.textContent).toContain('Petani Demo Sleman 2');
    expect(farmerSelect.textContent).not.toContain('Petani Demo Bantul 1');
    expect(farmerSelect.textContent).not.toContain('0812');

    await user.selectOptions(farmerSelect, 'u-petani-sleman-2');
    await user.selectOptions(screen.getByLabelText(/Komoditas/i), 'com-cabai-merah');
    await user.type(screen.getByLabelText(/Luas Panen/i), '0.4');
    await user.type(screen.getByLabelText(/Jumlah Hasil Panen/i), '2800');
    await user.click(screen.getByRole('button', { name: 'Kirim Data' }));

    expect(await screen.findByText('Data panen berhasil dikirim')).toBeTruthy();

    await user.click(screen.getByRole('link', { name: 'Buka Riwayat' }));
    expect((await screen.findAllByText('Petani Demo Sleman 2')).length).toBeGreaterThan(0);

    // Filter hanya Cabai merah (cek isi tabel riwayat, bukan <option> pada dropdown)
    await user.selectOptions(screen.getByLabelText('Filter Komoditas'), 'com-cabai-merah');
    expect(await screen.findByText('Total catatan: 2')).toBeTruthy();
    const table = screen.getByRole('table');
    expect(within(table).getAllByText('Cabai merah').length).toBeGreaterThan(0);
    expect(within(table).queryByText('Padi (gabah)')).toBeNull();
  });

  it('menampilkan riwayat lintas wilayah bagi Admin tanpa tombol Input Data Panen', async () => {
    setMockSessionByUsername('admin_sipanen');
    renderAt('/input-panen/riwayat');

    expect(await screen.findByRole('heading', { name: 'Data Panen' })).toBeTruthy();
    expect((await screen.findAllByText('Petani Demo Sleman 1')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Petani Demo Bantul 1').length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: 'Input Data Panen' })).toBeNull();
  });
});
