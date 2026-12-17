import { ArrowRight, BarChart3, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { PriceDirection, PriceEstimateItem } from '../../services/types';
import { formatNumberId, formatRupiah } from '../../utils/formatters';
import { DataTimestamp } from '../DataTimestamp';
import { StatusBadge } from '../StatusBadge';
import { TermHint } from '../TermHint';

interface DashboardPriceCardProps {
  estimates: PriceEstimateItem[];
}

function DirectionPill({ direction, changePct }: { direction: PriceDirection; changePct: number }) {
  const sign = changePct > 0 ? '+' : '';
  const pctText = `${sign}${formatNumberId(changePct, 1)}%`;

  if (direction === 'naik') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-status-attention px-2.5 py-0.5 text-xs font-semibold tabular-nums text-on-status-attention">
        <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Naik ({pctText})</span>
      </span>
    );
  }
  if (direction === 'turun') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-info px-2.5 py-0.5 text-xs font-semibold tabular-nums text-on-primary">
        <TrendingDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Turun ({pctText})</span>
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-status-safe px-2.5 py-0.5 text-xs font-semibold tabular-nums text-on-primary">
      <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Stabil ({pctText})</span>
    </span>
  );
}

/** Kartu estimasi harga 4 minggu ke depan per komoditas — tanpa transaksi (DESIGN.md v2.0) */
export function DashboardPriceCard({ estimates }: DashboardPriceCardProps) {
  const latestTimestamp = estimates[0]?.data_at ?? null;

  return (
    <section
      aria-labelledby="price-card-heading"
      className="sipanen-card flex flex-col justify-between overflow-hidden rounded-xl border border-primary-soft bg-surface"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-primary-soft bg-primary-soft/50 px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary-soft bg-surface text-primary">
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="price-card-heading" className="text-lg font-semibold text-text">
              <TermHint termId="estimasi-harga" label="Estimasi Harga Komoditas" />
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              Estimasi, bukan jaminan harga; tidak ada transaksi.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {estimates.length === 0 ? (
          <div className="flex min-h-[220px] flex-1 flex-col items-center justify-center rounded-lg border border-primary-soft bg-bg p-6 text-center">
            <p className="text-base font-semibold text-text">Belum ada data untuk wilayah ini</p>
            <p className="mt-1 text-sm text-text-muted">
              Belum tersedia data estimasi harga komoditas untuk wilayah ini.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-primary-soft">
            {estimates.map((item) => (
              <article
                key={item.id}
                className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
              >
                <div>
                  <h3 className="text-base font-semibold text-text">{item.commodity_name}</h3>
                  {item.review_status !== 'ditarik' && item.estimated_price !== null ? (
                    <p className="mt-0.5 text-sm text-text-muted">
                      Perkiraan 4 minggu:{' '}
                      <strong className="whitespace-nowrap tabular-nums text-text">
                        {formatRupiah(item.estimated_price)}/kg
                      </strong>
                    </p>
                  ) : null}
                  {item.display_note ? (
                    <p className="mt-1 text-xs text-text-muted">{item.display_note}</p>
                  ) : null}
                </div>

                <div className="flex flex-col items-start gap-1.5 sm:items-end">
                  {item.review_status === 'ditarik' ? (
                    <>
                      <StatusBadge status="ditarik" />
                      {!item.display_note ? (
                        <p className="text-sm text-text-muted">Hasil ditarik, sedang diperiksa</p>
                      ) : null}
                    </>
                  ) : item.estimated_price === null ? (
                    <p className="text-sm text-text-muted">Hasil sedang diperiksa</p>
                  ) : (
                    <>
                      <p className="whitespace-nowrap text-base font-bold tabular-nums text-text">
                        {formatRupiah(item.current_price)}/kg
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                        {item.review_status === 'perlu_ditinjau' ? (
                          <StatusBadge status="perlu_ditinjau" className="text-xs" />
                        ) : null}
                        {item.direction && item.change_pct !== null ? (
                          <DirectionPill direction={item.direction} changePct={item.change_pct} />
                        ) : null}
                      </div>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {estimates.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary-soft bg-bg/60 px-4 py-3 text-sm sm:px-5">
          <DataTimestamp dataAt={latestTimestamp} />
          <Link
            to="/harga"
            className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-primary hover:underline sm:min-h-[36px]"
          >
            <span>Lihat grafik dan detail estimasi harga</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </section>
  );
}
