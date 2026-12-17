import { ArrowRight, Wheat } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { HarvestPredictionItem, RegionHarvestSummary } from '../../services/types';
import { formatDateId, formatNumberId } from '../../utils/formatters';
import { DataTimestamp } from '../DataTimestamp';
import { StatusBadge } from '../StatusBadge';
import { TermHint } from '../TermHint';

interface DashboardHarvestCardProps {
  harvest: RegionHarvestSummary | null;
  predictions: HarvestPredictionItem[];
}

/** Kartu hasil panen bulan terakhir dan prediksi panen per komoditas (DESIGN.md v2.0) */
export function DashboardHarvestCard({ harvest, predictions }: DashboardHarvestCardProps) {
  const hasData = Boolean(harvest && harvest.items.length > 0) || predictions.length > 0;
  const predictionByCommodity = new Map(predictions.map((p) => [p.commodity_id, p]));
  const latestTimestamp = harvest?.data_at ?? predictions[0]?.data_at ?? null;

  return (
    <section
      aria-labelledby="harvest-card-heading"
      className="sipanen-card flex flex-col justify-between overflow-hidden rounded-xl border border-primary-soft bg-surface"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-primary-soft bg-primary-soft/50 px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary-soft bg-surface text-primary">
            <Wheat className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="harvest-card-heading" className="text-lg font-semibold text-text">
              Hasil Panen Terakhir &amp; <TermHint termId="prediksi-panen" label="Prediksi Panen" />
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              Estimasi sederhana, bukan jaminan hasil panen.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {!hasData ? (
          <div className="flex min-h-[220px] flex-1 flex-col items-center justify-center rounded-lg border border-primary-soft bg-bg p-6 text-center">
            <p className="text-base font-semibold text-text">Belum ada data untuk wilayah ini</p>
            <p className="mt-1 text-sm text-text-muted">
              Belum tersedia catatan produksi pertanian untuk wilayah ini.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-primary-soft">
            {(harvest?.items ?? []).map((row) => {
              const pred = predictionByCommodity.get(row.commodity_id);
              return (
                <div
                  key={row.commodity_id}
                  className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div>
                    <p className="text-base font-semibold text-text">{row.commodity_name}</p>
                    <p className="mt-0.5 text-sm text-text-muted">
                      <TermHint termId="luas-panen" label="Luas panen" />:{' '}
                      <span className="whitespace-nowrap font-medium tabular-nums text-text">
                        {formatNumberId(row.area_ha, 2)} ha
                      </span>
                    </p>
                  </div>

                  <div className="space-y-1.5 sm:text-right">
                    <p className="whitespace-nowrap text-base font-bold tabular-nums text-text">
                      {formatNumberId(row.production_kg, 0)} kg
                    </p>
                    {!pred ? (
                      <p className="text-sm text-text-muted">Belum ada prediksi</p>
                    ) : pred.review_status === 'ditarik' ? (
                      <div className="flex flex-col items-start gap-1 sm:items-end">
                        <StatusBadge status="ditarik" />
                        <p className="text-sm text-text-muted">
                          {pred.display_note ?? 'Hasil ditarik, sedang diperiksa'}
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-start gap-1 sm:items-end">
                        <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                          <span className="text-sm text-text-muted">
                            Prediksi:{' '}
                            <strong className="whitespace-nowrap tabular-nums text-text">
                              {pred.predicted_kg !== null
                                ? `${formatNumberId(pred.predicted_kg, 0)} kg`
                                : 'Hasil sedang diperiksa'}
                            </strong>
                          </span>
                          {pred.review_status === 'perlu_ditinjau' ? (
                            <StatusBadge status="perlu_ditinjau" className="text-xs" />
                          ) : null}
                        </div>
                        {pred.display_note ? (
                          <p className="text-xs text-text-muted">{pred.display_note}</p>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {hasData ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary-soft bg-bg/60 px-4 py-3 text-sm sm:px-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-text-muted">
            {harvest ? (
              <span className="text-sm font-medium">
                Periode: {formatDateId(harvest.period_month)}
              </span>
            ) : null}
            <DataTimestamp dataAt={latestTimestamp} />
          </div>
          <Link
            to="/prediksi"
            className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-primary hover:underline sm:min-h-[36px]"
          >
            <span>Lihat detail prediksi 3 bulan</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </section>
  );
}
