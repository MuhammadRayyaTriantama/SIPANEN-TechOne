import { http } from 'msw';
import type {
  CreateProductionRecordRequest,
  DeleteProductionRecordRequest,
  FarmerOption,
  ProductionRecordItem,
  UpdateProductionRecordRequest,
} from '../../services/types';
import { getTodayWibDateString } from '../../utils/harvestValidation';
import { getCommodityById, getRegionById } from '../data/master';
import type { MockProductionRecord } from '../data/records';
import type { MockUserRecord } from '../data/users';
import { errJson, okJson, paginate, requireRoles } from '../helpers';
import { mockStore, nextMockId } from '../state';

function serializeProductionRecord(
  record: MockProductionRecord,
  viewerRole: MockUserRecord['role'],
): ProductionRecordItem {
  const region = getRegionById(record.region_id);
  const commodity = getCommodityById(record.commodity_id);
  const farmer = mockStore.users.find((u) => u.id === record.farmer_id);

  const base: ProductionRecordItem = {
    id: record.id,
    region_id: record.region_id,
    region_name: region?.name ?? record.region_id,
    commodity_id: record.commodity_id,
    commodity_code: commodity?.code ?? record.commodity_id,
    commodity_name: commodity?.name ?? record.commodity_id,
    harvest_date: record.harvest_date,
    area_ha: record.area_ha,
    quantity_kg: record.quantity_kg,
    notes: record.notes,
    created_at: record.created_at,
    data_at: record.created_at,
  };

  if (viewerRole === 'penyuluh' || viewerRole === 'admin') {
    base.farmer_name = farmer?.full_name ?? 'Petani Demo';
  }
  return base;
}

function canViewRecord(user: MockUserRecord, record: MockProductionRecord): boolean {
  if (record.deleted_at) return false;
  if (user.role === 'admin') return true;
  if (user.role === 'petani') return record.farmer_id === user.id;
  if (user.role === 'penyuluh') return user.assigned_region_ids.includes(record.region_id);
  return false;
}

function validateHarvestFields(body: {
  commodity_id?: string;
  harvest_date?: string;
  area_ha?: number;
  quantity_kg?: number;
}): string | null {
  if (!body.commodity_id || !getCommodityById(body.commodity_id)) {
    return 'Komoditas wajib dipilih';
  }
  if (
    typeof body.quantity_kg !== 'number' ||
    Number.isNaN(body.quantity_kg) ||
    body.quantity_kg < 1
  ) {
    return 'Jumlah hasil panen harus lebih dari 0';
  }
  if (typeof body.area_ha !== 'number' || body.area_ha < 0.01 || body.area_ha > 100) {
    return 'Luas panen harus antara 0,01 dan 100 hektar';
  }
  if (!body.harvest_date || !/^\d{4}-\d{2}-\d{2}$/.test(body.harvest_date)) {
    return 'Tanggal panen tidak valid';
  }
  // Bandingkan tanggal panen terhadap hari kalender WIB (bukan UTC) agar pukul 00:00-06:59 WIB tetap valid
  const inputUtcDay = Date.parse(`${body.harvest_date}T00:00:00Z`);
  const todayWibUtcDay = Date.parse(`${getTodayWibDateString()}T00:00:00Z`);
  if (Number.isNaN(inputUtcDay) || Number.isNaN(todayWibUtcDay)) {
    return 'Tanggal panen tidak valid';
  }
  const diffDays = (todayWibUtcDay - inputUtcDay) / 86_400_000;
  if (diffDays < 0 || diffDays > 365) {
    return 'Tanggal panen tidak valid';
  }
  return null;
}

