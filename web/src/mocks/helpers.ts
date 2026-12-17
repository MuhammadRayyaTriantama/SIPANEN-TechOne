import { HttpResponse } from 'msw';
import type { ApiErrorCode, ApiMeta, AuthUser, UserRole } from '../services/types';
import type { MockUserRecord } from './data/users';
import { getActiveMockUser } from './state';

export function okJson<T>(data: T, meta: ApiMeta = { data_simulasi: true }, status = 200) {
  return HttpResponse.json({ data, meta }, { status });
}

export function errJson(error: string, code: ApiErrorCode, status: number) {
  return HttpResponse.json({ error, code }, { status });
}

export function toAuthUser(user: MockUserRecord): AuthUser {
  return {
    id: user.id,
    username: user.username,
    full_name: user.full_name,
    role: user.role,
    region_id: user.region_id,
    must_change_password: user.must_change_password,
    assigned_region_ids: user.role === 'penyuluh' ? [...user.assigned_region_ids] : [],
  };
}

export function requireAuth(
  allowMustChangePassword = false,
): { user: MockUserRecord } | { response: Response } {
  const user = getActiveMockUser();
  if (!user) {
    return {
      response: errJson('Sesi berakhir, silakan masuk lagi', 'UNAUTHENTICATED', 401),
    };
  }
  if (!allowMustChangePassword && user.must_change_password) {
    return {
      response: errJson(
        'Anda wajib mengganti password sementara sebelum melanjutkan.',
        'PASSWORD_CHANGE_REQUIRED',
        403,
      ),
    };
  }
  return { user };
}

export function requireRoles(
  allowedRoles: UserRole[],
): { user: MockUserRecord } | { response: Response } {
  const auth = requireAuth();
  if ('response' in auth) return auth;
  if (!allowedRoles.includes(auth.user.role)) {
    return {
      response: errJson('Anda tidak punya izin mengakses sumber daya ini.', 'FORBIDDEN', 403),
    };
  }
  return auth;
}

export function isValidPassword(password: string): boolean {
  return password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);
}

export function paginate<T>(items: T[], searchParams: URLSearchParams) {
  const rawPage = Number(searchParams.get('page') ?? '1');
  const rawPageSize = Number(searchParams.get('page_size') ?? '20');
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const pageSize =
    Number.isFinite(rawPageSize) && rawPageSize >= 1 ? Math.min(100, Math.floor(rawPageSize)) : 20;

  const start = (page - 1) * pageSize;
  const slice = items.slice(start, start + pageSize);
  return {
    items: slice,
    meta: {
      data_simulasi: true,
      page,
      page_size: pageSize,
      total: items.length,
    },
  };
}
