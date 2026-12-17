import type { ReportDataType, ReportStatus } from '../services/types';

export const REPORT_DATA_TYPE_OPTIONS: Array<{ value: ReportDataType; label: string }> = [
  { value: 'kondisi_lahan', label: 'Kondisi lahan' },
  { value: 'cuaca', label: 'Cuaca' },
  { value: 'prediksi_panen', label: 'Prediksi panen' },
  { value: 'estimasi_harga', label: 'Estimasi harga' },
  { value: 'hasil_panen', label: 'Hasil panen' },
  { value: 'peringatan', label: 'Peringatan' },
  { value: 'lainnya', label: 'Lainnya' },
];

export const REPORT_DATA_TYPE_LABELS: Record<ReportDataType, string> =
  REPORT_DATA_TYPE_OPTIONS.reduce(
    (acc, item) => {
      acc[item.value] = item.label;
      return acc;
    },
    {} as Record<ReportDataType, string>,
  );

export const REPORT_STATUS_OPTIONS: Array<{ value: ReportStatus; label: string }> = [
  { value: 'baru', label: 'Baru' },
  { value: 'ditinjau', label: 'Ditinjau' },
  { value: 'selesai', label: 'Selesai' },
  { value: 'ditutup_tanpa_perubahan', label: 'Ditutup tanpa perubahan' },
];

export const COMMODITY_RELEVANT_TYPES = new Set<ReportDataType>([
  'prediksi_panen',
  'estimasi_harga',
  'hasil_panen',
  'peringatan',
]);
