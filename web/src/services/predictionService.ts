import { apiFetch } from './apiClient';
import type { ApiSuccessResponse, CommodityItem, HarvestPredictionItem, RegionItem } from './types';

// Layanan pemanggilan endpoint halaman prediksi hasil panen (Kelompok A)
export const predictionService = {
  getRegions(): Promise<ApiSuccessResponse<RegionItem[]>> {
    return apiFetch<RegionItem[]>('/regions');
  },

  getCommodities(regionId?: string): Promise<ApiSuccessResponse<CommodityItem[]>> {
    const query = regionId ? `?region_id=${encodeURIComponent(regionId)}` : '';
    return apiFetch<CommodityItem[]>(`/commodities${query}`);
  },

  getPredictions(params: {
    regionId: string;
    commodityId?: string;
  }): Promise<ApiSuccessResponse<HarvestPredictionItem[]>> {
    const sp = new URLSearchParams({ region_id: params.regionId });
    if (params.commodityId) sp.set('commodity_id', params.commodityId);
    return apiFetch<HarvestPredictionItem[]>(`/harvest/predictions?${sp.toString()}`);
  },
};
