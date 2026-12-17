import type {
  HarvestPredictionItem,
  PriceEstimateItem,
  RegionLandSummary,
  SensorStatus,
  SensorVariable,
} from '../../services/types';
import type { MockPredictionRecord } from '../data/harvestAnalytics';
import { MOCK_NOW_ISO } from '../data/master';
import type { MockPriceEstimateRecord } from '../data/priceAndAlerts';
import { MOCK_SENSORS } from '../data/sensors';

// Serializer daftar-putih prediksi panen (tidak membocorkan computed_kg saat gagal pagar)
export function serializePrediction(item: MockPredictionRecord): HarvestPredictionItem {
  const isWithdrawn = item.review_status === 'ditarik';
  return {
    id: item.id,
    region_id: item.region_id,
    region_name: item.region_name,
    commodity_id: item.commodity_id,
    commodity_code: item.commodity_code,
    commodity_name: item.commodity_name,
    target_month: item.target_month,
    predicted_kg: isWithdrawn ? null : item.predicted_kg,
    range_low_kg: isWithdrawn ? null : item.range_low_kg,
    range_high_kg: isWithdrawn ? null : item.range_high_kg,
    method: item.method,
    review_status: item.review_status,
    display_note: item.display_note,
    last_good_at: item.last_good_at,
    data_at: item.data_at,
  };
}

// Serializer daftar-putih estimasi harga (seluruh nilai null saat ditarik)
export function serializePriceEstimate(item: MockPriceEstimateRecord): PriceEstimateItem {
  const isWithdrawn = item.review_status === 'ditarik';
  return {
    id: item.id,
    region_id: item.region_id,
    region_name: item.region_name,
    commodity_id: item.commodity_id,
    commodity_code: item.commodity_code,
    commodity_name: item.commodity_name,
    horizon_weeks: item.horizon_weeks,
    current_price: isWithdrawn ? null : item.current_price,
    estimated_price: isWithdrawn ? null : item.estimated_price,
    change_pct: isWithdrawn ? null : item.change_pct,
    direction: isWithdrawn ? null : item.direction,
    range_low: isWithdrawn ? null : item.range_low,
    range_high: isWithdrawn ? null : item.range_high,
    method: item.method,
    review_status: item.review_status,
    display_note: item.display_note,
    last_good_at: item.last_good_at,
    data_at: item.data_at,
  };
}

function worstStatus(statuses: SensorStatus[]): SensorStatus {
  if (statuses.includes('risiko_tinggi')) return 'risiko_tinggi';
  if (statuses.includes('perhatian')) return 'perhatian';
  return 'aman';
}

// Ringkasan kondisi lahan agregat dari titik sensor aktif di satu wilayah
export function buildLandSummary(regionId: string): RegionLandSummary | null {
  const regionSensors = MOCK_SENSORS.filter((s) => s.region_id === regionId);
  if (regionSensors.length === 0) return null;

  const active = regionSensors.filter((s) => !s.is_offline && s.latest);
  const offlineCount = regionSensors.length - active.length;
  if (active.length === 0) return null;

  const avg = (pick: (s: (typeof active)[number]) => number) =>
    Number((active.reduce((sum, s) => sum + pick(s), 0) / active.length).toFixed(2));

  const vars: SensorVariable[] = ['soil_moisture', 'soil_ph', 'temperature', 'air_humidity'];
  const variableStatus = vars.reduce(
    (acc, variable) => {
      acc[variable] = worstStatus(active.map((s) => s.latest?.variable_status[variable] ?? 'aman'));
      return acc;
    },
    {} as Record<SensorVariable, SensorStatus>,
  );

  return {
    status: worstStatus(Object.values(variableStatus)),
    active_sensor_count: active.length,
    offline_sensor_count: offlineCount,
    total_sensor_count: regionSensors.length,
    averages: {
      soil_moisture: avg((s) => s.latest?.soil_moisture ?? 0),
      soil_ph: avg((s) => s.latest?.soil_ph ?? 0),
      temperature: avg((s) => s.latest?.temperature ?? 0),
      air_humidity: avg((s) => s.latest?.air_humidity ?? 0),
    },
    variable_status: variableStatus,
    data_at: MOCK_NOW_ISO,
  };
}
