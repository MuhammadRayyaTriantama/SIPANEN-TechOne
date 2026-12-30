import { formatInTimeZone } from 'date-fns-tz';
import { WIB_TIMEZONE } from './formatters';

// Pesan error persis sesuai F-03 b, F-03 f & TC-UI-04 (jangan mengubah redaksi)
export const HARVEST_ERRORS = {
  commodity: 'Komoditas wajib dipilih',
  harvestDate: 'Tanggal panen tidak valid',
  areaHa: 'Luas panen harus antara 0,01 dan 100 hektar',
  quantityKg: 'Jumlah hasil panen harus lebih dari 0',
  quantityMax: 'Jumlah hasil panen maksimal 10.000.000 kg',
  farmer: 'Petani wajib dipilih',
  notesMax: 'Catatan maksimal 500 karakter',
  reasonRequired: 'Alasan wajib diisi (minimal 5 karakter)',
  reasonMax: 'Alasan maksimal 500 karakter',
} as const;

/** Memvalidasi alasan wajib koreksi/hapus/tinjauan (minimal 5, maksimal 500 karakter) */
export function validateReason(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length < 5) return HARVEST_ERRORS.reasonRequired;
  if (trimmed.length > 500) return HARVEST_ERRORS.reasonMax;
  return null;
}

export interface HarvestFormValues {
  commodityId: string;
  harvestDate: string;
  areaHa: string;
  quantityKg: string;
  notes: string;
  farmerId?: string;
}

export interface HarvestFormErrors {
  commodityId?: string;
  harvestDate?: string;
  areaHa?: string;
  quantityKg?: string;
  notes?: string;
  farmerId?: string;
}

export interface ParsedHarvestValues {
  commodity_id: string;
  harvest_date: string;
  area_ha: number;
  quantity_kg: number;
  notes: string | null;
  farmer_id?: string;
}

/** Mengubah teks angka lokal (koma atau titik) menjadi number; mengembalikan NaN jika tidak valid */
export function parseDecimalInput(raw: string): number {
  const trimmed = raw.trim();
  if (!/^-?\d+([.,]\d+)?$/.test(trimmed)) return Number.NaN;
  return Number(trimmed.replace(',', '.'));
}

/** Mengembalikan tanggal hari ini dalam zona WIB dengan format YYYY-MM-DD */
export function getTodayWibDateString(now: Date = new Date()): string {
  return formatInTimeZone(now, WIB_TIMEZONE, 'yyyy-MM-dd');
}

/** Mengembalikan tanggal batas paling lama (365 hari lalu) dalam zona WIB dengan format YYYY-MM-DD */
export function getMinHarvestDateWib(now: Date = new Date()): string {
  const past = new Date(now.getTime() - 365 * 86_400_000);
  return formatInTimeZone(past, WIB_TIMEZONE, 'yyyy-MM-dd');
}

function parseYmdToUtcDay(ymd: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return null;
  const utc = Date.UTC(y, m - 1, d);
  const check = new Date(utc);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    return null;
  }
  return utc;
}

/** Memvalidasi seluruh kolom form panen sesuai F-03 b; dipakai ulang oleh T-08 dan T-11 */
export function validateHarvestForm(
  values: HarvestFormValues,
  options: { requireFarmer: boolean; now?: Date },
): { errors: HarvestFormErrors; parsed: ParsedHarvestValues | null } {
  const errors: HarvestFormErrors = {};
  const now = options.now ?? new Date();

  if (options.requireFarmer && !values.farmerId?.trim()) {
    errors.farmerId = HARVEST_ERRORS.farmer;
  }

  if (!values.commodityId.trim()) {
    errors.commodityId = HARVEST_ERRORS.commodity;
  }

  const inputUtcDay = parseYmdToUtcDay(values.harvestDate.trim());
  const todayUtcDay = parseYmdToUtcDay(getTodayWibDateString(now));
  if (inputUtcDay === null || todayUtcDay === null) {
    errors.harvestDate = HARVEST_ERRORS.harvestDate;
  } else {
    const diffDays = (todayUtcDay - inputUtcDay) / 86_400_000;
    if (diffDays < 0 || diffDays > 365) {
      errors.harvestDate = HARVEST_ERRORS.harvestDate;
    }
  }

  const areaNum = parseDecimalInput(values.areaHa);
  if (Number.isNaN(areaNum) || areaNum < 0.01 || areaNum > 100) {
    errors.areaHa = HARVEST_ERRORS.areaHa;
  }

  const qtyNum = parseQuantityInput(values.quantityKg);
  if (Number.isNaN(qtyNum) || qtyNum < 1) {
    errors.quantityKg = HARVEST_ERRORS.quantityKg;
  } else if (qtyNum > 10_000_000) {
    errors.quantityKg = HARVEST_ERRORS.quantityMax;
  }

  const trimmedNotes = values.notes.trim();
  if (trimmedNotes.length > 500) {
    errors.notes = HARVEST_ERRORS.notesMax;
  }

  if (Object.keys(errors).length > 0) {
    return { errors, parsed: null };
  }

  return {
    errors: {},
    parsed: {
      commodity_id: values.commodityId.trim(),
      harvest_date: values.harvestDate.trim(),
      area_ha: Number(areaNum.toFixed(2)),
      quantity_kg: Number(qtyNum.toFixed(2)),
      notes: trimmedNotes ? trimmedNotes : null,
      ...(options.requireFarmer && values.farmerId ? { farmer_id: values.farmerId.trim() } : {}),
    },
  };
}

/** Membaca berat panen; titik pemisah ribuan dihapus dulu, jadi "13.200" dibaca 13200 */
export function parseQuantityInput(raw: string): number {
  const trimmed = raw.trim();
  const isThousands = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(trimmed);
  return parseDecimalInput(isThousands ? trimmed.replace(/\./g, '') : trimmed);
}
