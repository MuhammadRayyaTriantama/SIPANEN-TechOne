import { apiFetch } from './apiClient';
import type { ApiSuccessResponse, PriceEstimateItem, PriceSeriesPoint, RegionItem } from './types';

// Layanan pemanggilan endpoint estimasi harga dan deret harga mingguan (Kelompok A)
export const priceService = {
  getRegions(): Promise<ApiSuccessResponse<RegionItem[]>> {
    return apiFetch<RegionItem[]>('/regions');
  },

  getEstimates(regionId: string): Promise<ApiSuccessResponse<PriceEstimateItem[]>> {
    return apiFetch<PriceEstimateItem[]>(
      `/prices/estimates?region_id=${encodeURIComponent(regionId)}`,
    );
  },

  getSeries(params: {
    regionId: string;
    commodityId: string;
    weeks?: number;
  }): Promise<ApiSuccessResponse<PriceSeriesPoint[]>> {
    const sp = new URLSearchParams({
      region_id: params.regionId,
      commodity_id: params.commodityId,
      weeks: String(params.weeks ?? 52),
    });
    return apiFetch<PriceSeriesPoint[]>(`/prices/series?${sp.toString()}`);
  },
};
