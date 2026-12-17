import { apiFetch } from './apiClient';
import type {
  AdminSensorItem,
  AdminUserItem,
  ApiSuccessResponse,
  AuditLogItem,
  CreateAdminUserRequest,
  OkResponse,
  RecordRevisionItem,
  RegionItem,
  RotateDeviceKeyResponse,
  SystemStatusResponse,
  UpdateAdminUserRequest,
  UserRole,
} from './types';

export interface AdminUsersQuery {
  role?: UserRole | '';
  isActive?: '' | 'true' | 'false';
  page?: number;
  pageSize?: number;
}

export interface AuditLogsQuery {
  action?: string;
  actor?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

export interface RevisionsQuery {
  recordId?: string;
  editor?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

/** Layanan API halaman Administrasi (Kelompok C; khusus peran Admin) */
export const adminService = {
  getRegions(): Promise<ApiSuccessResponse<RegionItem[]>> {
    return apiFetch<RegionItem[]>('/regions');
  },

  getUsers(params: AdminUsersQuery = {}): Promise<ApiSuccessResponse<AdminUserItem[]>> {
    const sp = new URLSearchParams();
    if (params.role) sp.set('role', params.role);
    if (params.isActive) sp.set('is_active', params.isActive);
    if (params.page) sp.set('page', String(params.page));
    if (params.pageSize) sp.set('page_size', String(params.pageSize));
    const qs = sp.toString();
    return apiFetch<AdminUserItem[]>(`/admin/users${qs ? `?${qs}` : ''}`);
  },

  createUser(payload: CreateAdminUserRequest): Promise<ApiSuccessResponse<{ id: string }>> {
    return apiFetch<{ id: string }>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateUser(
    userId: string,
    payload: UpdateAdminUserRequest,
  ): Promise<ApiSuccessResponse<OkResponse>> {
    return apiFetch<OkResponse>(`/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  updatePenyuluhAssignments(
    userId: string,
    regionIds: string[],
  ): Promise<ApiSuccessResponse<OkResponse>> {
    return apiFetch<OkResponse>(`/admin/users/${encodeURIComponent(userId)}/assignments`, {
      method: 'PUT',
      body: JSON.stringify({ region_ids: regionIds }),
    });
  },

  getSensors(): Promise<ApiSuccessResponse<AdminSensorItem[]>> {
    return apiFetch<AdminSensorItem[]>('/admin/sensors');
  },

  rotateSensorKey(sensorCode: string): Promise<ApiSuccessResponse<RotateDeviceKeyResponse>> {
    return apiFetch<RotateDeviceKeyResponse>(
      `/admin/sensors/${encodeURIComponent(sensorCode)}/rotate-key`,
      { method: 'POST', body: JSON.stringify({}) },
    );
  },

  getAuditLogs(params: AuditLogsQuery = {}): Promise<ApiSuccessResponse<AuditLogItem[]>> {
    const sp = new URLSearchParams();
    if (params.action) sp.set('action', params.action);
    if (params.actor) sp.set('actor', params.actor);
    if (params.from) sp.set('from', params.from);
    if (params.to) sp.set('to', params.to);
    if (params.page) sp.set('page', String(params.page));
    if (params.pageSize) sp.set('page_size', String(params.pageSize));
    const qs = sp.toString();
    return apiFetch<AuditLogItem[]>(`/admin/audit-logs${qs ? `?${qs}` : ''}`);
  },

  getRecordRevisions(
    params: RevisionsQuery = {},
  ): Promise<ApiSuccessResponse<RecordRevisionItem[]>> {
    const sp = new URLSearchParams();
    if (params.recordId) sp.set('record_id', params.recordId);
    if (params.editor) sp.set('editor', params.editor);
    if (params.from) sp.set('from', params.from);
    if (params.to) sp.set('to', params.to);
    if (params.page) sp.set('page', String(params.page));
    if (params.pageSize) sp.set('page_size', String(params.pageSize));
    const qs = sp.toString();
    return apiFetch<RecordRevisionItem[]>(`/admin/record-revisions${qs ? `?${qs}` : ''}`);
  },

  getSystemStatus(): Promise<ApiSuccessResponse<SystemStatusResponse>> {
    return apiFetch<SystemStatusResponse>('/admin/system-status');
  },
};
