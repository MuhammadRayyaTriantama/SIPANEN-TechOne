import { AlertTriangle, Database, HardDrive, Radio, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AppLayout } from '../components/AppLayout';
import { SimulationBadge } from '../components/SimulationBadge';
import { StatusBadge, type StatusBadgeVariant } from '../components/StatusBadge';
import { adminService } from '../services/adminService';
import { ApiClientError } from '../services/apiClient';
import type { SystemStatusResponse } from '../services/types';
import { formatTimestampWib } from '../utils/formatters';

function getJobBadge(status: string): { variant: StatusBadgeVariant; label: string } {
  const normalized = status.toLowerCase();
  if (normalized === 'success' || normalized === 'ok') {
    return { variant: 'aman', label: 'Berhasil' };
  }
  if (normalized === 'running' || normalized === 'pending') {
    return { variant: 'informasi', label: 'Berjalan' };
  }
  return { variant: 'risiko_tinggi', label: 'Gagal' };
}

/** Halaman Administrasi Status Layanan & Backup Harian (/admin/layanan, Bagian 5, 20 & F-08 i) */
export function AdminServiceStatusPage() {
  const [statusData, setStatusData] = useState<SystemStatusResponse | null>(null);
  const [isSimulated, setIsSimulated] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await adminService.getSystemStatus();
      setStatusData(res.data);
      setIsSimulated(Boolean(res.meta.data_simulasi));
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal memuat status layanan sistem. Silakan coba lagi.',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  return (
    <AppLayout isSimulated={isSimulated}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-text">Admin: Status Layanan</h1>
            <p className="mt-1 text-base text-text-muted">
              Status koneksi database, data sensor masuk terakhir, riwayat job terjadwal, dan
              pencadangan (backup) database harian.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SimulationBadge isSimulated={isSimulated} />
            <button
              type="button"
              onClick={() => {
                void loadStatus();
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
                void loadStatus();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-surface px-3 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : null}

        {isLoading || !statusData ? (
          <div
            role="status"
            aria-label="Memuat status layanan"
            className="grid gap-4 md:grid-cols-3"
          >
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-28 animate-pulse rounded-lg border border-primary-soft bg-surface"
              />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <article className="rounded-lg border border-primary-soft bg-surface p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-text">
                    <Database className="h-5 w-5 text-secondary" aria-hidden="true" />
                    <span>Database</span>
                  </h2>
                  <StatusBadge
                    status={statusData.db_ok ? 'aman' : 'risiko_tinggi'}
                    label={statusData.db_ok ? 'Terhubung' : 'Gangguan'}
                  />
                </div>
                <p className="mt-2 text-sm text-text-muted">
                  {statusData.db_ok
                    ? 'Koneksi PostgreSQL normal dan siap melayani baca/tulis.'
                    : 'Database tidak dapat dijangkau oleh server API.'}
                </p>
              </article>

              <article className="rounded-lg border border-primary-soft bg-surface p-5 shadow-sm">
                <h2 className="flex items-center gap-2 text-base font-semibold text-text">
                  <Radio className="h-5 w-5 text-secondary" aria-hidden="true" />
                  <span>Data Masuk Terakhir</span>
                </h2>
                <p className="mt-2 text-base font-semibold text-text">
                  {statusData.last_ingest_at
                    ? formatTimestampWib(statusData.last_ingest_at)
                    : 'Belum ada data masuk'}
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  Pembacaan terakhir yang diterima melalui jalur ingest sensor.
                </p>
              </article>

              <article className="rounded-lg border border-primary-soft bg-surface p-5 shadow-sm">
                <h2 className="flex items-center gap-2 text-base font-semibold text-text">
                  <HardDrive className="h-5 w-5 text-secondary" aria-hidden="true" />
                  <span>Backup Terakhir</span>
                </h2>
                <p className="mt-2 text-base font-semibold text-text">
                  {statusData.last_backup_at
                    ? formatTimestampWib(statusData.last_backup_at)
                    : 'Belum pernah dijalankan'}
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  Jadwal backup harian pukul 02:00 WIB dengan retensi 7 hari terakhir.
                </p>
              </article>
            </div>

            <section
              aria-label="Riwayat job terjadwal"
              className="space-y-3 rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
            >
              <h2 className="text-lg font-semibold text-text">Job Terjadwal</h2>

              {statusData.jobs.length === 0 ? (
                <p className="text-sm text-text-muted">Belum ada catatan eksekusi job terjadwal.</p>
              ) : (
                <>
                  <div className="hidden overflow-x-auto md:block">
                    <table className="min-w-full divide-y divide-primary-soft text-left text-sm">
                      <thead className="bg-primary-soft/60 text-xs font-semibold uppercase tracking-wide text-text">
                        <tr>
                          <th className="px-4 py-3">Nama Job</th>
                          <th className="px-4 py-3">Mulai (WIB)</th>
                          <th className="px-4 py-3">Selesai (WIB)</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Keterangan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-primary-soft">
                        {statusData.jobs.map((job) => {
                          const badge = getJobBadge(job.status);
                          return (
                            <tr
                              key={`${job.job_name}-${job.started_at}`}
                              className="hover:bg-bg/60"
                            >
                              <td className="px-4 py-3">
                                <code className="rounded bg-bg px-2 py-0.5 text-xs font-semibold text-text">
                                  {job.job_name}
                                </code>
                              </td>
                              <td className="px-4 py-3 text-xs text-text-muted">
                                {formatTimestampWib(job.started_at)}
                              </td>
                              <td className="px-4 py-3 text-xs text-text-muted">
                                {job.finished_at ? formatTimestampWib(job.finished_at) : '—'}
                              </td>
                              <td className="px-4 py-3">
                                <StatusBadge status={badge.variant} label={badge.label} />
                              </td>
                              <td className="px-4 py-3 text-text">{job.message ?? '—'}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="space-y-3 md:hidden">
                    {statusData.jobs.map((job) => {
                      const badge = getJobBadge(job.status);
                      return (
                        <article
                          key={`${job.job_name}-${job.started_at}`}
                          className="space-y-2 rounded-lg border border-primary-soft bg-bg p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <code className="text-xs font-semibold text-text">{job.job_name}</code>
                            <StatusBadge status={badge.variant} label={badge.label} />
                          </div>
                          <p className="text-sm text-text">{job.message ?? '—'}</p>
                          <p className="text-xs text-text-muted">
                            Mulai: {formatTimestampWib(job.started_at)}
                          </p>
                          <p className="text-xs text-text-muted">
                            Selesai: {job.finished_at ? formatTimestampWib(job.finished_at) : '—'}
                          </p>
                        </article>
                      );
                    })}
                  </div>
                </>
              )}
            </section>
          </>
        )}
      </div>
    </AppLayout>
  );
}
