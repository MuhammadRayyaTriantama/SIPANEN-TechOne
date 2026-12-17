import { CheckCircle2, RefreshCw, Undo2 } from 'lucide-react';
import type { AnalyticsReviewItem } from '../services/types';
import { formatMonthId, formatNumberId, formatRupiah } from '../utils/formatters';
import { DataTimestamp } from './DataTimestamp';
import { StatusBadge } from './StatusBadge';

function formatReviewValue(value: number | null, unit: AnalyticsReviewItem['unit']): string {
  if (value === null) return 'Belum ada';
  if (unit === 'Rp/kg') return `${formatRupiah(value)}/kg`;
  return `${formatNumberId(value, 0)} kg`;
}

interface ReviewListViewProps {
  items: AnalyticsReviewItem[];
  isAdmin: boolean;
  recalculatingId: string | null;
  onRecalculate: (item: AnalyticsReviewItem) => void;
  onWithdraw: (item: AnalyticsReviewItem) => void;
  onApprove: (item: AnalyticsReviewItem) => void;
}

/** Daftar antrean "Hasil perlu ditinjau" (tabel desktop dan kartu HP — Bagian 6, F-04/F-05) */
export function ReviewListView({
  items,
  isAdmin,
  recalculatingId,
  onRecalculate,
  onWithdraw,
  onApprove,
}: ReviewListViewProps) {
  function renderActions(item: AnalyticsReviewItem) {
    const busy = recalculatingId === item.id;
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => onRecalculate(item)}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-primary bg-surface px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary-soft disabled:opacity-60 md:min-h-[38px]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{busy ? 'Menghitung...' : 'Hitung ulang'}</span>
        </button>

        {isAdmin && item.review_status !== 'ditarik' ? (
          <button
            type="button"
            onClick={() => onWithdraw(item)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-status-risk bg-surface px-3 py-1.5 text-sm font-medium text-status-risk hover:bg-status-risk hover:text-on-primary md:min-h-[38px]"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tarik kembali</span>
          </button>
        ) : null}

        {isAdmin && item.review_status !== 'normal' ? (
          <button
            type="button"
            onClick={() => onApprove(item)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-on-primary hover:bg-primary-hover md:min-h-[38px]"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Loloskan</span>
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto rounded-lg border border-primary-soft bg-surface shadow-sm md:block">
        <table className="w-full border-collapse text-left text-base">
          <thead>
            <tr className="border-b border-primary-soft bg-primary-soft text-sm font-semibold text-text">
              <th className="px-4 py-3">Wilayah &amp; Komoditas</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Nilai Dihitung</th>
              <th className="px-4 py-3">Nilai Lolos Terakhir</th>
              <th className="px-4 py-3">Alasan Pemeriksaan</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-soft">
            {items.map((item) => (
              <tr key={`${item.type}-${item.id}`} className="hover:bg-bg">
                <td className="px-4 py-3 align-top text-sm">
                  <div className="font-semibold text-text">{item.region_name}</div>
                  <div className="text-text">{item.commodity_name}</div>
                  <div className="text-xs text-text-muted">
                    {item.type === 'prediction' ? 'Prediksi panen' : 'Estimasi harga'}
                    {item.target_month ? ` · ${formatMonthId(item.target_month)}` : ''}
                  </div>
                  <div className="mt-1">
                    <DataTimestamp dataAt={item.data_at} />
                  </div>
                </td>
                <td className="px-4 py-3 align-top">
                  {item.review_status === 'normal' ? (
                    <StatusBadge status="aman" label="Normal" />
                  ) : (
                    <StatusBadge status={item.review_status} />
                  )}
                </td>
                <td className="px-4 py-3 align-top text-sm font-semibold text-text">
                  {formatReviewValue(item.computed_value, item.unit)}
                </td>
                <td className="px-4 py-3 align-top text-sm text-text">
                  {formatReviewValue(item.last_good_value, item.unit)}
                </td>
                <td className="px-4 py-3 align-top text-sm text-text-muted">
                  {item.review_reason ?? '—'}
                </td>
                <td className="px-4 py-3 align-top">{renderActions(item)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {items.map((item) => (
          <article
            key={`${item.type}-${item.id}`}
            className="rounded-lg border border-primary-soft bg-surface p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-text">
                  {item.commodity_name} — {item.region_name}
                </h3>
                <p className="text-xs text-text-muted">
                  {item.type === 'prediction' ? 'Prediksi panen' : 'Estimasi harga'}
                  {item.target_month ? ` · ${formatMonthId(item.target_month)}` : ''}
                </p>
              </div>
              {item.review_status === 'normal' ? (
                <StatusBadge status="aman" label="Normal" />
              ) : (
                <StatusBadge status={item.review_status} />
              )}
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-md bg-bg p-2">
                <dt className="text-text-muted">Nilai dihitung</dt>
                <dd className="font-semibold text-text">
                  {formatReviewValue(item.computed_value, item.unit)}
                </dd>
              </div>
              <div className="rounded-md bg-bg p-2">
                <dt className="text-text-muted">Nilai lolos terakhir</dt>
                <dd className="font-semibold text-text">
                  {formatReviewValue(item.last_good_value, item.unit)}
                </dd>
              </div>
            </dl>

            <p className="mt-2 text-sm text-text-muted">
              Alasan: {item.review_reason ?? 'Tidak ada catatan'}
            </p>
            <div className="mt-2">
              <DataTimestamp dataAt={item.data_at} />
            </div>
            <div className="mt-3">{renderActions(item)}</div>
          </article>
        ))}
      </div>
    </>
  );
}
