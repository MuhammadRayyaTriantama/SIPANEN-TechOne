import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { HarvestMonthlyItem } from '../../services/types';
import { formatMonthId, formatNumberId } from '../../utils/formatters';
import { DataTimestamp } from '../DataTimestamp';
import { TermHint } from '../TermHint';

interface HarvestMonthlyChartProps {
  regionName: string;
  commodityName: string;
  items: HarvestMonthlyItem[];
  isSimulated: boolean;
}

function formatShortMonth(iso: string): string {
  const full = formatMonthId(iso);
  const [monthName, year] = full.split(' ');
  if (!monthName || !year) return full;
  return `${monthName.slice(0, 3)} ${year.slice(-2)}`;
}

/** Grafik batang hasil panen bulanan (F-07 e) dengan label Data simulasi dan DataTimestamp WIB */
export function HarvestMonthlyChart({
  regionName,
  commodityName,
  items,
}: HarvestMonthlyChartProps) {
  const sorted = [...items].sort((a, b) => a.month.localeCompare(b.month));
  const chartData = sorted.map((row) => ({
    month: row.month,
    label: formatShortMonth(row.month),
    production_kg: row.production_kg,
    area_ha: row.area_ha,
  }));

  const latestDataAt = sorted[sorted.length - 1]?.data_at ?? null;
  const totalKg = chartData.reduce((acc, row) => acc + row.production_kg, 0);
  const avgKg = chartData.length > 0 ? totalKg / chartData.length : 0;
  const peakRow =
    chartData.length > 0
      ? chartData.reduce((best, row) => (row.production_kg > best.production_kg ? row : best))
      : null;
  const latestRow = chartData[chartData.length - 1] ?? null;

  const chartAriaLabel =
    chartData.length > 0 && peakRow && latestRow
      ? `Grafik batang hasil panen bulanan ${commodityName} di ${regionName} selama ${chartData.length} bulan. Total ${formatNumberId(totalKg, 0)} kg, rata-rata ${formatNumberId(avgKg, 0)} kg per bulan, tertinggi ${formatMonthId(peakRow.month)} sebesar ${formatNumberId(peakRow.production_kg, 0)} kg, bulan terakhir ${formatMonthId(latestRow.month)} sebesar ${formatNumberId(latestRow.production_kg, 0)} kg (${formatNumberId(latestRow.area_ha, 2)} ha).`
      : `Grafik batang hasil panen bulanan ${commodityName} di ${regionName}.`;

  return (
    <section
      aria-label={`Grafik hasil panen bulanan ${commodityName}`}
      className="sipanen-card rounded-xl border border-primary-soft bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-text">
            Grafik Hasil Panen Bulanan — {commodityName}
          </h2>
          <p className="mt-0.5 text-sm text-text-muted">
            {regionName} · Data <TermHint termId="agregat" /> produksi (kg) dan{' '}
            <TermHint termId="luas-panen" label="luas panen (ha)" /> per bulan
          </p>
        </div>
      </div>

      {chartData.length === 0 ? (
        <p className="mt-4 rounded-lg bg-bg p-4 text-center text-base text-text-muted">
          Belum ada data untuk wilayah ini
        </p>
      ) : (
        <>
          <div role="img" aria-label={chartAriaLabel} className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height={256} minWidth={0}>
              <BarChart data={chartData} margin={{ top: 12, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid
                  stroke="var(--color-neutral)"
                  strokeOpacity={0.25}
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="label"
                  stroke="var(--color-text-muted)"
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                  minTickGap={16}
                />
                <YAxis
                  stroke="var(--color-text-muted)"
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                  width={60}
                  tickFormatter={(val: number) =>
                    val >= 1_000_000
                      ? `${formatNumberId(val / 1_000_000, 1)} jt`
                      : val >= 1_000
                        ? `${formatNumberId(val / 1_000, 0)} rb`
                        : formatNumberId(val, 0)
                  }
                />
                <Tooltip
                  labelFormatter={(_label, payload) => {
                    const rawMonth = payload?.[0]?.payload?.month as string | undefined;
                    return rawMonth ? formatMonthId(rawMonth) : '';
                  }}
                  formatter={(val, _name, item) => {
                    if (typeof val !== 'number') return ['—', 'Produksi'];
                    const areaHa = (item?.payload as { area_ha?: number } | undefined)?.area_ha;
                    const areaText =
                      typeof areaHa === 'number' ? ` (${formatNumberId(areaHa, 2)} ha)` : '';
                    return [`${formatNumberId(val, 0)} kg${areaText}`, 'Hasil panen'];
                  }}
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-primary-soft)',
                    color: 'var(--color-text)',
                    fontSize: '13px',
                  }}
                />
                <Bar
                  dataKey="production_kg"
                  name="Hasil panen (kg)"
                  fill="var(--color-primary)"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <details className="mt-3 rounded-lg border border-primary-soft bg-bg px-3 py-1 text-sm">
            <summary className="flex min-h-[44px] cursor-pointer items-center font-medium text-primary hover:underline">
              Lihat ringkasan angka panen bulanan (aksesibilitas teks)
            </summary>
            <dl className="grid grid-cols-2 gap-3 pb-2 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-text-muted">Total ({chartData.length} bulan)</dt>
                <dd className="font-semibold tabular-nums text-text">
                  {formatNumberId(totalKg, 0)} kg
                </dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Rata-rata / bulan</dt>
                <dd className="font-semibold tabular-nums text-text">
                  {formatNumberId(avgKg, 0)} kg
                </dd>
              </div>
              {peakRow ? (
                <div>
                  <dt className="text-xs text-text-muted">
                    Tertinggi ({formatMonthId(peakRow.month)})
                  </dt>
                  <dd className="font-semibold tabular-nums text-text">
                    {formatNumberId(peakRow.production_kg, 0)} kg (
                    {formatNumberId(peakRow.area_ha, 2)} ha)
                  </dd>
                </div>
              ) : null}
              {latestRow ? (
                <div>
                  <dt className="text-xs text-text-muted">
                    Terakhir ({formatMonthId(latestRow.month)})
                  </dt>
                  <dd className="font-semibold tabular-nums text-text">
                    {formatNumberId(latestRow.production_kg, 0)} kg (
                    {formatNumberId(latestRow.area_ha, 2)} ha)
                  </dd>
                </div>
              ) : null}
            </dl>
          </details>
        </>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
        <span>Agregat bulanan wilayah (minimal 3 petani untuk catatan individual)</span>
        <DataTimestamp dataAt={latestDataAt} />
      </div>
    </section>
  );
}
