import type { ApiErrorCode, ApiErrorResponse, ApiSuccessResponse } from './types';

// Awalan path relatif untuk seluruh panggilan API (tanpa host atau port di kode)
export const API_BASE_PATH = '/api/v1';

const AUTH_EXEMPT_REFRESH_PATHS = new Set([
  '/auth/login',
  '/auth/refresh',
  '/auth/logout',
  '/health',
]);

export interface ApiFetchOptions extends RequestInit {
  /** Lewati percobaan pembaruan sesi otomatis saat menerima 401 */
  skipRefresh?: boolean;
  /** Jangan memicu pesan sesi berakhir saat 401 (dipakai untuk cek sesi awal saat muat halaman) */
  skipSessionExpiredNotice?: boolean;
}

export interface ApiSessionCallbacks {
  onSessionExpired?: (message: string) => void;
  onPasswordChangeRequired?: () => void;
}

let sessionCallbacks: ApiSessionCallbacks = {};
let activeRefreshPromise: Promise<boolean> | null = null;

/** Mendaftarkan callback global dari AuthProvider untuk 401 sesi berakhir dan 403 wajib ganti password */
export function registerApiSessionCallbacks(callbacks: ApiSessionCallbacks): () => void {
  sessionCallbacks = callbacks;
  return () => {
    sessionCallbacks = {};
  };
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;

  constructor(message: string, status: number, code: ApiErrorCode) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

async function parseErrorBody(response: Response): Promise<ApiErrorResponse> {
  try {
    return (await response.json()) as ApiErrorResponse;
  } catch {
    return {
      error: 'Terjadi kesalahan saat menghubungi server.',
      code: 'INTERNAL_ERROR',
    };
  }
}

// Single-flight refresh token agar permintaan paralel yang sama-sama 401 hanya memanggil refresh sekali
async function tryRefreshSession(): Promise<boolean> {
  if (!activeRefreshPromise) {
    activeRefreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_PATH}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        activeRefreshPromise = null;
      }
    })();
  }
  return activeRefreshPromise;
}

async function executeRequest(normalizedPath: string, init: RequestInit): Promise<Response> {
  return fetch(`${API_BASE_PATH}${normalizedPath}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });
}

/**
 * Mengambil data dari endpoint API SIPANEN menggunakan path relatif dan cookie httpOnly.
 * Mencoba pembaruan sesi (POST /auth/refresh) sekali bila menerima 401 dan menangani 403 wajib ganti password.
 */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<ApiSuccessResponse<T>> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const pathOnly = normalizedPath.split('?')[0] ?? normalizedPath;
  const { skipRefresh = false, skipSessionExpiredNotice = false, ...init } = options;

  let response: Response;
  try {
    response = await executeRequest(normalizedPath, init);
  } catch {
    throw new ApiClientError(
      'Tidak dapat terhubung ke server. Periksa koneksi jaringan Anda.',
      0,
      'INTERNAL_ERROR',
    );
  }

  // Tangani 401 dengan mencoba refresh token sekali untuk endpoint terautentikasi
  if (response.status === 401 && !skipRefresh && !AUTH_EXEMPT_REFRESH_PATHS.has(pathOnly)) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      response = await executeRequest(normalizedPath, init);
    } else if (!skipSessionExpiredNotice) {
      sessionCallbacks.onSessionExpired?.('Sesi berakhir, silakan masuk lagi');
    }
  }

  if (!response.ok) {
    const errorBody = await parseErrorBody(response);

    if (
      response.status === 401 &&
      !skipSessionExpiredNotice &&
      !AUTH_EXEMPT_REFRESH_PATHS.has(pathOnly)
    ) {
      sessionCallbacks.onSessionExpired?.('Sesi berakhir, silakan masuk lagi');
    }

    if (response.status === 403 && errorBody.code === 'PASSWORD_CHANGE_REQUIRED') {
      sessionCallbacks.onPasswordChangeRequired?.();
    }

    throw new ApiClientError(errorBody.error, response.status, errorBody.code);
  }

  return (await response.json()) as ApiSuccessResponse<T>;
}
