import type { CommodityItem, RegionCode, RegionItem, ThresholdItem } from '../../services/types';

// Waktu acuan tetap untuk data tiruan deterministik (16 Desember 2026, 13:00 WIB)
export const MOCK_NOW_ISO = '2026-12-16T06:00:00Z';

export const MOCK_REGIONS: RegionItem[] = [
  {
    id: 'reg-kota-yk',
    code: 'KOTA_YK',
    name: 'Kota Yogyakarta',
    type: 'kota',
    status: 'belum_ada_data',
    has_data: false,
    data_at: null,
  },
  {
    id: 'reg-sleman',
    code: 'SLEMAN',
    name: 'Kabupaten Sleman',
    type: 'kabupaten',
    status: 'risiko_tinggi',
    has_data: true,
    data_at: MOCK_NOW_ISO,
  },
  {
    id: 'reg-bantul',
    code: 'BANTUL',
    name: 'Kabupaten Bantul',
    type: 'kabupaten',
    status: 'perhatian',
    has_data: true,
    data_at: MOCK_NOW_ISO,
  },
  {
    id: 'reg-kulon-progo',
    code: 'KULON_PROGO',
    name: 'Kabupaten Kulon Progo',
    type: 'kabupaten',
    status: 'aman',
    has_data: true,
    data_at: MOCK_NOW_ISO,
  },
  {
    id: 'reg-gunungkidul',
    code: 'GUNUNGKIDUL',
    name: 'Kabupaten Gunungkidul',
    type: 'kabupaten',
    status: 'aman',
    has_data: true,
    data_at: MOCK_NOW_ISO,
  },
];

export const MOCK_COMMODITIES_BASE: Omit<CommodityItem, 'available'>[] = [
  { id: 'com-padi', code: 'PADI', name: 'Padi (gabah)', unit: 'kg' },
  { id: 'com-jagung', code: 'JAGUNG', name: 'Jagung', unit: 'kg' },
  { id: 'com-kedelai', code: 'KEDELAI', name: 'Kedelai', unit: 'kg' },
  { id: 'com-kacang-tanah', code: 'KACANG_TANAH', name: 'Kacang tanah', unit: 'kg' },
  { id: 'com-ubi-kayu', code: 'UBI_KAYU', name: 'Ubi kayu (singkong)', unit: 'kg' },
  { id: 'com-cabai-merah', code: 'CABAI_MERAH', name: 'Cabai merah', unit: 'kg' },
  { id: 'com-bawang-merah', code: 'BAWANG_MERAH', name: 'Bawang merah', unit: 'kg' },
];

// Matriks ketersediaan komoditas per wilayah sesuai Bagian 18.6 (data dummy)
export const REGION_COMMODITY_CODES: Record<RegionCode, string[]> = {
  SLEMAN: ['PADI', 'JAGUNG', 'CABAI_MERAH', 'BAWANG_MERAH'],
  BANTUL: ['PADI', 'JAGUNG', 'KEDELAI', 'KACANG_TANAH', 'CABAI_MERAH', 'BAWANG_MERAH'],
  KULON_PROGO: ['PADI', 'JAGUNG', 'KEDELAI', 'KACANG_TANAH', 'UBI_KAYU', 'CABAI_MERAH'],
  GUNUNGKIDUL: ['PADI', 'JAGUNG', 'KEDELAI', 'KACANG_TANAH', 'UBI_KAYU'],
  KOTA_YK: [],
};

// Ambang sementara Bagian 18.5 — hanya ada di data tiruan MSW, bukan di kode UI
export const MOCK_THRESHOLDS: ThresholdItem[] = [
  {
    variable: 'soil_moisture',
    unit: '%',
    aman_min: 30,
    aman_max: 70,
    perhatian_min: 20,
    perhatian_max: 85,
    note: 'sementara, belum ditetapkan pihak pertanian',
  },
  {
    variable: 'soil_ph',
    unit: 'pH',
    aman_min: 5.5,
    aman_max: 7.5,
    perhatian_min: 5.0,
    perhatian_max: 8.0,
    note: 'sementara, belum ditetapkan pihak pertanian',
  },
  {
    variable: 'temperature',
    unit: '°C',
    aman_min: 20,
    aman_max: 32,
    perhatian_min: 18,
    perhatian_max: 36,
    note: 'sementara, belum ditetapkan pihak pertanian',
  },
  {
    variable: 'air_humidity',
    unit: '%',
    aman_min: 50,
    aman_max: 90,
    perhatian_min: 40,
    perhatian_max: 95,
    note: 'sementara, belum ditetapkan pihak pertanian',
  },
];

export function getRegionById(regionId: string): RegionItem | undefined {
  return MOCK_REGIONS.find((region) => region.id === regionId);
}

export function getCommodityById(
  commodityId: string,
): Omit<CommodityItem, 'available'> | undefined {
  return MOCK_COMMODITIES_BASE.find((item) => item.id === commodityId);
}

export function getCommoditiesForRegion(regionId?: string | null): CommodityItem[] {
  const region = regionId ? getRegionById(regionId) : undefined;
  const availableCodes = region ? new Set(REGION_COMMODITY_CODES[region.code]) : null;

  return MOCK_COMMODITIES_BASE.map((item) => ({
    ...item,
    available: availableCodes ? availableCodes.has(item.code) : true,
  }));
}
