import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PriceEstimateItem, PriceSeriesPoint } from '../services/types';
import { formatDateId, formatNumberId, formatRupiah } from '../utils/formatters';
import { DataTimestamp } from './DataTimestamp';
import { StatusBadge } from './StatusBadge';

interface PriceChartDatum {
  dateIso: string;
  label: string;
  actualPrice: number | null;
  estimatedPrice: number | null;
}

function addDaysIso(ymd: string, days: number): string {
  const ms = Date.parse(`${ymd}T00:00:00Z`);
  if (Number.isNaN(ms)) return ymd;
  return new Date(ms + days * 86_400_000).toISOString().slice(0, 10);
}

function formatCompactPriceAxis(val: number): string {
  if (val >= 1000) {
    const rb = val / 1000;
    const decimals = Number.isInteger(rb) ? 0 : 1;
    return `${formatNumberId(rb, decimals)}rb`;
  }
  return formatNumberId(val, 0);
}

interface PriceSeriesChartProps {
  commodityName: string;
  regionName: string;
  series: PriceSeriesPoint[];
  estimate: PriceEstimateItem | null;
  isSimulated: boolean;
}

/**
 * Grafik harga 52 minggu terakhir (garis solid) dan estimasi 4 minggu ke depan (garis putus-putus).
 * Skala sumbu Y adaptif (bukan Rp 0), jarak +4 minggu proporsional 4 slot mingguan, dan aksesibel tabel.
 */
