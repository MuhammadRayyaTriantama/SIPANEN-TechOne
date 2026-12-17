// Tipe amplop respons, kode error standar, dan enum bersama sesuai Bagian 12 & 13

export interface ApiMeta {
  data_simulasi?: boolean;
  page?: number;
  page_size?: number;
  total?: number;
}

export interface ApiSuccessResponse<T> {
  data: T;
  meta: ApiMeta;
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'PASSWORD_CHANGE_REQUIRED'
  | 'NOT_FOUND'
  | 'OUT_OF_RANGE'
  | 'ACCOUNT_LOCKED'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

export interface ApiErrorResponse {
  error: string;
  code: ApiErrorCode;
}

export interface OkResponse {
  ok: true;
}

export interface CreatedIdResponse {
  id: string;
}

export type UserRole = 'petani' | 'penyuluh' | 'pemda' | 'admin';

export type RegionCode = 'KOTA_YK' | 'SLEMAN' | 'BANTUL' | 'KULON_PROGO' | 'GUNUNGKIDUL';

export type RegionType = 'kabupaten' | 'kota';

export type SensorVariable = 'soil_moisture' | 'soil_ph' | 'temperature' | 'air_humidity';

export type SensorStatus = 'aman' | 'perhatian' | 'risiko_tinggi';

export type PointStatus = SensorStatus | 'offline';

export type RegionStatus = SensorStatus | 'belum_ada_data';

export type WeatherCondition = 'cerah' | 'berawan' | 'hujan_ringan' | 'hujan_lebat';

export type PriceDirection = 'naik' | 'turun' | 'stabil';

export type ReviewStatus = 'normal' | 'perlu_ditinjau' | 'ditarik';

export type AlertType = 'sensor_ambang' | 'prediksi_panen';

export type AlertSeverity = 'perhatian' | 'risiko_tinggi';

export type AlertStatusFilter = 'aktif' | 'selesai';

export type ReadingsInterval = 'raw' | '1h' | '1d';

export type ReportDataType =
  | 'kondisi_lahan'
  | 'cuaca'
  | 'prediksi_panen'
  | 'estimasi_harga'
  | 'hasil_panen'
  | 'peringatan'
  | 'lainnya';

export type ReportStatus = 'baru' | 'ditinjau' | 'selesai' | 'ditutup_tanpa_perubahan';

export type AnalyticsReviewType = 'prediction' | 'price';

export type AuditOutcome = 'success' | 'denied' | 'error';

export type RevisionAction = 'update' | 'delete';
