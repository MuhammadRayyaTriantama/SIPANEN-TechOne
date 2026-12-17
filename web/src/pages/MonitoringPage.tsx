import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppLayout } from '../components/AppLayout';
import { DataTimestamp } from '../components/DataTimestamp';
import { PageHeaderBanner } from '../components/PageHeaderBanner';
import { SensorListView } from '../components/SensorListView';
import { StatusBadge } from '../components/StatusBadge';
import { TermHint } from '../components/TermHint';
import { ApiClientError } from '../services/apiClient';
import { monitoringService } from '../services/monitoringService';
import type { PointStatus, RegionItem, SensorItem } from '../services/types';
import { cn } from '../utils/cn';
import { formatTimeWib } from '../utils/formatters';

const POLL_INTERVAL_MS = 30_000;

type StatusFilter = 'all' | PointStatus;

const SUMMARY_CARDS: Array<{
  key: PointStatus;
  termId: 'status-aman' | 'status-perhatian' | 'status-risiko-tinggi' | 'offline';
  caption: string;
  topBorder: string;
}> = [
  { key: 'aman', termId: 'status-aman', caption: 'Titik aman', topBorder: 'border-t-status-safe' },
  {
    key: 'perhatian',
    termId: 'status-perhatian',
    caption: 'Perlu dipantau',
    topBorder: 'border-t-status-attention',
  },
  {
    key: 'risiko_tinggi',
    termId: 'status-risiko-tinggi',
    caption: 'Risiko tinggi',
    topBorder: 'border-t-status-risk',
  },
  {
    key: 'offline',
    termId: 'offline',
    caption: 'Tidak mengirim data',
    topBorder: 'border-t-neutral',
  },
];

// Halaman Pemantauan 15 titik sensor (F-01 a, c, f dan wireframe Bagian 6)
export function MonitoringPage() {
  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sensors, setSensors] = useState<SensorItem[]>([]);
  const [isSimulated, setIsSimulated] = useState(true);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void monitoringService
      .getRegions()
      .then((res) => {
        if (!cancelled) setRegions(res.data);
      })
      .catch(() => {
        // Error ditangani saat memuat sensor
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadSensors = useCallback(
    async (silent = false) => {
      if (!silent) setIsLoading(true);
      setErrorMessage(null);
      try {
        const res = await monitoringService.getSensors(selectedRegionId || undefined);
        setSensors(res.data);
        setIsSimulated(
          Boolean(res.meta.data_simulasi) || res.data.some((sensor) => sensor.is_simulated),
        );
        setLastRefreshedAt(new Date());
      } catch (err) {
        const msg =
          err instanceof ApiClientError
            ? err.message
            : 'Gagal memuat data pemantauan sensor. Silakan coba lagi.';
        setErrorMessage(msg);
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [selectedRegionId],
  );

  useEffect(() => {
    void loadSensors(false);
    const timer = window.setInterval(() => {
      void loadSensors(true);
    }, POLL_INTERVAL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [loadSensors]);

  const counts = useMemo(() => {
    const result: Record<PointStatus, number> = {
      aman: 0,
      perhatian: 0,
      risiko_tinggi: 0,
      offline: 0,
    };
    for (const s of sensors) {
      if (s.is_offline || s.status === 'offline') {
        result.offline += 1;
      } else if (s.status === 'risiko_tinggi') {
        result.risiko_tinggi += 1;
      } else if (s.status === 'perhatian') {
        result.perhatian += 1;
      } else {
        result.aman += 1;
      }
    }
    return result;
  }, [sensors]);

  const filteredSensors = useMemo(() => {
    if (statusFilter === 'all') return sensors;
    return sensors.filter((s) => (s.is_offline ? 'offline' : s.status) === statusFilter);
  }, [sensors, statusFilter]);

  const latestDataAt = useMemo(() => {
    const times = sensors
      .map((s) => s.data_at)
      .filter((t): t is string => Boolean(t))
      .sort();
    return times[times.length - 1] ?? null;
  }, [sensors]);

  return (
    <AppLayout isSimulated={isSimulated}>
      <div className="space-y-5">
        <PageHeaderBanner
          eyebrow="Pemantauan Sensor DIY"
          title="Pemantauan Kondisi Lahan"
          description={
            <>
              <p>
                Data pengukuran <TermHint termId="sensor" label="titik pemantauan" /> di wilayah
                DIY.
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-muted">
                {lastRefreshedAt ? (
                  <span>Diperbarui pukul {formatTimeWib(lastRefreshedAt)}</span>
                ) : null}
                {latestDataAt ? <DataTimestamp dataAt={latestDataAt} /> : null}
              </div>
            </>
          }
          actions={
            <div className="w-full sm:w-64">
              <label htmlFor="region-filter" className="block text-sm font-medium text-text">
                Pilih Wilayah
              </label>
              <select
                id="region-filter"
                value={selectedRegionId}
                onChange={(e) => {
                  setSelectedRegionId(e.target.value);
                  setStatusFilter('all');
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

        {/* Ringkasan status sekaligus filter cepat (tepi atas semantik, tanpa garis hijau bertentangan) */}
        <section aria-label="Ringkasan status titik sensor" className="space-y-2">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SUMMARY_CARDS.map((card) => {
              const active = statusFilter === card.key;
              return (
                <div
                  key={card.key}
                  className={cn(
                    'sipanen-card flex flex-col justify-between rounded-xl border border-t-4 bg-surface p-3.5 sm:p-4',
                    card.topBorder,
                    active ? 'border-primary ring-2 ring-primary/20' : 'border-primary-soft',
                  )}
                >
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setStatusFilter((prev) => (prev === card.key ? 'all' : card.key))
                    }
                    className="w-full text-left"
                  >
                    <StatusBadge status={card.key} />
                    <p className="mt-2.5 text-2xl font-bold tabular-nums text-text sm:text-3xl">
                      {counts[card.key]}
                    </p>
                  </button>
                  <p className="mt-2 text-sm font-medium text-text-muted">
                    <TermHint termId={card.termId} label={card.caption} />
                  </p>
                </div>
              );
            })}
          </div>

          {statusFilter !== 'all' ? (
            <div className="flex items-center justify-between rounded-lg border border-primary-soft bg-surface px-3.5 py-2 text-sm">
              <span className="text-text-muted">
                Menampilkan <strong>{filteredSensors.length}</strong> titik untuk filter terpilih.
              </span>
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="inline-flex min-h-[44px] items-center font-semibold text-primary hover:underline sm:min-h-[36px]"
              >
                Tampilkan semua
              </button>
            </div>
          ) : null}
        </section>

        {errorMessage ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-status-risk px-4 py-3 text-base text-on-primary"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                void loadSensors(false);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-surface px-3.5 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : null}

        {isLoading ? (
          <div role="status" aria-label="Memuat data sensor" className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-24 animate-pulse rounded-xl border border-primary-soft bg-surface"
              />
            ))}
          </div>
        ) : filteredSensors.length === 0 ? (
          <section className="sipanen-card rounded-xl border border-primary-soft bg-surface p-6 text-center">
            <StatusBadge status="belum_ada_data" />
            <p className="mt-3 text-base font-medium text-text">Belum ada data untuk wilayah ini</p>
          </section>
        ) : (
          <SensorListView sensors={filteredSensors} />
        )}
      </div>
    </AppLayout>
  );
}
