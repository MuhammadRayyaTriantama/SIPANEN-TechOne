import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { DataTimestamp } from '../components/DataTimestamp';
import { ReportHandlerPanel } from '../components/ReportHandlerPanel';
import { ReportStatusBadge } from '../components/ReportStatusBadge';
import { SimulationBadge } from '../components/SimulationBadge';
import { useAuth } from '../contexts/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { reportService } from '../services/reportService';
import type { ReportDetailItem } from '../services/types';
import { REPORT_DATA_TYPE_LABELS } from '../utils/reportLabels';

// Halaman Detail laporan ketidaksesuaian data (F-03 k-l, wireframe Bagian 6)
export function ReportDetailPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const isHandler = user?.role === 'penyuluh' || user?.role === 'admin';

  const [report, setReport] = useState<ReportDetailItem | null>(null);
  const [isSimulated, setIsSimulated] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadDetail = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (!silent) setIsLoading(true);
      setNotFound(false);
      setErrorMessage(null);
      try {
        const res = await reportService.getReportById(id);
        setReport(res.data);
        setIsSimulated(Boolean(res.meta.data_simulasi));
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 404) {
          setNotFound(true);
        } else {
          setErrorMessage(
            err instanceof ApiClientError
              ? err.message
              : 'Gagal memuat detail laporan. Silakan coba lagi.',
          );
        }
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    void loadDetail(false);
  }, [loadDetail]);

  const canRecalculate =
    user?.role === 'admin' ||
    Boolean(
      user?.role === 'penyuluh' && report && user.assigned_region_ids.includes(report.region_id),
    );

  return (
    <AppLayout isSimulated={isSimulated}>
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          to="/laporan"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-base font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke daftar laporan</span>
        </Link>

        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-status-risk px-4 py-3 text-base text-on-primary"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        {isLoading ? (
          <div role="status" aria-label="Memuat detail laporan" className="space-y-4">
            <div className="h-32 animate-pulse rounded-lg border border-primary-soft bg-surface" />
            <div className="h-48 animate-pulse rounded-lg border border-primary-soft bg-surface" />
          </div>
        ) : notFound || !report ? (
          <section className="rounded-lg border border-primary-soft bg-surface p-6 shadow-sm">
            <h1 className="text-xl font-bold text-text">Laporan Tidak Ditemukan</h1>
            <p className="mt-2 text-base text-text-muted">
              Laporan tidak ditemukan atau di luar wilayah kewenangan Anda.
            </p>
          </section>
        ) : (
          <>
            <section className="rounded-lg border border-primary-soft bg-surface p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-text">
                    Detail Laporan — {REPORT_DATA_TYPE_LABELS[report.data_type]}
                  </h1>
                  <p className="mt-1 text-base text-text-muted">
                    {report.region_name}
                    {report.commodity_name ? ` · ${report.commodity_name}` : ''}
                    {report.sensor_code ? ` · Titik ${report.sensor_code}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ReportStatusBadge status={report.status} />
                  <SimulationBadge isSimulated={isSimulated} />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-text-muted">
                <DataTimestamp dataAt={report.created_at} prefix="Dikirim" />
                {isHandler && report.reporter_name ? (
                  <span>Pelapor: {report.reporter_name}</span>
                ) : null}
              </div>

              <dl className="mt-5 space-y-4">
                <div>
                  <dt className="text-sm font-semibold text-text-muted">Yang tampil di website</dt>
                  <dd className="mt-1 rounded-md bg-bg p-3 text-base text-text">
                    {report.shown_text}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-semibold text-text-muted">
                    Kondisi sebenarnya di lapangan
                  </dt>
                  <dd className="mt-1 rounded-md bg-bg p-3 text-base text-text">
                    {report.actual_text}
                  </dd>
                </div>
                {report.suggested_value ? (
                  <div>
                    <dt className="text-sm font-semibold text-text-muted">Nilai menurut pelapor</dt>
                    <dd className="mt-1 rounded-md bg-bg p-3 text-base text-text">
                      {report.suggested_value}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>

            {/* Potret data saat dilaporkan (disimpan server) */}
            <section
              aria-labelledby="potret-heading"
              className="rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
            >
              <h2 id="potret-heading" className="text-lg font-semibold text-text">
                Potret Data Saat Dilaporkan
              </h2>
              <div className="mt-3 rounded-md bg-primary-soft p-4">
                <p className="text-sm font-semibold text-text">{report.shown_snapshot.label}</p>
                <p className="mt-1 text-base text-text">{report.shown_snapshot.value_summary}</p>
                <div className="mt-2">
                  <DataTimestamp dataAt={report.shown_snapshot.data_at} />
                </div>
              </div>
            </section>

            {isHandler ? (
              <ReportHandlerPanel
                report={report}
                canRecalculate={canRecalculate}
                onUpdated={() => loadDetail(true)}
              />
            ) : (
              <section
                aria-labelledby="tindak-lanjut-heading"
                className="rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
              >
                <h2 id="tindak-lanjut-heading" className="text-lg font-semibold text-text">
                  Status &amp; Catatan Penanganan
                </h2>
                <div className="mt-3 flex items-center gap-2">
                  <ReportStatusBadge status={report.status} />
                </div>
                <p className="mt-3 text-base text-text">
                  {report.handler_note
                    ? report.handler_note
                    : 'Belum ada catatan penanganan dari penyuluh wilayah.'}
                </p>
              </section>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
