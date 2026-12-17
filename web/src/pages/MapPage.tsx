import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppLayout } from '../components/AppLayout';
import { DiyInteractiveMap } from '../components/map/DiyInteractiveMap';
import { MapLegend } from '../components/map/MapLegend';
import { MapTrendsSection } from '../components/map/MapTrendsSection';
import { PageHeaderBanner } from '../components/PageHeaderBanner';
import { TermHint } from '../components/TermHint';
import { useAuth } from '../contexts/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { mapService } from '../services/mapService';
import type {
  CommodityItem,
  MapBoundariesFeatureCollection,
  MapPointFeature,
  RegionItem,
  ThresholdItem,
} from '../services/types';

/** Halaman Peta Interaktif DIY dan Grafik Visualisasi (/peta, F-07) */
export function MapPage() {
  const { user } = useAuth();

  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [points, setPoints] = useState<MapPointFeature[]>([]);
  const [boundaries, setBoundaries] = useState<MapBoundariesFeatureCollection | null>(null);
  const [thresholds, setThresholds] = useState<ThresholdItem[]>([]);
  const [isMapSimulated, setIsMapSimulated] = useState(true);
  const [isChartsSimulated, setIsChartsSimulated] = useState(true);
  const [isLoadingMap, setIsLoadingMap] = useState(true);
  const [mapError, setMapError] = useState<string | null>(null);

  const [selectedRegionId, setSelectedRegionId] = useState('');
  const [commodities, setCommodities] = useState<CommodityItem[]>([]);
  const [selectedCommodityId, setSelectedCommodityId] = useState('');
  const [commodityError, setCommodityError] = useState<string | null>(null);

  const loadBaseMap = useCallback(async () => {
    setIsLoadingMap(true);
    setMapError(null);
    try {
      const [regionsRes, pointsRes, boundariesRes, thresholdsRes] = await Promise.all([
        mapService.getRegions(),
        mapService.getMapPoints(),
        mapService.getMapBoundaries(),
        mapService.getThresholds(),
      ]);
      setRegions(regionsRes.data);
      setPoints(pointsRes.data.features);
      setBoundaries(boundariesRes.boundaries);
      setThresholds(thresholdsRes.data);
      setIsMapSimulated(
        Boolean(
          regionsRes.meta.data_simulasi ||
          pointsRes.meta.data_simulasi ||
          boundariesRes.isSimulated,
        ),
      );

      setSelectedRegionId((prev) => {
        if (prev && regionsRes.data.some((r) => r.id === prev)) return prev;
        const userRegion = regionsRes.data.find((r) => r.id === user?.region_id && r.has_data);
        if (userRegion) return userRegion.id;
        return regionsRes.data.find((r) => r.has_data)?.id ?? regionsRes.data[0]?.id ?? '';
      });
    } catch (err) {
      setMapError(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal memuat data peta wilayah. Silakan coba lagi.',
      );
    } finally {
      setIsLoadingMap(false);
    }
  }, [user?.region_id]);

  useEffect(() => {
    void loadBaseMap();
  }, [loadBaseMap]);

  useEffect(() => {
    if (!selectedRegionId) return;
    let cancelled = false;
    setCommodityError(null);

    void mapService
      .getCommodities(selectedRegionId)
      .then((res) => {
        if (cancelled) return;
        const available = res.data.filter((item) => item.available);
        setCommodities(available);
        setSelectedCommodityId((prev) =>
          available.some((item) => item.id === prev) ? prev : (available[0]?.id ?? ''),
        );
      })
      .catch((err) => {
        if (cancelled) return;
        setCommodityError(
          err instanceof ApiClientError
            ? err.message
            : 'Gagal memuat daftar komoditas wilayah. Silakan coba lagi.',
        );
      });

    return () => {
      cancelled = true;
    };
  }, [selectedRegionId]);

  const selectedRegion = useMemo(
    () => regions.find((r) => r.id === selectedRegionId) ?? null,
    [regions, selectedRegionId],
  );

  const selectedCommodity = useMemo(
    () => commodities.find((c) => c.id === selectedCommodityId) ?? null,
    [commodities, selectedCommodityId],
  );

  const regionPoints = useMemo(() => {
    if (!selectedRegion) return [];
    return points.filter((pt) => pt.properties.region_code === selectedRegion.code);
  }, [points, selectedRegion]);

  const isAnySimulated = isMapSimulated || isChartsSimulated;

  return (
    <AppLayout isSimulated={isAnySimulated}>
      <div className="space-y-6">
        <PageHeaderBanner
          eyebrow="Visualisasi Geografis & Tren DIY"
          title="Peta dan Grafik"
          description={
            <p>
              Peta status kabupaten dan 15 <TermHint termId="sensor" /> DIY serta grafik tren{' '}
              <TermHint termId="agregat" /> panen, harga, dan kondisi lahan.
            </p>
          }
        />

        {/* Filter wilayah dan komoditas */}
        <section
          aria-label="Filter peta dan grafik"
          className="sipanen-card grid grid-cols-1 gap-3 rounded-xl border border-primary-soft bg-surface p-4 sm:grid-cols-2"
        >
          <div>
            <label htmlFor="map-region-filter" className="block text-sm font-medium text-text">
              Wilayah DIY
            </label>
            <select
              id="map-region-filter"
              value={selectedRegionId}
              onChange={(e) => setSelectedRegionId(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3 py-2 text-base text-text"
            >
              {regions.map((region) => (
                <option key={region.id} value={region.id}>
                  {region.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <label htmlFor="map-commodity-filter" className="block text-sm font-medium text-text">
                Komoditas
              </label>
              <TermHint termId="komoditas" iconOnly />
            </div>
            <select
              id="map-commodity-filter"
              value={selectedCommodityId}
              disabled={commodities.length === 0}
              onChange={(e) => setSelectedCommodityId(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3 py-2 text-base text-text disabled:cursor-not-allowed disabled:bg-bg disabled:text-text-muted"
            >
              {commodities.length === 0 ? (
                <option value="">Belum ada komoditas tersedia</option>
              ) : (
                commodities.map((commodity) => (
                  <option key={commodity.id} value={commodity.id}>
                    {commodity.name}
                  </option>
                ))
              )}
            </select>
          </div>
        </section>

        {mapError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-status-risk px-4 py-3 text-base text-on-primary"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{mapError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                void loadBaseMap();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-surface px-3.5 py-2 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : null}

        {commodityError ? (
          <div
            role="alert"
            className="rounded-lg bg-status-risk px-4 py-3 text-base text-on-primary"
          >
            {commodityError}
          </div>
        ) : null}

        {isLoadingMap ? (
          <div
            role="status"
            aria-label="Memuat peta wilayah DIY"
            className="h-[360px] animate-pulse rounded-lg border border-primary-soft bg-surface"
          />
        ) : (
          <>
            <DiyInteractiveMap
              regions={regions}
              points={points}
              boundaries={boundaries}
              selectedRegionId={selectedRegionId}
              isSimulated={isMapSimulated}
              onSelectRegion={setSelectedRegionId}
            />
            <MapLegend />
          </>
        )}

        {selectedRegion ? (
          <MapTrendsSection
            selectedRegion={selectedRegion}
            selectedCommodity={selectedCommodity}
            regionPoints={regionPoints}
            thresholds={thresholds}
            onSimulationFlagChange={setIsChartsSimulated}
          />
        ) : null}
      </div>
    </AppLayout>
  );
}
