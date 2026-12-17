import type { GlossaryTermId } from '../content/glossary';
import type { PointStatus, SensorItem, SensorVariable, ThresholdItem } from '../services/types';
import { cn } from '../utils/cn';
import { formatNumberId } from '../utils/formatters';
import { DataTimestamp } from './DataTimestamp';
import { StatusBadge } from './StatusBadge';
import { TermHint } from './TermHint';

const STATUS_TOP_BORDER: Record<PointStatus | 'belum_ada_data', string> = {
  aman: 'border-t-status-safe',
  perhatian: 'border-t-status-attention',
  risiko_tinggi: 'border-t-status-risk',
  offline: 'border-t-neutral',
  belum_ada_data: 'border-t-neutral',
};

interface SensorVariableMeta {
  key: SensorVariable;
  label: string;
  termId: GlossaryTermId;
  decimals: number;
}

interface SensorVariableSummaryGridProps {
  sensor: SensorItem;
  variablesMeta: SensorVariableMeta[];
  thresholdByVar: Map<SensorVariable, ThresholdItem>;
}

/** Grid 4 kartu nilai terbaru titik sensor (2x2 mobile, 4 kolom desktop, tepi atas semantik) */
export function SensorVariableSummaryGrid({
  sensor,
  variablesMeta,
  thresholdByVar,
}: SensorVariableSummaryGridProps) {
  return (
    <section
      aria-label="Nilai terbaru empat variabel"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
    >
      {variablesMeta.map((item) => {
        const threshold = thresholdByVar.get(item.key);
        const val = sensor.latest ? sensor.latest[item.key] : null;
        const varStatus = sensor.is_offline
          ? 'offline'
          : (sensor.latest?.variable_status[item.key] ?? 'belum_ada_data');
        const unitSuffix =
          threshold?.unit === '%' ? '%' : threshold?.unit ? ` ${threshold.unit}` : '';

        return (
          <article
            key={item.key}
            className={cn(
              'sipanen-card flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-primary-soft border-t-4 bg-surface p-3.5 sm:p-4',
              STATUS_TOP_BORDER[varStatus],
            )}
          >
            <h2 className="min-w-0 text-sm font-semibold text-text">
              <TermHint termId={item.termId} label={item.label} />
            </h2>
            <p className="mt-2 whitespace-nowrap text-xl font-bold tabular-nums text-text sm:text-2xl">
              {val !== null ? formatNumberId(val, item.decimals) : '—'}
              {unitSuffix ? (
                <span className="text-sm font-normal text-text-muted sm:text-base">
                  {unitSuffix}
                </span>
              ) : null}
            </p>
            <div className="mt-3 space-y-1.5">
              <StatusBadge status={varStatus} className="px-2 py-0.5 text-xs sm:text-sm" />
              <div>
                <DataTimestamp dataAt={sensor.measured_at} allowWrap className="text-xs" />
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}
