import type { RegionItem, RegionStatus } from '../../services/types';
import { cn } from '../../utils/cn';
import { StatusBadge } from '../StatusBadge';

const SEVERITY_ORDER: Record<RegionStatus, number> = {
  risiko_tinggi: 0,
  perhatian: 1,
  aman: 2,
  belum_ada_data: 3,
};

interface DashboardDiyStripProps {
  regions: RegionItem[];
  selectedRegionId: string;
  onSelectRegion: (regionId: string) => void;
}

function shortRegionLabel(name: string): string {
  return name.replace(/^Kabupaten\s+/i, '');
}

/**
 * Pita Status 5 Wilayah DIY (DESIGN.md v2.0 — uji "5 detik pertama" Pemda & akses 1 ketukan mobile).
 * Diurutkan berdasarkan tingkat kegawatan (Risiko Tinggi -> Perhatian -> Aman -> Belum ada data).
 */
export function DashboardDiyStrip({
  regions,
  selectedRegionId,
  onSelectRegion,
}: DashboardDiyStripProps) {
  if (regions.length === 0) return null;

  const orderedRegions = [...regions].sort(
    (a, b) => SEVERITY_ORDER[a.status] - SEVERITY_ORDER[b.status],
  );

  return (
    <section aria-label="Ringkasan status 5 wilayah DIY" className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
          Status 5 Wilayah DIY
        </h2>
        <span className="whitespace-nowrap text-xs font-medium text-text-muted lg:hidden">
          Geser →
        </span>
      </div>

      <div className="relative">
        <div className="sipanen-no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 pr-6 lg:grid lg:grid-cols-5 lg:gap-3 lg:overflow-visible lg:pb-0 lg:pr-0">
          {orderedRegions.map((region) => {
            const isSelected = region.id === selectedRegionId;
            return (
              <button
                key={region.id}
                type="button"
                onClick={() => onSelectRegion(region.id)}
                aria-pressed={isSelected}
                className={cn(
                  'sipanen-card flex min-h-[82px] min-w-[180px] shrink-0 snap-start flex-col justify-between rounded-xl border bg-surface p-3 text-left transition-colors lg:min-w-0',
                  isSelected
                    ? 'border-2 border-primary bg-primary-soft/25'
                    : 'border-primary-soft hover:border-primary/60 hover:bg-bg',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-bold text-text">
                    {shortRegionLabel(region.name)}
                  </span>
                  {isSelected ? (
                    <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-on-primary">
                      Aktif
                    </span>
                  ) : null}
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <StatusBadge status={region.status} className="px-2 py-0.5 text-xs" />
                  <span className="whitespace-nowrap text-xs font-medium text-text-muted">
                    {region.has_data ? 'Terpantau' : 'Cuaca saja'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
        {/* Gradasi lembut tepi kanan pada layar mobile menandakan strip dapat digeser */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-bg via-bg/75 to-transparent lg:hidden"
        />
      </div>
    </section>
  );
}
