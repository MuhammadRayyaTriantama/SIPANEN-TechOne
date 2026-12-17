import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { GlossaryTermId } from '../../content/glossary';
import { ApiClientError } from '../../services/apiClient';
import { mapService } from '../../services/mapService';
import type {
  MapPointFeature,
  SensorReadingsResponse,
  SensorVariable,
  ThresholdItem,
} from '../../services/types';
import { SensorVariableChart } from '../SensorVariableChart';
import { StatusBadge } from '../StatusBadge';

interface VariableOption {
  value: SensorVariable;
  label: string;
  termId: GlossaryTermId;
}

const VARIABLE_OPTIONS: VariableOption[] = [
  { value: 'soil_moisture', label: 'Kelembapan tanah', termId: 'kelembapan-tanah' },
  { value: 'soil_ph', label: 'pH tanah', termId: 'ph-tanah' },
  { value: 'temperature', label: 'Suhu', termId: 'suhu' },
  { value: 'air_humidity', label: 'Kelembapan udara', termId: 'kelembapan-udara' },
];

interface MapSensorTrendChartProps {
  regionName: string;
  regionPoints: MapPointFeature[];
  thresholds: ThresholdItem[];
}

/** Grafik garis tren sensor 24 jam pada halaman /peta (F-07 e) memakai ambang dari GET /thresholds */
export function MapSensorTrendChart({
  regionName,
  regionPoints,
  thresholds,
}: MapSensorTrendChartProps) {
  const [selectedSensorCode, setSelectedSensorCode] = useState('');
  const [selectedVariable, setSelectedVariable] = useState<SensorVariable>('soil_moisture');
  const [readings, setReadings] = useState<SensorReadingsResponse | null>(null);
  const [isSimulated, setIsSimulated] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const firstPoint = regionPoints[0];
    if (!firstPoint) {
      setSelectedSensorCode('');
      setReadings(null);
      return;
    }
    const stillExists = regionPoints.some((pt) => pt.properties.code === selectedSensorCode);
    if (!stillExists) {
      setSelectedSensorCode(firstPoint.properties.code);
    }
  }, [regionPoints, selectedSensorCode]);

  useEffect(() => {
    if (!selectedSensorCode) return;
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage(null);

    void mapService
      .getSensorReadings(selectedSensorCode, '1h')
      .then((res) => {
        if (cancelled) return;
        setReadings(res.data);
        setIsSimulated(Boolean(res.meta.data_simulasi));
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof ApiClientError
            ? err.message
            : 'Gagal memuat grafik tren sensor. Silakan coba lagi.',
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedSensorCode]);

  const activePoint = useMemo(
    () => regionPoints.find((pt) => pt.properties.code === selectedSensorCode) ?? null,
    [regionPoints, selectedSensorCode],
  );

  const activeVariable: VariableOption = useMemo(
    () =>
      VARIABLE_OPTIONS.find((opt) => opt.value === selectedVariable) ?? {
        value: 'soil_moisture',
        label: 'Kelembapan tanah',
        termId: 'kelembapan-tanah',
      },
    [selectedVariable],
  );

  const activeThreshold = useMemo(
    () => thresholds.find((t) => t.variable === selectedVariable),
    [thresholds, selectedVariable],
  );

  if (regionPoints.length === 0) {
    return (
      <section
        aria-label="Grafik tren sensor wilayah"
        className="rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
      >
        <h2 className="text-lg font-semibold text-text">Grafik Tren Sensor — {regionName}</h2>
        <p className="mt-3 rounded-md bg-bg p-4 text-center text-base text-text-muted">
          Belum ada data untuk wilayah ini
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label={`Grafik tren sensor ${regionName}`}
      className="space-y-4 rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-text">
            Grafik Tren Sensor (24 Jam) — {regionName}
          </h2>
          <p className="mt-0.5 text-sm text-text-muted">
            Pilih titik pemantauan dan variabel untuk melihat tren pengukuran per jam.
          </p>
        </div>
        {activePoint ? (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={activePoint.properties.status} />
            <Link
              to={`/pemantauan/${encodeURIComponent(activePoint.properties.code)}`}
              className="text-sm font-semibold text-primary underline hover:text-primary-hover"
            >
              Lihat detail lengkap
            </Link>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="map-sensor-select" className="block text-sm font-medium text-text">
            Titik Pemantauan
          </label>
          <select
            id="map-sensor-select"
            value={selectedSensorCode}
            onChange={(e) => setSelectedSensorCode(e.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
          >
            {regionPoints.map((pt) => (
              <option key={pt.properties.code} value={pt.properties.code}>
                {pt.properties.code} — {pt.properties.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="map-variable-select" className="block text-sm font-medium text-text">
            Variabel Sensor
          </label>
          <select
            id="map-variable-select"
            value={selectedVariable}
            onChange={(e) => setSelectedVariable(e.target.value as SensorVariable)}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
          >
            {VARIABLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {errorMessage ? (
        <p role="alert" className="rounded-md bg-status-risk px-4 py-3 text-sm text-on-primary">
          {errorMessage}
        </p>
      ) : isLoading || !readings ? (
        <div
          role="status"
          aria-label="Memuat grafik tren sensor"
          className="h-64 animate-pulse rounded-lg border border-primary-soft bg-bg"
        />
      ) : (
        <SensorVariableChart
          variable={selectedVariable}
          title={`${activeVariable.label} (${readings.sensor.code})`}
          termId={activeVariable.termId}
          points={readings.points}
          interval="1h"
          threshold={activeThreshold}
          dataAt={activePoint?.properties.data_at ?? null}
          isSimulated={isSimulated}
        />
      )}
    </section>
  );
}
