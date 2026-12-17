import { ApiClientError, apiFetch } from './apiClient';
import type {
  ApiSuccessResponse,
  CommodityItem,
  HarvestMonthlyItem,
  MapBoundariesFeatureCollection,
  MapPointsFeatureCollection,
  PriceEstimateItem,
  PriceSeriesPoint,
  ReadingsInterval,
  RegionItem,
  SensorReadingsResponse,
  ThresholdItem,
} from './types';

export interface MapBoundariesResult {
  boundaries: MapBoundariesFeatureCollection | null;
  isSimulated: boolean;
}

/** Layanan API halaman Peta dan Grafik (/peta, Kelompok A) */
export const mapService = {
  getRegions(): Promise<ApiSuccessResponse<RegionItem[]>> {
    return apiFetch<RegionItem[]>('/regions');
  },

  getMapPoints(): Promise<ApiSuccessResponse<MapPointsFeatureCollection>> {
    return apiFetch<MapPointsFeatureCollection>('/map/points');
  },

  /**
   * Mengambil GeoJSON batas kabupaten DIY.
   * Jika 404 (berkas GeoJSON belum tersedia), mengembalikan boundaries = null agar mode cadangan tampil tanpa error (F-07 f, TC-UI-09).
   */
  async getMapBoundaries(): Promise<MapBoundariesResult> {
    try {
      const res = await apiFetch<MapBoundariesFeatureCollection>('/map/boundaries');
      return {
        boundaries: res.data,
        isSimulated: Boolean(res.meta.data_simulasi),
      };
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 404) {
        return { boundaries: null, isSimulated: false };
      }
      throw err;
    }
  },

  getCommodities(regionId?: string): Promise<ApiSuccessResponse<CommodityItem[]>> {
    const query = regionId ? `?region_id=${encodeURIComponent(regionId)}` : '';
    return apiFetch<CommodityItem[]>(`/commodities${query}`);
  },

  getHarvestMonthly(
    regionId: string,
    commodityId?: string,
  ): Promise<ApiSuccessResponse<HarvestMonthlyItem[]>> {
    const params = new URLSearchParams({ region_id: regionId });
    if (commodityId) params.set('commodity_id', commodityId);
    return apiFetch<HarvestMonthlyItem[]>(`/harvest/monthly?${params.toString()}`);
  },

  getPriceSeries(
    regionId: string,
    commodityId: string,
    weeks = 52,
  ): Promise<ApiSuccessResponse<PriceSeriesPoint[]>> {
    const params = new URLSearchParams({
      region_id: regionId,
      commodity_id: commodityId,
      weeks: String(weeks),
    });
    return apiFetch<PriceSeriesPoint[]>(`/prices/series?${params.toString()}`);
  },

  getPriceEstimates(regionId: string): Promise<ApiSuccessResponse<PriceEstimateItem[]>> {
    return apiFetch<PriceEstimateItem[]>(
      `/prices/estimates?region_id=${encodeURIComponent(regionId)}`,
    );
  },

  getSensorReadings(
    sensorCode: string,
    interval: ReadingsInterval = '1h',
  ): Promise<ApiSuccessResponse<SensorReadingsResponse>> {
    return apiFetch<SensorReadingsResponse>(
      `/sensors/${encodeURIComponent(sensorCode)}/readings?interval=${encodeURIComponent(interval)}`,
    );
  },

  getThresholds(): Promise<ApiSuccessResponse<ThresholdItem[]>> {
    return apiFetch<ThresholdItem[]>('/thresholds');
  },
};