export function PriceSeriesChart({
  commodityName,
  regionName,
  series,
  estimate,
}: PriceSeriesChartProps) {
  const showEstimateLine = Boolean(
    estimate && estimate.review_status !== 'ditarik' && estimate.estimated_price !== null,
  );

  const chartData: PriceChartDatum[] = series.map((pt, idx) => {
    const isLast = idx === series.length - 1;
    return {
      dateIso: pt.week_start,
      label: formatDateId(pt.week_start).replace(/\s20\d{2}$/, ''),
      actualPrice: pt.price_per_kg,
      estimatedPrice: isLast && showEstimateLine ? pt.price_per_kg : null,
    };
  });

  const lastPoint = series[series.length - 1];
  if (showEstimateLine && lastPoint && estimate && estimate.estimated_price !== null) {
    const horizonWeeks = Math.max(1, estimate.horizon_weeks || 4);
    // Sisipkan slot mingguan antara agar jarak +4 minggu proporsional (bebas distorsi 4:1)
    for (let w = 1; w < horizonWeeks; w += 1) {
      const midIso = addDaysIso(lastPoint.week_start, w * 7);
      chartData.push({
        dateIso: midIso,
        label: `+${w} mgg`,
        actualPrice: null,
        estimatedPrice: null,
      });
    }
    const targetDate = addDaysIso(lastPoint.week_start, horizonWeeks * 7);
    chartData.push({
      dateIso: targetDate,
      label: `Est. +${horizonWeeks} mgg`,
      actualPrice: null,
      estimatedPrice: estimate.estimated_price,
    });
  }

  const allValues = chartData
    .flatMap((d) => [d.actualPrice, d.estimatedPrice])
    .filter((v): v is number => v !== null);
  const rawMin = allValues.length > 0 ? Math.min(...allValues) : 0;
  const rawMax = allValues.length > 0 ? Math.max(...allValues) : 10000;
  const step = rawMax >= 20000 ? 1000 : rawMax >= 8000 ? 500 : 200;
  const pad = Math.max((rawMax - rawMin) * 0.15, step);
  const yMin = Math.max(0, Math.floor((rawMin - pad) / step) * step);
  const yMax = Math.ceil((rawMax + pad) / step) * step;

  const latestDataAt = estimate?.data_at ?? lastPoint?.data_at ?? null;
  const summaryAria = `Grafik harga 52 minggu ${commodityName} di ${regionName}. Rentang historis ${formatRupiah(rawMin)} hingga ${formatRupiah(rawMax)} per kg.${
    showEstimateLine && estimate?.estimated_price !== null && estimate
      ? ` Estimasi ${estimate.horizon_weeks} minggu ke depan ${formatRupiah(estimate.estimated_price)} per kg.`
      : ''
  }`;

  return (
    <section
      aria-label={`Grafik harga 52 minggu ${commodityName}`}
      className="sipanen-card rounded-xl border border-primary-soft bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-text">
            Grafik Harga 52 Minggu — {commodityName}
          </h2>
          <p className="mt-0.5 text-sm text-text-muted">
            {regionName} · Garis utuh: harga historis mingguan, garis putus-putus: estimasi 4 minggu
            ke depan
          </p>
        </div>
        {estimate && estimate.review_status !== 'normal' ? (
          <StatusBadge status={estimate.review_status} />
        ) : null}
      </div>

      {estimate?.review_status === 'ditarik' ? (
        <p className="mt-3 rounded-lg bg-bg px-3.5 py-2.5 text-sm text-text-muted">
          {estimate.display_note ?? 'Hasil ditarik, sedang diperiksa'} — grafik hanya menampilkan
          riwayat harga 52 minggu tanpa garis estimasi.
        </p>
      ) : null}

      {chartData.length === 0 ? (
        <p className="mt-4 rounded-lg bg-bg p-4 text-center text-base text-text-muted">
          Deret harga mingguan belum tersedia untuk komoditas ini.
        </p>
      ) : (
        <>
          <div role="img" aria-label={summaryAria} className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height={256} minWidth={0}>
              <LineChart data={chartData} margin={{ top: 12, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid
                  stroke="var(--color-neutral)"
                  strokeOpacity={0.25}
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="label"
                  stroke="var(--color-text-muted)"
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                  minTickGap={32}
                />
                <YAxis
                  domain={[yMin, yMax]}
                  stroke="var(--color-text-muted)"
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
                  width={56}
                  tickFormatter={(val: number) => formatCompactPriceAxis(val)}
                />
                <Tooltip
                  labelFormatter={(_label, payload) => {
                    const iso = payload?.[0]?.payload?.dateIso as string | undefined;
                    return iso ? formatDateId(iso) : '';
                  }}
                  formatter={(val, name) => {
                    if (typeof val !== 'number') return ['—', String(name)];
                    return [`${formatRupiah(val)}/kg`, String(name)];
                  }}
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-primary-soft)',
                    color: 'var(--color-text)',
                    fontSize: '13px',
                    borderRadius: '8px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '13px' }} />
                <Line
                  type="monotone"
                  dataKey="actualPrice"
                  name="Harga historis (Rp/kg)"
                  stroke="var(--color-primary)"
                  strokeWidth={2.25}
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
                {showEstimateLine ? (
                  <Line
                    type="linear"
                    dataKey="estimatedPrice"
                    name="Estimasi 4 minggu (Rp/kg)"
                    stroke="var(--color-info)"
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                    dot={{ r: 4 }}
                    connectNulls
                    isAnimationActive={false}
                  />
                ) : null}
              </LineChart>
            </ResponsiveContainer>
          </div>

          <p className="mt-2 text-xs text-text-muted">
            Skala sumbu Y disesuaikan rentang harga ({formatRupiah(yMin)}–{formatRupiah(yMax)}/kg,
            tidak dimulai dari Rp 0) agar pergerakan harga terlihat jelas.
          </p>

          <details className="mt-2 rounded-lg border border-primary-soft bg-bg px-3 py-1 text-sm">
            <summary className="flex min-h-[44px] cursor-pointer items-center font-medium text-primary hover:underline">
              Lihat ringkasan angka grafik (aksesibilitas teks)
            </summary>
            <dl className="grid grid-cols-2 gap-3 pb-2 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-text-muted">Terendah 52 minggu</dt>
                <dd className="font-semibold tabular-nums text-text">{formatRupiah(rawMin)}/kg</dd>
              </div>
              <div>
                <dt className="text-xs text-text-muted">Tertinggi 52 minggu</dt>
                <dd className="font-semibold tabular-nums text-text">{formatRupiah(rawMax)}/kg</dd>
              </div>
              {lastPoint ? (
                <div>
                  <dt className="text-xs text-text-muted">
                    Terbaru ({formatDateId(lastPoint.week_start)})
                  </dt>
                  <dd className="font-semibold tabular-nums text-text">
                    {formatRupiah(lastPoint.price_per_kg)}/kg
                  </dd>
                </div>
              ) : null}
              {showEstimateLine && estimate?.estimated_price !== null && estimate ? (
                <div>
                  <dt className="text-xs text-text-muted">
                    Estimasi +{estimate.horizon_weeks} minggu
                  </dt>
                  <dd className="font-semibold tabular-nums text-text">
                    {formatRupiah(estimate.estimated_price)}/kg
                  </dd>
                </div>
              ) : null}
            </dl>
          </details>
        </>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
        <span>Estimasi, bukan jaminan harga; tidak ada transaksi</span>
        <DataTimestamp dataAt={latestDataAt} />
      </div>
    </section>
  );
}
