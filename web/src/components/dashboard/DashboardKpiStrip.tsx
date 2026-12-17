import { BellRing, CloudSun, Sprout, Wheat } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { RegionStatus, RegionSummaryResponse, WeatherCondition } from '../../services/types';
import { cn } from '../../utils/cn';
import { formatNumberId } from '../../utils/formatters';
import { StatusBadge } from '../StatusBadge';

const WEATHER_SHORT: Record<WeatherCondition, string> = {
  cerah: 'Cerah',
  berawan: 'Berawan',
  hujan_ringan: 'Hujan ringan',
  hujan_lebat: 'Hujan lebat',
};

const LAND_TOP_BORDER: Record<RegionStatus, string> = {
  aman: 'border-t-status-safe',
  perhatian: 'border-t-status-attention',
  risiko_tinggi: 'border-t-status-risk',
  belum_ada_data: 'border-t-neutral',
};

interface DashboardKpiStripProps {
  summary: RegionSummaryResponse;
}

/**
 * Strip 4 metrik KPI semantik bergaya portal data publik (DESIGN.md v2.0).
 * Responsif 2x2 di layar 360px untuk memangkas beban gulir dan menjaga semantik warna konsisten.
 */
export function DashboardKpiStrip({ summary }: DashboardKpiStripProps) {
  const { land, weather, harvest, alerts } = summary;
  const landStatus: RegionStatus = land ? land.status : 'belum_ada_data';
  const alertBorder =
    alerts.high_risk_count > 0
      ? 'border-t-status-risk'
      : alerts.attention_count > 0
        ? 'border-t-status-attention'
        : 'border-t-status-safe';

  const commodityItems = harvest?.items ?? [];
  const commodityPreview =
    commodityItems.length > 0
      ? commodityItems
          .slice(0, 3)
          .map((item) => item.commodity_name.replace(/\s*\([^)]*\)/, ''))
          .join(', ') + (commodityItems.length > 3 ? ` +${commodityItems.length - 3}` : '')
      : 'Tanpa data pertanian';

  return (
    <section
      aria-label="Ringkasan indikator wilayah"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
    >
      {/* 1. Status Lahan */}
      <div
        className={cn(
          'sipanen-card flex flex-col justify-between rounded-xl border border-primary-soft border-t-4 bg-surface p-3.5 sm:p-5',
          LAND_TOP_BORDER[landStatus],
        )}
      >
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Sprout className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">
            Status Lahan
          </span>
        </div>
        <div className="mt-3">
          <StatusBadge status={landStatus} />
        </div>
        <p className="mt-3 text-sm font-medium text-text-muted">
          {land
            ? `${land.active_sensor_count} aktif · ${land.offline_sensor_count} tidak aktif`
            : 'Tidak ada titik sensor'}
        </p>
      </div>

      {/* 2. Kondisi Cuaca */}
      <div className="sipanen-card flex flex-col justify-between rounded-xl border border-primary-soft border-t-4 border-t-info bg-surface p-3.5 sm:p-5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <CloudSun className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">
            Cuaca Saat Ini
          </span>
        </div>
        <p className="mt-3 text-xl font-bold tracking-tight text-text sm:text-2xl">
          {WEATHER_SHORT[weather.current.condition]}
        </p>
        <p className="mt-3 text-sm font-medium text-text-muted">
          Kelembapan {formatNumberId(weather.current.air_humidity, 0)}% · Hujan{' '}
          {formatNumberId(weather.current.rainfall_mm, 1)} mm/jam
        </p>
      </div>

      {/* 3. Peringatan Aktif */}
      <div
        className={cn(
          'sipanen-card flex flex-col justify-between rounded-xl border border-primary-soft border-t-4 bg-surface p-3.5 sm:p-5',
          alertBorder,
        )}
      >
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <BellRing className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">
            Peringatan Aktif
          </span>
        </div>
        <p className="mt-3 text-2xl font-bold tabular-nums tracking-tight text-text sm:text-3xl">
          {alerts.active_total}
        </p>
        <div className="mt-3">
          {alerts.active_total > 0 ? (
            <Link
              to="/peringatan"
              className="inline-flex min-h-[44px] flex-wrap items-center gap-x-1.5 text-sm font-semibold hover:underline sm:min-h-0"
            >
              <span className={alerts.high_risk_count > 0 ? 'text-status-risk' : 'text-text-muted'}>
                {alerts.high_risk_count} Risiko Tinggi
              </span>
              <span className="text-text-muted">·</span>
              <span
                className={
                  alerts.attention_count > 0
                    ? 'inline-flex items-center gap-1 font-semibold text-text'
                    : 'text-text-muted'
                }
              >
                {alerts.attention_count > 0 ? (
                  <span
                    aria-hidden="true"
                    className="inline-block h-2 w-2 rounded-full bg-status-attention"
                  />
                ) : null}
                <span>{alerts.attention_count} Perhatian</span>
              </span>
            </Link>
          ) : (
            <p className="text-sm font-medium text-text-muted">Tidak ada peringatan aktif</p>
          )}
        </div>
      </div>

      {/* 4. Komoditas Terpantau */}
      <div className="sipanen-card flex flex-col justify-between rounded-xl border border-primary-soft border-t-4 border-t-primary bg-surface p-3.5 sm:p-5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Wheat className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-xs font-semibold uppercase tracking-wide text-text-muted">
            Komoditas Terpantau
          </span>
        </div>
        <p className="mt-3 text-2xl font-bold tabular-nums tracking-tight text-text sm:text-3xl">
          {commodityItems.length}
        </p>
        <p className="mt-3 truncate text-sm font-medium text-text-muted" title={commodityPreview}>
          {commodityPreview}
        </p>
      </div>
    </section>
  );
}
