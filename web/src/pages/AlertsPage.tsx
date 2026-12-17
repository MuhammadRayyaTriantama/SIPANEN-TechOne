import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertListView } from '../components/AlertListView';
import { AppLayout } from '../components/AppLayout';
import { PageHeaderBanner } from '../components/PageHeaderBanner';
import { PaginationControls } from '../components/PaginationControls';
import { StatusBadge } from '../components/StatusBadge';
import { TermHint } from '../components/TermHint';
import { ApiClientError } from '../services/apiClient';
import { alertsReviewService } from '../services/alertsReviewService';
import type { AlertItem, AlertStatusFilter, RegionItem } from '../services/types';
import { cn } from '../utils/cn';

const PAGE_SIZE = 20;

// Halaman Peringatan Dini — hanya banner dan daftar, tanpa bunyi/notifikasi browser (F-06 d, e)
export function AlertsPage() {
  const [statusTab, setStatusTab] = useState<AlertStatusFilter>('aktif');
  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState('');
  const [page, setPage] = useState(1);

  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isSimulated, setIsSimulated] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void alertsReviewService
      .getRegions()
      .then((res) => {
        if (!cancelled) setRegions(res.data);
      })
      .catch(() => {
        // Error ditangani saat memuat peringatan
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadAlerts = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await alertsReviewService.getAlerts({
        status: statusTab,
        regionId: selectedRegionId || undefined,
        page,
        pageSize: PAGE_SIZE,
      });
      setAlerts(res.data);
      setTotal(res.meta.total ?? res.data.length);
      setIsSimulated(Boolean(res.meta.data_simulasi));
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal memuat daftar peringatan dini. Silakan coba lagi.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [statusTab, selectedRegionId, page]);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  const severityCounts = useMemo(() => {
    let highRisk = 0;
    let attention = 0;
    for (const item of alerts) {
      if (item.severity === 'risiko_tinggi') highRisk += 1;
      else attention += 1;
    }
    return { highRisk, attention };
  }, [alerts]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <AppLayout isSimulated={isSimulated}>
      <div className="space-y-6">
        <PageHeaderBanner
          eyebrow="Sistem Peringatan Dini DIY"
          title="Peringatan Dini"
          description={
            <>
              <p>
                Daftar <TermHint termId="peringatan-dini" label="peringatan dini" /> risiko gagal
                panen dari pengolahan data sensor dan prediksi produksi.
              </p>
              <p className="mt-1.5 text-sm font-medium text-text-muted">
                Total ditampilkan: {total}
              </p>
            </>
          }
          actions={
            <div className="w-full sm:w-64">
              <label htmlFor="alerts-region-filter" className="block text-sm font-medium text-text">
                Filter Wilayah
              </label>
              <select
                id="alerts-region-filter"
                value={selectedRegionId}
                onChange={(e) => {
                  setSelectedRegionId(e.target.value);
                  setPage(1);
                }}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
              >
                <option value="">Semua wilayah</option>
                {regions.map((region) => (
                  <option key={region.id} value={region.id}>
                    {region.name}
                  </option>
                ))}
              </select>
            </div>
          }
        />

        {/* Tab Aktif vs Riwayat (Selesai) */}
        <div role="tablist" aria-label="Status peringatan" className="flex flex-wrap gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={statusTab === 'aktif'}
            onClick={() => {
              setStatusTab('aktif');
              setPage(1);
            }}
            className={cn(
              'min-h-[44px] rounded-lg px-4 py-2 text-base font-semibold',
              statusTab === 'aktif'
                ? 'bg-primary text-on-primary'
                : 'border border-primary-soft bg-surface text-text hover:bg-primary-soft',
            )}
          >
            Peringatan Aktif
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusTab === 'selesai'}
            onClick={() => {
              setStatusTab('selesai');
              setPage(1);
            }}
            className={cn(
              'min-h-[44px] rounded-lg px-4 py-2 text-base font-semibold',
              statusTab === 'selesai'
                ? 'bg-primary text-on-primary'
                : 'border border-primary-soft bg-surface text-text hover:bg-primary-soft',
            )}
          >
            Riwayat (Selesai)
          </button>
        </div>

        {/* Ringkasan tingkat peringatan pada tab aktif */}
        {statusTab === 'aktif' && !isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="sipanen-card flex flex-col justify-between gap-2 rounded-xl border border-primary-soft border-t-4 border-t-status-risk bg-surface p-3.5 sm:flex-row sm:items-center sm:p-4">
              <StatusBadge status="risiko_tinggi" className="w-fit" />
              <span className="text-2xl font-bold tabular-nums text-text">
                {severityCounts.highRisk}
              </span>
            </div>
            <div className="sipanen-card flex flex-col justify-between gap-2 rounded-xl border border-primary-soft border-t-4 border-t-status-attention bg-surface p-3.5 sm:flex-row sm:items-center sm:p-4">
              <StatusBadge status="perhatian" className="w-fit" />
              <span className="text-2xl font-bold tabular-nums text-text">
                {severityCounts.attention}
              </span>
            </div>
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-status-risk px-4 py-3 text-base text-on-primary"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                void loadAlerts();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-surface px-3.5 py-2 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : null}

        {isLoading ? (
          <div role="status" aria-label="Memuat peringatan dini" className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-24 animate-pulse rounded-lg border border-primary-soft bg-surface"
              />
            ))}
          </div>
        ) : alerts.length === 0 ? (
          <section className="rounded-lg border border-primary-soft bg-surface p-6 text-center shadow-sm">
            <p className="text-base font-medium text-text">
              {statusTab === 'aktif'
                ? 'Tidak ada peringatan aktif untuk wilayah ini.'
                : 'Belum ada riwayat peringatan yang selesai untuk wilayah ini.'}
            </p>
          </section>
        ) : (
          <>
            <AlertListView alerts={alerts} />
            <PaginationControls
              page={page}
              totalPages={totalPages}
              ariaLabel="Navigasi halaman peringatan"
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </AppLayout>
  );
}
