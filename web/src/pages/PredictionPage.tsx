import { AlertTriangle, Info, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { PageHeaderBanner } from '../components/PageHeaderBanner';
import { PredictionListView } from '../components/PredictionListView';
import { StatusBadge } from '../components/StatusBadge';
import { TermHint } from '../components/TermHint';
import { useAuth } from '../contexts/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { predictionService } from '../services/predictionService';
import type { CommodityItem, HarvestPredictionItem, RegionItem } from '../services/types';

// Halaman Prediksi hasil panen 3 bulan ke depan per wilayah dan komoditas (F-04)
export function PredictionPage() {
  const { user } = useAuth();
  const canReview = user?.role === 'penyuluh' || user?.role === 'admin';

  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState('');
  const [commodities, setCommodities] = useState<CommodityItem[]>([]);
  const [selectedCommodityId, setSelectedCommodityId] = useState('');
  const [predictions, setPredictions] = useState<HarvestPredictionItem[]>([]);
  const [isSimulated, setIsSimulated] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void predictionService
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

  // Perbarui pilihan komoditas yang tersedia saat wilayah berubah
  useEffect(() => {
    if (!selectedRegionId) return;
    let cancelled = false;
    void predictionService
      .getCommodities(selectedRegionId)
      .then((res) => {
        if (cancelled) return;
        const available = res.data.filter((item) => item.available);
        setCommodities(available);
        setSelectedCommodityId((prev) =>
          prev && available.some((c) => c.id === prev) ? prev : '',
        );
      })
      .catch(() => {
        if (!cancelled) setCommodities([]);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedRegionId]);

  const loadPredictions = useCallback(async () => {
    if (!selectedRegionId) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await predictionService.getPredictions({
        regionId: selectedRegionId,
        commodityId: selectedCommodityId || undefined,
      });
      setPredictions(res.data);
      setIsSimulated(Boolean(res.meta.data_simulasi));
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal memuat data prediksi panen. Silakan coba lagi.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [selectedRegionId, selectedCommodityId]);

  useEffect(() => {
    void loadPredictions();
  }, [loadPredictions]);

  const flaggedCount = useMemo(
    () => predictions.filter((item) => item.review_status !== 'normal').length,
    [predictions],
  );

  return (
    <AppLayout isSimulated={isSimulated}>
      <div className="space-y-6">
        <PageHeaderBanner
          eyebrow="Analitik Produksi DIY"
          title="Prediksi Hasil Panen dan Harga"
          description={
            <p>
              <TermHint termId="prediksi-panen" label="Prediksi panen" /> 3 bulan ke depan secara{' '}
              <TermHint termId="agregat" label="agregat" /> per wilayah dan komoditas.
            </p>
          }
          actions={
            <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:w-[28rem]">
              <div>
                <label htmlFor="prediction-region" className="block text-sm font-medium text-text">
                  Pilih Wilayah
                </label>
                <select
                  id="prediction-region"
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

              <div>
                <label
                  htmlFor="prediction-commodity"
                  className="block text-sm font-medium text-text"
                >
                  Filter Komoditas
                </label>
                <select
                  id="prediction-commodity"
                  value={selectedCommodityId}
                  onChange={(e) => setSelectedCommodityId(e.target.value)}
                  disabled={commodities.length === 0}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text disabled:opacity-60"
                >
                  <option value="">Semua komoditas</option>
                  {commodities.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          }
        />

        {/* Catatan wajib F-04 d */}
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-lg border border-primary-soft bg-primary-soft px-4 py-3 text-sm text-text"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            <strong>Estimasi sederhana, bukan jaminan hasil panen.</strong> Prediksi harga mengikuti
            tren harga pasar dan risiko gagal panen: makin banyak gagal panen, harga makin naik.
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
                Ada {flaggedCount} prediksi di tampilan ini sedang diperiksa atau ditarik.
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
                void loadPredictions();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-surface px-3 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : null}

        {isLoading ? (
          <div role="status" aria-label="Memuat prediksi panen" className="space-y-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-lg border border-primary-soft bg-surface"
              />
            ))}
          </div>
        ) : predictions.length === 0 ? (
          <section className="rounded-lg border border-primary-soft bg-surface p-6 text-center shadow-sm">
            <StatusBadge status="belum_ada_data" />
            <p className="mt-3 text-base font-medium text-text">Belum ada data untuk wilayah ini</p>
          </section>
        ) : (
          <PredictionListView predictions={predictions} isSimulated={isSimulated} />
        )}
      </div>
    </AppLayout>
  );
}
