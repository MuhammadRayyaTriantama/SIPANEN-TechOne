import { Link } from 'react-router-dom';
import type { ReportListItem } from '../services/types';
import { REPORT_DATA_TYPE_LABELS } from '../utils/reportLabels';
import { DataTimestamp } from './DataTimestamp';
import { ReportStatusBadge } from './ReportStatusBadge';

interface ReportListViewProps {
  reports: ReportListItem[];
  showReporterName: boolean;
}

/** Daftar laporan data: tabel desktop dan kartu responsif HP (360px+) */
export function ReportListView({ reports, showReporterName }: ReportListViewProps) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-lg border border-primary-soft bg-surface shadow-sm md:block">
        <table className="w-full border-collapse text-left text-base">
          <thead>
            <tr className="border-b border-primary-soft bg-primary-soft text-sm font-semibold text-text">
              <th className="px-4 py-3">Jenis Data</th>
              <th className="px-4 py-3">Wilayah</th>
              {showReporterName ? <th className="px-4 py-3">Pelapor</th> : null}
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Dikirim</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-soft">
            {reports.map((report) => (
              <tr key={report.id} className="hover:bg-bg">
                <td className="px-4 py-3 text-sm">
                  <div className="font-semibold text-text">
                    {REPORT_DATA_TYPE_LABELS[report.data_type]}
                  </div>
                  {report.commodity_name ? (
                    <div className="text-xs text-text-muted">{report.commodity_name}</div>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-sm text-text">{report.region_name}</td>
                {showReporterName ? (
                  <td className="px-4 py-3 text-sm text-text">{report.reporter_name ?? '—'}</td>
                ) : null}
                <td className="px-4 py-3">
                  <ReportStatusBadge status={report.status} />
                </td>
                <td className="px-4 py-3">
                  <DataTimestamp dataAt={report.created_at} prefix="Dikirim" />
                </td>
                <td className="px-4 py-3">
                  <Link
                    to={`/laporan/${report.id}`}
                    className="inline-flex min-h-[38px] items-center rounded-md border border-primary px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary-soft"
                  >
                    Lihat Detail
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {reports.map((report) => (
          <article
            key={report.id}
            className="rounded-lg border border-primary-soft bg-surface p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-text">
                  {REPORT_DATA_TYPE_LABELS[report.data_type]}
                </h2>
                <p className="text-sm text-text-muted">
                  {report.region_name}
                  {report.commodity_name ? ` · ${report.commodity_name}` : ''}
                </p>
              </div>
              <ReportStatusBadge status={report.status} />
            </div>

            {showReporterName && report.reporter_name ? (
              <p className="mt-2 text-sm text-text-muted">Pelapor: {report.reporter_name}</p>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <DataTimestamp dataAt={report.created_at} prefix="Dikirim" />
              <Link
                to={`/laporan/${report.id}`}
                className="inline-flex min-h-[40px] items-center rounded-md border border-primary px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary-soft"
              >
                Lihat Detail
              </Link>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
