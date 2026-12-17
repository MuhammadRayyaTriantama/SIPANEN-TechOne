import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import type { PriceDirection, PriceEstimateItem } from '../services/types';
import { cn } from '../utils/cn';
import { formatNumberId, formatRupiah } from '../utils/formatters';
import { DataTimestamp } from './DataTimestamp';
import { StatusBadge } from './StatusBadge';
import { TermHint } from './TermHint';

function formatHumanPriceMethod(method: string): string {
  if (method === 'regresi_linear_8_minggu_v1') return 'Tren harga 8 minggu terakhir';
  return method.replace(/_/g, ' ');
}

function DirectionBadge({
  direction,
  changePct,
}: {
  direction: PriceDirection;
  changePct: number;
}) {
  const sign = changePct > 0 ? '+' : '';
  const pct = `${sign}${formatNumberId(changePct, 1)}%`;

  if (direction === 'naik') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-status-attention px-2.5 py-0.5 text-xs font-semibold tabular-nums text-on-status-attention">
        <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Naik ({pct})</span>
      </span>
    );
  }
  if (direction === 'turun') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-info px-2.5 py-0.5 text-xs font-semibold tabular-nums text-on-primary">
        <TrendingDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Turun ({pct})</span>
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-status-safe px-2.5 py-0.5 text-xs font-semibold tabular-nums text-on-primary">
      <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Stabil ({pct})</span>
    </span>
  );
}

interface PriceEstimateListViewProps {
  estimates: PriceEstimateItem[];
  selectedCommodityId: string;
  onSelectCommodity: (commodityId: string) => void;
}

