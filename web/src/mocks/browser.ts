import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

// Daftar "METHOD alamat" yang sudah dilayani backend PHP asli, jadi TIDAK dipalsukan MSW
const ENDPOINT_ASLI = [
  'POST /api/v1/auth/login',
  'POST /api/v1/auth/logout',
  'POST /api/v1/auth/refresh',
  'GET /api/v1/me',
  'GET /api/v1/commodities',
  'GET /api/v1/farmers',
  'GET /api/v1/production-records',
  'GET /api/v1/production-records/:id',
  'POST /api/v1/production-records',
  'PATCH /api/v1/production-records/:id',
  'DELETE /api/v1/production-records/:id',
  'GET /api/v1/admin/users',
  'POST /api/v1/admin/users',
  'GET /api/v1/alerts',
  'GET /api/v1/harvest/predictions',
  'GET /api/v1/prices/estimates',
  'GET /api/v1/prices/series',
  'GET /api/v1/sensors',
  'GET /api/v1/sensors/:code/readings',
  'GET /api/v1/regions',
  'GET /api/v1/regions/:id/summary',
  'GET /api/v1/map/points',
  'GET /api/v1/harvest/monthly',
  'POST /api/v1/me/password',
  'PATCH /api/v1/admin/users/:id',
  'PUT /api/v1/admin/users/:id/assignments',
  'GET /api/v1/admin/record-revisions',
];

const mockHandlers = handlers.filter((h) => {
  const info = h.info as { method?: unknown; path?: unknown };
  return !ENDPOINT_ASLI.includes(`${String(info.method)} ${String(info.path)}`);
});

export const worker = setupWorker(...mockHandlers);
