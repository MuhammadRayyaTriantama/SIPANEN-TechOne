import { apiFetch } from './apiClient';
import type {
  ApiSuccessResponse,
  CommodityItem,
  CreatedIdResponse,
  CreateProductionRecordRequest,
  DeleteProductionRecordRequest,
  FarmerOption,
  OkResponse,
  ProductionRecordItem,
  UpdateProductionRecordRequest,
} from './types';

// Layanan pemanggilan endpoint input panen, riwayat, koreksi ubah, dan hapus lunak
export const harvestService = {
  getCommodities(regionId?: string): Promise<ApiSuccessResponse<CommodityItem[]>> {
    const query = regionId ? `?region_id=${encodeURIComponent(regionId)}` : '';
    return apiFetch<CommodityItem[]>(`/commodities${query}`);
  },

  getFarmers(regionId?: string): Promise<ApiSuccessResponse<FarmerOption[]>> {
    const query = regionId ? `?region_id=${encodeURIComponent(regionId)}` : '';
    return apiFetch<FarmerOption[]>(`/farmers${query}`);
  },

  createRecord(
    payload: CreateProductionRecordRequest,
  ): Promise<ApiSuccessResponse<CreatedIdResponse>> {
    return apiFetch<CreatedIdResponse>('/production-records', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getRecords(params: {
    page?: number;
    pageSize?: number;
    commodityId?: string;
  }): Promise<ApiSuccessResponse<ProductionRecordItem[]>> {
    const sp = new URLSearchParams();
    sp.set('page', String(params.page ?? 1));
    sp.set('page_size', String(params.pageSize ?? 20));
    if (params.commodityId) sp.set('commodity_id', params.commodityId);
    return apiFetch<ProductionRecordItem[]>(`/production-records?${sp.toString()}`);
  },

  getRecordById(id: string): Promise<ApiSuccessResponse<ProductionRecordItem>> {
    return apiFetch<ProductionRecordItem>(`/production-records/${encodeURIComponent(id)}`);
  },

  updateRecord(
    id: string,
    payload: UpdateProductionRecordRequest,
  ): Promise<ApiSuccessResponse<OkResponse>> {
    return apiFetch<OkResponse>(`/production-records/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteRecord(
    id: string,
    payload: DeleteProductionRecordRequest,
  ): Promise<ApiSuccessResponse<OkResponse>> {
    return apiFetch<OkResponse>(`/production-records/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      body: JSON.stringify(payload),
    });
  },
};
