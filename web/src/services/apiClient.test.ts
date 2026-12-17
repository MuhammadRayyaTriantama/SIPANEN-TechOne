import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { server } from '../mocks/server';
import { setMockSessionByUsername } from '../mocks/state';
import { apiFetch, registerApiSessionCallbacks } from './apiClient';
import type { RegionItem } from './types';

describe('Pembaruan sesi dan penanganan 401/403 pada apiClient (T-03)', () => {
  it('memperbarui sesi otomatis lewat POST /auth/refresh saat 401 dan mengulang permintaan (TC-AUT-07)', async () => {
    setMockSessionByUsername('petani_sleman_1');
    let regionAttempts = 0;
    let refreshCalls = 0;

    server.use(
      http.get('/api/v1/regions', () => {
        regionAttempts += 1;
        if (regionAttempts === 1) {
          return HttpResponse.json(
            { error: 'Sesi berakhir, silakan masuk lagi', code: 'UNAUTHENTICATED' },
            { status: 401 },
          );
        }
        return HttpResponse.json({
          data: [{ id: 'reg-sleman', code: 'SLEMAN', name: 'Kabupaten Sleman' }],
          meta: { data_simulasi: true },
        });
      }),
      http.post('/api/v1/auth/refresh', () => {
        refreshCalls += 1;
        return HttpResponse.json({ data: { ok: true }, meta: { data_simulasi: false } });
      }),
    );

    const onSessionExpired = vi.fn();
    const unregister = registerApiSessionCallbacks({ onSessionExpired });
    try {
      const res = await apiFetch<RegionItem[]>('/regions');
      expect(res.data[0]?.code).toBe('SLEMAN');
      expect(regionAttempts).toBe(2);
      expect(refreshCalls).toBe(1);
      expect(onSessionExpired).not.toHaveBeenCalled();
    } finally {
      unregister();
    }
  });

  it('menggabungkan panggilan refresh paralel menjadi satu permintaan (single-flight)', async () => {
    let attempts = 0;
    let refreshCalls = 0;

    server.use(
      http.get('/api/v1/regions', () => {
        attempts += 1;
        if (attempts <= 2) {
          return HttpResponse.json({ error: 'Expired', code: 'UNAUTHENTICATED' }, { status: 401 });
        }
        return HttpResponse.json({ data: [], meta: { data_simulasi: true } });
      }),
      http.post('/api/v1/auth/refresh', async () => {
        refreshCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return HttpResponse.json({ data: { ok: true }, meta: { data_simulasi: false } });
      }),
    );

    await Promise.all([apiFetch('/regions'), apiFetch('/regions')]);
    expect(refreshCalls).toBe(1);
  });

  it('memicu callback sesi berakhir bila refresh token gagal (TC-AUT-02)', async () => {
    server.use(
      http.get('/api/v1/regions', () =>
        HttpResponse.json({ error: 'Expired', code: 'UNAUTHENTICATED' }, { status: 401 }),
      ),
      http.post('/api/v1/auth/refresh', () =>
        HttpResponse.json({ error: 'Refresh invalid', code: 'UNAUTHENTICATED' }, { status: 401 }),
      ),
    );

    const onSessionExpired = vi.fn();
    const unregister = registerApiSessionCallbacks({ onSessionExpired });
    try {
      await expect(apiFetch('/regions')).rejects.toMatchObject({
        status: 401,
        code: 'UNAUTHENTICATED',
      });
      expect(onSessionExpired).toHaveBeenCalledWith('Sesi berakhir, silakan masuk lagi');
    } finally {
      unregister();
    }
  });

  it('memicu callback wajib ganti password saat server mengembalikan 403 PASSWORD_CHANGE_REQUIRED', async () => {
    server.use(
      http.get('/api/v1/regions', () =>
        HttpResponse.json(
          { error: 'Wajib ganti password', code: 'PASSWORD_CHANGE_REQUIRED' },
          { status: 403 },
        ),
      ),
    );

    const onPasswordChangeRequired = vi.fn();
    const unregister = registerApiSessionCallbacks({ onPasswordChangeRequired });
    try {
      await expect(apiFetch('/regions')).rejects.toMatchObject({
        status: 403,
        code: 'PASSWORD_CHANGE_REQUIRED',
      });
      expect(onPasswordChangeRequired).toHaveBeenCalledTimes(1);
    } finally {
      unregister();
    }
  });
});
