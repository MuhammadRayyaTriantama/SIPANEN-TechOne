import { apiFetch } from './apiClient';
import type {
  ApiSuccessResponse,
  CommodityItem,
  CreatedIdResponse,
  CreateReportRequest,
  OkResponse,
  RecalculateRegionResponse,
  RegionItem,
  ReportDetailItem,
  ReportListItem,
  ReportStatus,
  UpdateReportRequest,
} from './types';

// Layanan pemanggilan endpoint laporan ketidaksesuaian data dan hitung ulang wilayah
export const reportService = {
  getRegions(): Promise<ApiSuccessResponse<RegionItem[]>> {
    return apiFetch<RegionItem[]>('/regions');
  },

  getCommodities(): Promise<ApiSuccessResponse<CommodityItem[]>> {
    return apiFetch<CommodityItem[]>('/commodities');
  },

  getReports(params: {
    status?: ReportStatus | '';
    regionId?: string;
    page?: number;
    pageSize?: number;
  }): Promise<ApiSuccessResponse<ReportListItem[]>> {
    const sp = new URLSearchParams();
    sp.set('page', String(params.page ?? 1));
    sp.set('page_size', String(params.pageSize ?? 20));
    if (params.status) sp.set('status', params.status);
    if (params.regionId) sp.set('region_id', params.regionId);
    return apiFetch<ReportListItem[]>(`/reports?${sp.toString()}`);
  },

  getReportById(id: string): Promise<ApiSuccessResponse<ReportDetailItem>> {
    return apiFetch<ReportDetailItem>(`/reports/${encodeURIComponent(id)}`);
  },

  createReport(payload: CreateReportRequest): Promise<ApiSuccessResponse<CreatedIdResponse>> {
    return apiFetch<CreatedIdResponse>('/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateReport(id: string, payload: UpdateReportRequest): Promise<ApiSuccessResponse<OkResponse>> {
    return apiFetch<OkResponse>(`/reports/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  // Hanya mengirim commodity_id opsional tanpa nilai ketikan manual (TC-LAP-07)
  recalculateRegion(
    regionId: string,
    commodityId?: string | null,
  ): Promise<ApiSuccessResponse<RecalculateRegionResponse>> {
    const body = commodityId ? { commodity_id: commodityId } : {};
    return apiFetch<RecalculateRegionResponse>(
      `/regions/${encodeURIComponent(regionId)}/recalculate`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
    );
  },
};
