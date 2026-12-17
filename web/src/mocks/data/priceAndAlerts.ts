import type {
  AlertItem,
  AnalyticsReviewItem,
  PriceDirection,
  PriceEstimateItem,
  PriceSeriesPoint,
} from '../../services/types';
import { type MockPredictionRecord, REGION_SCALE_FACTOR } from './harvestAnalytics';
import {
  MOCK_COMMODITIES_BASE,
  MOCK_NOW_ISO,
  MOCK_REGIONS,
  REGION_COMMODITY_CODES,
} from './master';

// Titik awal harga dummy (Rp/kg) sesuai Bagian 18.6
const BASE_PRICE_RP: Record<string, number> = {
  PADI: 6500,
  JAGUNG: 5500,
  KEDELAI: 10000,
  KACANG_TANAH: 22000,
  UBI_KAYU: 2500,
  CABAI_MERAH: 45000,
  BAWANG_MERAH: 35000,
};

function roundTo50(value: number): number {
  return Math.max(0, Math.round(value / 50) * 50);
}

export interface MockPriceEstimateRecord extends PriceEstimateItem {
  computed_price: number;
  review_reason: string | null;
}

function computeBaseCommodityPrice(regionCode: string, commodityCode: string): number {
  const idx = Math.max(
    0,
    (REGION_COMMODITY_CODES[regionCode as keyof typeof REGION_COMMODITY_CODES] ?? []).indexOf(
      commodityCode,
    ),
  );
  const raw = (BASE_PRICE_RP[commodityCode] ?? 10000) * (0.97 + (idx % 3) * 0.03);
  return roundTo50(raw);
}

// Estimasi harga 4 minggu ke depan per (kabupaten, komoditas)
export function createInitialPriceEstimates(): MockPriceEstimateRecord[] {
  const generatedAt = '2026-12-15T18:30:00Z';
  const lastGoodAt = '2026-12-14T18:30:00Z';
  const items: MockPriceEstimateRecord[] = [];

  for (const region of MOCK_REGIONS) {
    REGION_COMMODITY_CODES[region.code].forEach((code, idx) => {
      const commodity = MOCK_COMMODITIES_BASE.find((c) => c.code === code);
      if (!commodity) return;

      const basePrice = computeBaseCommodityPrice(region.code, code);
      const pct = idx % 3 === 0 ? 4.2 : idx % 3 === 1 ? -3.8 : 1.1;
      const direction: PriceDirection = pct >= 3 ? 'naik' : pct <= -3 ? 'turun' : 'stabil';
      const estimatedPrice = roundTo50(basePrice * (1 + pct / 100));
      const margin = roundTo50(basePrice * 0.03);
      const base = {
        id: `pest-${region.code.toLowerCase()}-${code.toLowerCase()}`,
        region_id: region.id,
        region_name: region.name,
        commodity_id: commodity.id,
        commodity_code: commodity.code,
        commodity_name: commodity.name,
        horizon_weeks: 4,
        method: 'regresi_linear_8_minggu_v1',
        data_at: generatedAt,
      };

      if (region.code === 'SLEMAN' && code === 'CABAI_MERAH') {
        items.push({
          ...base,
          current_price: basePrice,
          estimated_price: estimatedPrice,
          change_pct: pct,
          direction,
          range_low: Math.max(0, estimatedPrice - margin),
          range_high: estimatedPrice + margin,
          computed_price: roundTo50(basePrice * 1.65),
          review_status: 'perlu_ditinjau',
          review_reason: 'Perubahan estimasi harga (+65%) melebihi batas kewajaran 50%.',
          display_note:
            'Hasil terbaru sedang diperiksa. Yang tampil adalah hasil sebelumnya (Data per 15 Desember 2026, 01:30 WIB).',
          last_good_at: lastGoodAt,
        });
        return;
      }

      if (region.code === 'BANTUL' && code === 'BAWANG_MERAH') {
        items.push({
          ...base,
          current_price: null,
          estimated_price: null,
          change_pct: null,
          direction: null,
          range_low: null,
          range_high: null,
          computed_price: roundTo50(basePrice * 1.72),
          review_status: 'ditarik',
          review_reason: 'Ditarik sementara karena lonjakan data mingguan sedang diperiksa.',
          display_note: 'Hasil ditarik, sedang diperiksa',
          last_good_at: lastGoodAt,
        });
        return;
      }

      items.push({
        ...base,
        current_price: basePrice,
        estimated_price: estimatedPrice,
        change_pct: pct,
        direction,
        range_low: Math.max(0, estimatedPrice - margin),
        range_high: estimatedPrice + margin,
        computed_price: estimatedPrice,
        review_status: 'normal',
        review_reason: null,
        display_note: null,
        last_good_at: generatedAt,
      });
    });
  }
  return items;
}

