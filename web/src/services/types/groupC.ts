import type { AuditOutcome, RevisionAction, UserRole } from './common';

// Tipe endpoint Kelompok C (operasional dan administrasi; hanya Admin)

export interface AdminUserItem {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  region_id: string | null;
  region_name: string | null;
  is_active: boolean;
  assigned_region_ids: string[];
  last_login_at: string | null;
  created_at: string;
}

export interface CreateAdminUserRequest {
  username: string;
  full_name: string;
  role: UserRole;
  region_id?: string | null;
  phone?: string | null;
  temp_password: string;
}

export interface UpdateAdminUserRequest {
  role?: UserRole;
  is_active?: boolean;
  temp_password?: string;
}

export interface UpdatePenyuluhAssignmentsRequest {
  region_ids: string[];
}

export interface AdminSensorItem {
  id: string;
  code: string;
  label: string;
  region_id: string;
  region_name: string;
  is_active: boolean;
  last_seen: string | null;
  is_offline: boolean;
  interval: number;
  is_simulated: boolean;
  key_prefix: string;
}

export interface RotateDeviceKeyResponse {
  device_key: string;
}

export interface AuditLogItem {
  id: string;
  occurred_at: string;
  actor_label: string;
  action: string;
  resource_type: string;
  resource_id: string;
  outcome: AuditOutcome;
  ip: string;
}

export interface RecordRevisionItem {
  id: string;
  record_id: string;
  edited_at: string;
  editor: string;
  action: RevisionAction;
  reason: string;
  old_values: Record<string, unknown>;
  new_values: Record<string, unknown> | null;
}

export interface SystemJobStatus {
  job_name: string;
  started_at: string;
  finished_at: string | null;
  status: string;
  message: string | null;
}

export interface SystemStatusResponse {
  db_ok: boolean;
  last_ingest_at: string | null;
  jobs: SystemJobStatus[];
  last_backup_at: string | null;
}
