import { AlertTriangle, ArrowRight, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { DashboardDiyStrip } from '../components/dashboard/DashboardDiyStrip';
import { DashboardHarvestCard } from '../components/dashboard/DashboardHarvestCard';
import { DashboardHero } from '../components/dashboard/DashboardHero';
import { DashboardKpiStrip } from '../components/dashboard/DashboardKpiStrip';
import { DashboardLandCard } from '../components/dashboard/DashboardLandCard';
import { DashboardPriceCard } from '../components/dashboard/DashboardPriceCard';
import { DashboardWeatherCard } from '../components/dashboard/DashboardWeatherCard';
import { useAuth } from '../contexts/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { dashboardService } from '../services/dashboardService';
import type { RegionItem, RegionSummaryResponse } from '../services/types';

const POLL_INTERVAL_MS = 30_000;

/** Halaman Dashboard Wilayah bergaya portal informasi publik (DESIGN.md v2.0, Stitch v2.1, F-02) */
export function DashboardPage() {
  const { user } = useAuth();
  const canSeeReviewsBanner = user?.role === 'penyuluh' || user?.role === 'admin';
  const canQuickInputHarvest = user?.role === 'petani' || user?.role === 'penyuluh';

  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState<string>('');
  const [summary, setSummary] = useState<RegionSummaryResponse | null>(null);
  const [isSimulated, setIsSimulated] = useState(true);
  const [pendingReviewCount, setPendingReviewCount] = useState(0);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void dashboardService
      .getRegions()
      .then((res) => {
        if (cancelled) return;
        setRegions(res.data);
        const preferredId =
          user?.region_id && res.data.some((r) => r.id === user.region_id)
            ? user.region_id
            : (res.data.find((r) => r.has_data)?.id ?? res.data[0]?.id ?? '');
        setSelectedRegionId((prev) => prev || preferredId);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof ApiClientError
            ? err.message
            : 'Gagal memuat daftar wilayah. Silakan coba lagi.',
        );
        setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.region_id]);

  const loadDashboardData = useCallback(
    async (silent = false) => {
      if (!selectedRegionId) return;
      if (!silent) setIsLoading(true);
      setErrorMessage(null);

      try {
        const [summaryRes, reviewCount] = await Promise.all([
          dashboardService.getRegionSummary(selectedRegionId),
          canSeeReviewsBanner
            ? dashboardService.getPendingReviewCount().catch(() => 0)
            : Promise.resolve(0),
        ]);

        setSummary(summaryRes.data);
        setIsSimulated(Boolean(summaryRes.meta.data_simulasi));
        setPendingReviewCount(reviewCount);
        setLastRefreshedAt(new Date());
      } catch (err) {
        setErrorMessage(
          err instanceof ApiClientError
            ? err.message
            : 'Gagal memuat ringkasan wilayah. Silakan coba lagi.',
        );
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [selectedRegionId, canSeeReviewsBanner],
  );

  useEffect(() => {
    if (!selectedRegionId) return;
    void loadDashboardData(false);
    const timer = window.setInterval(() => {
      void loadDashboardData(true);
    }, POLL_INTERVAL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [selectedRegionId, loadDashboardData]);

  const activeRegionName =
    summary?.region.name ?? regions.find((r) => r.id === selectedRegionId)?.name ?? '';

  return (
    <AppLayout isSimulated={isSimulated}>
      <div className="space-y-5">
        <DashboardHero
          activeRegionName={activeRegionName}
          lastRefreshedAt={lastRefreshedAt}
          summary={summary}
          regions={regions}
          selectedRegionId={selectedRegionId}
          canQuickInputHarvest={canQuickInputHarvest}
          onSelectRegion={setSelectedRegionId}
        />

        {/* Pita status 5 wilayah DIY untuk ringkasan 5 detik pertama */}
        <DashboardDiyStrip
          regions={regions}
          selectedRegionId={selectedRegionId}
          onSelectRegion={setSelectedRegionId}
        />

        {/* Banner peringatan darurat diprioritaskan DI ATAS KPI agar langsung terlihat */}
        {summary && summary.alerts.high_risk_count > 0 ? (
          <div
            role="alert"
            className="sipanen-card flex flex-col justify-between gap-3 rounded-xl bg-status-risk px-4 py-4 text-on-primary sm:flex-row sm:items-center sm:px-5"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-base font-bold">
                  Peringatan Risiko Tinggi ({summary.alerts.high_risk_count} aktif)
                </p>
                <p className="mt-0.5 text-sm text-on-primary/95">
                  {summary.alerts.active_high_risk[0]?.message ??
                    'Terdapat kondisi berisiko tinggi di wilayah ini.'}
                </p>
              </div>
            </div>
            <Link
              to="/peringatan"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-surface px-4 py-2 text-sm font-semibold text-status-risk shadow-sm hover:bg-primary-soft"
            >
              <span>Lihat Peringatan</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : null}

        {/* Banner terpisah khusus Penyuluh & Admin: "Ada N hasil sedang diperiksa" */}
        {canSeeReviewsBanner && pendingReviewCount > 0 ? (
          <div
            role="status"
            className="sipanen-card flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-soft border-l-4 border-l-info bg-surface px-5 py-3.5 text-text"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-info">
                <Search className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="font-semibold text-text">
                Ada {pendingReviewCount} hasil sedang diperiksa
              </p>
            </div>
            <Link
              to="/laporan?tab=tinjau"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-info bg-surface px-4 py-2 text-sm font-semibold text-info hover:bg-primary-soft sm:w-auto"
            >
              <span>Tinjau Hasil</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : null}

        {/* Strip 4 KPI semantik (2x2 mobile, 4 kolom desktop) */}
        {summary && !isLoading ? <DashboardKpiStrip summary={summary} /> : null}

        {errorMessage ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-status-risk px-5 py-4 text-base text-on-primary"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                void loadDashboardData(false);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-surface px-4 py-2 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : null}

        {isLoading || !summary ? (
          <div
            role="status"
            aria-label="Memuat ringkasan wilayah"
            className="grid grid-cols-1 gap-6 xl:grid-cols-2"
          >
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-64 animate-pulse rounded-xl border border-primary-soft bg-surface"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <DashboardLandCard land={summary.land} regionName={summary.region.name} />
            <DashboardWeatherCard weather={summary.weather} regionName={summary.region.name} />
            <DashboardHarvestCard harvest={summary.harvest} predictions={summary.predictions} />
            <DashboardPriceCard estimates={summary.price_estimates} />
          </div>
        )}
      </div>
    </AppLayout>
  );
}
