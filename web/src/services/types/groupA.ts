import type {
  AlertSeverity,
  AlertType,
  PointStatus,
  PriceDirection,
  ReadingsInterval,
  RegionCode,
  RegionStatus,
  RegionType,
  ReviewStatus,
  SensorStatus,
  SensorVariable,
  WeatherCondition,
} from './common';

// Tipe endpoint Kelompok A (agregat wilayah dan pengukuran; tanpa field pribadi)

export interface ThresholdItem {
  variable: SensorVariable;
  unit: string;
  aman_min: number;
  aman_max: number;
  perhatian_min: number;
  perhatian_max: number;
  note: string;
}

export interface RegionItem {
  id: string;
  code: RegionCode;
  name: string;
  type: RegionType;
  status: RegionStatus;
  has_data: boolean;
  data_at: string | null;
}

export interface CommodityItem {
  id: string;
  code: string;
  name: string;
  unit: 'kg';
  available: boolean;
}

export interface SensorReadingValues {
  soil_moisture: number;
  soil_ph: number;
  temperature: number;
  air_humidity: number;
}

export interface SensorLatestReading extends SensorReadingValues {
  variable_status: Record<SensorVariable, SensorStatus>;
}

export interface SensorItem {
  id: string;
  code: string;
  label: string;
  region_id: string;
  region_code: RegionCode;
  region_name: string;
  lat: number;
  lng: number;
  status: PointStatus;
  is_offline: boolean;
  is_simulated: boolean;
  expected_interval_seconds: number;
  latest: SensorLatestReading | null;
  measured_at: string | null;
  data_at: string | null;
}

export interface SensorReadingPoint {
  t: string;
  soil_moisture: number | null;
  soil_ph: number | null;
  temperature: number | null;
  air_humidity: number | null;
}

export interface SensorReadingsResponse {
  sensor: {
    code: string;
    label: string;
  };
  interval: ReadingsInterval;
  points: SensorReadingPoint[];
}

export interface WeatherCurrent {
  condition: WeatherCondition;
  temperature: number;
  air_humidity: number;
  rainfall_mm: number;
  data_at: string;
}

export interface WeatherForecastDay {
  date: string;
  condition: WeatherCondition;
  temp_min: number;
  temp_max: number;
  rain_probability: number;
  data_at: string;
}

export interface WeatherResponse {
  current: WeatherCurrent;
  forecast: WeatherForecastDay[];
}

export interface HarvestMonthlyItem {
  month: string;
  region_id: string;
  commodity_id: string;
  commodity_name: string;
  area_ha: number;
  production_kg: number;
  data_at: string;
}

export interface PredictionPrice {
  current_price: number | null;
  estimated_price: number;
  change_pct: number | null;
  direction: 'naik' | 'turun' | 'stabil';
  failure_reason?: string;
}

export interface HarvestPredictionItem {
  failure_risk?: string;
  price?: PredictionPrice | null;
  id: string;
  region_id: string;
  region_name: string;
  commodity_id: string;
  commodity_code: string;
  commodity_name: string;
  target_month: string;
  predicted_kg: number | null;
  range_low_kg: number | null;
  range_high_kg: number | null;
  method: string;
  review_status: ReviewStatus;
  display_note: string | null;
  last_good_at: string | null;
  data_at: string;
}

export interface PriceSeriesPoint {
  week_start: string;
  price_per_kg: number;
  data_at: string;
}

export interface PriceEstimateItem {
  id: string;
  region_id: string;
  region_name: string;
  commodity_id: string;
  commodity_code: string;
  commodity_name: string;
  horizon_weeks: number;
  current_price: number | null;
  estimated_price: number | null;
  change_pct: number | null;
  direction: PriceDirection | null;
  range_low: number | null;
  range_high: number | null;
  method: string;
  review_status: ReviewStatus;
  display_note: string | null;
  last_good_at: string | null;
  data_at: string;
}

export interface AlertItem {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  region_id: string;
  region_code: RegionCode;
  region_name: string;
  sensor_code: string | null;
  commodity_id: string | null;
  commodity_name: string | null;
  variable: SensorVariable | null;
  value: number;
  message: string;
  opened_at: string;
  resolved_at: string | null;
  data_at: string;
}

export interface RegionLandSummary {
  status: RegionStatus;
  active_sensor_count: number;
  offline_sensor_count: number;
  total_sensor_count: number;
  averages: SensorReadingValues;
  variable_status: Record<SensorVariable, SensorStatus>;
  data_at: string;
}

export interface RegionHarvestSummaryItem {
  commodity_id: string;
  commodity_code: string;
  commodity_name: string;
  area_ha: number;
  production_kg: number;
}

export interface RegionHarvestSummary {
  period_month: string;
  items: RegionHarvestSummaryItem[];
  data_at: string;
}

export interface RegionAlertsSummary {
  active_total: number;
  high_risk_count: number;
  attention_count: number;
  active_high_risk: AlertItem[];
}

export interface RegionSummaryResponse {
  region: RegionItem;
  land: RegionLandSummary | null;
  weather: WeatherResponse;
  harvest: RegionHarvestSummary | null;
  predictions: HarvestPredictionItem[];
  price_estimates: PriceEstimateItem[];
  alerts: RegionAlertsSummary;
}

export interface MapSensorPointProperties {
  code: string;
  label: string;
  region_code: RegionCode;
  status: PointStatus;
  is_offline: boolean;
  latest: SensorReadingValues | null;
  data_at: string | null;
}

export interface MapPointFeature {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
  properties: MapSensorPointProperties;
}

export interface MapPointsFeatureCollection {
  type: 'FeatureCollection';
  features: MapPointFeature[];
}

export interface MapBoundaryProperties {
  code: RegionCode;
  name: string;
}

export interface MapBoundaryFeature {
  type: 'Feature';
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  };
  properties: MapBoundaryProperties;
}

export interface MapBoundariesFeatureCollection {
  type: 'FeatureCollection';
  features: MapBoundaryFeature[];
}
