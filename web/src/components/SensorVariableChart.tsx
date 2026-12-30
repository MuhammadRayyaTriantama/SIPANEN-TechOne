import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { GlossaryTermId } from '../content/glossary';
import type {
  ReadingsInterval,
  SensorReadingPoint,
  SensorVariable,
  ThresholdItem,
} from '../services/types';
import { formatChartAxisWib, formatNumberId, formatTimestampWib } from '../utils/formatters';
import { DataTimestamp } from './DataTimestamp';
import { TermHint } from './TermHint';

interface SensorVariableChartProps {
  variable: SensorVariable;
  title: string;
  termId: GlossaryTermId;
  points: SensorReadingPoint[];
  interval: ReadingsInterval;
  threshold: ThresholdItem | undefined;
  dataAt: string | null;
  isSimulated: boolean;
}

function computeNiceAxis(
  variable: SensorVariable,
  values: number[],
): { domain: [number, number]; ticks: number[] } {
  if (variable === 'soil_moisture' || variable === 'air_humidity') {
    return { domain: [0, 100], ticks: [0, 20, 40, 60, 80, 100] };
  }
  if (variable === 'soil_ph') {
    const minV = values.length > 0 ? Math.min(...values) : 4;
    const maxV = values.length > 0 ? Math.max(...values) : 9;
    const low = Math.max(0, Math.floor(minV - 0.5));
    const high = Math.min(14, Math.ceil(maxV + 0.5));
    const ticks: number[] = [];
    for (let t = low; t <= high; t += 1) ticks.push(t);
    return { domain: [low, high], ticks };
  }
  const minV = values.length > 0 ? Math.min(...values) : 15;
  const maxV = values.length > 0 ? Math.max(...values) : 40;
  const low = Math.floor((minV - 2) / 5) * 5;
  const high = Math.ceil((maxV + 2) / 5) * 5;
  const ticks: number[] = [];
  for (let t = low; t <= high; t += 5) ticks.push(t);
  return { domain: [low, high], ticks };
}

/**
 * Grafik garis satu variabel sensor dengan domain fisis terkalibrasi (mis. 0-100%),
 * zona aman ReferenceArea + legenda ambang di luar kurva, dan tabel aksesibel.
 */
