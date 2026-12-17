import { http } from 'msw';
import type {
  AdminUserItem,
  CreateAdminUserRequest,
  UpdateAdminUserRequest,
  UpdatePenyuluhAssignmentsRequest,
} from '../../services/types';
import { getRegionById } from '../data/master';
import { errJson, isValidPassword, okJson, paginate, requireRoles } from '../helpers';
import { mockStore, nextMockId } from '../state';

function pushAuditLog(
  actorLabel: string,
  action: string,
  resourceType: string,
  resourceId: string,
) {
  mockStore.auditLogs.unshift({
    id: nextMockId('audit'),
    occurred_at: new Date().toISOString(),
    actor_label: actorLabel,
    action,
    resource_type: resourceType,
    resource_id: resourceId,
    outcome: 'success',
    ip: '127.0.0.1',
  });
}

function isWithinDateRange(iso: string, from: string | null, to: string | null): boolean {
  const datePart = iso.slice(0, 10);
  if (from && datePart < from.slice(0, 10)) return false;
  if (to && datePart > to.slice(0, 10)) return false;
  return true;
}

// Handler MSW Kelompok C (operasional; hanya Admin, tanpa field phone pada daftar akun)
export const groupCHandlers = [
  http.get('/api/v1/admin/users', ({ request }) => {
    const auth = requireRoles(['admin']);
    if ('response' in auth) return auth.response;

    const sp = new URL(request.url).searchParams;
    const role = sp.get('role');
    const isActive = sp.get('is_active');

    const users: AdminUserItem[] = mockStore.users
      .filter((u) => (!role || u.role === role) && (!isActive || String(u.is_active) === isActive))
      .map((u) => ({
        id: u.id,
        username: u.username,
        full_name: u.full_name,
        role: u.role,
        region_id: u.region_id,
        region_name: u.region_id ? (getRegionById(u.region_id)?.name ?? null) : null,
        is_active: u.is_active,
        assigned_region_ids: u.role === 'penyuluh' ? [...u.assigned_region_ids] : [],
        last_login_at: u.last_login_at,
        created_at: u.created_at,
      }));

    const paged = paginate(users, sp);
    return okJson(paged.items, paged.meta);
  }),

  http.post('/api/v1/admin/users', async ({ request }) => {
    const auth = requireRoles(['admin']);
    if ('response' in auth) return auth.response;

    const body = (await request.json()) as Partial<CreateAdminUserRequest>;
    if (!body.username || !body.full_name || !body.role || !body.temp_password) {
      return errJson('Data akun wajib dilengkapi.', 'VALIDATION_ERROR', 400);
    }
    if (!isValidPassword(body.temp_password)) {
      return errJson(
        'Password minimal 8 karakter dan harus memuat huruf dan angka',
        'VALIDATION_ERROR',
        400,
      );
    }
    const normalizedUsername = body.username.trim().toLowerCase();
    if (mockStore.users.some((u) => u.username === normalizedUsername)) {
      return errJson('Username sudah digunakan.', 'VALIDATION_ERROR', 400);
    }

    const id = nextMockId('u');
    mockStore.users.push({
      id,
      username: normalizedUsername,
      password: body.temp_password,
      full_name: body.full_name.trim(),
      role: body.role,
      region_id: body.region_id ?? null,
      phone: body.phone?.trim() || null,
      is_active: true,
      must_change_password: true,
      assigned_region_ids: [],
      failed_login_count: 0,
      locked_until: null,
      last_login_at: null,
      created_at: new Date().toISOString(),
    });
    pushAuditLog(auth.user.username, 'user.create', 'user', id);
    return okJson({ id }, { data_simulasi: false }, 201);
  }),

  http.patch('/api/v1/admin/users/:id', async ({ params, request }) => {
    const auth = requireRoles(['admin']);
    if ('response' in auth) return auth.response;

    const target = mockStore.users.find((u) => u.id === String(params.id));
    if (!target) return errJson('Pengguna tidak ditemukan.', 'NOT_FOUND', 404);

    const body = (await request.json()) as Partial<UpdateAdminUserRequest>;
    if (body.temp_password !== undefined) {
      if (!isValidPassword(body.temp_password)) {
        return errJson(
          'Password minimal 8 karakter dan harus memuat huruf dan angka',
          'VALIDATION_ERROR',
          400,
        );
      }
      target.password = body.temp_password;
      target.must_change_password = true;
      pushAuditLog(auth.user.username, 'user.password_reset', 'user', target.id);
    }
    if (body.role !== undefined && body.role !== target.role) {
      target.role = body.role;
      if (body.role !== 'penyuluh') target.assigned_region_ids = [];
      pushAuditLog(auth.user.username, 'user.role_change', 'user', target.id);
    }
    if (body.is_active !== undefined && body.is_active !== target.is_active) {
      target.is_active = body.is_active;
      pushAuditLog(
        auth.user.username,
        body.is_active ? 'user.activate' : 'user.deactivate',
        'user',
        target.id,
      );
    }

    return okJson({ ok: true as const }, { data_simulasi: false });
  }),

  http.put('/api/v1/admin/users/:id/assignments', async ({ params, request }) => {
    const auth = requireRoles(['admin']);
    if ('response' in auth) return auth.response;

    const target = mockStore.users.find((u) => u.id === String(params.id));
    if (!target) return errJson('Pengguna tidak ditemukan.', 'NOT_FOUND', 404);
    if (target.role !== 'penyuluh') {
      return errJson(
        'Penugasan wilayah hanya berlaku untuk peran penyuluh.',
        'VALIDATION_ERROR',
        400,
      );
    }

    const body = (await request.json()) as Partial<UpdatePenyuluhAssignmentsRequest>;
    target.assigned_region_ids = Array.isArray(body.region_ids) ? [...body.region_ids] : [];
    return okJson({ ok: true as const }, { data_simulasi: false });
  }),

  http.get('/api/v1/admin/sensors', () => {
    const auth = requireRoles(['admin']);
    if ('response' in auth) return auth.response;
    return okJson(mockStore.adminSensors);
  }),

  http.post('/api/v1/admin/sensors/:code/rotate-key', ({ params }) => {
    const auth = requireRoles(['admin']);
    if ('response' in auth) return auth.response;

    const sensor = mockStore.adminSensors.find((s) => s.code === String(params.code));
    if (!sensor) return errJson('Sensor tidak ditemukan.', 'NOT_FOUND', 404);

    const newKey = `sk_${sensor.code.toLowerCase()}_rot_${nextMockId('k')}`;
    sensor.key_prefix = newKey.slice(0, 8);
    pushAuditLog(auth.user.username, 'device_key.rotate', 'sensor', sensor.code);
    return okJson({ device_key: newKey }, { data_simulasi: false });
  }),

  http.get('/api/v1/admin/audit-logs', ({ request }) => {
    const auth = requireRoles(['admin']);
    if ('response' in auth) return auth.response;

    const sp = new URL(request.url).searchParams;
    const action = sp.get('action');
    const actor = sp.get('actor');
    const from = sp.get('from');
    const to = sp.get('to');
    const filtered = mockStore.auditLogs.filter(
      (item) =>
        (!action || item.action.toLowerCase().includes(action.toLowerCase())) &&
        (!actor || item.actor_label.toLowerCase().includes(actor.toLowerCase())) &&
        isWithinDateRange(item.occurred_at, from, to),
    );
    const paged = paginate(filtered, sp);
    return okJson(paged.items, paged.meta);
  }),

  http.get('/api/v1/admin/record-revisions', ({ request }) => {
    const auth = requireRoles(['admin']);
    if ('response' in auth) return auth.response;

    const sp = new URL(request.url).searchParams;
    const recordId = sp.get('record_id');
    const editor = sp.get('editor');
    const from = sp.get('from');
    const to = sp.get('to');
    const filtered = mockStore.revisions.filter(
      (item) =>
        (!recordId || item.record_id.toLowerCase().includes(recordId.toLowerCase())) &&
        (!editor || item.editor.toLowerCase().includes(editor.toLowerCase())) &&
        isWithinDateRange(item.edited_at, from, to),
    );
    const paged = paginate(filtered, sp);
    return okJson(paged.items, paged.meta);
  }),

  http.get('/api/v1/admin/system-status', () => {
    const auth = requireRoles(['admin']);
    if ('response' in auth) return auth.response;
    return okJson(mockStore.systemStatus);
  }),
];
