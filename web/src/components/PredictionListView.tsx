import type { HarvestPredictionItem } from '../services/types';
import { formatMonthId, formatNumberId } from '../utils/formatters';
import { DataTimestamp } from './DataTimestamp';
import { StatusBadge } from './StatusBadge';
import { TermHint } from './TermHint';

interface PredictionGroup {
  commodityId: string;
  commodityName: string;
  method: string;
  dataAt: string;
  items: HarvestPredictionItem[];
}

function groupByCommodity(items: HarvestPredictionItem[]): PredictionGroup[] {
  const map = new Map<string, PredictionGroup>();
  for (const item of items) {
    const existing = map.get(item.commodity_id);
    if (existing) {
      existing.items.push(item);
    } else {
      map.set(item.commodity_id, {
        commodityId: item.commodity_id,
        commodityName: item.commodity_name,
        method: item.method,
        dataAt: item.data_at,
        items: [item],
      });
    }
  }
  return Array.from(map.values()).map((group) => ({
    ...group,
    items: [...group.items].sort((a, b) => a.target_month.localeCompare(b.target_month)),
  }));
}

function formatHumanMethod(method: string): string {
  if (method === 'rata_rata_musiman_x_tren_x_kondisi_lahan_v1') {
    return 'Rata-rata musiman × tren × kondisi lahan';
  }
  return method.replace(/_/g, ' ');
}

function PredictionValueCell({
  item,
  showInlineStatus = true,
}: {
  item: HarvestPredictionItem;
  showInlineStatus?: boolean;
}) {
  if (item.review_status === 'ditarik') {
    return (
      <div className="space-y-1">
        {showInlineStatus ? <StatusBadge status="ditarik" /> : null}
        <p className="text-sm text-text-muted">
          {item.display_note ?? 'Hasil ditarik, sedang diperiksa'}
        </p>
      </div>
    );
  }

  if (item.predicted_kg === null) {
    return (
      <div className="space-y-1">
        {showInlineStatus ? <StatusBadge status="perlu_ditinjau" /> : null}
        <p className="text-sm text-text-muted">Hasil sedang diperiksa</p>
      </div>
    );
  }

  const rangeText =
    item.range_low_kg !== null && item.range_high_kg !== null
      ? `${formatNumberId(item.range_low_kg, 0)} – ${formatNumberId(item.range_high_kg, 0)} kg`
      : '—';

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="whitespace-nowrap text-base font-bold tabular-nums text-text">
          {formatNumberId(item.predicted_kg, 0)} kg
        </span>
        {showInlineStatus && item.review_status === 'perlu_ditinjau' ? (
          <StatusBadge status="perlu_ditinjau" />
        ) : null}
      </div>
      <p className="text-sm text-text-muted">
        Rentang: <span className="tabular-nums">{rangeText}</span>
      </p>
      {item.display_note ? <p className="text-xs text-text-muted">{item.display_note}</p> : null}
    </div>
  );
}

interface PredictionListViewProps {
  predictions: HarvestPredictionItem[];
  isSimulated: boolean;
}

/** Tampilan daftar prediksi 3 bulan dikelompokkan per komoditas (tabel desktop & kartu HP) */
export function PredictionListView({ predictions }: PredictionListViewProps) {
  const groups = groupByCommodity(predictions);

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <section
          key={group.commodityId}
          aria-label={`Prediksi ${group.commodityName}`}
          className="sipanen-card overflow-hidden rounded-xl border border-primary-soft bg-surface"
        >
          <div className="border-b border-primary-soft bg-primary-soft/45 px-4 py-4 sm:px-5">
            <h2 className="text-lg font-semibold text-text">{group.commodityName}</h2>
            <p className="mt-0.5 text-sm text-text-muted">
              Metode: {formatHumanMethod(group.method)}
            </p>
            <details className="mt-1 text-xs text-text-muted">
              <summary className="cursor-pointer font-medium text-primary hover:underline">
                Kode teknis model
              </summary>
              <code className="mt-1 inline-block rounded bg-surface px-2 py-0.5 text-xs text-text-muted">
                {group.method}
              </code>
            </details>
          </div>

          <div className="p-4 sm:p-5">
            {/* Tabel layar lebar */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-base">
                <caption className="sr-only">
                  Prediksi 3 bulan komoditas {group.commodityName}
                </caption>
                <thead>
                  <tr className="border-b border-primary-soft bg-primary-soft text-sm font-semibold text-text">
                    <th scope="col" className="px-4 py-2.5">
                      Bulan Target
                    </th>
                    <th scope="col" className="px-4 py-2.5">
                      <TermHint termId="prediksi-panen" label="Prediksi & Rentang (kg)" />
                    </th>
                    <th scope="col" className="px-4 py-2.5">
                      Status Pemeriksaan
                    </th>
                    <th scope="col" className="px-4 py-2.5">
                      Waktu Data
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary-soft">
                  {group.items.map((item) => (
                    <tr key={item.id} className="hover:bg-bg">
                      <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-text">
                        {formatMonthId(item.target_month)}
                      </td>
                      <td className="px-4 py-3">
                        <PredictionValueCell item={item} showInlineStatus={false} />
                      </td>
                      <td className="px-4 py-3">
                        {item.review_status === 'normal' ? (
                          <StatusBadge status="aman" label="Normal" />
                        ) : item.review_status === 'perlu_ditinjau' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <StatusBadge status="perlu_ditinjau" />
                            <TermHint termId="sedang-diperiksa" iconOnly />
                          </div>
                        ) : (
                          <StatusBadge status="ditarik" />
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <DataTimestamp dataAt={item.data_at} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Kartu HP (360px+) */}
            <div className="space-y-3 md:hidden">
              {group.items.map((item) => (
                <article
                  key={item.id}
                  className="rounded-lg border border-primary-soft bg-bg p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-text">
                      {formatMonthId(item.target_month)}
                    </h3>
                    {item.review_status === 'normal' ? (
                      <StatusBadge status="aman" label="Normal" />
                    ) : null}
                  </div>
                  <div className="mt-2">
                    <PredictionValueCell item={item} />
                  </div>
                  <div className="mt-2">
                    <DataTimestamp dataAt={item.data_at} />
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-primary-soft pt-3 text-xs text-text-muted">
              <span>Estimasi sederhana, bukan jaminan hasil panen</span>
              <DataTimestamp dataAt={group.dataAt} />
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
