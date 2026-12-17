import type { AnalyticsReviewType, ReportDataType, ReportStatus, ReviewStatus } from './common';

// Tipe endpoint Kelompok B (catatan panen individual, laporan data, hitung ulang, tinjauan)

export interface CreateProductionRecordRequest {
  commodity_id: string;
  harvest_date: string;
  area_ha: number;
  quantity_kg: number;
  notes?: string | null;
  farmer_id?: string;
}

export interface UpdateProductionRecordRequest {
  commodity_id?: string;
  harvest_date?: string;
  area_ha?: number;
  quantity_kg?: number;
  notes?: string | null;
  reason: string;
}

export interface DeleteProductionRecordRequest {
  reason: string;
}

export interface ProductionRecordItem {
  id: string;
  region_id: string;
  region_name: string;
  commodity_id: string;
  commodity_code: string;
  commodity_name: string;
  harvest_date: string;
  area_ha: number;
  quantity_kg: number;
  notes: string | null;
  created_at: string;
  data_at: string;
  /** Hanya dikembalikan untuk peran Penyuluh dan Admin (tidak ada untuk Petani) */
  farmer_name?: string;
}

export interface FarmerOption {
  id: string;
  full_name: string;
  region_id: string;
}

export interface CreateReportRequest {
  data_type: ReportDataType;
  region_id: string;
  commodity_id?: string | null;
  sensor_id?: string | null;
  record_id?: string | null;
  shown_text: string;
  actual_text: string;
  suggested_value?: string | null;
}

export interface ReportSnapshot {
  label: string;
  value_summary: string;
  data_at: string | null;
}

export interface ReportListItem {
  id: string;
  data_type: ReportDataType;
  region_id: string;
  region_name: string;
  commodity_id: string | null;
  commodity_name: string | null;
  status: ReportStatus;
  created_at: string;
  data_at: string;
  /** Hanya dikembalikan untuk peran Penyuluh dan Admin */
  reporter_name?: string;
}

export interface ReportDetailItem extends ReportListItem {
  sensor_id: string | null;
  sensor_code: string | null;
  record_id: string | null;
  shown_text: string;
  actual_text: string;
  suggested_value: string | null;
  shown_snapshot: ReportSnapshot;
  handler_note: string | null;
  updated_at: string;
}

export interface UpdateReportRequest {
  status: ReportStatus;
  handler_note?: string;
}

export interface RecalculateRegionRequest {
  commodity_id?: string;
}

export interface RecalculateRegionResponse {
  job_run_id: string;
}

export interface AnalyticsReviewItem {
  type: AnalyticsReviewType;
  id: string;
  region_id: string;
  region_name: string;
  commodity_id: string;
  commodity_name: string;
  target_month?: string | null;
  review_status: ReviewStatus;
  review_reason: string | null;
  computed_value: number;
  last_good_value: number | null;
  unit: 'kg' | 'Rp/kg';
  data_at: string;
}

export interface ReviewDecisionRequest {
  reason: string;
}
