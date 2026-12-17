import { AlertTriangle, ArrowLeft, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { DataTimestamp } from '../components/DataTimestamp';
import { SensorAlertsSection } from '../components/SensorAlertsSection';
import { SensorVariableChart } from '../components/SensorVariableChart';
import { SensorVariableSummaryGrid } from '../components/SensorVariableSummaryGrid';
import { StatusBadge } from '../components/StatusBadge';
import type { GlossaryTermId } from '../content/glossary';
import { ApiClientError } from '../services/apiClient';
import { monitoringService } from '../services/monitoringService';
import type {
  AlertItem,
  ReadingsInterval,
  SensorItem,
  SensorReadingsResponse,
  SensorVariable,
  ThresholdItem,
} from '../services/types';

const POLL_INTERVAL_MS = 30_000;

interface RangeOption {
  id: '24h' | '7d' | '30d';
  label: string;
  interval: ReadingsInterval;
  durationMs: number;
}

const RANGE_OPTIONS: RangeOption[] = [
  { id: '24h', label: '24 jam', interval: 'raw', durationMs: 24 * 60 * 60 * 1000 },
  { id: '7d', label: '7 hari', interval: '1h', durationMs: 7 * 24 * 60 * 60 * 1000 },
  { id: '30d', label: '30 hari', interval: '1d', durationMs: 30 * 24 * 60 * 60 * 1000 },
];

const VARIABLES_META: Array<{
  key: SensorVariable;
  label: string;
  termId: GlossaryTermId;
  decimals: number;
}> = [
  { key: 'soil_moisture', label: 'Kelembapan tanah', termId: 'kelembapan-tanah', decimals: 1 },
  { key: 'soil_ph', label: 'pH tanah', termId: 'ph-tanah', decimals: 2 },
  { key: 'temperature', label: 'Suhu', termId: 'suhu', decimals: 1 },
  { key: 'air_humidity', label: 'Kelembapan udara', termId: 'kelembapan-udara', decimals: 1 },
];

// Halaman Detail titik sensor (F-01 c, d, f dan wireframe Bagian 6)
export function SensorDetailPage() {
  const { kodeTitik = '' } = useParams();
  const [rangeId, setRangeId] = useState<RangeOption['id']>('24h');
  const [sensor, setSensor] = useState<SensorItem | null>(null);
  const [readings, setReadings] = useState<SensorReadingsResponse | null>(null);
  const [thresholds, setThresholds] = useState<ThresholdItem[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [isSimulated, setIsSimulated] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const selectedRange = useMemo(
    () => RANGE_OPTIONS.find((opt) => opt.id === rangeId) ?? RANGE_OPTIONS[0]!,
    [rangeId],
  );

  const thresholdByVar = useMemo(() => {
    const map = new Map<SensorVariable, ThresholdItem>();
    for (const item of thresholds) map.set(item.variable, item);
    return map;
  }, [thresholds]);

  const loadDetail = useCallback(
    async (silent = false) => {
      if (!kodeTitik) return;
      if (!silent) setIsLoading(true);
      setErrorMessage(null);
      setNotFound(false);

      const now = new Date();
      const fromIso = new Date(now.getTime() - selectedRange.durationMs).toISOString();
      const toIso = now.toISOString();

      try {
        const [sensorsRes, readingsRes, thresholdsRes, alertsRes] = await Promise.all([
          monitoringService.getSensors(),
          monitoringService.getSensorReadings(kodeTitik, selectedRange.interval, fromIso, toIso),
          monitoringService.getThresholds(),
          monitoringService.getAlerts(),
        ]);

        const matchedSensor = sensorsRes.data.find((item) => item.code === kodeTitik) ?? null;
        if (!matchedSensor) {
          setNotFound(true);
          return;
        }

        setSensor(matchedSensor);
        setReadings(readingsRes.data);
        setThresholds(thresholdsRes.data);
        setAlerts(alertsRes.data.filter((a) => a.sensor_code === kodeTitik));
        setIsSimulated(
          Boolean(readingsRes.meta.data_simulasi) || Boolean(matchedSensor.is_simulated),
        );
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 404) {
          setNotFound(true);
        } else {
          setErrorMessage(
            err instanceof ApiClientError
              ? err.message
              : 'Gagal memuat detail titik sensor. Silakan coba lagi.',
          );
        }
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [kodeTitik, selectedRange],
  );

  useEffect(() => {
    void loadDetail(false);
    const timer = window.setInterval(() => {
      void loadDetail(true);
    }, POLL_INTERVAL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [loadDetail]);

  return (
    <AppLayout isSimulated={isSimulated}>
      <div className="space-y-6">
        <Link
          to="/pemantauan"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-base font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke daftar</span>
        </Link>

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
                void loadDetail(false);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-surface px-3 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : null}

        {isLoading ? (
          <div role="status" aria-label="Memuat detail titik sensor" className="space-y-4">
            <div className="h-24 animate-pulse rounded-lg border border-primary-soft bg-surface" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-48 animate-pulse rounded-lg border border-primary-soft bg-surface"
                />
              ))}
            </div>
          </div>
        ) : notFound || !sensor ? (
          <section className="rounded-lg border border-primary-soft bg-surface p-6 shadow-sm">
            <h1 className="text-xl font-bold text-text">Titik Sensor Tidak Ditemukan</h1>
            <p className="mt-2 text-base text-text-muted">
              Titik sensor dengan kode {kodeTitik} tidak terdaftar.
            </p>
          </section>
        ) : (
          <>
            <section className="sipanen-card rounded-xl border border-primary-soft border-l-4 border-l-primary bg-gradient-to-r from-primary-soft/55 via-surface to-surface p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                    Detail Titik Pemantauan
                  </p>
                  <h1 className="mt-1 text-2xl font-bold text-text">
                    {sensor.code} — {sensor.label}
                  </h1>
                  <p className="mt-1 text-base text-text-muted">{sensor.region_name}</p>
                </div>
                <StatusBadge status={sensor.is_offline ? 'offline' : sensor.status} />
              </div>
              <div className="mt-3">
                <DataTimestamp dataAt={sensor.measured_at} />
              </div>
            </section>

            <SensorVariableSummaryGrid
              sensor={sensor}
              variablesMeta={VARIABLES_META}
              thresholdByVar={thresholdByVar}
            />

            <section aria-labelledby="grafik-heading" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="grafik-heading" className="text-xl font-semibold text-text">
                  Grafik Riwayat Pengukuran
                </h2>
                <div role="group" aria-label="Pilih rentang waktu" className="flex flex-wrap gap-2">
                  {RANGE_OPTIONS.map((opt) => {
                    const active = opt.id === rangeId;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setRangeId(opt.id)}
                        className={
                          active
                            ? 'min-h-[44px] rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary'
                            : 'min-h-[44px] rounded-lg border border-primary-soft bg-surface px-4 py-2 text-sm font-medium text-text hover:bg-primary-soft'
                        }
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {VARIABLES_META.map((item) => (
                  <SensorVariableChart
                    key={item.key}
                    variable={item.key}
                    title={item.label}
                    termId={item.termId}
                    points={readings?.points ?? []}
                    interval={selectedRange.interval}
                    threshold={thresholdByVar.get(item.key)}
                    dataAt={sensor.measured_at}
                    isSimulated={isSimulated}
                  />
                ))}
              </div>
            </section>

            <SensorAlertsSection alerts={alerts} isSimulated={isSimulated} />
          </>
        )}
      </div>
    </AppLayout>
  );
}