/** Daftar estimasi harga per komoditas: tabel layar lebar dan kartu HP (DESIGN.md v2.0, F-05) */
export function PriceEstimateListView({
  estimates,
  selectedCommodityId,
  onSelectCommodity,
}: PriceEstimateListViewProps) {
  return (
    <>
      <div className="sipanen-card hidden overflow-x-auto rounded-xl border border-primary-soft bg-surface md:block">
        <table className="w-full border-collapse text-left text-base">
          <caption className="sr-only">Daftar estimasi harga komoditas 4 minggu ke depan</caption>
          <thead>
            <tr className="border-b border-primary-soft bg-primary-soft text-sm font-semibold text-text">
              <th scope="col" className="px-4 py-3">
                <TermHint termId="komoditas" label="Komoditas" />
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Harga Terakhir
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                <TermHint termId="estimasi-harga" label="Estimasi 4 Minggu" />
              </th>
              <th scope="col" className="px-4 py-3">
                Arah &amp; Perubahan
              </th>
              <th scope="col" className="px-4 py-3">
                Waktu Data
              </th>
              <th scope="col" className="px-4 py-3">
                Grafik
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-soft">
            {estimates.map((item) => {
              const isSelected = item.commodity_id === selectedCommodityId;
              return (
                <tr key={item.id} className={isSelected ? 'bg-primary-soft/40' : 'hover:bg-bg'}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-text">{item.commodity_name}</div>
                    <div className="text-sm text-text-muted">
                      {formatHumanPriceMethod(item.method)}
                    </div>
                    <details className="mt-0.5 text-xs text-text-muted">
                      <summary className="cursor-pointer hover:underline">Kode model</summary>
                      <code>{item.method}</code>
                    </details>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold tabular-nums text-text">
                    {item.review_status === 'ditarik' || item.current_price === null
                      ? '—'
                      : `${formatRupiah(item.current_price)}/kg`}
                  </td>
                  <td className="px-4 py-3 text-right text-sm">
                    {item.review_status === 'ditarik' ? (
                      <div className="flex flex-col items-end space-y-1">
                        <StatusBadge status="ditarik" />
                        <p className="text-sm text-text-muted">
                          {item.display_note ?? 'Hasil ditarik, sedang diperiksa'}
                        </p>
                      </div>
                    ) : item.estimated_price === null ? (
                      <div className="flex flex-col items-end space-y-1">
                        <StatusBadge status="perlu_ditinjau" />
                        <p className="text-sm text-text-muted">Hasil sedang diperiksa</p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <span className="whitespace-nowrap font-bold tabular-nums text-text">
                            {formatRupiah(item.estimated_price)}/kg
                          </span>
                          {item.review_status === 'perlu_ditinjau' ? (
                            <StatusBadge status="perlu_ditinjau" />
                          ) : null}
                        </div>
                        {item.range_low !== null && item.range_high !== null ? (
                          <p className="text-xs tabular-nums text-text-muted">
                            Rentang: {formatRupiah(item.range_low)} –{' '}
                            {formatRupiah(item.range_high)} /kg
                          </p>
                        ) : null}
                        {item.display_note ? (
                          <p className="text-xs text-text-muted">{item.display_note}</p>
                        ) : null}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {item.review_status !== 'ditarik' &&
                    item.direction &&
                    item.change_pct !== null ? (
                      <DirectionBadge direction={item.direction} changePct={item.change_pct} />
                    ) : (
                      <span className="text-sm text-text-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <DataTimestamp dataAt={item.data_at} />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onSelectCommodity(item.commodity_id)}
                      aria-pressed={isSelected}
                      className={cn(
                        'min-h-[40px] whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-semibold',
                        isSelected
                          ? 'bg-primary text-on-primary'
                          : 'border border-primary text-primary hover:bg-primary-soft',
                      )}
                    >
                      {isSelected ? 'Sedang tampil' : 'Lihat grafik'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Kartu responsif HP (360px+) */}
      <div className="space-y-3 md:hidden">
        {estimates.map((item) => {
          const isSelected = item.commodity_id === selectedCommodityId;
          return (
            <article
              key={item.id}
              className="sipanen-card rounded-xl border border-primary-soft bg-surface p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-base font-semibold text-text">{item.commodity_name}</h3>
                {item.review_status === 'ditarik' ? (
                  <StatusBadge status="ditarik" />
                ) : item.review_status === 'perlu_ditinjau' ? (
                  <StatusBadge status="perlu_ditinjau" />
                ) : item.direction && item.change_pct !== null ? (
                  <DirectionBadge direction={item.direction} changePct={item.change_pct} />
                ) : null}
              </div>

              {item.review_status === 'ditarik' ? (
                <p className="mt-2 text-sm text-text-muted">
                  {item.display_note ?? 'Hasil ditarik, sedang diperiksa'}
                </p>
              ) : item.estimated_price === null ? (
                <p className="mt-2 text-sm text-text-muted">Hasil sedang diperiksa</p>
              ) : (
                <div className="mt-2 space-y-1 text-sm">
                  <p className="text-text-muted">
                    Harga terakhir:{' '}
                    <strong className="whitespace-nowrap tabular-nums text-text">
                      {formatRupiah(item.current_price)}/kg
                    </strong>
                  </p>
                  <p className="text-text-muted">
                    Estimasi 4 minggu:{' '}
                    <strong className="whitespace-nowrap tabular-nums text-text">
                      {formatRupiah(item.estimated_price)}/kg
                    </strong>
                  </p>
                  {item.range_low !== null && item.range_high !== null ? (
                    <p className="text-sm tabular-nums text-text-muted">
                      Rentang: {formatRupiah(item.range_low)} – {formatRupiah(item.range_high)} /kg
                    </p>
                  ) : null}
                  {item.display_note ? (
                    <p className="text-xs text-text-muted">{item.display_note}</p>
                  ) : null}
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <DataTimestamp dataAt={item.data_at} />
                <button
                  type="button"
                  onClick={() => onSelectCommodity(item.commodity_id)}
                  aria-pressed={isSelected}
                  className={cn(
                    'min-h-[44px] whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold',
                    isSelected
                      ? 'bg-primary text-on-primary'
                      : 'border border-primary text-primary hover:bg-primary-soft',
                  )}
                >
                  {isSelected ? 'Grafik aktif' : 'Lihat grafik'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
