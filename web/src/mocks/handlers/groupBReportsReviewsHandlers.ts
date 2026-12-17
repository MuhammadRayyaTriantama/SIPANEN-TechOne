import { http } from 'msw';
import type {
  CreateReportRequest,
  ReportDetailItem,
  ReportListItem,
  ReviewDecisionRequest,
  UpdateReportRequest,
} from '../../services/types';
import { getCommodityById, getRegionById, MOCK_NOW_ISO } from '../data/master';
import { deriveAnalyticsReviews } from '../data/priceAndAlerts';
import type { MockReportRecord } from '../data/records';
import { MOCK_SENSORS } from '../data/sensors';
import type { MockUserRecord } from '../data/users';
import { errJson, okJson, paginate, requireRoles } from '../helpers';
import { mockStore, nextMockId } from '../state';

function canViewReport(user: MockUserRecord, report: MockReportRecord): boolean {
  if (user.role === 'admin') return true;
  if (user.role === 'petani') return report.reporter_id === user.id;
  if (user.role === 'penyuluh') return user.assigned_region_ids.includes(report.region_id);
  return false;
}

function serializeReportList(
  report: MockReportRecord,
  viewerRole: MockUserRecord['role'],
): ReportListItem {
  const region = getRegionById(report.region_id);
  const commodity = report.commodity_id ? getCommodityById(report.commodity_id) : undefined;
  const reporter = mockStore.users.find((u) => u.id === report.reporter_id);
  const item: ReportListItem = {
    id: report.id,
    data_type: report.data_type,
    region_id: report.region_id,
    region_name: region?.name ?? report.region_id,
    commodity_id: report.commodity_id,
    commodity_name: commodity?.name ?? null,
    status: report.status,
    created_at: report.created_at,
    data_at: report.created_at,
  };
  if (viewerRole === 'penyuluh' || viewerRole === 'admin') {
    item.reporter_name = reporter?.full_name ?? 'Petani Demo';
  }
  return item;
}

function serializeReportDetail(
  report: MockReportRecord,
  viewerRole: MockUserRecord['role'],
): ReportDetailItem {
  const sensor = report.sensor_id ? MOCK_SENSORS.find((s) => s.id === report.sensor_id) : undefined;
  return {
    ...serializeReportList(report, viewerRole),
    sensor_id: report.sensor_id,
    sensor_code: sensor?.code ?? null,
    record_id: report.record_id,
    shown_text: report.shown_text,
    actual_text: report.actual_text,
    suggested_value: report.suggested_value,
    shown_snapshot: report.shown_snapshot,
    handler_note: report.handler_note,
    updated_at: report.updated_at,
  };
}

