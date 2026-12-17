import { apiFetch } from './apiClient';
import type {
  AlertItem,
  AlertStatusFilter,
  AnalyticsReviewItem,
  AnalyticsReviewType,
  ApiSuccessResponse,
  OkResponse,
  RegionItem,
} from './types';

// Layanan pemanggilan endpoint peringatan dini (Kelompok A) dan tinjauan hasil analitik (Kelompok B/C)
export const alertsReviewService = {
  getRegions(): Promise<ApiSuccessResponse<RegionItem[]>> {
    return apiFetch<RegionItem[]>('/regions');
  },

  getAlerts(params: {
    status: AlertStatusFilter;
    regionId?: string;
    page?: number;
    pageSize?: number;
  }): Promise<ApiSuccessResponse<AlertItem[]>> {
    const sp = new URLSearchParams({
      status: params.status,
      page: String(params.page ?? 1),
      page_size: String(params.pageSize ?? 20),
    });
    if (params.regionId) sp.set('region_id', params.regionId);
    return apiFetch<AlertItem[]>(`/alerts?${sp.toString()}`);
  },

  getReviews(params: {
    status?: string;
    type?: AnalyticsReviewType | '';
    regionId?: string;
    page?: number;
    pageSize?: number;
  }): Promise<ApiSuccessResponse<AnalyticsReviewItem[]>> {
    const sp = new URLSearchParams({
      page: String(params.page ?? 1),
      page_size: String(params.pageSize ?? 20),
    });
    if (params.status) sp.set('status', params.status);
    if (params.type) sp.set('type', params.type);
    if (params.regionId) sp.set('region_id', params.regionId);
    return apiFetch<AnalyticsReviewItem[]>(`/analytics/reviews?${sp.toString()}`);
  },

  withdrawResult(
    type: AnalyticsReviewType,
    id: string,
    reason: string,
  ): Promise<ApiSuccessResponse<OkResponse>> {
    return apiFetch<OkResponse>(
      `/admin/analytics/${encodeURIComponent(type)}/${encodeURIComponent(id)}/withdraw`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      },
    );
  },

  approveResult(
    type: AnalyticsReviewType,
    id: string,
    reason: string,
  ): Promise<ApiSuccessResponse<OkResponse>> {
    return apiFetch<OkResponse>(
      `/admin/analytics/${encodeURIComponent(type)}/${encodeURIComponent(id)}/approve`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      },
    );
  },
};
