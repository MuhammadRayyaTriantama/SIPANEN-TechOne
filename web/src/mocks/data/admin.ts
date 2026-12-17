import type {
  AdminSensorItem,
  AuditLogItem,
  RecordRevisionItem,
  SystemStatusResponse,
} from '../../services/types';
import { MOCK_NOW_ISO } from './master';
import { MOCK_SENSORS } from './sensors';

// 1 revisi contoh sesuai Bagian 18.6
export function createInitialRevisions(): RecordRevisionItem[] {
  return [
    {
      id: 'rev-01',
      record_id: 'rec-01',
      edited_at: '2026-12-15T04:30:00Z',
      editor: 'penyuluh_sleman',
      action: 'update',
      reason: 'Penyesuaian hasil timbangan ulang di kelompok tani',
      old_values: { quantity_kg: 4600 },
      new_values: { quantity_kg: 4400 },
    },
  ];
}

export function createInitialAuditLogs(): AuditLogItem[] {
  return [
    {
      id: '1001',
      occurred_at: '2026-12-16T05:00:00Z',
      actor_label: 'penyuluh_sleman',
      action: 'auth.login.success',
      resource_type: 'user',
      resource_id: 'u-penyuluh-sleman',
      outcome: 'success',
      ip: '127.0.0.1',
    },
    {
      id: '1002',
      occurred_at: '2026-12-15T04:30:00Z',
      actor_label: 'penyuluh_sleman',
      action: 'record.update',
      resource_type: 'production_record',
      resource_id: 'rec-01',
      outcome: 'success',
      ip: '127.0.0.1',
    },
    {
      id: '1003',
      occurred_at: '2026-12-15T18:00:05Z',
      actor_label: 'system',
      action: 'analytics.review.flag',
      resource_type: 'harvest_prediction',
      resource_id: 'pred-sleman-cabai_merah-2027-01',
      outcome: 'success',
      ip: '127.0.0.1',
    },
  ];
}

export function createInitialAdminSensors(): AdminSensorItem[] {
  return MOCK_SENSORS.map((sensor, idx) => ({
    id: sensor.id,
    code: sensor.code,
    label: sensor.label,
    region_id: sensor.region_id,
    region_name: sensor.region_name,
    is_active: true,
    last_seen: sensor.measured_at,
    is_offline: sensor.is_offline,
    interval: sensor.expected_interval_seconds,
    is_simulated: sensor.is_simulated,
    key_prefix: `sk_${String(idx + 1).padStart(2, '0')}demo`,
  }));
}

export function createInitialSystemStatus(): SystemStatusResponse {
  return {
    db_ok: true,
    last_ingest_at: MOCK_NOW_ISO,
    jobs: [
      {
        job_name: 'sensor_offline_check',
        started_at: '2026-12-16T05:59:00Z',
        finished_at: '2026-12-16T05:59:01Z',
        status: 'success',
        message: '14 titik aktif, 1 titik offline.',
      },
      {
        job_name: 'weather_dummy_hourly',
        started_at: '2026-12-16T06:00:00Z',
        finished_at: '2026-12-16T06:00:01Z',
        status: 'success',
        message: 'Cuaca dummy 5 wilayah diperbarui.',
      },
      {
        job_name: 'harvest_prediction_daily',
        started_at: '2026-12-15T18:00:00Z',
        finished_at: '2026-12-15T18:00:04Z',
        status: 'success',
        message: '21 pasangan komoditas-wilayah selesai dihitung.',
      },
      {
        job_name: 'price_estimate_daily',
        started_at: '2026-12-15T18:30:00Z',
        finished_at: '2026-12-15T18:30:03Z',
        status: 'success',
        message: '21 estimasi harga selesai dihitung.',
      },
      {
        job_name: 'db_backup_daily',
        started_at: '2026-12-15T19:00:00Z',
        finished_at: '2026-12-15T19:00:08Z',
        status: 'success',
        message: 'Backup harian berhasil disimpan (retensi 7 hari).',
      },
    ],
    last_backup_at: '2026-12-15T19:00:08Z',
  };
}
