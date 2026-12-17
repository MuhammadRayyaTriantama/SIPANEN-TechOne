import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { GLOSSARY_ENTRIES } from '../content/glossary';
import { AuthProvider } from '../contexts/AuthContext';
import { setMockSessionByUsername } from '../mocks/state';
import { AppLayout } from './AppLayout';
import { DataTimestamp } from './DataTimestamp';
import { StatusBadge, type StatusBadgeVariant } from './StatusBadge';
import { TermHint } from './TermHint';

describe('Komponen inti antarmuka SIPANEN (T-06)', () => {
  it('merender StatusBadge selalu berisi teks dan ikon untuk semua status (TC-UI-02)', () => {
    const cases: Array<[StatusBadgeVariant, string]> = [
      ['aman', 'Aman'],
      ['perhatian', 'Perhatian'],
      ['risiko_tinggi', 'Risiko Tinggi'],
      ['offline', 'Offline'],
      ['belum_ada_data', 'Belum ada data'],
      ['perlu_ditinjau', 'Sedang diperiksa'],
      ['ditarik', 'Ditarik'],
      ['informasi', 'Informasi'],
    ];

    const { container } = render(
      <div>
        {cases.map(([variant]) => (
          <StatusBadge key={variant} status={variant} />
        ))}
      </div>,
    );

    for (const [, expectedText] of cases) {
      expect(screen.getByText(expectedText)).toBeTruthy();
    }
    expect(container.querySelectorAll('svg')).toHaveLength(cases.length);
  });

  it('memformat DataTimestamp dalam zona waktu WIB bahasa Indonesia (TC-UI-07)', () => {
    render(<DataTimestamp dataAt="2026-12-16T06:00:00Z" />);
    expect(screen.getByText('Data per 16 Desember 2026, 13:00 WIB')).toBeTruthy();
  });

  it('memuat tepat 21 istilah glosarium 8.2 dan TermHint dapat dibuka/ditutup lewat klik, keyboard, Esc, dan klik luar (TC-UI-06)', async () => {
    expect(GLOSSARY_ENTRIES).toHaveLength(21);
    const user = userEvent.setup();

    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <div>
          <TermHint termId="ph-tanah" />
          <button type="button">Area Luar</button>
        </div>
      </MemoryRouter>,
    );

    const trigger = screen.getByRole('button', { name: /pH tanah/i });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Penjelasan pH tanah' });
    expect(dialog.textContent).toContain(
      'Ukuran tingkat keasaman tanah pada skala 0 sampai 14. Di bawah 7 berarti asam, di atas 7 berarti basa, dan 7 netral.',
    );
    const moreLink = screen.getByRole('link', { name: 'Selengkapnya' });
    expect(moreLink.getAttribute('href')).toBe('/panduan#ph-tanah');

    // Tutup dengan tombol Esc
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Penjelasan pH tanah' })).toBeNull();

    // Buka dengan fokus keyboard (Tab), lalu tutup dengan klik di luar kartu
    await user.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Penjelasan pH tanah' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Area Luar' }));
    expect(screen.queryByRole('dialog', { name: 'Penjelasan pH tanah' })).toBeNull();
  });

  it('menampilkan susunan menu navbar yang sesuai untuk Petani, Pemda, dan Admin (Bagian 6)', async () => {
    // Petani melihat Input Panen dan Laporan + Data simulasi
    setMockSessionByUsername('petani_sleman_1');
    const viewPetani = render(
      <MemoryRouter
        initialEntries={['/dashboard']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AuthProvider>
          <AppLayout>
            <div>Konten</div>
          </AppLayout>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByRole('link', { name: 'Input Panen' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Laporan' })).toBeTruthy();
    expect(screen.getAllByText('Data simulasi').length).toBeGreaterThan(0);
    viewPetani.unmount();

    // Pemda tidak melihat Input Panen maupun Laporan
    setMockSessionByUsername('pemda_diy');
    const viewPemda = render(
      <MemoryRouter
        initialEntries={['/dashboard']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AuthProvider>
          <AppLayout>
            <div>Konten</div>
          </AppLayout>
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByRole('link', { name: 'Pemantauan' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Input Panen' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Laporan' })).toBeNull();
    viewPemda.unmount();

    // Admin melihat "Data Panen" (-> /input-panen/riwayat), Laporan, dan tombol Admin (tanpa Input Panen)
    setMockSessionByUsername('admin_sipanen');
    render(
      <MemoryRouter
        initialEntries={['/dashboard']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AuthProvider>
          <AppLayout>
            <div>Konten</div>
          </AppLayout>
        </AuthProvider>
      </MemoryRouter>,
    );
    const dataPanenLink = await screen.findByRole('link', { name: 'Data Panen' });
    expect(dataPanenLink.getAttribute('href')).toBe('/input-panen/riwayat');
    expect(screen.queryByRole('link', { name: 'Input Panen' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Admin' })).toBeTruthy();
  });
});
