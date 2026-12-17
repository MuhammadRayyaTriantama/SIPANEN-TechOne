import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { ApiClientError } from '../../services/apiClient';
import type { AuditLogItem, AuditOutcome } from '../../services/types';
import { formatTimestampWib } from '../../utils/formatters';
import { PaginationControls } from '../PaginationControls';
import { StatusBadge, type StatusBadgeVariant } from '../StatusBadge';

const PAGE_SIZE = 20;

const OUTCOME_MAP: Record<AuditOutcome, { variant: StatusBadgeVariant; label: string }> = {
  success: { variant: 'aman', label: 'Berhasil' },
  denied: { variant: 'perhatian', label: 'Ditolak' },
  error: { variant: 'risiko_tinggi', label: 'Error' },
};

interface AdminAuditLogsTabProps {
  onSimulatedChange: (isSimulated: boolean) => void;
}

/** Tab daftar Audit Log sistem untuk Admin (/admin/audit, Bagian 5 & 13) */
export function AdminAuditLogsTab({ onSimulatedChange }: AdminAuditLogsTabProps) {
  const [actionFilter, setActionFilter] = useState('');
  const [actorFilter, setActorFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<AuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await adminService.getAuditLogs({
        action: actionFilter.trim() || undefined,
        actor: actorFilter.trim() || undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
        page,
        pageSize: PAGE_SIZE,
      });
      setItems(res.data);
      setTotal(res.meta.total ?? res.data.length);
      onSimulatedChange(Boolean(res.meta.data_simulasi));
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError ? err.message : 'Gagal memuat audit log. Silakan coba lagi.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [actionFilter, actorFilter, fromDate, toDate, page, onSimulatedChange]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 rounded-lg border border-primary-soft bg-surface p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="audit-action-filter" className="block text-sm font-medium text-text">
            Aksi
          </label>
          <input
            id="audit-action-filter"
            type="text"
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            placeholder="misal: record.update"
            className="mt-1 block min-h-[44px] w-full rounded-md border border-neutral bg-surface px-3 py-2 text-base text-text"
          />
        </div>

        <div>
          <label htmlFor="audit-actor-filter" className="block text-sm font-medium text-text">
            Pelaku
          </label>
          <input
            id="audit-actor-filter"
            type="text"
            value={actorFilter}
            onChange={(e) => {
              setActorFilter(e.target.value);
              setPage(1);
            }}
            placeholder="username atau kode sensor"
            className="mt-1 block min-h-[44px] w-full rounded-md border border-neutral bg-surface px-3 py-2 text-base text-text"
          />
        </div>

        <div>
          <label htmlFor="audit-from-filter" className="block text-sm font-medium text-text">
            Dari Tanggal
          </label>
          <input
            id="audit-from-filter"
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="mt-1 block min-h-[44px] w-full rounded-md border border-neutral bg-surface px-3 py-2 text-base text-text"
          />
        </div>

        <div>
          <label htmlFor="audit-to-filter" className="block text-sm font-medium text-text">
            Sampai Tanggal
          </label>
          <input
            id="audit-to-filter"
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="mt-1 block min-h-[44px] w-full rounded-md border border-neutral bg-surface px-3 py-2 text-base text-text"
          />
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
              void loadLogs();
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-surface px-3 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Coba lagi</span>
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div role="status" aria-label="Memuat audit log" className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-14 animate-pulse rounded-lg border border-primary-soft bg-surface"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <section className="rounded-lg border border-primary-soft bg-surface p-6 text-center shadow-sm">
          <p className="text-base font-medium text-text">
            Tidak ada catatan audit log pada filter ini.
          </p>
        </section>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-lg border border-primary-soft bg-surface shadow-sm md:block">
            <table className="min-w-full divide-y divide-primary-soft text-left text-sm">
              <thead className="bg-primary-soft/60 text-xs font-semibold uppercase tracking-wide text-text">
                <tr>
                  <th className="px-4 py-3">Waktu (WIB)</th>
                  <th className="px-4 py-3">Pelaku</th>
                  <th className="px-4 py-3">Aksi</th>
                  <th className="px-4 py-3">Objek</th>
                  <th className="px-4 py-3">Hasil</th>
                  <th className="px-4 py-3">Alamat IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-soft">
                {items.map((item) => {
                  const badge = OUTCOME_MAP[item.outcome];
                  return (
                    <tr key={item.id} className="hover:bg-bg/60">
                      <td className="px-4 py-3 text-xs text-text-muted">
                        {formatTimestampWib(item.occurred_at)}
                      </td>
                      <td className="px-4 py-3 font-medium text-text">{item.actor_label}</td>
                      <td className="px-4 py-3">
                        <code className="rounded bg-bg px-2 py-0.5 text-xs text-text">
                          {item.action}
                        </code>
                      </td>
                      <td className="px-4 py-3 text-xs text-text-muted">
                        {item.resource_type}: <span className="text-text">{item.resource_id}</span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={badge.variant} label={badge.label} />
                      </td>
                      <td className="px-4 py-3 text-xs text-text-muted">{item.ip}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {items.map((item) => {
              const badge = OUTCOME_MAP[item.outcome];
              return (
                <article
                  key={item.id}
                  className="space-y-2 rounded-lg border border-primary-soft bg-surface p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <code className="rounded bg-bg px-2 py-0.5 text-xs font-semibold text-text">
                      {item.action}
                    </code>
                    <StatusBadge status={badge.variant} label={badge.label} />
                  </div>
                  <p className="text-sm font-medium text-text">
                    Pelaku: {item.actor_label} · IP: {item.ip}
                  </p>
                  <p className="text-xs text-text-muted">
                    {item.resource_type}: {item.resource_id}
                  </p>
                  <p className="text-xs text-text-muted">{formatTimestampWib(item.occurred_at)}</p>
                </article>
              );
            })}
          </div>

          <PaginationControls
            page={page}
            totalPages={totalPages}
            ariaLabel="Navigasi halaman audit log"
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
