import { http } from 'msw';
import type { ChangePasswordRequest, LoginRequest, UserProfile } from '../../services/types';
import { errJson, isValidPassword, okJson, requireAuth, toAuthUser } from '../helpers';
import { mockStore, persistMockSessionUserId } from '../state';

// Handler MSW untuk pemeriksaan kesehatan dan autentikasi akun
export const authHandlers = [
  http.get('/api/v1/health', () => {
    return okJson({ status: 'ok', db: 'ok' }, { data_simulasi: false });
  }),

  http.post('/api/v1/auth/login', async ({ request }) => {
    const body = (await request.json()) as Partial<LoginRequest>;
    const username = (body.username ?? '').trim().toLowerCase();
    const password = body.password ?? '';

    const user = mockStore.users.find((u) => u.username === username);
    if (!user || !user.is_active) {
      return errJson('Username atau password salah', 'UNAUTHENTICATED', 401);
    }

    if (user.locked_until && Date.parse(user.locked_until) > Date.now()) {
      return errJson(
        'Akun terkunci sementara karena terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.',
        'ACCOUNT_LOCKED',
        423,
      );
    }

    if (user.password !== password) {
      user.failed_login_count += 1;
      if (user.failed_login_count >= 5) {
        user.locked_until = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        return errJson(
          'Akun terkunci sementara karena terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.',
          'ACCOUNT_LOCKED',
          423,
        );
      }
      return errJson('Username atau password salah', 'UNAUTHENTICATED', 401);
    }

    user.failed_login_count = 0;
    user.locked_until = null;
    user.last_login_at = new Date().toISOString();
    persistMockSessionUserId(user.id);

    return okJson({ user: toAuthUser(user) }, { data_simulasi: false });
  }),

  http.post('/api/v1/auth/refresh', () => {
    const auth = requireAuth(true);
    if ('response' in auth) return auth.response;
    return okJson({ ok: true as const }, { data_simulasi: false });
  }),

  http.post('/api/v1/auth/logout', () => {
    persistMockSessionUserId(null);
    return okJson({ ok: true as const }, { data_simulasi: false });
  }),

  http.get('/api/v1/me', () => {
    const auth = requireAuth(true);
    if ('response' in auth) return auth.response;
    const profile: UserProfile = {
      ...toAuthUser(auth.user),
      phone: auth.user.phone,
    };
    return okJson(profile, { data_simulasi: false });
  }),

  http.post('/api/v1/me/password', async ({ request }) => {
    const auth = requireAuth(true);
    if ('response' in auth) return auth.response;

    const body = (await request.json()) as Partial<ChangePasswordRequest>;
    if (!body.current_password || body.current_password !== auth.user.password) {
      return errJson('Password saat ini tidak sesuai.', 'VALIDATION_ERROR', 400);
    }
    if (!body.new_password || !isValidPassword(body.new_password)) {
      return errJson(
        'Password minimal 8 karakter dan harus memuat huruf dan angka',
        'VALIDATION_ERROR',
        400,
      );
    }

    auth.user.password = body.new_password;
    auth.user.must_change_password = false;
    return okJson({ ok: true as const }, { data_simulasi: false });
  }),
];