export function SensorVariableChart({
  variable,
  title,
  termId,
  points,
  interval,
  threshold,
  dataAt,
}: SensorVariableChartProps) {
  const unit = threshold?.unit ?? '';
  const unitSuffix = unit === '%' ? '%' : unit ? ` ${unit}` : '';
  const decimals = variable === 'soil_ph' ? 2 : 1;

  const chartData = points.map((pt) => ({
    t: pt.t,
    label: formatChartAxisWib(pt.t, interval),
    value: pt[variable],
  }));

  const numericValues = chartData
    .map((item) => item.value)
    .filter((val): val is number => val !== null);
  const thresholdBounds = threshold
    ? [threshold.aman_min, threshold.aman_max, threshold.perhatian_min, threshold.perhatian_max]
    : [];
  const { domain, ticks } = computeNiceAxis(variable, [...numericValues, ...thresholdBounds]);

  const minRead = numericValues.length > 0 ? Math.min(...numericValues) : null;
  const maxRead = numericValues.length > 0 ? Math.max(...numericValues) : null;
  const latestRead = numericValues.length > 0 ? numericValues[numericValues.length - 1] : null;
  const summaryAria = `Grafik ${title}. ${
    latestRead !== null && minRead !== null && maxRead !== null
      ? `Nilai terakhir ${formatNumberId(latestRead, decimals)}${unitSuffix}, terendah ${formatNumberId(minRead, decimals)}${unitSuffix}, tertinggi ${formatNumberId(maxRead, decimals)}${unitSuffix}.`
      : 'Belum ada pembacaan numerik.'
  }`;

  return (
    <article className="sipanen-card rounded-xl border border-primary-soft bg-surface p-4 sm:p-5">
      <div className="space-y-1.5">
        <h3 className="text-base font-semibold text-text">
          <TermHint termId={termId} label={title} />
          {unit ? <span className="ml-1 font-normal text-text-muted">({unit})</span> : null}
        </h3>

        {threshold ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <TermHint termId="ambang" label="Ambang" />
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                aria-hidden="true"
                className="inline-block h-0.5 w-4 border-t-2 border-dashed border-status-safe"
              />
              <span>
                Aman: {formatNumberId(threshold.aman_min)} – {formatNumberId(threshold.aman_max)}{' '}
                {unit}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                aria-hidden="true"
                className="inline-block h-0.5 w-4 border-t-2 border-dashed border-status-risk"
              />
              <span>
                Perhatian: {formatNumberId(threshold.perhatian_min)} –{' '}
                {formatNumberId(threshold.perhatian_max)} {unit}
              </span>
            </span>
          </div>
        ) : null}
      </div>

      <div role="img" aria-label={summaryAria} className="mt-3 h-60 w-full">
        <ResponsiveContainer width="100%" height={240} minWidth={0}>
          <LineChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
            <CartesianGrid
              stroke="var(--color-neutral)"
              strokeOpacity={0.25}
              strokeDasharray="3 3"
            />
            <XAxis
              dataKey="label"
              stroke="var(--color-text-muted)"
              tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
              minTickGap={24}
            />
            <YAxis
              domain={domain}
              ticks={ticks}
              stroke="var(--color-text-muted)"
              tick={{ fill: 'var(--color-text-muted)', fontSize: 12 }}
              width={44}
            />
            <Tooltip
              labelFormatter={(_label, payload) => {
                const rawIso = payload?.[0]?.payload?.t as string | undefined;
                return rawIso ? formatTimestampWib(rawIso) : '';
              }}
              formatter={(val) => {
                if (typeof val !== 'number') return ['Tidak ada data', title];
                return [`${formatNumberId(val, decimals)}${unitSuffix}`, title];
              }}
              contentStyle={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-primary-soft)',
                color: 'var(--color-text)',
                fontSize: '13px',
                borderRadius: '8px',
              }}
            />

            {threshold ? (
              <>
                <ReferenceArea
                  y1={threshold.aman_min}
                  y2={threshold.aman_max}
                  fill="var(--color-status-safe)"
                  fillOpacity={0.07}
                  ifOverflow="extendDomain"
                />
                <ReferenceLine
                  y={threshold.aman_min}
                  stroke="var(--color-status-safe)"
                  strokeDasharray="6 4"
                />
                <ReferenceLine
                  y={threshold.aman_max}
                  stroke="var(--color-status-safe)"
                  strokeDasharray="6 4"
                />
                <ReferenceLine
                  y={threshold.perhatian_min}
                  stroke="var(--color-status-risk)"
                  strokeDasharray="4 4"
                />
                <ReferenceLine
                  y={threshold.perhatian_max}
                  stroke="var(--color-status-risk)"
                  strokeDasharray="4 4"
                />
              </>
            ) : null}

            <Line
              type="monotone"
              dataKey="value"
              stroke="var(--color-primary)"
              strokeWidth={2.25}
              dot={numericValues.length <= 12 ? { r: 3 } : false}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {latestRead !== null && minRead !== null && maxRead !== null ? (
        <details className="mt-2 rounded-lg border border-primary-soft bg-bg px-3 py-1 text-sm">
          <summary className="flex min-h-[44px] cursor-pointer items-center font-medium text-primary hover:underline">
            Ringkasan angka {title.toLowerCase()}
          </summary>
          <p className="pb-2 text-sm font-medium tabular-nums text-text">
            {`Terakhir: ${formatNumberId(latestRead, decimals)}${unitSuffix} · Terendah: ${formatNumberId(minRead, decimals)}${unitSuffix} · Tertinggi: ${formatNumberId(maxRead, decimals)}${unitSuffix}`}
          </p>
        </details>
      ) : null}

      <div className="mt-2.5 flex items-center justify-between">
        <DataTimestamp dataAt={dataAt} />
      </div>
    </article>
  );
}
