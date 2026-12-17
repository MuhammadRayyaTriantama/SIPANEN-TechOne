import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../contexts/AuthContext';
import { okJson } from '../mocks/helpers';
import { server } from '../mocks/server';
import { setMockSessionByUsername } from '../mocks/state';
import { AppRoutes } from '../router';
import type { MapBoundariesFeatureCollection, RegionCode } from '../services/types';
import { buildDiyOuterMaskRings } from '../utils/mapGeometry';

function makeBoxFeature(code: RegionCode, name: string, minLng: number, minLat: number) {
  return {
    type: 'Feature' as const,
    properties: { code, name },
    geometry: {
      type: 'Polygon' as const,
      coordinates: [
        [
          [minLng, minLat],
          [minLng + 0.1, minLat],
          [minLng + 0.1, minLat + 0.1],
          [minLng, minLat + 0.1],
          [minLng, minLat],
        ],
      ],
    },
  };
}

// Data poligon kotak sederhana khusus lingkungan tes untuk menguji mode GeoJSON (TC-UI-08)
const TEST_BOUNDARIES: MapBoundariesFeatureCollection = {
  type: 'FeatureCollection',
  features: [
    makeBoxFeature('SLEMAN', 'Kabupaten Sleman', 110.28, -7.78),
    makeBoxFeature('BANTUL', 'Kabupaten Bantul', 110.26, -8.0),
    makeBoxFeature('KULON_PROGO', 'Kabupaten Kulon Progo', 110.05, -7.92),
    makeBoxFeature('GUNUNGKIDUL', 'Kabupaten Gunungkidul', 110.45, -8.02),
    makeBoxFeature('KOTA_YK', 'Kota Yogyakarta', 110.35, -7.83),
  ],
};

