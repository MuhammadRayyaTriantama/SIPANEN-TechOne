import { describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiFetch } from '../services/apiClient';
import { getTodayWibDateString } from '../utils/harvestValidation';
import type {
  AdminSensorItem,
  AdminUserItem,
  AnalyticsReviewItem,
  HarvestPredictionItem,
  LoginResponse,
  MapPointsFeatureCollection,
  PriceEstimateItem,
  ProductionRecordItem,
  RecalculateRegionResponse,
  RegionSummaryResponse,
  SensorReadingsResponse,
  ThresholdItem,
  UserProfile,
} from '../services/types';
import { MOCK_DEMO_PASSWORD } from './data/users';
import { setMockSessionByUsername } from './state';

function collectKeysDeep(value: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    value.forEach((item) => collectKeysDeep(item, keys));
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      keys.add(k);
      collectKeysDeep(v, keys);
    }
  }
  return keys;
}

describe('Kontrak API dan mock MSW SIPANEN (T-02)', () => {
  it('menolak endpoint terautentikasi dengan 401 saat belum login', async () => {
    await expect(apiFetch('/thresholds')).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHENTICATED',
    });
  });

  it('login dan /me menyertakan must_change_password dan assigned_region_ids sesuai peran', async () => {
    const loginRes = await apiFetch<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: 'penyuluh_sleman', password: MOCK_DEMO_PASSWORD }),
    });
    expect(loginRes.data.user.must_change_password).toBe(false);
    expect(loginRes.data.user.assigned_region_ids).toEqual(['reg-sleman']);

    const meRes = await apiFetch<UserProfile>('/me');
    expect(meRes.data.must_change_password).toBe(false);
    expect(meRes.data.assigned_region_ids).toEqual(['reg-sleman']);
    expect(meRes.data.phone).toBeTruthy();

    setMockSessionByUsername('petani_sleman_1');
    const petaniMe = await apiFetch<UserProfile>('/me');
    expect(petaniMe.data.assigned_region_ids).toEqual([]);
  });

  it('mengembalikan 4 ambang sementara dari GET /thresholds dan meta.data_simulasi = true', async () => {
    setMockSessionByUsername('petani_sleman_1');
    const res = await apiFetch<ThresholdItem[]>('/thresholds');
    expect(res.meta.data_simulasi).toBe(true);
    expect(res.data).toHaveLength(4);
    expect(res.data.map((t) => t.variable)).toEqual([
      'soil_moisture',
      'soil_ph',
      'temperature',
      'air_humidity',
    ]);
  });

  it('summary wilayah mengikuti bentuk usulan, tanpa field pribadi, dan Kota Yogyakarta tanpa data tani', async () => {
    setMockSessionByUsername('petani_sleman_1');

    const sleman = await apiFetch<RegionSummaryResponse>('/regions/reg-sleman/summary');
    expect(sleman.meta.data_simulasi).toBe(true);
    expect(Object.keys(sleman.data).sort()).toEqual([
      'alerts',
      'harvest',
      'land',
      'predictions',
      'price_estimates',
      'region',
      'weather',
    ]);
    const allKeys = collectKeysDeep(sleman.data);
    for (const forbidden of ['full_name', 'username', 'phone', 'farmer_id', 'notes']) {
      expect(allKeys.has(forbidden)).toBe(false);
    }

    const kotaYk = await apiFetch<RegionSummaryResponse>('/regions/reg-kota-yk/summary');
    expect(kotaYk.data.region.has_data).toBe(false);
    expect(kotaYk.data.land).toBeNull();
    expect(kotaYk.data.harvest).toBeNull();
    expect(kotaYk.data.predictions).toEqual([]);
    expect(kotaYk.data.price_estimates).toEqual([]);
    expect(kotaYk.data.weather.forecast).toHaveLength(3);
  });

  it('readings sensor, map/points (15 titik), dan map/boundaries (404 fallback) sesuai kontrak', async () => {
    setMockSessionByUsername('pemda_diy');

    const readings = await apiFetch<SensorReadingsResponse>('/sensors/SNS-01/readings?interval=1h');
    expect(readings.data.sensor).toEqual({ code: 'SNS-01', label: 'Titik Ngemplak' });
    expect(readings.data.interval).toBe('1h');
    expect(readings.data.points.length).toBeGreaterThan(0);

    const points = await apiFetch<MapPointsFeatureCollection>('/map/points');
    expect(points.data.type).toBe('FeatureCollection');
    expect(points.data.features).toHaveLength(15);
    expect(points.data.features[0]?.geometry.type).toBe('Point');
    expect(points.data.features[0]?.properties.region_code).toBe('SLEMAN');

    await expect(apiFetch('/map/boundaries')).rejects.toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
    });
  });

  it('menghormati pagar kewajaran (ditarik bernilai null) dan antrean tinjauan lewat meta.total', async () => {
    setMockSessionByUsername('penyuluh_sleman');

    const predictions = await apiFetch<HarvestPredictionItem[]>(
      '/harvest/predictions?region_id=reg-bantul',
    );
    const withdrawnPred = predictions.data.find((p) => p.review_status === 'ditarik');
    expect(withdrawnPred).toBeDefined();
    expect(withdrawnPred?.predicted_kg).toBeNull();
    expect(withdrawnPred?.display_note).toBe('Hasil ditarik, sedang diperiksa');

    const prices = await apiFetch<PriceEstimateItem[]>('/prices/estimates?region_id=reg-bantul');
    const withdrawnPrice = prices.data.find((p) => p.review_status === 'ditarik');
    expect(withdrawnPrice).toBeDefined();
    expect(withdrawnPrice?.estimated_price).toBeNull();
    expect(withdrawnPrice?.direction).toBeNull();

    const reviews = await apiFetch<AnalyticsReviewItem[]>(
      '/analytics/reviews?status=perlu_ditinjau,ditarik&page_size=1',
    );
    expect(reviews.data).toHaveLength(1);
    expect(reviews.meta.total).toBe(2);
  });

  it('menegakkan aturan 403 recalculate di luar penugasan, daftar-putih petani, dan field baru admin', async () => {
    setMockSessionByUsername('penyuluh_sleman');
    await expect(
      apiFetch('/regions/reg-bantul/recalculate', { method: 'POST', body: '{}' }),
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });

    const okRecalc = await apiFetch<RecalculateRegionResponse>('/regions/reg-sleman/recalculate', {
      method: 'POST',
      body: '{}',
    });
    expect(okRecalc.data.job_run_id).toBeTruthy();

    setMockSessionByUsername('petani_sleman_1');
    const ownRecords = await apiFetch<ProductionRecordItem[]>('/production-records');
    expect(ownRecords.data.length).toBeGreaterThan(0);
    const petaniRecordKeys = collectKeysDeep(ownRecords.data);
    for (const hidden of ['farmer_name', 'phone', 'old_values', 'new_values', 'deleted_by']) {
      expect(petaniRecordKeys.has(hidden)).toBe(false);
    }

    await expect(apiFetch('/production-records/rec-04')).rejects.toBeInstanceOf(ApiClientError);
    await expect(apiFetch('/production-records/rec-04')).rejects.toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
    });

    setMockSessionByUsername('admin_sipanen');
    const adminUsers = await apiFetch<AdminUserItem[]>('/admin/users');
    expect(collectKeysDeep(adminUsers.data).has('phone')).toBe(false);
    const penyuluhRow = adminUsers.data.find((u) => u.username === 'penyuluh_sleman');
    expect(penyuluhRow?.assigned_region_ids).toEqual(['reg-sleman']);

    const adminSensors = await apiFetch<AdminSensorItem[]>('/admin/sensors');
    expect(adminSensors.data).toHaveLength(15);
    expect(adminSensors.data[0]?.region_id).toBe('reg-sleman');
    expect(adminSensors.data[0]?.region_name).toBe('Kabupaten Sleman');
  });

  it('regression-2026-12-17-wib-midnight-harvest-date: menerima tanggal hari ini WIB saat jam 00:00-06:59 WIB', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      // 2026-12-16T17:15:00Z = 2026-12-17 00:15 WIB (UTC masih tanggal 16, WIB sudah tanggal 17)
      vi.setSystemTime(new Date('2026-12-16T17:15:00Z'));
      const todayWib = getTodayWibDateString();
      expect(todayWib).toBe('2026-12-17');

      setMockSessionByUsername('petani_sleman_1');
      const created = await apiFetch<{ id: string }>('/production-records', {
        method: 'POST',
        body: JSON.stringify({
          commodity_id: 'com-padi',
          harvest_date: todayWib,
          area_ha: 1.5,
          quantity_kg: 4200,
          notes: 'Tes regresi tengah malam WIB',
        }),
      });
      expect(created.data.id).toBeTruthy();

      const detail = await apiFetch<ProductionRecordItem>(`/production-records/${created.data.id}`);
      expect(detail.data.harvest_date).toBe('2026-12-17');

      await expect(
        apiFetch('/production-records', {
          method: 'POST',
          body: JSON.stringify({
            commodity_id: 'com-padi',
            harvest_date: '2026-12-18',
            area_ha: 1.5,
            quantity_kg: 4200,
          }),
        }),
      ).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });
    } finally {
      vi.useRealTimers();
    }
  });
});
