import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../contexts/AuthContext';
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

describe('Halaman Laporan Data dan Penanganan (T-12 / F-03 i-l)', () => {
  it('memvalidasi panjang 10-1000 karakter lalu mengirim laporan Petani dengan potret data (TC-LAP-01, 02)', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('petani_sleman_1');
    renderAt('/laporan/baru');

    expect(await screen.findByRole('heading', { name: 'Laporkan Data Tidak Sesuai' })).toBeTruthy();
    expect(
      screen.getByText(
        'Jika data di website berbeda dengan kenyataan di lapangan, tulis di sini. Penyuluh wilayah akan memeriksanya.',
      ),
    ).toBeTruthy();

    const shownInput = await screen.findByLabelText('Yang tampil di website');
    const actualInput = screen.getByLabelText('Kondisi sebenarnya di lapangan');
    const submitBtn = screen.getByRole('button', { name: 'Kirim Laporan' });

    // Kurang dari 10 karakter -> pesan error per field (TC-LAP-02)
    await user.type(shownInput, 'pendek');
    await user.type(actualInput, 'kurang');
    await user.click(submitBtn);
    expect(screen.getByText(/Yang tampil di website wajib diisi/i)).toBeTruthy();
    expect(screen.getByText(/Kondisi sebenarnya di lapangan wajib diisi/i)).toBeTruthy();

    // Isi valid -> pesan sukses persis F-03 i (TC-LAP-01)
    await user.clear(shownInput);
    await user.clear(actualInput);
    await user.type(shownInput, 'Harga gabah di Sleman tertulis Rp 6.900/kg naik.');
    await user.type(actualInput, 'Di tingkat petani desa kami harga gabah masih Rp 6.300/kg.');
    await user.type(screen.getByLabelText(/Nilai menurut Anda/i), 'Rp 6.300/kg');
    await user.click(submitBtn);

    expect(
      await screen.findByText('Laporan terkirim. Penyuluh wilayah akan memeriksa.'),
    ).toBeTruthy();

    // Buka detail laporan baru -> ada potret data & status Baru, tanpa form penanganan/hitung ulang
    await user.click(screen.getByRole('link', { name: 'Lihat Laporan' }));
    expect(await screen.findByRole('heading', { name: /Detail Laporan/i })).toBeTruthy();
    expect(screen.getByText('Potret Data Saat Dilaporkan')).toBeTruthy();
    expect(screen.getAllByText('Baru').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /Hitung ulang wilayah ini/i })).toBeNull();
  });

  it('menampilkan 404 saat Petani atau Penyuluh membuka laporan di luar kewenangannya (TC-LAP-03, 04)', async () => {
    setMockSessionByUsername('petani_sleman_1');
    const view1 = renderAt('/laporan/rep-02');
    expect(await screen.findByRole('heading', { name: 'Laporan Tidak Ditemukan' })).toBeTruthy();
    view1.unmount();

    setMockSessionByUsername('penyuluh_sleman');
    renderAt('/laporan/rep-02');
    expect(await screen.findByRole('heading', { name: 'Laporan Tidak Ditemukan' })).toBeTruthy();
  });

  it('memungkinkan Penyuluh menangani laporan (catatan wajib saat Selesai), menjalankan Hitung ulang tanpa nilai manual, dan tampil ke pelapor (TC-LAP-05, 06, 07)', async () => {
    const user = userEvent.setup();
    const capturedBodies: Array<Record<string, unknown>> = [];

    server.use(
      http.post('/api/v1/regions/:id/recalculate', async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        capturedBodies.push(body);
        return HttpResponse.json(
          { data: { job_run_id: 'job-test-1' }, meta: { data_simulasi: false } },
          { status: 202 },
        );
      }),
    );

    setMockSessionByUsername('penyuluh_sleman');
    const viewPenyuluh = renderAt('/laporan');

    expect(await screen.findByRole('heading', { name: 'Kotak Masuk Laporan Data' })).toBeTruthy();
    // Penyuluh tidak melihat tombol Buat Laporan
    expect(screen.queryByRole('link', { name: 'Buat Laporan' })).toBeNull();

    const detailLinks = await screen.findAllByRole('link', { name: 'Lihat Detail' });
    await user.click(detailLinks[0]!);
    expect(await screen.findByRole('heading', { name: /Detail Laporan/i })).toBeTruthy();

    // Tekan Hitung ulang wilayah ini -> tanpa field nilai manual (TC-LAP-06, 07)
    await user.click(screen.getByRole('button', { name: 'Hitung ulang wilayah ini' }));
    expect(await screen.findByText(/telah dijalankan dengan rumus tetap/i)).toBeTruthy();
    expect(capturedBodies).toHaveLength(1);
    expect(capturedBodies[0]).not.toHaveProperty('predicted_kg');
    expect(capturedBodies[0]).not.toHaveProperty('estimated_price');

    // Ubah status ke Selesai tanpa catatan -> ditolak (TC-LAP-05)
    await user.selectOptions(screen.getByLabelText('Status Laporan'), 'selesai');
    await user.click(screen.getByRole('button', { name: 'Simpan Penanganan' }));
    expect(screen.getByText(/Catatan penanganan wajib diisi minimal 5 karakter/i)).toBeTruthy();

    // Isi catatan penanganan dan simpan
    await user.type(
      screen.getByLabelText(/Catatan Penanganan/i),
      'Sudah dicek di lapangan dan dilakukan hitung ulang wilayah Sleman.',
    );
    await user.click(screen.getByRole('button', { name: 'Simpan Penanganan' }));
    expect(
      await screen.findByText('Status dan catatan penanganan laporan berhasil disimpan.'),
    ).toBeTruthy();
    viewPenyuluh.unmount();

    // Pelapor (petani_sleman_1) melihat status Selesai dan catatan penanganan
    setMockSessionByUsername('petani_sleman_1');
    renderAt('/laporan/rep-01');
    expect(
      await screen.findByText('Sudah dicek di lapangan dan dilakukan hitung ulang wilayah Sleman.'),
    ).toBeTruthy();
    expect(screen.getAllByText('Selesai').length).toBeGreaterThan(0);
  });
});