function renderMapPage() {
  return render(
    <MemoryRouter
      initialEntries={['/peta']}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Halaman Peta Interaktif DIY dan Grafik (T-14 / F-07)', () => {
  it('menampilkan mode cadangan tanpa GeoJSON dengan 15 marker berbentuk berbeda, popup titik, dan atribusi wajib (TC-UI-09, TC-UI-12)', async () => {
    setMockSessionByUsername('pemda_diy');
    const { container } = renderMapPage();

    expect(await screen.findByRole('heading', { name: 'Peta dan Grafik' })).toBeTruthy();

    // Mode cadangan 404: tanpa error alert, tampil pesan persis "Batas wilayah belum tersedia"
    const mapSection = await screen.findByRole('region', { name: 'Peta interaktif wilayah DIY' });
    expect(mapSection.getAttribute('data-has-boundaries')).toBe('false');
    expect(mapSection.getAttribute('data-diy-mask')).toBe('fallback');
    expect(mapSection.getAttribute('data-max-bounds-locked')).toBe('true');
    expect(screen.getByText('Batas wilayah belum tersedia')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();

    // Atribusi wajib geoBoundaries dan OpenStreetMap (F-07 g, TC-UI-12)
    expect(screen.getByText('Batas wilayah: geoBoundaries (CC BY 4.0)')).toBeTruthy();
    expect(screen.getByText('© OpenStreetMap contributors')).toBeTruthy();

    // 15 marker sensor dengan bentuk berbeda per status (warna + bentuk + teks)
    const markers = container.querySelectorAll('[data-sensor-code]');
    expect(markers.length).toBe(15);
    expect(container.querySelector('[data-sensor-code="SNS-01"]')?.getAttribute('data-shape')).toBe(
      'triangle',
    );
    expect(container.querySelector('[data-sensor-code="SNS-02"]')?.getAttribute('data-shape')).toBe(
      'circle',
    );
    expect(container.querySelector('[data-sensor-code="SNS-05"]')?.getAttribute('data-shape')).toBe(
      'square',
    );
    expect(container.querySelector('[data-sensor-code="SNS-03"]')?.getAttribute('data-shape')).toBe(
      'octagon',
    );

    // Klik marker membuka popup ringkasan titik (kode, kabupaten, status, nilai terbaru) tanpa lokasi/nama petani
    const sns01Marker = container.querySelector('[data-sensor-code="SNS-01"]');
    expect(sns01Marker).toBeTruthy();
    fireEvent.click(sns01Marker as Element);

    expect(await screen.findByText('SNS-01 · Titik Ngemplak')).toBeTruthy();
    expect(screen.getByText('16,4%')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Detail titik' }).getAttribute('href')).toBe(
      '/pemantauan/SNS-01',
    );
    expect(screen.queryByText(/Petani Demo/i)).toBeNull();

    // Lencana Data simulasi dan keterangan Data per ... WIB
    expect(screen.getAllByText('Data simulasi').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Data per .* WIB/).length).toBeGreaterThan(0);
  });

  it('menampilkan topeng putih di luar DIY, batas 5 wilayah berstatus, dan kunci batas peta saat GeoJSON tersedia (TC-UI-08)', async () => {
    server.use(http.get('/api/v1/map/boundaries', () => okJson(TEST_BOUNDARIES)));

    setMockSessionByUsername('pemda_diy');
    const { container } = renderMapPage();

    const mapSection = await screen.findByRole('region', { name: 'Peta interaktif wilayah DIY' });
    expect(mapSection.getAttribute('data-has-boundaries')).toBe('true');
    expect(mapSection.getAttribute('data-diy-mask')).toBe('active');
    expect(mapSection.getAttribute('data-max-bounds-locked')).toBe('true');
    expect(screen.queryByText('Batas wilayah belum tersedia')).toBeNull();

    // Pane topeng putih dan pane batas kabupaten dirender di dalam peta Leaflet
    expect(container.querySelector('.leaflet-diy-mask-pane-pane')).toBeTruthy();
    expect(container.querySelector('.leaflet-diy-boundaries-pane-pane')).toBeTruthy();

    // Label wilayah dan teks status tergabung dari GET /regions
    expect(screen.getByText('Sleman')).toBeTruthy();
    expect(screen.getByText('Bantul')).toBeTruthy();
    expect(screen.getAllByText('Belum ada data').length).toBeGreaterThan(0);

    // Fungsi pembuat topeng menghasilkan 1 cincin dunia + 5 lubang wilayah DIY
    const maskRings = buildDiyOuterMaskRings(TEST_BOUNDARIES);
    expect(maskRings.length).toBe(6);
  });

  it('menampilkan grafik batang panen, garis harga, dan garis sensor sesuai filter serta fallback Kota Yogyakarta (F-07 e, TC-ANL-05)', async () => {
    const user = userEvent.setup();
    setMockSessionByUsername('petani_sleman_1');
    renderMapPage();

    // Default wilayah Sleman -> 3 grafik tampil (panen bulanan, harga 52 minggu, sensor 24 jam)
    expect(
      await screen.findByRole('region', { name: 'Grafik hasil panen bulanan Padi (gabah)' }),
    ).toBeTruthy();
    expect(
      await screen.findByRole('region', { name: 'Grafik harga 52 minggu Padi (gabah)' }),
    ).toBeTruthy();
    expect(
      await screen.findByRole('region', { name: 'Grafik tren sensor Kabupaten Sleman' }),
    ).toBeTruthy();

    // Ganti komoditas ke Cabai merah -> judul grafik panen & harga mengikuti filter
    await user.selectOptions(screen.getByLabelText('Komoditas'), 'com-cabai-merah');
    expect(
      await screen.findByRole('region', { name: 'Grafik hasil panen bulanan Cabai merah' }),
    ).toBeTruthy();
    expect(
      await screen.findByRole('region', { name: 'Grafik harga 52 minggu Cabai merah' }),
    ).toBeTruthy();

    // Ganti wilayah ke Kota Yogyakarta -> fallback tanpa angka 0 palsu
    await user.selectOptions(screen.getByLabelText('Wilayah DIY'), 'reg-kota-yk');
    expect(
      await screen.findByRole('region', { name: 'Grafik tren wilayah tanpa data' }),
    ).toBeTruthy();
    expect(screen.getByText('Belum ada data untuk wilayah ini')).toBeTruthy();
    expect((screen.getByLabelText('Komoditas') as HTMLSelectElement).disabled).toBe(true);
  });
});
