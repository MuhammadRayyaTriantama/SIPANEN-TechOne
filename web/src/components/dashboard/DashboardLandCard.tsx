import { ArrowRight, Sprout } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { GlossaryTermId } from '../../content/glossary';
import type { PointStatus, RegionLandSummary, SensorVariable } from '../../services/types';
import { cn } from '../../utils/cn';
import { formatNumberId } from '../../utils/formatters';
import { DataTimestamp } from '../DataTimestamp';
import { StatusBadge } from '../StatusBadge';
import { TermHint } from '../TermHint';

interface DashboardLandCardProps {
  land: RegionLandSummary | null;
  regionName: string;
}

const LAND_VARIABLES: Array<{
  key: SensorVariable;
  label: string;
  termId: GlossaryTermId;
  unit: string;
  decimals: number;
}> = [
  {
    key: 'soil_moisture',
    label: 'Kelembapan tanah',
    termId: 'kelembapan-tanah',
    unit: '%',
    decimals: 1,
  },
  { key: 'soil_ph', label: 'pH tanah', termId: 'ph-tanah', unit: '', decimals: 2 },
  { key: 'temperature', label: 'Suhu', termId: 'suhu', unit: ' °C', decimals: 1 },
  {
    key: 'air_humidity',
    label: 'Kelembapan udara',
    termId: 'kelembapan-udara',
    unit: '%',
    decimals: 1,
  },
];

const VARIABLE_BORDER: Record<PointStatus, string> = {
  aman: 'border-l-status-safe',
  perhatian: 'border-l-status-attention',
  risiko_tinggi: 'border-l-status-risk',
  offline: 'border-l-neutral',
};

/** Kartu kondisi lahan rata-rata titik aktif di wilayah terpilih (DESIGN.md v2.0, F-02) */
export function DashboardLandCard({ land, regionName }: DashboardLandCardProps) {
  return (
    <section
      aria-labelledby="land-card-heading"
      className="sipanen-card flex flex-col justify-between overflow-hidden rounded-xl border border-primary-soft bg-surface"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-primary-soft bg-primary-soft/50 px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary-soft bg-surface text-primary">
            <Sprout className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="land-card-heading"
              className="flex flex-wrap items-center gap-1.5 text-lg font-semibold leading-snug text-text"
            >
              <span>Kondisi Lahan</span>
              <span className="text-sm font-normal text-text-muted">·</span>
              <TermHint termId="agregat" label="Agregat" className="text-base font-medium" />
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              Rata-rata titik sensor aktif di {regionName}
            </p>
          </div>
        </div>
        <StatusBadge status={land ? land.status : 'belum_ada_data'} />
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {!land ? (
          <div className="flex min-h-[220px] flex-1 flex-col items-center justify-center rounded-lg border border-primary-soft bg-bg p-6 text-center">
            <p className="text-base font-semibold text-text">Belum ada data untuk wilayah ini</p>
            <p className="mt-1 text-sm text-text-muted">
              Wilayah ini tidak memiliki titik sensor lahan pertanian.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-text-muted">
              Status wilayah mengikuti kondisi titik terburuk di wilayah ini.
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {LAND_VARIABLES.map((item) => {
                const varStatus = land.variable_status[item.key];
                return (
                  <div
                    key={item.key}
                    className={cn(
                      'flex flex-col justify-between rounded-lg border border-primary-soft border-l-4 bg-bg p-3.5 sm:p-4',
                      VARIABLE_BORDER[varStatus],
                    )}
                  >
                    <span className="text-sm font-medium text-text-muted">
                      <TermHint termId={item.termId} label={item.label} />
                    </span>
                    <p className="mt-2 whitespace-nowrap text-xl font-bold tabular-nums tracking-tight text-text sm:text-2xl">
                      {formatNumberId(land.averages[item.key], item.decimals)}
                      {item.unit ? (
                        <span className="text-sm font-medium text-text-muted sm:text-base">
                          {item.unit}
                        </span>
                      ) : null}
                    </p>
                    <div className="mt-3">
                      <StatusBadge status={varStatus} className="px-2 py-0.5 text-xs sm:text-sm" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {land ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary-soft bg-bg/60 px-4 py-3 text-sm sm:px-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-text-muted">
            <span className="text-sm font-medium">
              Titik aktif: {land.active_sensor_count} dari {land.total_sensor_count}
              {land.offline_sensor_count > 0 ? ` (${land.offline_sensor_count} tidak aktif)` : ''}
            </span>
            <DataTimestamp dataAt={land.data_at} />
          </div>
          <Link
            to="/pemantauan"
            className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-primary hover:underline sm:min-h-[36px]"
          >
            <span>Lihat semua titik sensor</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </section>
  );
}
