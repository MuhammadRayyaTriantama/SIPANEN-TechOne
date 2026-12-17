import { AlertTriangle, KeyRound, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { RotateSensorKeyModal } from '../components/admin/RotateSensorKeyModal';
import { AppLayout } from '../components/AppLayout';
import { SimulationBadge } from '../components/SimulationBadge';
import { StatusBadge } from '../components/StatusBadge';
import { TermHint } from '../components/TermHint';
import { adminService } from '../services/adminService';
import { ApiClientError } from '../services/apiClient';
import type { AdminSensorItem } from '../services/types';
import { formatTimestampWib } from '../utils/formatters';

/** Halaman Administrasi Sensor & Putar Ulang Kunci Perangkat (/admin/sensor, Bagian 6 & 13) */
export function AdminSensorsPage() {
  const [sensors, setSensors] = useState<AdminSensorItem[]>([]);
  const [isSimulated, setIsSimulated] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedSensor, setSelectedSensor] = useState<AdminSensorItem | null>(null);
  const [rotatedKey, setRotatedKey] = useState<string | null>(null);
  const [isRotating, setIsRotating] = useState(false);
  const [rotateError, setRotateError] = useState<string | null>(null);

  const loadSensors = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await adminService.getSensors();
      setSensors(res.data);
      setIsSimulated(Boolean(res.meta.data_simulasi));
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal memuat status teknis sensor. Silakan coba lagi.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSensors();
  }, [loadSensors]);

  async function handleConfirmRotate(sensorCode: string) {
    setIsRotating(true);
    setRotateError(null);
    try {
      const res = await adminService.rotateSensorKey(sensorCode);
      setRotatedKey(res.data.device_key);
      await loadSensors();
    } catch (err) {
      setRotateError(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal memutar ulang kunci perangkat. Silakan coba lagi.',
      );
    } finally {
      setIsRotating(false);
    }
  }

  return (
    <AppLayout isSimulated={isSimulated}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-text">Admin: Status Teknis Sensor</h1>
            <p className="mt-1 text-base text-text-muted">
              Pantau status 15 <TermHint termId="sensor" />, waktu kirim terakhir, interval kirim,
              sumber data, dan putar ulang kunci perangkat.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SimulationBadge isSimulated={isSimulated} />
            <button
              type="button"
              onClick={() => {
                void loadSensors();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-neutral bg-surface px-3 py-2 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Segarkan</span>
            </button>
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
                void loadSensors();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-surface px-3 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : null}

        {isLoading ? (
          <div role="status" aria-label="Memuat daftar sensor teknis" className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-16 animate-pulse rounded-lg border border-primary-soft bg-surface"
              />
            ))}
          </div>
        ) : (
          <>
            {/* Tabel desktop */}
            <div className="hidden overflow-x-auto rounded-lg border border-primary-soft bg-surface shadow-sm md:block">
              <table className="min-w-full divide-y divide-primary-soft text-left text-sm">
                <thead className="bg-primary-soft/60 text-xs font-semibold uppercase tracking-wide text-text">
                  <tr>
                    <th className="px-4 py-3">Kode &amp; Titik</th>
                    <th className="px-4 py-3">Kabupaten</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Data Terakhir (WIB)</th>
                    <th className="px-4 py-3">Interval</th>
                    <th className="px-4 py-3">Sumber</th>
                    <th className="px-4 py-3">Awalan Kunci</th>
                    <th className="px-4 py-3">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary-soft">
                  {sensors.map((sensor) => (
                    <tr key={sensor.id} className="hover:bg-bg/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-text">{sensor.code}</p>
                        <p className="text-xs text-text-muted">{sensor.label}</p>
                      </td>
                      <td className="px-4 py-3 text-text">{sensor.region_name}</td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          status={sensor.is_offline ? 'offline' : 'aman'}
                          label={sensor.is_offline ? 'Offline' : 'Aktif'}
                        />
                      </td>
                      <td className="px-4 py-3 text-xs text-text-muted">
                        {sensor.last_seen ? formatTimestampWib(sensor.last_seen) : 'Belum ada'}
                      </td>
                      <td className="px-4 py-3 text-text">{sensor.interval} detik</td>
                      <td className="px-4 py-3">
                        {sensor.is_simulated ? (
                          <SimulationBadge isSimulated />
                        ) : (
                          <span className="text-xs font-medium text-text">Sensor nyata</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <code className="rounded bg-bg px-2 py-0.5 text-xs text-text">
                          {sensor.key_prefix}
                        </code>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => {
                            setRotatedKey(null);
                            setRotateError(null);
                            setSelectedSensor(sensor);
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-primary px-3 py-1 text-xs font-semibold text-primary hover:bg-primary-soft"
                        >
                          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Putar ulang kunci</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Kartu HP (360px+) */}
            <div className="space-y-3 md:hidden">
              {sensors.map((sensor) => (
                <article
                  key={sensor.id}
                  className="space-y-3 rounded-lg border border-primary-soft bg-surface p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-text">
                        {sensor.code} · {sensor.label}
                      </h2>
                      <p className="text-xs text-text-muted">{sensor.region_name}</p>
                    </div>
                    <StatusBadge
                      status={sensor.is_offline ? 'offline' : 'aman'}
                      label={sensor.is_offline ? 'Offline' : 'Aktif'}
                    />
                  </div>

                  <dl className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-text-muted">Data terakhir</dt>
                      <dd className="font-medium text-text">
                        {sensor.last_seen ? formatTimestampWib(sensor.last_seen) : 'Belum ada'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-text-muted">Interval &amp; Kunci</dt>
                      <dd className="font-medium text-text">
                        {sensor.interval} dtk · <code>{sensor.key_prefix}</code>
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary-soft pt-3">
                    {sensor.is_simulated ? (
                      <SimulationBadge isSimulated />
                    ) : (
                      <span className="text-xs font-medium text-text">Sensor nyata</span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setRotatedKey(null);
                        setRotateError(null);
                        setSelectedSensor(sensor);
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-primary px-3 py-1.5 text-sm font-semibold text-primary hover:bg-primary-soft"
                    >
                      <KeyRound className="h-4 w-4" aria-hidden="true" />
                      <span>Putar ulang kunci</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        <RotateSensorKeyModal
          sensor={selectedSensor}
          newDeviceKey={rotatedKey}
          isSubmitting={isRotating}
          serverError={rotateError}
          onConfirm={handleConfirmRotate}
          onClose={() => {
            setSelectedSensor(null);
            setRotatedKey(null);
            setRotateError(null);
          }}
        />
      </div>
    </AppLayout>
  );
}
