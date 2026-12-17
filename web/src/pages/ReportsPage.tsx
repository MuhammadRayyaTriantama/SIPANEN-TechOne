import { AlertTriangle, PlusCircle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnalyticsReviewsTab } from '../components/AnalyticsReviewsTab';
import { AppLayout } from '../components/AppLayout';
import { PageHeaderBanner } from '../components/PageHeaderBanner';
import { PaginationControls } from '../components/PaginationControls';
import { ReportListView } from '../components/ReportListView';
import { TermHint } from '../components/TermHint';
import { useAuth } from '../contexts/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { reportService } from '../services/reportService';
import type { RegionItem, ReportListItem, ReportStatus } from '../services/types';
import { cn } from '../utils/cn';
import { REPORT_STATUS_OPTIONS } from '../utils/reportLabels';

const PAGE_SIZE = 20;

// Halaman Laporan data dan tab "Hasil perlu ditinjau" (/laporan?tab=tinjau — F-03, F-04, F-05)
export function ReportsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const isPetani = user?.role === 'petani';
  const isAdmin = user?.role === 'admin';
  const canViewReviewsTab = user?.role === 'penyuluh' || user?.role === 'admin';
  const activeTab =
    canViewReviewsTab && searchParams.get('tab') === 'tinjau' ? 'tinjau' : 'laporan';

  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<ReportStatus | ''>('');
  const [regionFilter, setRegionFilter] = useState('');
  const [page, setPage] = useState(1);

  const [reports, setReports] = useState<ReportListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isSimulated, setIsSimulated] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    void reportService
      .getRegions()
      .then((res) => {
        if (!cancelled) setRegions(res.data);
      })
      .catch(() => {
        // Error ditangani saat memuat laporan
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  const loadReports = useCallback(async () => {
    if (activeTab !== 'laporan') return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await reportService.getReports({
        status: statusFilter,
        regionId: isAdmin ? regionFilter || undefined : undefined,
        page,
        pageSize: PAGE_SIZE,
      });
      setReports(res.data);
      setTotal(res.meta.total ?? res.data.length);
      setIsSimulated(Boolean(res.meta.data_simulasi));
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal memuat daftar laporan. Silakan coba lagi.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, statusFilter, isAdmin, regionFilter, page]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  function selectTab(nextTab: 'laporan' | 'tinjau') {
    if (nextTab === 'tinjau') {
      setSearchParams({ tab: 'tinjau' });
    } else {
      setSearchParams({});
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <AppLayout isSimulated={isSimulated}>
      <div className="space-y-5">
        <PageHeaderBanner
          eyebrow={
            activeTab === 'tinjau' ? 'Kurasi Analitik Wilayah DIY' : 'Pelaporan Data Lapangan'
          }
          title={
            isPetani
              ? 'Laporan Saya'
              : activeTab === 'tinjau'
                ? 'Hasil Perlu Ditinjau'
                : 'Kotak Masuk Laporan Data'
          }
          description={
            activeTab === 'laporan' ? (
              <p>
                {isPetani ? (
                  <>
                    Pantau status <TermHint termId="laporan-data" label="laporan data" /> yang telah
                    Anda kirim.
                  </>
                ) : user?.role === 'penyuluh' ? (
                  'Periksa laporan ketidaksesuaian data dari petani di kabupaten penugasan Anda.'
                ) : (
                  'Daftar laporan ketidaksesuaian data dari seluruh wilayah DIY.'
                )}
              </p>
            ) : (
              <p>
                Verifikasi hasil prediksi panen dan estimasi harga yang ditahan pagar kewajaran.
              </p>
            )
          }
          actions={
            isPetani ? (
              <Link
                to="/laporan/baru"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-4 py-2 text-base font-semibold text-on-primary shadow-sm hover:bg-primary-hover"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>Buat Laporan</span>
              </Link>
            ) : undefined
          }
        />

        {/* Navigasi tab khusus Penyuluh & Admin (Petani tidak melihat tab Hasil perlu ditinjau) */}
        {canViewReviewsTab ? (
          <div
            role="tablist"
            aria-label="Menu laporan dan tinjauan"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'laporan'}
              onClick={() => selectTab('laporan')}
              className={cn(
                'min-h-[44px] rounded-lg px-4 py-2 text-base font-semibold',
                activeTab === 'laporan'
                  ? 'bg-primary text-on-primary'
                  : 'border border-primary-soft bg-surface text-text hover:bg-primary-soft',
              )}
            >
              Laporan Data
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'tinjau'}
              onClick={() => selectTab('tinjau')}
              className={cn(
                'min-h-[44px] rounded-lg px-4 py-2 text-base font-semibold',
                activeTab === 'tinjau'
                  ? 'bg-primary text-on-primary'
                  : 'border border-primary-soft bg-surface text-text hover:bg-primary-soft',
              )}
            >
              Hasil perlu ditinjau
            </button>
          </div>
        ) : null}

        {activeTab === 'tinjau' ? (
          <AnalyticsReviewsTab />
        ) : (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <span className="text-sm font-medium text-text-muted">Total laporan: {total}</span>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="w-full sm:w-52">
                  <label
                    htmlFor="report-status-filter"
                    className="block text-sm font-medium text-text"
                  >
                    Filter Status
                  </label>
                  <select
                    id="report-status-filter"
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value as ReportStatus | '');
                      setPage(1);
                    }}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
                  >
                    <option value="">Semua status</option>
                    {REPORT_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {isAdmin ? (
                  <div className="w-full sm:w-52">
                    <label
                      htmlFor="report-region-filter"
                      className="block text-sm font-medium text-text"
                    >
                      Filter Wilayah
                    </label>
                    <select
                      id="report-region-filter"
                      value={regionFilter}
                      onChange={(e) => {
                        setRegionFilter(e.target.value);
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
                ) : null}
              </div>
            </div>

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
                    void loadReports();
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-surface px-3 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Coba lagi</span>
                </button>
              </div>
            ) : null}

            {isLoading ? (
              <div role="status" aria-label="Memuat daftar laporan" className="space-y-3">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-20 animate-pulse rounded-lg border border-primary-soft bg-surface"
                  />
                ))}
              </div>
            ) : reports.length === 0 ? (
              <section className="rounded-lg border border-primary-soft bg-surface p-6 text-center shadow-sm">
                <p className="text-base font-medium text-text">
                  Belum ada laporan untuk filter ini.
                </p>
              </section>
            ) : (
              <>
                <ReportListView reports={reports} showReporterName={canViewReviewsTab} />
                <PaginationControls
                  page={page}
                  totalPages={totalPages}
                  ariaLabel="Navigasi halaman laporan"
                  onPageChange={setPage}
                />
              </>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
