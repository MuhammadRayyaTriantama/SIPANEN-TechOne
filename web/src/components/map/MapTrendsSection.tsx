import { useEffect, useMemo, useState } from 'react';
import { ApiClientError } from '../../services/apiClient';
import { mapService } from '../../services/mapService';
import type {
  CommodityItem,
  HarvestMonthlyItem,
  MapPointFeature,
  PriceEstimateItem,
  PriceSeriesPoint,
  RegionItem,
  ThresholdItem,
} from '../../services/types';
import { PriceSeriesChart } from '../PriceSeriesChart';
import { HarvestMonthlyChart } from './HarvestMonthlyChart';
import { MapSensorTrendChart } from './MapSensorTrendChart';

interface MapTrendsSectionProps {
  selectedRegion: RegionItem;
  selectedCommodity: CommodityItem | null;
  regionPoints: MapPointFeature[];
  thresholds: ThresholdItem[];
  onSimulationFlagChange: (isSimulated: boolean) => void;
}

/** Seksi 3 grafik tren pada /peta: batang panen bulanan, garis harga 52 minggu, dan garis sensor 24 jam (F-07 e) */
export function MapTrendsSection({
  selectedRegion,
  selectedCommodity,
  regionPoints,
  thresholds,
  onSimulationFlagChange,
}: MapTrendsSectionProps) {
  const [harvestMonthly, setHarvestMonthly] = useState<HarvestMonthlyItem[]>([]);
  const [priceSeries, setPriceSeries] = useState<PriceSeriesPoint[]>([]);
  const [priceEstimates, setPriceEstimates] = useState<PriceEstimateItem[]>([]);
  const [isChartsSimulated, setIsChartsSimulated] = useState(true);
  const [isLoadingCharts, setIsLoadingCharts] = useState(false);
  const [chartsError, setChartsError] = useState<string | null>(null);

  const selectedCommodityId = selectedCommodity?.id ?? '';

  useEffect(() => {
    if (!selectedRegion.has_data || !selectedCommodityId) {
      setHarvestMonthly([]);
      setPriceSeries([]);
      setPriceEstimates([]);
      setChartsError(null);
      return;
    }

    let cancelled = false;
    setIsLoadingCharts(true);
    setChartsError(null);

    void Promise.all([
      mapService.getHarvestMonthly(selectedRegion.id, selectedCommodityId),
      mapService.getPriceSeries(selectedRegion.id, selectedCommodityId, 52),
      mapService.getPriceEstimates(selectedRegion.id),
    ])
      .then(([harvestRes, priceRes, estimatesRes]) => {
        if (cancelled) return;
        const simulated = Boolean(
          harvestRes.meta.data_simulasi ||
          priceRes.meta.data_simulasi ||
          estimatesRes.meta.data_simulasi,
        );
        setHarvestMonthly(harvestRes.data);
        setPriceSeries(priceRes.data);
        setPriceEstimates(estimatesRes.data);
        setIsChartsSimulated(simulated);
        onSimulationFlagChange(simulated);
      })
      .catch((err) => {
        if (cancelled) return;
        setChartsError(
          err instanceof ApiClientError
            ? err.message
            : 'Gagal memuat data grafik wilayah. Silakan coba lagi.',
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoadingCharts(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedRegion.id, selectedRegion.has_data, selectedCommodityId, onSimulationFlagChange]);

  const selectedEstimate = useMemo(
    () => priceEstimates.find((item) => item.commodity_id === selectedCommodityId) ?? null,
    [priceEstimates, selectedCommodityId],
  );

  if (!selectedRegion.has_data) {
    return (
      <section
        aria-label="Grafik tren wilayah tanpa data"
        className="rounded-lg border border-primary-soft bg-surface p-6 text-center shadow-sm"
      >
        <h2 className="text-lg font-semibold text-text">Grafik Tren — {selectedRegion.name}</h2>
        <p className="mt-2 text-base text-text-muted">Belum ada data untuk wilayah ini</p>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {chartsError ? (
        <div role="alert" className="rounded-lg bg-status-risk px-4 py-3 text-base text-on-primary">
          {chartsError}
        </div>
      ) : null}

      {isLoadingCharts ? (
        <div role="status" aria-label="Memuat grafik panen dan harga" className="space-y-4">
          <div className="h-72 animate-pulse rounded-lg border border-primary-soft bg-surface" />
          <div className="h-72 animate-pulse rounded-lg border border-primary-soft bg-surface" />
        </div>
      ) : selectedCommodity ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <HarvestMonthlyChart
            regionName={selectedRegion.name}
            commodityName={selectedCommodity.name}
            items={harvestMonthly}
            isSimulated={isChartsSimulated}
          />
          <PriceSeriesChart
            commodityName={selectedCommodity.name}
            regionName={selectedRegion.name}
            series={priceSeries}
            estimate={selectedEstimate}
            isSimulated={isChartsSimulated}
          />
        </div>
      ) : null}

      <MapSensorTrendChart
        regionName={selectedRegion.name}
        regionPoints={regionPoints}
        thresholds={thresholds}
      />
    </div>
  );
}