// Handler MSW Kelompok B bagian catatan panen dan daftar petani (tanpa nomor telepon)
export const groupBRecordsHandlers = [
  http.post('/api/v1/production-records', async ({ request }) => {
    const auth = requireRoles(['petani', 'penyuluh']);
    if ('response' in auth) return auth.response;

    const body = (await request.json()) as Partial<CreateProductionRecordRequest>;
    if (auth.user.role === 'petani' && body.farmer_id && body.farmer_id !== auth.user.id) {
      return errJson('Petani hanya boleh menginput data untuk dirinya sendiri.', 'FORBIDDEN', 403);
    }

    const validationError = validateHarvestFields(body);
    if (validationError) return errJson(validationError, 'VALIDATION_ERROR', 400);

    let targetFarmer = auth.user;
    if (auth.user.role === 'penyuluh') {
      const candidate = mockStore.users.find((u) => u.id === body.farmer_id && u.role === 'petani');
      if (!candidate || !candidate.region_id) {
        return errJson('Petani wajib dipilih.', 'VALIDATION_ERROR', 400);
      }
      if (!auth.user.assigned_region_ids.includes(candidate.region_id)) {
        return errJson('Petani berada di luar kabupaten penugasan Anda.', 'FORBIDDEN', 403);
      }
      targetFarmer = candidate;
    }

    const id = nextMockId('rec');
    const nowIso = new Date().toISOString();
    mockStore.productionRecords.unshift({
      id,
      farmer_id: targetFarmer.id,
      submitted_by: auth.user.id,
      region_id: targetFarmer.region_id ?? 'reg-sleman',
      commodity_id: body.commodity_id!,
      harvest_date: body.harvest_date!,
      area_ha: body.area_ha!,
      quantity_kg: body.quantity_kg!,
      notes: body.notes?.trim() ? body.notes.trim() : null,
      created_at: nowIso,
      updated_at: null,
      updated_by: null,
      deleted_at: null,
      deleted_by: null,
      delete_reason: null,
    });

    return okJson({ id }, { data_simulasi: false }, 201);
  }),

  http.get('/api/v1/production-records', ({ request }) => {
    const auth = requireRoles(['petani', 'penyuluh', 'admin']);
    if ('response' in auth) return auth.response;

    const sp = new URL(request.url).searchParams;
    const commodityId = sp.get('commodity_id');
    const visible = mockStore.productionRecords
      .filter((rec) => canViewRecord(auth.user, rec))
      .filter((rec) => !commodityId || rec.commodity_id === commodityId)
      .map((rec) => serializeProductionRecord(rec, auth.user.role));

    const paged = paginate(visible, sp);
    return okJson(paged.items, paged.meta);
  }),

  http.get('/api/v1/production-records/:id', ({ params }) => {
    const auth = requireRoles(['petani', 'penyuluh', 'admin']);
    if ('response' in auth) return auth.response;

    const record = mockStore.productionRecords.find((r) => r.id === String(params.id));
    if (!record || !canViewRecord(auth.user, record)) {
      return errJson('Catatan panen tidak ditemukan.', 'NOT_FOUND', 404);
    }
    return okJson(serializeProductionRecord(record, auth.user.role));
  }),

  http.patch('/api/v1/production-records/:id', async ({ params, request }) => {
    const auth = requireRoles(['petani', 'penyuluh', 'admin']);
    if ('response' in auth) return auth.response;

    const record = mockStore.productionRecords.find(
      (r) => r.id === String(params.id) && !r.deleted_at,
    );
    if (auth.user.role === 'petani') {
      if (!record || record.farmer_id !== auth.user.id) {
        return errJson('Catatan panen tidak ditemukan.', 'NOT_FOUND', 404);
      }
      return errJson('Petani tidak dapat mengubah catatan panen.', 'FORBIDDEN', 403);
    }

    if (!record || !canViewRecord(auth.user, record)) {
      return errJson('Catatan panen tidak ditemukan.', 'NOT_FOUND', 404);
    }

    const body = (await request.json()) as Partial<UpdateProductionRecordRequest>;
    if (!body.reason || body.reason.trim().length < 5) {
      return errJson('Alasan wajib diisi (minimal 5 karakter)', 'VALIDATION_ERROR', 400);
    }

    const merged = {
      commodity_id: body.commodity_id ?? record.commodity_id,
      harvest_date: body.harvest_date ?? record.harvest_date,
      area_ha: body.area_ha ?? record.area_ha,
      quantity_kg: body.quantity_kg ?? record.quantity_kg,
    };
    const validationError = validateHarvestFields(merged);
    if (validationError) return errJson(validationError, 'VALIDATION_ERROR', 400);

    const oldValues = {
      commodity_id: record.commodity_id,
      harvest_date: record.harvest_date,
      area_ha: record.area_ha,
      quantity_kg: record.quantity_kg,
      notes: record.notes,
    };
    record.commodity_id = merged.commodity_id;
    record.harvest_date = merged.harvest_date;
    record.area_ha = merged.area_ha;
    record.quantity_kg = merged.quantity_kg;
    if (body.notes !== undefined) record.notes = body.notes;
    record.updated_at = new Date().toISOString();
    record.updated_by = auth.user.id;

    mockStore.revisions.unshift({
      id: nextMockId('rev'),
      record_id: record.id,
      edited_at: record.updated_at,
      editor: auth.user.username,
      action: 'update',
      reason: body.reason.trim(),
      old_values: oldValues,
      new_values: { ...merged, notes: record.notes },
    });

    return okJson({ ok: true as const }, { data_simulasi: false });
  }),

  http.delete('/api/v1/production-records/:id', async ({ params, request }) => {
    const auth = requireRoles(['petani', 'penyuluh', 'admin']);
    if ('response' in auth) return auth.response;

    const record = mockStore.productionRecords.find(
      (r) => r.id === String(params.id) && !r.deleted_at,
    );
    if (auth.user.role === 'petani') {
      if (!record || record.farmer_id !== auth.user.id) {
        return errJson('Catatan panen tidak ditemukan.', 'NOT_FOUND', 404);
      }
      return errJson('Petani tidak dapat menghapus catatan panen.', 'FORBIDDEN', 403);
    }
    if (!record || !canViewRecord(auth.user, record)) {
      return errJson('Catatan panen tidak ditemukan.', 'NOT_FOUND', 404);
    }

    const body = (await request.json().catch(() => ({}))) as Partial<DeleteProductionRecordRequest>;
    if (!body.reason || body.reason.trim().length < 5) {
      return errJson('Alasan wajib diisi (minimal 5 karakter)', 'VALIDATION_ERROR', 400);
    }

    const nowIso = new Date().toISOString();
    record.deleted_at = nowIso;
    record.deleted_by = auth.user.id;
    record.delete_reason = body.reason.trim();

    mockStore.revisions.unshift({
      id: nextMockId('rev'),
      record_id: record.id,
      edited_at: nowIso,
      editor: auth.user.username,
      action: 'delete',
      reason: body.reason.trim(),
      old_values: { quantity_kg: record.quantity_kg, area_ha: record.area_ha },
      new_values: null,
    });

    return okJson({ ok: true as const }, { data_simulasi: false });
  }),

  http.get('/api/v1/farmers', ({ request }) => {
    const auth = requireRoles(['penyuluh', 'admin']);
    if ('response' in auth) return auth.response;

    const regionId = new URL(request.url).searchParams.get('region_id');
    if (
      auth.user.role === 'penyuluh' &&
      regionId &&
      !auth.user.assigned_region_ids.includes(regionId)
    ) {
      return errJson('Wilayah di luar penugasan penyuluh.', 'FORBIDDEN', 403);
    }

    const farmers: FarmerOption[] = mockStore.users
      .filter((u) => u.role === 'petani' && u.is_active && u.region_id)
      .filter((u) =>
        auth.user.role === 'penyuluh' ? auth.user.assigned_region_ids.includes(u.region_id!) : true,
      )
      .filter((u) => !regionId || u.region_id === regionId)
      .map((u) => ({
        id: u.id,
        full_name: u.full_name,
        region_id: u.region_id!,
      }));

    return okJson(farmers);
  }),
];
