import { apiFetch } from './apiClient';
import type {
  AnalyticsReviewItem,
  ApiSuccessResponse,
  RegionItem,
  RegionSummaryResponse,
} from './types';

// Layanan pemanggilan endpoint dashboard wilayah dan jumlah hasil perlu ditinjau
export const dashboardService = {
  getRegions(): Promise<ApiSuccessResponse<RegionItem[]>> {
    return apiFetch<RegionItem[]>('/regions');
  },

  getRegionSummary(regionId: string): Promise<ApiSuccessResponse<RegionSummaryResponse>> {
    return apiFetch<RegionSummaryResponse>(`/regions/${encodeURIComponent(regionId)}/summary`);
  },

  // Mengambil jumlah N hasil sedang diperiksa/ditarik lewat meta.total khusus Penyuluh & Admin
  async getPendingReviewCount(): Promise<number> {
    const res = await apiFetch<AnalyticsReviewItem[]>(
      '/analytics/reviews?status=perlu_ditinjau,ditarik&page_size=1',
    );
    return res.meta.total ?? res.data.length;
  },
};
