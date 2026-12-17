import { Clock, MapPin, PlusCircle, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { RegionItem, RegionSummaryResponse } from '../../services/types';
import { formatTimeWib } from '../../utils/formatters';

interface DashboardHeroProps {
  activeRegionName: string;
  lastRefreshedAt: Date | null;
  summary: RegionSummaryResponse | null;
  regions: RegionItem[];
  selectedRegionId: string;
  canQuickInputHarvest: boolean;
  onSelectRegion: (regionId: string) => void;
}

/** Hero terang-tenang Dashboard Wilayah (DESIGN.md v2.0 — tidak sticky di mobile) */
export function DashboardHero({
  activeRegionName,
  lastRefreshedAt,
  summary,
  regions,
  selectedRegionId,
  canQuickInputHarvest,
  onSelectRegion,
}: DashboardHeroProps) {
  return (
    <section
      aria-label="Ringkasan dan pemilih wilayah DIY"
      className="sipanen-card rounded-xl border border-primary-soft border-l-4 border-l-primary bg-gradient-to-r from-primary-soft/55 via-surface to-surface p-4 sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Portal Informasi Pertanian DIY
          </p>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-text sm:text-[28px]">
              Dashboard Wilayah
            </h1>
            {activeRegionName ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-primary-soft bg-primary-soft/70 px-3 py-0.5 text-sm font-semibold text-primary">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{activeRegionName}</span>
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-muted">
            {lastRefreshedAt ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Diperbarui pukul {formatTimeWib(lastRefreshedAt)}</span>
              </span>
            ) : null}
            {summary ? (
              <Link
                to="/peringatan"
                className={
                  summary.alerts.high_risk_count > 0
                    ? 'inline-flex min-h-[44px] items-center font-semibold text-status-risk underline underline-offset-2 sm:min-h-[36px]'
                    : 'inline-flex min-h-[44px] items-center font-medium text-primary underline underline-offset-2 sm:min-h-[36px]'
                }
              >
                Peringatan aktif di wilayah ini: {summary.alerts.active_total}
              </Link>
            ) : null}
          </div>
        </div>

        <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-end lg:w-auto lg:shrink-0">
          <div className="w-full sm:w-64">
            <label
              htmlFor="dashboard-region-select"
              className="block text-xs font-semibold uppercase tracking-wide text-text-muted"
            >
              Pilih Wilayah DIY
            </label>
            <select
              id="dashboard-region-select"
              value={selectedRegionId}
              onChange={(e) => onSelectRegion(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base font-semibold text-text focus:border-primary"
            >
              {regions.map((region) => (
                <option key={region.id} value={region.id}>
                  {region.name}
                </option>
              ))}
            </select>
          </div>

          {canQuickInputHarvest ? (
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <Link
                to="/input-panen"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-sm hover:bg-primary-hover"
              >
                <PlusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Catat Panen</span>
              </Link>
              <Link
                to="/harga"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-primary bg-surface px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-soft"
              >
                <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Cek Harga</span>
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
