import type { HarvestMonthlyItem, HarvestPredictionItem, RegionCode } from '../../services/types';
import { MOCK_COMMODITIES_BASE, MOCK_REGIONS, REGION_COMMODITY_CODES } from './master';

// Skala produksi (kg/bulan) dan hasil (kg/ha) dummy sesuai Bagian 18.6
const BASE_PRODUCTION_KG: Record<string, number> = {
  PADI: 4400000,
  JAGUNG: 950000,
  KEDELAI: 120000,
  KACANG_TANAH: 110000,
  UBI_KAYU: 1150000,
  CABAI_MERAH: 390000,
  BAWANG_MERAH: 560000,
};

const YIELD_KG_PER_HA: Record<string, number> = {
  PADI: 5500,
  JAGUNG: 5000,
  KEDELAI: 1500,
  KACANG_TANAH: 1500,
  UBI_KAYU: 20000,
  CABAI_MERAH: 8000,
  BAWANG_MERAH: 10000,
};

export const REGION_SCALE_FACTOR: Record<RegionCode, number> = {
  KOTA_YK: 0,
  SLEMAN: 1.05,
  BANTUL: 1.0,
  KULON_PROGO: 0.92,
  GUNUNGKIDUL: 0.88,
};

export interface MockPredictionRecord extends HarvestPredictionItem {
  computed_kg: number;
  review_reason: string | null;
}

// 12 bulan histori panen agregat (Desember 2025 sampai November 2026)
export function createInitialHarvestMonthly(): HarvestMonthlyItem[] {
  const months = [
    '2025-12-01',
    '2026-01-01',
    '2026-02-01',
    '2026-03-01',
    '2026-04-01',
    '2026-05-01',
    '2026-06-01',
    '2026-07-01',
    '2026-08-01',
    '2026-09-01',
    '2026-10-01',
    '2026-11-01',
  ];

  const items: HarvestMonthlyItem[] = [];
  for (const region of MOCK_REGIONS) {
    for (const code of REGION_COMMODITY_CODES[region.code]) {
      const commodity = MOCK_COMMODITIES_BASE.find((c) => c.code === code);
      if (!commodity) continue;
      const baseProd = (BASE_PRODUCTION_KG[code] ?? 100000) * REGION_SCALE_FACTOR[region.code];
      const yieldPerHa = YIELD_KG_PER_HA[code] ?? 5000;

      months.forEach((month, idx) => {
        const seasonal = 1 + 0.25 * Math.sin(((idx + 1) / 6) * Math.PI);
        const productionKg = Math.round(baseProd * seasonal);
        items.push({
          month,
          region_id: region.id,
          commodity_id: commodity.id,
          commodity_name: commodity.name,
          area_ha: Number((productionKg / yieldPerHa).toFixed(2)),
          production_kg: productionKg,
          data_at: '2026-12-01T00:00:00Z',
        });
      });
    }
  }
  return items;
}

// Prediksi 3 bulan setelah Desember 2026, termasuk contoh perlu_ditinjau & ditarik
export function createInitialPredictions(): MockPredictionRecord[] {
  const targetMonths = ['2027-01-01', '2027-02-01', '2027-03-01'];
  const generatedAt = '2026-12-15T18:00:00Z';
  const lastGoodAt = '2026-12-14T18:00:00Z';
  const items: MockPredictionRecord[] = [];

  for (const region of MOCK_REGIONS) {
    for (const code of REGION_COMMODITY_CODES[region.code]) {
      const commodity = MOCK_COMMODITIES_BASE.find((c) => c.code === code);
      if (!commodity) continue;
      const baseProd = (BASE_PRODUCTION_KG[code] ?? 100000) * REGION_SCALE_FACTOR[region.code];

      targetMonths.forEach((targetMonth, idx) => {
        const normalKg = Math.round(baseProd * (1 + (idx - 1) * 0.06));
        const lowKg = Math.round(normalKg * 0.85);
        const highKg = Math.round(normalKg * 1.15);
        const id = `pred-${region.code.toLowerCase()}-${code.toLowerCase()}-${targetMonth.slice(0, 7)}`;
        const base = {
          id,
          region_id: region.id,
          region_name: region.name,
          commodity_id: commodity.id,
          commodity_code: commodity.code,
          commodity_name: commodity.name,
          target_month: targetMonth,
          method: 'rata_rata_musiman_x_tren_x_kondisi_lahan_v1',
          data_at: generatedAt,
        };

        if (region.code === 'SLEMAN' && code === 'CABAI_MERAH' && idx === 0) {
          items.push({
            ...base,
            predicted_kg: normalKg,
            range_low_kg: lowKg,
            range_high_kg: highKg,
            computed_kg: Math.round(normalKg * 3.45),
            review_status: 'perlu_ditinjau',
            review_reason: 'Rasio prediksi terhadap baseline (3,45) melebihi batas atas 3,0.',
            display_note:
              'Hasil terbaru sedang diperiksa. Yang tampil adalah hasil sebelumnya (Data per 15 Desember 2026, 01:00 WIB).',
            last_good_at: lastGoodAt,
          });
          return;
        }

        if (region.code === 'BANTUL' && code === 'BAWANG_MERAH' && idx === 0) {
          items.push({
            ...base,
            predicted_kg: null,
            range_low_kg: null,
            range_high_kg: null,
            computed_kg: Math.round(normalKg * 0.12),
            review_status: 'ditarik',
            review_reason: 'Ditarik sementara untuk verifikasi catatan panen kelompok tani.',
            display_note: 'Hasil ditarik, sedang diperiksa',
            last_good_at: lastGoodAt,
          });
          return;
        }

        items.push({
          ...base,
          predicted_kg: normalKg,
          range_low_kg: lowKg,
          range_high_kg: highKg,
          computed_kg: normalKg,
          review_status: 'normal',
          review_reason: null,
          display_note: null,
          last_good_at: generatedAt,
        });
      });
    }
  }
  return items;
}