// Handler MSW Kelompok B bagian laporan data, hitung ulang, dan tinjauan hasil analitik
export const groupBReportsReviewsHandlers = [
  http.post('/api/v1/reports', async ({ request }) => {
    const auth = requireRoles(['petani']);
    if ('response' in auth) return auth.response;

    const body = (await request.json()) as Partial<CreateReportRequest>;
    if (!body.region_id || !getRegionById(body.region_id)) {
      return errJson('Wilayah wajib dipilih.', 'VALIDATION_ERROR', 400);
    }
    const shownLen = body.shown_text?.trim().length ?? 0;
    const actualLen = body.actual_text?.trim().length ?? 0;
    if (shownLen < 10 || shownLen > 1000 || actualLen < 10 || actualLen > 1000) {
      return errJson(
        'Isian tampilan dan kondisi lapangan wajib antara 10 sampai 1000 karakter.',
        'VALIDATION_ERROR',
        400,
      );
    }

    const id = nextMockId('rep');
    const nowIso = new Date().toISOString();
    mockStore.reports.unshift({
      id,
      reporter_id: auth.user.id,
      region_id: body.region_id,
      data_type: body.data_type ?? 'lainnya',
      commodity_id: body.commodity_id ?? null,
      sensor_id: body.sensor_id ?? null,
      record_id: body.record_id ?? null,
      shown_text: body.shown_text!.trim(),
      actual_text: body.actual_text!.trim(),
      suggested_value: body.suggested_value?.trim() || null,
      shown_snapshot: {
        label: `Potret ${body.data_type ?? 'data'}`,
        value_summary: body.shown_text!.trim().slice(0, 80),
        data_at: MOCK_NOW_ISO,
      },
      status: 'baru',
      handled_by: null,
      handler_note: null,
      created_at: nowIso,
      updated_at: nowIso,
    });
    return okJson({ id }, { data_simulasi: false }, 201);
  }),

  http.get('/api/v1/reports', ({ request }) => {
    const auth = requireRoles(['petani', 'penyuluh', 'admin']);
    if ('response' in auth) return auth.response;

    const sp = new URL(request.url).searchParams;
    const regionId = sp.get('region_id');
    const status = sp.get('status');

    if (
      auth.user.role === 'penyuluh' &&
      regionId &&
      !auth.user.assigned_region_ids.includes(regionId)
    ) {
      return errJson('Wilayah di luar penugasan penyuluh.', 'FORBIDDEN', 403);
    }

    const visible = mockStore.reports
      .filter((rep) => canViewReport(auth.user, rep))
      .filter(
        (rep) => (!regionId || rep.region_id === regionId) && (!status || rep.status === status),
      )
      .map((rep) => serializeReportList(rep, auth.user.role));

    const paged = paginate(visible, sp);
    return okJson(paged.items, paged.meta);
  }),

  http.get('/api/v1/reports/:id', ({ params }) => {
    const auth = requireRoles(['petani', 'penyuluh', 'admin']);
    if ('response' in auth) return auth.response;

    const report = mockStore.reports.find((r) => r.id === String(params.id));
    if (!report || !canViewReport(auth.user, report)) {
      return errJson('Laporan tidak ditemukan.', 'NOT_FOUND', 404);
    }
    return okJson(serializeReportDetail(report, auth.user.role));
  }),

  http.patch('/api/v1/reports/:id', async ({ params, request }) => {
    const auth = requireRoles(['penyuluh', 'admin']);
    if ('response' in auth) return auth.response;

    const report = mockStore.reports.find((r) => r.id === String(params.id));
    if (!report || !canViewReport(auth.user, report)) {
      return errJson('Laporan tidak ditemukan.', 'NOT_FOUND', 404);
    }

    const body = (await request.json()) as Partial<UpdateReportRequest>;
    if (!body.status) return errJson('Status laporan wajib dipilih.', 'VALIDATION_ERROR', 400);

    const needsNote = body.status === 'selesai' || body.status === 'ditutup_tanpa_perubahan';
    if (needsNote && (!body.handler_note || body.handler_note.trim().length < 5)) {
      return errJson('Catatan penanganan wajib diisi minimal 5 karakter.', 'VALIDATION_ERROR', 400);
    }

    report.status = body.status;
    if (body.handler_note !== undefined) report.handler_note = body.handler_note.trim() || null;
    report.handled_by = auth.user.id;
    report.updated_at = new Date().toISOString();
    return okJson({ ok: true as const }, { data_simulasi: false });
  }),

  http.post('/api/v1/regions/:id/recalculate', ({ params }) => {
    const auth = requireRoles(['penyuluh', 'admin']);
    if ('response' in auth) return auth.response;

    const regionId = String(params.id);
    if (!getRegionById(regionId)) return errJson('Wilayah tidak ditemukan.', 'NOT_FOUND', 404);

    // Keputusan poin 6: penyuluh di luar kabupaten penugasan menghasilkan 403 FORBIDDEN
    if (auth.user.role === 'penyuluh' && !auth.user.assigned_region_ids.includes(regionId)) {
      return errJson('Wilayah di luar penugasan penyuluh.', 'FORBIDDEN', 403);
    }

    return okJson({ job_run_id: nextMockId('job-recalc') }, { data_simulasi: false }, 202);
  }),

  http.get('/api/v1/analytics/reviews', ({ request }) => {
    const auth = requireRoles(['penyuluh', 'admin']);
    if ('response' in auth) return auth.response;

    const sp = new URL(request.url).searchParams;
    const regionId = sp.get('region_id');
    const type = sp.get('type');
    const statusParam = sp.get('status');
    const statuses = statusParam
      ? statusParam
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    if (
      auth.user.role === 'penyuluh' &&
      regionId &&
      !auth.user.assigned_region_ids.includes(regionId)
    ) {
      return errJson('Wilayah di luar penugasan penyuluh.', 'FORBIDDEN', 403);
    }

    const all = deriveAnalyticsReviews(mockStore.predictions, mockStore.priceEstimates).filter(
      (item) => {
        if (
          auth.user.role === 'penyuluh' &&
          !auth.user.assigned_region_ids.includes(item.region_id)
        ) {
          return false;
        }
        if (regionId && item.region_id !== regionId) return false;
        if (type && item.type !== type) return false;
        if (statuses.length > 0 && !statuses.includes(item.review_status)) return false;
        return true;
      },
    );

    const paged = paginate(all, sp);
    return okJson(paged.items, paged.meta);
  }),

  http.post('/api/v1/admin/analytics/:type/:id/withdraw', async ({ params, request }) => {
    const auth = requireRoles(['admin']);
    if ('response' in auth) return auth.response;

    const body = (await request.json().catch(() => ({}))) as Partial<ReviewDecisionRequest>;
    if (!body.reason || body.reason.trim().length < 5) {
      return errJson('Alasan wajib diisi (minimal 5 karakter)', 'VALIDATION_ERROR', 400);
    }

    const kind = String(params.type);
    const id = String(params.id);
    if (kind === 'prediction') {
      const target = mockStore.predictions.find((p) => p.id === id);
      if (!target) return errJson('Hasil prediksi tidak ditemukan.', 'NOT_FOUND', 404);
      target.review_status = 'ditarik';
      target.review_reason = body.reason.trim();
      target.display_note = 'Hasil ditarik, sedang diperiksa';
      return okJson({ ok: true as const }, { data_simulasi: false });
    }
    if (kind === 'price') {
      const target = mockStore.priceEstimates.find((e) => e.id === id);
      if (!target) return errJson('Hasil estimasi harga tidak ditemukan.', 'NOT_FOUND', 404);
      target.review_status = 'ditarik';
      target.review_reason = body.reason.trim();
      target.display_note = 'Hasil ditarik, sedang diperiksa';
      return okJson({ ok: true as const }, { data_simulasi: false });
    }
    return errJson('Jenis hasil analitik tidak dikenal.', 'VALIDATION_ERROR', 400);
  }),

  http.post('/api/v1/admin/analytics/:type/:id/approve', async ({ params, request }) => {
    const auth = requireRoles(['admin']);
    if ('response' in auth) return auth.response;

    const body = (await request.json().catch(() => ({}))) as Partial<ReviewDecisionRequest>;
    if (!body.reason || body.reason.trim().length < 5) {
      return errJson('Alasan wajib diisi (minimal 5 karakter)', 'VALIDATION_ERROR', 400);
    }

    const kind = String(params.type);
    const id = String(params.id);
    if (kind === 'prediction') {
      const target = mockStore.predictions.find((p) => p.id === id);
      if (!target) return errJson('Hasil prediksi tidak ditemukan.', 'NOT_FOUND', 404);
      target.review_status = 'normal';
      target.predicted_kg = target.computed_kg;
      target.range_low_kg = Math.round(target.computed_kg * 0.85);
      target.range_high_kg = Math.round(target.computed_kg * 1.15);
      target.review_reason = body.reason.trim();
      target.display_note = null;
      return okJson({ ok: true as const }, { data_simulasi: false });
    }
    if (kind === 'price') {
      const target = mockStore.priceEstimates.find((e) => e.id === id);
      if (!target) return errJson('Hasil estimasi harga tidak ditemukan.', 'NOT_FOUND', 404);
      target.review_status = 'normal';
      target.estimated_price = target.computed_price;
      target.review_reason = body.reason.trim();
      target.display_note = null;
      return okJson({ ok: true as const }, { data_simulasi: false });
    }
    return errJson('Jenis hasil analitik tidak dikenal.', 'VALIDATION_ERROR', 400);
  }),
];
