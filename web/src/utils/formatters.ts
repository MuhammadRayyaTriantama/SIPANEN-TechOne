import { id as idLocale } from 'date-fns/locale';
import { formatInTimeZone } from 'date-fns-tz';

export const WIB_TIMEZONE = 'Asia/Jakarta';

function parseDateSafe(input: string | Date): Date | null {
  const date = input instanceof Date ? input : new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Format "16 Desember 2026, 13:00 WIB" sesuai Bagian 4 dan 9 */
export function formatTimestampWib(iso: string | Date): string {
  const date = parseDateSafe(iso);
  if (!date) return '—';
  return `${formatInTimeZone(date, WIB_TIMEZONE, 'd MMMM yyyy, HH:mm', { locale: idLocale })} WIB`;
}

/** Format tanggal lokal "31 Desember 2026" sesuai Bagian 9 */
export function formatDateId(iso: string | Date): string {
  const date = parseDateSafe(iso);
  if (!date) return '—';
  return formatInTimeZone(date, WIB_TIMEZONE, 'd MMMM yyyy', { locale: idLocale });
}

/** Format bulan kalender lokal "Januari 2027" untuk target prediksi dan agregat bulanan */
export function formatMonthId(iso: string | Date): string {
  const date = parseDateSafe(iso);
  if (!date) return '—';
  return formatInTimeZone(date, WIB_TIMEZONE, 'MMMM yyyy', { locale: idLocale });
}

/** Format jam "13:00 WIB" untuk keterangan pembaruan otomatis */
export function formatTimeWib(iso: string | Date): string {
  const date = parseDateSafe(iso);
  if (!date) return '—';
  return `${formatInTimeZone(date, WIB_TIMEZONE, 'HH:mm', { locale: idLocale })} WIB`;
}

/** Format label sumbu waktu grafik sesuai interval */
export function formatChartAxisWib(iso: string, interval: 'raw' | '1h' | '1d'): string {
  const date = parseDateSafe(iso);
  if (!date) return iso;
  if (interval === 'raw') {
    return formatInTimeZone(date, WIB_TIMEZONE, 'HH:mm', { locale: idLocale });
  }
  if (interval === '1h') {
    return formatInTimeZone(date, WIB_TIMEZONE, 'd MMM HH:mm', { locale: idLocale });
  }
  return formatInTimeZone(date, WIB_TIMEZONE, 'd MMM', { locale: idLocale });
}

/** Format angka lokal Indonesia (koma desimal, titik ribuan) */
export function formatNumberId(value: number | null | undefined, maxFractionDigits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

/** Format Rupiah "Rp 1.500.000" sesuai Bagian 9 */
export function formatRupiah(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Math.round(value))}`;
}
