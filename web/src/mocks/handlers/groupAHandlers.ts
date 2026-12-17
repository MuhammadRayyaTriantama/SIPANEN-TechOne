import { http } from 'msw';
import type {
  MapPointsFeatureCollection,
  ReadingsInterval,
  RegionSummaryResponse,
} from '../../services/types';
import {
  getCommoditiesForRegion,
  getRegionById,
  MOCK_REGIONS,
  MOCK_THRESHOLDS,
} from '../data/master';
import { buildMockPriceSeries } from '../data/priceAndAlerts';
import { buildMockSensorReadings } from '../data/sensorReadings';
import { MOCK_SENSORS } from '../data/sensors';
import { MOCK_WEATHER_BY_REGION } from '../data/weather';
import { errJson, okJson, paginate, requireAuth } from '../helpers';
import { mockStore } from '../state';
import { buildLandSummary, serializePrediction, serializePriceEstimate } from './groupASerializers';

// Handler MSW Kelompok A (agregat wilayah; semua peran login, tanpa field pribadi)
export const groupAHandlers = [
  http.get('/api/v1/thresholds', () => {
    const auth = requireAuth();
    if ('response' in auth) return auth.response;
    return okJson(MOCK_THRESHOLDS);
  }),

  http.get('/api/v1/regions', () => {
    const auth = requireAuth();
    if ('response' in auth) return auth.response;
    return okJson(MOCK_REGIONS);
  }),

  http.get('/api/v1/commodities', ({ request }) => {
    const auth = requireAuth();
    if ('response' in auth) return auth.response;
    const regionId = new URL(request.url).searchParams.get('region_id');
    return okJson(getCommoditiesForRegion(regionId));
  }),

  http.get('/api/v1/regions/:id/weather', ({ params }) => {
    const auth = requireAuth();
    if ('response' in auth) return auth.response;
    const weather = MOCK_WEATHER_BY_REGION[String(params.id)];
    if (!weather) return errJson('Wilayah tidak ditemukan.', 'NOT_FOUND', 404);
    return okJson(weather);
  }),

  http.get('/api/v1/regions/:id/summary', ({ params }) => {
    const auth = requireAuth();
    if ('response' in auth) return auth.response;
    const regionId = String(params.id);
    const region = getRegionById(regionId);
    if (!region) return errJson('Wilayah tidak ditemukan.', 'NOT_FOUND', 404);

    const weather = MOCK_WEATHER_BY_REGION[regionId];
    if (!weather) return errJson('Data cuaca tidak ditemukan.', 'NOT_FOUND', 404);

    const latestMonth = '2026-11-01';
    const harvestRows = mockStore.harvestMonthly.filter(
      (row) => row.region_id === regionId && row.month === latestMonth,
    );
    const harvest =
      harvestRows.length > 0
        ? {
            period_month: latestMonth,
            items: harvestRows.map((row) => ({
              commodity_id: row.commodity_id,
              commodity_code: row.commodity_id.replace('com-', '').toUpperCase(),
              commodity_name: row.commodity_name,
              area_ha: row.area_ha,
              production_kg: row.production_kg,
            })),
            data_at: '2026-12-01T00:00:00Z',
          }
        : null;

    const activeAlerts = mockStore.alerts.filter(
      (a) => a.region_id === regionId && a.resolved_at === null,
    );
    const highRiskAlerts = activeAlerts.filter((a) => a.severity === 'risiko_tinggi');

    const summary: RegionSummaryResponse = {
      region,
      land: buildLandSummary(regionId),
      weather,
      harvest,
      predictions: mockStore.predictions
        .filter((p) => p.region_id === regionId && p.target_month === '2027-01-01')
        .map(serializePrediction),
      price_estimates: mockStore.priceEstimates
        .filter((e) => e.region_id === regionId)
        .map(serializePriceEstimate),
      alerts: {
        active_total: activeAlerts.length,
        high_risk_count: highRiskAlerts.length,
        attention_count: activeAlerts.length - highRiskAlerts.length,
        active_high_risk: highRiskAlerts,
      },
    };
    return okJson(summary);
  }),

  http.get('/api/v1/sensors', ({ request }) => {
    const auth = requireAuth();
    if ('response' in auth) return auth.response;
    const regionId = new URL(request.url).searchParams.get('region_id');
    const sensors = regionId
      ? MOCK_SENSORS.filter((sensor) => sensor.region_id === regionId)
      : MOCK_SENSORS;
    return okJson(sensors);
  }),

  http.get('/api/v1/sensors/:code/readings', ({ params, request }) => {
    const auth = requireAuth();
    if ('response' in auth) return auth.response;
    const rawInterval = new URL(request.url).searchParams.get('interval') ?? '1h';
    const interval: ReadingsInterval =
      rawInterval === 'raw' || rawInterval === '1d' ? rawInterval : '1h';
    const readings = buildMockSensorReadings(String(params.code), interval);
    if (!readings) return errJson('Titik sensor tidak ditemukan.', 'NOT_FOUND', 404);
    return okJson(readings);
  }),

  http.get('/api/v1/harvest/monthly', ({ request }) => {
    const auth = requireAuth();
    if ('response' in auth) return auth.response;
    const sp = new URL(request.url).searchParams;
    const regionId = sp.get('region_id');
    const commodityId = sp.get('commodity_id');
    const rows = mockStore.harvestMonthly.filter(
      (r) =>
        (!regionId || r.region_id === regionId) && (!commodityId || r.commodity_id === commodityId),
    );
    return okJson(rows);
  }),

  http.get('/api/v1/harvest/predictions', ({ request }) => {
    const auth = requireAuth();
    if ('response' in auth) return auth.response;
    const sp = new URL(request.url).searchParams;
    const regionId = sp.get('region_id');
    const commodityId = sp.get('commodity_id');
    const rows = mockStore.predictions
      .filter(
        (p) =>
          (!regionId || p.region_id === regionId) &&
          (!commodityId || p.commodity_id === commodityId),
      )
      .map(serializePrediction);
    return okJson(rows);
  }),

  http.get('/api/v1/prices/series', ({ request }) => {
    const auth = requireAuth();
    if ('response' in auth) return auth.response;
    const sp = new URL(request.url).searchParams;
    const regionId = sp.get('region_id') ?? 'reg-sleman';
    const commodityId = sp.get('commodity_id') ?? 'com-padi';
    const weeks = Number(sp.get('weeks') ?? '52');
    return okJson(buildMockPriceSeries(regionId, commodityId, Number.isFinite(weeks) ? weeks : 52));
  }),

  http.get('/api/v1/prices/estimates', ({ request }) => {
    const auth = requireAuth();
    if ('response' in auth) return auth.response;
    const regionId = new URL(request.url).searchParams.get('region_id');
    const rows = mockStore.priceEstimates
      .filter((e) => !regionId || e.region_id === regionId)
      .map(serializePriceEstimate);
    return okJson(rows);
  }),

  http.get('/api/v1/alerts', ({ request }) => {
    const auth = requireAuth();
    if ('response' in auth) return auth.response;
    const sp = new URL(request.url).searchParams;
    const statusFilter = sp.get('status');
    const regionId = sp.get('region_id');
    const filtered = mockStore.alerts.filter((alert) => {
      if (regionId && alert.region_id !== regionId) return false;
      if (statusFilter === 'aktif') return alert.resolved_at === null;
      if (statusFilter === 'selesai') return alert.resolved_at !== null;
      return true;
    });
    const paged = paginate(filtered, sp);
    return okJson(paged.items, paged.meta);
  }),

  http.get('/api/v1/map/points', () => {
    const auth = requireAuth();
    if ('response' in auth) return auth.response;
    const collection: MapPointsFeatureCollection = {
      type: 'FeatureCollection',
      features: MOCK_SENSORS.map((s) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [s.lng, s.lat] },
        properties: {
          code: s.code,
          label: s.label,
          region_code: s.region_code,
          status: s.status,
          is_offline: s.is_offline,
          latest: s.latest
            ? {
                soil_moisture: s.latest.soil_moisture,
                soil_ph: s.latest.soil_ph,
                temperature: s.latest.temperature,
                air_humidity: s.latest.air_humidity,
              }
            : null,
          data_at: s.data_at,
        },
      })),
    };
    return okJson(collection);
  }),

  // Bawaan 404 agar tidak mengarang koordinat batas kabupaten DIY; bisa di-override pada tes T-14
  http.get('/api/v1/map/boundaries', () => {
    const auth = requireAuth();
    if ('response' in auth) return auth.response;
    return errJson('Batas wilayah belum tersedia', 'NOT_FOUND', 404);
  }),
];
