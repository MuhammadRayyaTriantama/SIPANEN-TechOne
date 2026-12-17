import type { ReportDataType, ReportSnapshot, ReportStatus } from '../../services/types';
import { MOCK_NOW_ISO } from './master';

export interface MockProductionRecord {
  id: string;
  farmer_id: string;
  submitted_by: string;
  region_id: string;
  commodity_id: string;
  harvest_date: string;
  area_ha: number;
  quantity_kg: number;
  notes: string | null;
  created_at: string;
  updated_at: string | null;
  updated_by: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  delete_reason: string | null;
}

export interface MockReportRecord {
  id: string;
  reporter_id: string;
  region_id: string;
  data_type: ReportDataType;
  commodity_id: string | null;
  sensor_id: string | null;
  record_id: string | null;
  shown_text: string;
  actual_text: string;
  suggested_value: string | null;
  shown_snapshot: ReportSnapshot;
  status: ReportStatus;
  handled_by: string | null;
  handler_note: string | null;
  created_at: string;
  updated_at: string;
}

export function createInitialProductionRecords(): MockProductionRecord[] {
  return [
    {
      id: 'rec-01',
      farmer_id: 'u-petani-sleman-1',
      submitted_by: 'u-petani-sleman-1',
      region_id: 'reg-sleman',
      commodity_id: 'com-padi',
      harvest_date: '2026-12-05',
      area_ha: 0.8,
      quantity_kg: 4400,
      notes: 'Panen gabah kering panen musim hujan',
      created_at: '2026-12-06T02:15:00Z',
      updated_at: '2026-12-15T04:30:00Z',
      updated_by: 'u-penyuluh-sleman',
      deleted_at: null,
      deleted_by: null,
      delete_reason: null,
    },
    {
      id: 'rec-02',
      farmer_id: 'u-petani-sleman-2',
      submitted_by: 'u-petani-sleman-2',
      region_id: 'reg-sleman',
      commodity_id: 'com-padi',
      harvest_date: '2026-12-07',
      area_ha: 0.65,
      quantity_kg: 3600,
      notes: null,
      created_at: '2026-12-07T03:00:00Z',
      updated_at: null,
      updated_by: null,
      deleted_at: null,
      deleted_by: null,
      delete_reason: null,
    },
    {
      id: 'rec-03',
      farmer_id: 'u-petani-sleman-3',
      submitted_by: 'u-penyuluh-sleman',
      region_id: 'reg-sleman',
      commodity_id: 'com-cabai-merah',
      harvest_date: '2026-12-09',
      area_ha: 0.25,
      quantity_kg: 1950,
      notes: 'Pendataan rutin penyuluh',
      created_at: '2026-12-09T04:20:00Z',
      updated_at: null,
      updated_by: null,
      deleted_at: null,
      deleted_by: null,
      delete_reason: null,
    },
    {
      id: 'rec-04',
      farmer_id: 'u-petani-bantul-1',
      submitted_by: 'u-petani-bantul-1',
      region_id: 'reg-bantul',
      commodity_id: 'com-bawang-merah',
      harvest_date: '2026-12-08',
      area_ha: 0.4,
      quantity_kg: 3800,
      notes: 'Hasil umbi cukup seragam',
      created_at: '2026-12-08T05:10:00Z',
      updated_at: null,
      updated_by: null,
      deleted_at: null,
      deleted_by: null,
      delete_reason: null,
    },
    {
      id: 'rec-05',
      farmer_id: 'u-petani-kp-1',
      submitted_by: 'u-petani-kp-1',
      region_id: 'reg-kulon-progo',
      commodity_id: 'com-jagung',
      harvest_date: '2026-12-04',
      area_ha: 0.5,
      quantity_kg: 2450,
      notes: null,
      created_at: '2026-12-04T06:00:00Z',
      updated_at: null,
      updated_by: null,
      deleted_at: null,
      deleted_by: null,
      delete_reason: null,
    },
    {
      id: 'rec-06',
      farmer_id: 'u-petani-gk-1',
      submitted_by: 'u-petani-gk-1',
      region_id: 'reg-gunungkidul',
      commodity_id: 'com-ubi-kayu',
      harvest_date: '2026-12-03',
      area_ha: 0.9,
      quantity_kg: 17500,
      notes: null,
      created_at: '2026-12-03T07:00:00Z',
      updated_at: null,
      updated_by: null,
      deleted_at: null,
      deleted_by: null,
      delete_reason: null,
    },
  ];
}

// 2 laporan contoh sesuai Bagian 18.6: satu Baru dan satu Selesai dengan catatan penanganan
export function createInitialReports(): MockReportRecord[] {
  return [
    {
      id: 'rep-01',
      reporter_id: 'u-petani-sleman-1',
      region_id: 'reg-sleman',
      data_type: 'kondisi_lahan',
      commodity_id: null,
      sensor_id: 'sns-01',
      record_id: null,
      shown_text: 'Kelembapan tanah di Titik Ngemplak tampil 16,4% dengan status Risiko Tinggi.',
      actual_text:
        'Lahan sekitar Ngemplak baru saja mendapat pengairan pagi ini dan kondisi basah.',
      suggested_value: 'Sekitar 48%',
      shown_snapshot: {
        label: 'Kelembapan tanah SNS-01',
        value_summary: '16,4% (Risiko Tinggi)',
        data_at: MOCK_NOW_ISO,
      },
      status: 'baru',
      handled_by: null,
      handler_note: null,
      created_at: '2026-12-16T06:10:00Z',
      updated_at: '2026-12-16T06:10:00Z',
    },
    {
      id: 'rep-02',
      reporter_id: 'u-petani-bantul-1',
      region_id: 'reg-bantul',
      data_type: 'hasil_panen',
      commodity_id: 'com-bawang-merah',
      sensor_id: null,
      record_id: 'rec-04',
      shown_text: 'Jumlah hasil panen bawang merah yang tercatat sebelumnya sedikit lebih tinggi.',
      actual_text: 'Setelah penimbangan ulang kelompok tani, hasil bersih sekitar 3.800 kg.',
      suggested_value: '3.800 kg',
      shown_snapshot: {
        label: 'Catatan panen Bawang merah',
        value_summary: '3.800 kg (0,4 ha)',
        data_at: '2026-12-08T05:10:00Z',
      },
      status: 'selesai',
      handled_by: 'u-penyuluh-bantul',
      handler_note:
        'Data panen sudah diverifikasi dan prediksi wilayah Bantul telah dihitung ulang.',
      created_at: '2026-12-12T03:00:00Z',
      updated_at: '2026-12-13T05:20:00Z',
    },
  ];
}
