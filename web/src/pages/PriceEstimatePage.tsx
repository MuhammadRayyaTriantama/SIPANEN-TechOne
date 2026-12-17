import { AlertTriangle, Info, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { PageHeaderBanner } from '../components/PageHeaderBanner';
import { PriceEstimateListView } from '../components/PriceEstimateListView';
import { PriceSeriesChart } from '../components/PriceSeriesChart';
import { StatusBadge } from '../components/StatusBadge';
import { TermHint } from '../components/TermHint';
import { useAuth } from '../contexts/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { priceService } from '../services/priceService';
import type { PriceEstimateItem, PriceSeriesPoint, RegionItem } from '../services/types';

// Halaman Estimasi harga komoditas (informasi saja, tanpa transaksi — F-05)
export function PriceEstimatePage() {
  const { user } = useAuth();
  const canReview = user?.role === 'penyuluh' || user?.role === 'admin';

  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState('');
  const [estimates, setEstimates] = useState<PriceEstimateItem[]>([]);
  const [selectedCommodityId, setSelectedCommodityId] = useState('');
  const [series, setSeries] = useState<PriceSeriesPoint[]>([]);
  const [isSimulated, setIsSimulated] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingSeries, setIsLoadingSeries] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void priceService
      .getRegions()
      .then((res) => {
        if (cancelled) return;
        setRegions(res.data);
        const preferred =
          user?.region_id && res.data.some((r) => r.id === user.region_id)
            ? user.region_id
            : (res.data.find((r) => r.has_data)?.id ?? res.data[0]?.id ?? '');
        setSelectedRegionId((prev) => prev || preferred);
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

  const loadEstimates = useCallback(async () => {
    if (!selectedRegionId) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await priceService.getEstimates(selectedRegionId);
      setEstimates(res.data);
      setIsSimulated(Boolean(res.meta.data_simulasi));
      setSelectedCommodityId((prev) =>
        prev && res.data.some((e) => e.commodity_id === prev)
          ? prev
          : (res.data[0]?.commodity_id ?? ''),
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal memuat estimasi harga komoditas. Silakan coba lagi.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [selectedRegionId]);

  useEffect(() => {
    void loadEstimates();
  }, [loadEstimates]);

  // Muat deret harga 52 minggu untuk komoditas yang dipilih di grafik
  useEffect(() => {
    if (!selectedRegionId || !selectedCommodityId) {
      setSeries([]);
      return;
    }
    let cancelled = false;
    setIsLoadingSeries(true);
    void priceService
      .getSeries({ regionId: selectedRegionId, commodityId: selectedCommodityId, weeks: 52 })
      .then((res) => {
        if (!cancelled) setSeries(res.data);
      })
      .catch(() => {
        if (!cancelled) setSeries([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingSeries(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedRegionId, selectedCommodityId]);

  const selectedRegion = useMemo(
    () => regions.find((r) => r.id === selectedRegionId) ?? null,
    [regions, selectedRegionId],
  );
  const selectedEstimate = useMemo(
    () => estimates.find((e) => e.commodity_id === selectedCommodityId) ?? null,
    [estimates, selectedCommodityId],
  );
  const flaggedCount = useMemo(
    () => estimates.filter((item) => item.review_status !== 'normal').length,
    [estimates],
  );

  return (
    <AppLayout isSimulated={isSimulated}>
      <div className="space-y-6">
        <PageHeaderBanner
          eyebrow="Pemantauan Harga Komoditas DIY"
          title="Estimasi Harga Komoditas"
          description={
            <p>
              <TermHint termId="estimasi-harga" label="Estimasi harga" /> 4 minggu ke depan dan
              riwayat 52 minggu per wilayah.
            </p>
          }
          actions={
            <div className="w-full sm:w-64">
              <label htmlFor="price-region" className="block text-sm font-medium text-text">
                Pilih Wilayah
              </label>
              <select
                id="price-region"
                value={selectedRegionId}
                onChange={(e) => {
                  setSelectedRegionId(e.target.value);
                  setSelectedCommodityId('');
                }}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
              >
                {regions.map((region) => (
                  <option key={region.id} value={region.id}>
                    {region.name}
                  </option>
                ))}
              </select>
            </div>
          }
        />

        {/* Catatan wajib F-05 & Bagian 18.5 */}
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-lg border border-primary-soft bg-primary-soft px-4 py-3 text-sm text-text"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            <strong>Estimasi, bukan jaminan harga; tidak ada transaksi.</strong> Halaman ini hanya
            menyajikan informasi perkiraan harga untuk pemantauan, tanpa fitur jual beli atau tawar.
          </p>
        </div>

        {canReview && flaggedCount > 0 ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-status-attention px-4 py-3 text-on-status-attention"
          >
            <div className="flex items-center gap-2">
              <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="font-semibold">
                Ada {flaggedCount} estimasi harga di wilayah ini sedang diperiksa atau ditarik.
              </span>
            </div>
            <Link
              to="/laporan?tab=tinjau"
              className="inline-flex min-h-[40px] items-center rounded-md bg-surface px-3 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              Buka Hasil Perlu Ditinjau
            </Link>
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
                void loadEstimates();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-surface px-3 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : null}

        {isLoading ? (
          <div role="status" aria-label="Memuat estimasi harga" className="space-y-4">
            <div className="h-64 animate-pulse rounded-lg border border-primary-soft bg-surface" />
            <div className="h-48 animate-pulse rounded-lg border border-primary-soft bg-surface" />
          </div>
        ) : estimates.length === 0 ? (
          <section className="rounded-lg border border-primary-soft bg-surface p-6 text-center shadow-sm">
            <StatusBadge status="belum_ada_data" />
            <p className="mt-3 text-base font-medium text-text">Belum ada data untuk wilayah ini</p>
          </section>
        ) : (
          <div className="space-y-6">
            {selectedEstimate ? (
              isLoadingSeries ? (
                <div
                  role="status"
                  aria-label="Memuat grafik harga"
                  className="h-72 animate-pulse rounded-lg border border-primary-soft bg-surface"
                />
              ) : (
                <PriceSeriesChart
                  commodityName={selectedEstimate.commodity_name}
                  regionName={selectedRegion?.name ?? selectedEstimate.region_name}
                  series={series}
                  estimate={selectedEstimate}
                  isSimulated={isSimulated}
                />
              )
            ) : null}

            <PriceEstimateListView
              estimates={estimates}
              selectedCommodityId={selectedCommodityId}
              onSelectCommodity={setSelectedCommodityId}
            />
          </div>
        )}
      </div>
    </AppLayout>
  );
}
