import { apiFetch } from './apiClient';
import type {
  AlertItem,
  ApiSuccessResponse,
  ReadingsInterval,
  RegionItem,
  SensorItem,
  SensorReadingsResponse,
  ThresholdItem,
} from './types';

// Layanan pemanggilan endpoint pemantauan sensor, ambang, dan peringatan (Kelompok A)
export const monitoringService = {
  getRegions(): Promise<ApiSuccessResponse<RegionItem[]>> {
    return apiFetch<RegionItem[]>('/regions');
  },

  getSensors(regionId?: string): Promise<ApiSuccessResponse<SensorItem[]>> {
    const query = regionId ? `?region_id=${encodeURIComponent(regionId)}` : '';
    return apiFetch<SensorItem[]>(`/sensors${query}`);
  },

  getSensorReadings(
    code: string,
    interval: ReadingsInterval,
    fromIso: string,
    toIso: string,
  ): Promise<ApiSuccessResponse<SensorReadingsResponse>> {
    const params = new URLSearchParams({
      interval,
      from: fromIso,
      to: toIso,
    });
    return apiFetch<SensorReadingsResponse>(
      `/sensors/${encodeURIComponent(code)}/readings?${params.toString()}`,
    );
  },

  getThresholds(): Promise<ApiSuccessResponse<ThresholdItem[]>> {
    return apiFetch<ThresholdItem[]>('/thresholds');
  },

  getAlerts(regionId?: string): Promise<ApiSuccessResponse<AlertItem[]>> {
    const params = new URLSearchParams({ page_size: '100' });
    if (regionId) params.set('region_id', regionId);
    return apiFetch<AlertItem[]>(`/alerts?${params.toString()}`);
  },
};