// Membangkitkan deret harga mingguan deterministik (maksimal 52 minggu bawaan)
export function buildMockPriceSeries(
  regionId: string,
  commodityId: string,
  weeks = 52,
): PriceSeriesPoint[] {
  const region = MOCK_REGIONS.find((r) => r.id === regionId);
  const commodity = MOCK_COMMODITIES_BASE.find((c) => c.id === commodityId);
  if (!region || !commodity) return [];
  if (!REGION_COMMODITY_CODES[region.code].includes(commodity.code)) return [];

  const clampedWeeks = Math.max(1, Math.min(weeks, 156));
  // Titik terakhir (i=0, wave=1) persis sama dengan current_price agar arah garis estimasi 100% sinkron
  const anchorPrice = computeBaseCommodityPrice(region.code, commodity.code);
  const regionalSwing = 0.06 + (REGION_SCALE_FACTOR[region.code] - 0.8) * 0.05;
  const latestMondayMs = Date.parse('2026-12-14T00:00:00Z');
  const points: PriceSeriesPoint[] = [];

  for (let i = clampedWeeks - 1; i >= 0; i -= 1) {
    const dt = new Date(latestMondayMs - i * 7 * 86400000);
    const wave = 1 + regionalSwing * Math.sin((i / 6) * Math.PI);
    points.push({
      week_start: dt.toISOString().slice(0, 10),
      price_per_kg: i === 0 ? anchorPrice : roundTo50(anchorPrice * wave),
      data_at: dt.toISOString(),
    });
  }
  return points;
}

export function createInitialAlerts(): AlertItem[] {
  return [
    {
      id: 'alert-01',
      type: 'sensor_ambang',
      severity: 'risiko_tinggi',
      region_id: 'reg-sleman',
      region_code: 'SLEMAN',
      region_name: 'Kabupaten Sleman',
      sensor_code: 'SNS-01',
      commodity_id: null,
      commodity_name: null,
      variable: 'soil_moisture',
      value: 16.4,
      message: 'Kelembapan tanah di Titik Ngemplak berada pada tingkat Risiko Tinggi (16,4%).',
      opened_at: '2026-12-16T05:45:00Z',
      resolved_at: null,
      data_at: MOCK_NOW_ISO,
    },
    {
      id: 'alert-02',
      type: 'sensor_ambang',
      severity: 'perhatian',
      region_id: 'reg-bantul',
      region_code: 'BANTUL',
      region_name: 'Kabupaten Bantul',
      sensor_code: 'SNS-05',
      commodity_id: null,
      commodity_name: null,
      variable: 'soil_ph',
      value: 5.2,
      message: 'pH tanah di Titik Kretek berada pada tingkat Perhatian (5,2).',
      opened_at: '2026-12-16T04:30:00Z',
      resolved_at: null,
      data_at: MOCK_NOW_ISO,
    },
    {
      id: 'alert-03',
      type: 'prediksi_panen',
      severity: 'perhatian',
      region_id: 'reg-gunungkidul',
      region_code: 'GUNUNGKIDUL',
      region_name: 'Kabupaten Gunungkidul',
      sensor_code: null,
      commodity_id: 'com-jagung',
      commodity_name: 'Jagung',
      variable: null,
      value: 76.5,
      message: 'Prediksi panen Jagung di Kabupaten Gunungkidul di bawah 80% dari baseline.',
      opened_at: '2026-12-15T18:05:00Z',
      resolved_at: null,
      data_at: '2026-12-15T18:05:00Z',
    },
    {
      id: 'alert-04',
      type: 'sensor_ambang',
      severity: 'perhatian',
      region_id: 'reg-kulon-progo',
      region_code: 'KULON_PROGO',
      region_name: 'Kabupaten Kulon Progo',
      sensor_code: 'SNS-09',
      commodity_id: null,
      commodity_name: null,
      variable: 'temperature',
      value: 34.2,
      message: 'Suhu udara di Titik Temon sempat mencapai tingkat Perhatian (34,2 °C).',
      opened_at: '2026-12-10T06:00:00Z',
      resolved_at: '2026-12-10T09:15:00Z',
      data_at: '2026-12-10T09:15:00Z',
    },
  ];
}

export function deriveAnalyticsReviews(
  predictions: MockPredictionRecord[],
  priceEstimates: MockPriceEstimateRecord[],
): AnalyticsReviewItem[] {
  const predItems: AnalyticsReviewItem[] = predictions.map((p) => ({
    type: 'prediction',
    id: p.id,
    region_id: p.region_id,
    region_name: p.region_name,
    commodity_id: p.commodity_id,
    commodity_name: p.commodity_name,
    target_month: p.target_month,
    review_status: p.review_status,
    review_reason: p.review_reason,
    computed_value: p.computed_kg,
    last_good_value: p.predicted_kg,
    unit: 'kg',
    data_at: p.data_at,
  }));

  const priceItems: AnalyticsReviewItem[] = priceEstimates.map((e) => ({
    type: 'price',
    id: e.id,
    region_id: e.region_id,
    region_name: e.region_name,
    commodity_id: e.commodity_id,
    commodity_name: e.commodity_name,
    target_month: null,
    review_status: e.review_status,
    review_reason: e.review_reason,
    computed_value: e.computed_price,
    last_good_value: e.estimated_price,
    unit: 'Rp/kg',
    data_at: e.data_at,
  }));

  return [...predItems, ...priceItems];
}
