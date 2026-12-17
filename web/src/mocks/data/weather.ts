import type { WeatherCondition, WeatherForecastDay, WeatherResponse } from '../../services/types';
import { MOCK_NOW_ISO } from './master';

const FORECAST_AT = '2026-12-16T00:00:00Z';

function forecastDay(
  date: string,
  condition: WeatherCondition,
  tempMin: number,
  tempMax: number,
  rainProbability: number,
): WeatherForecastDay {
  return {
    date,
    condition,
    temp_min: tempMin,
    temp_max: tempMax,
    rain_probability: rainProbability,
    data_at: FORECAST_AT,
  };
}

// Cuaca dummy untuk seluruh 5 wilayah (termasuk Kota Yogyakarta per Bagian 18.4)
export const MOCK_WEATHER_BY_REGION: Record<string, WeatherResponse> = {
  'reg-kota-yk': {
    current: {
      condition: 'cerah',
      temperature: 28.4,
      air_humidity: 75,
      rainfall_mm: 0,
      data_at: MOCK_NOW_ISO,
    },
    forecast: [
      forecastDay('2026-12-17', 'berawan', 24.8, 31.1, 15),
      forecastDay('2026-12-18', 'hujan_ringan', 24.4, 30.2, 80),
      forecastDay('2026-12-19', 'cerah', 25.0, 31.4, 15),
    ],
  },
  'reg-sleman': {
    current: {
      condition: 'berawan',
      temperature: 26.8,
      air_humidity: 79,
      rainfall_mm: 0,
      data_at: MOCK_NOW_ISO,
    },
    forecast: [
      forecastDay('2026-12-17', 'hujan_ringan', 23.0, 29.1, 80),
      forecastDay('2026-12-18', 'hujan_lebat', 22.8, 28.5, 80),
      forecastDay('2026-12-19', 'berawan', 23.3, 29.4, 15),
    ],
  },
  'reg-bantul': {
    current: {
      condition: 'cerah',
      temperature: 27.6,
      air_humidity: 76,
      rainfall_mm: 0,
      data_at: MOCK_NOW_ISO,
    },
    forecast: [
      forecastDay('2026-12-17', 'cerah', 24.4, 30.6, 15),
      forecastDay('2026-12-18', 'hujan_ringan', 24.1, 29.8, 80),
      forecastDay('2026-12-19', 'berawan', 24.5, 30.3, 15),
    ],
  },
  'reg-kulon-progo': {
    current: {
      condition: 'hujan_ringan',
      temperature: 26.9,
      air_humidity: 81,
      rainfall_mm: 2.8,
      data_at: MOCK_NOW_ISO,
    },
    forecast: [
      forecastDay('2026-12-17', 'hujan_ringan', 23.9, 29.8, 80),
      forecastDay('2026-12-18', 'berawan', 24.0, 30.1, 15),
      forecastDay('2026-12-19', 'cerah', 24.2, 30.4, 15),
    ],
  },
  'reg-gunungkidul': {
    current: {
      condition: 'cerah',
      temperature: 27.8,
      air_humidity: 72,
      rainfall_mm: 0,
      data_at: MOCK_NOW_ISO,
    },
    forecast: [
      forecastDay('2026-12-17', 'cerah', 24.5, 30.9, 15),
      forecastDay('2026-12-18', 'berawan', 24.2, 30.4, 15),
      forecastDay('2026-12-19', 'hujan_ringan', 23.9, 29.7, 80),
    ],
  },
};
