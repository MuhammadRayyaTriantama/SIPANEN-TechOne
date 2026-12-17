import type {
  PointStatus,
  RegionCode,
  SensorItem,
  SensorStatus,
  SensorVariable,
} from '../../services/types';
import { MOCK_NOW_ISO } from './master';

const SAFE_VARS: Record<SensorVariable, SensorStatus> = {
  soil_moisture: 'aman',
  soil_ph: 'aman',
  temperature: 'aman',
  air_humidity: 'aman',
};

const REGION_META: Record<RegionCode, { id: string; name: string }> = {
  KOTA_YK: { id: 'reg-kota-yk', name: 'Kota Yogyakarta' },
  SLEMAN: { id: 'reg-sleman', name: 'Kabupaten Sleman' },
  BANTUL: { id: 'reg-bantul', name: 'Kabupaten Bantul' },
  KULON_PROGO: { id: 'reg-kulon-progo', name: 'Kabupaten Kulon Progo' },
  GUNUNGKIDUL: { id: 'reg-gunungkidul', name: 'Kabupaten Gunungkidul' },
};

interface SensorInput {
  id: string;
  code: string;
  label: string;
  region: RegionCode;
  lat: number;
  lng: number;
  sm: number;
  ph: number;
  t: number;
  rh: number;
  status?: PointStatus;
  offline?: boolean;
  measuredAt?: string;
  varStatus?: Partial<Record<SensorVariable, SensorStatus>>;
}

function makeSensor(input: SensorInput): SensorItem {
  const reg = REGION_META[input.region];
  const measuredAt = input.measuredAt ?? MOCK_NOW_ISO;
  return {
    id: input.id,
    code: input.code,
    label: input.label,
    region_id: reg.id,
    region_code: input.region,
    region_name: reg.name,
    lat: input.lat,
    lng: input.lng,
    status: input.status ?? 'aman',
    is_offline: input.offline ?? false,
    is_simulated: true,
    expected_interval_seconds: 60,
    latest: {
      soil_moisture: input.sm,
      soil_ph: input.ph,
      temperature: input.t,
      air_humidity: input.rh,
      variable_status: { ...SAFE_VARS, ...input.varStatus },
    },
    measured_at: measuredAt,
    data_at: measuredAt,
  };
}

// 15 titik sensor DIY persis sesuai tabel Bagian 18.2 (koordinat & sebaran per kabupaten)
export const MOCK_SENSORS: SensorItem[] = [
  makeSensor({
    id: 'sns-01',
    code: 'SNS-01',
    label: 'Titik Ngemplak',
    region: 'SLEMAN',
    lat: -7.692,
    lng: 110.437,
    sm: 16.4,
    ph: 6.28,
    t: 27.1,
    rh: 76.5,
    status: 'risiko_tinggi',
    varStatus: { soil_moisture: 'risiko_tinggi' },
  }),
  makeSensor({
    id: 'sns-02',
    code: 'SNS-02',
    label: 'Titik Pakem',
    region: 'SLEMAN',
    lat: -7.66,
    lng: 110.416,
    sm: 49.2,
    ph: 6.35,
    t: 25.8,
    rh: 81.0,
  }),
  makeSensor({
    id: 'sns-03',
    code: 'SNS-03',
    label: 'Titik Tempel',
    region: 'SLEMAN',
    lat: -7.65,
    lng: 110.33,
    sm: 46.8,
    ph: 6.24,
    t: 26.3,
    rh: 79.2,
    status: 'offline',
    offline: true,
    measuredAt: '2026-12-16T03:30:00Z',
  }),
  makeSensor({
    id: 'sns-04',
    code: 'SNS-04',
    label: 'Titik Godean',
    region: 'SLEMAN',
    lat: -7.77,
    lng: 110.29,
    sm: 47.0,
    ph: 6.31,
    t: 27.4,
    rh: 77.1,
  }),
  makeSensor({
    id: 'sns-05',
    code: 'SNS-05',
    label: 'Titik Kretek',
    region: 'BANTUL',
    lat: -7.995,
    lng: 110.298,
    sm: 45.4,
    ph: 5.2,
    t: 27.8,
    rh: 76.2,
    status: 'perhatian',
    varStatus: { soil_ph: 'perhatian' },
  }),
  makeSensor({
    id: 'sns-06',
    code: 'SNS-06',
    label: 'Titik Sewon',
    region: 'BANTUL',
    lat: -7.865,
    lng: 110.36,
    sm: 46.9,
    ph: 6.62,
    t: 27.3,
    rh: 77.4,
  }),
  makeSensor({
    id: 'sns-07',
    code: 'SNS-07',
    label: 'Titik Pajangan',
    region: 'BANTUL',
    lat: -7.89,
    lng: 110.27,
    sm: 44.5,
    ph: 6.55,
    t: 27.6,
    rh: 76.8,
  }),
  makeSensor({
    id: 'sns-08',
    code: 'SNS-08',
    label: 'Titik Imogiri',
    region: 'BANTUL',
    lat: -7.93,
    lng: 110.38,
    sm: 47.1,
    ph: 6.68,
    t: 27.1,
    rh: 78.0,
  }),
  makeSensor({
    id: 'sns-09',
    code: 'SNS-09',
    label: 'Titik Temon',
    region: 'KULON_PROGO',
    lat: -7.9,
    lng: 110.07,
    sm: 44.8,
    ph: 6.38,
    t: 27.2,
    rh: 77.9,
  }),
  makeSensor({
    id: 'sns-10',
    code: 'SNS-10',
    label: 'Titik Wates',
    region: 'KULON_PROGO',
    lat: -7.86,
    lng: 110.16,
    sm: 45.9,
    ph: 6.45,
    t: 26.9,
    rh: 78.5,
  }),
  makeSensor({
    id: 'sns-11',
    code: 'SNS-11',
    label: 'Titik Sentolo',
    region: 'KULON_PROGO',
    lat: -7.82,
    lng: 110.22,
    sm: 44.2,
    ph: 6.41,
    t: 27.0,
    rh: 77.6,
  }),
  makeSensor({
    id: 'sns-12',
    code: 'SNS-12',
    label: 'Titik Wonosari',
    region: 'GUNUNGKIDUL',
    lat: -7.965,
    lng: 110.6,
    sm: 40.5,
    ph: 6.92,
    t: 27.6,
    rh: 72.4,
  }),
  makeSensor({
    id: 'sns-13',
    code: 'SNS-13',
    label: 'Titik Playen',
    region: 'GUNUNGKIDUL',
    lat: -7.93,
    lng: 110.53,
    sm: 39.4,
    ph: 6.85,
    t: 27.4,
    rh: 73.0,
  }),
  makeSensor({
    id: 'sns-14',
    code: 'SNS-14',
    label: 'Titik Semin',
    region: 'GUNUNGKIDUL',
    lat: -7.82,
    lng: 110.7,
    sm: 41.2,
    ph: 6.88,
    t: 27.2,
    rh: 72.1,
  }),
  makeSensor({
    id: 'sns-15',
    code: 'SNS-15',
    label: 'Titik Panggang',
    region: 'GUNUNGKIDUL',
    lat: -7.99,
    lng: 110.42,
    sm: 38.9,
    ph: 6.96,
    t: 27.8,
    rh: 71.5,
  }),
];
