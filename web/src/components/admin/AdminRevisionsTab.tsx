import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { ApiClientError } from '../../services/apiClient';
import type { RecordRevisionItem } from '../../services/types';
import { formatTimestampWib } from '../../utils/formatters';
import { PaginationControls } from '../PaginationControls';
import { StatusBadge } from '../StatusBadge';

const PAGE_SIZE = 20;

function formatValuesSummary(values: Record<string, unknown> | null): string {
  if (!values || Object.keys(values).length === 0) return '—';
  return Object.entries(values)
    .map(([key, val]) => `${key}: ${String(val)}`)
    .join(', ');
}

interface AdminRevisionsTabProps {
  onSimulatedChange: (isSimulated: boolean) => void;
}

/** Tab riwayat revisi koreksi catatan panen khusus Admin (/admin/audit?tab=revisi, TC-AKS-23) */
export function AdminRevisionsTab({ onSimulatedChange }: AdminRevisionsTabProps) {
  const [recordIdFilter, setRecordIdFilter] = useState('');
  const [editorFilter, setEditorFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<RecordRevisionItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadRevisions = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await adminService.getRecordRevisions({
        recordId: recordIdFilter.trim() || undefined,
        editor: editorFilter.trim() || undefined,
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
        err instanceof ApiClientError
          ? err.message
          : 'Gagal memuat revisi catatan panen. Silakan coba lagi.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [recordIdFilter, editorFilter, fromDate, toDate, page, onSimulatedChange]);

  useEffect(() => {
    void loadRevisions();
  }, [loadRevisions]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 rounded-lg border border-primary-soft bg-surface p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="rev-record-filter" className="block text-sm font-medium text-text">
            ID Catatan Panen
          </label>
          <input
            id="rev-record-filter"
            type="text"
            value={recordIdFilter}
            onChange={(e) => {
              setRecordIdFilter(e.target.value);
              setPage(1);
            }}
            placeholder="misal: rec-01"
            className="mt-1 block min-h-[44px] w-full rounded-md border border-neutral bg-surface px-3 py-2 text-base text-text"
          />
        </div>

        <div>
          <label htmlFor="rev-editor-filter" className="block text-sm font-medium text-text">
            Pengubah
          </label>
          <input
            id="rev-editor-filter"
            type="text"
            value={editorFilter}
            onChange={(e) => {
              setEditorFilter(e.target.value);
              setPage(1);
            }}
            placeholder="username penyuluh/admin"
            className="mt-1 block min-h-[44px] w-full rounded-md border border-neutral bg-surface px-3 py-2 text-base text-text"
          />
        </div>

        <div>
          <label htmlFor="rev-from-filter" className="block text-sm font-medium text-text">
            Dari Tanggal
          </label>
          <input
            id="rev-from-filter"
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
          <label htmlFor="rev-to-filter" className="block text-sm font-medium text-text">
            Sampai Tanggal
          </label>
          <input
            id="rev-to-filter"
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
              void loadRevisions();
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-surface px-3 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Coba lagi</span>
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div role="status" aria-label="Memuat revisi catatan panen" className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-20 animate-pulse rounded-lg border border-primary-soft bg-surface"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <section className="rounded-lg border border-primary-soft bg-surface p-6 text-center shadow-sm">
          <p className="text-base font-medium text-text">
            Tidak ada revisi catatan panen pada filter ini.
          </p>
        </section>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-lg border border-primary-soft bg-surface shadow-sm md:block">
            <table className="min-w-full divide-y divide-primary-soft text-left text-sm">
              <thead className="bg-primary-soft/60 text-xs font-semibold uppercase tracking-wide text-text">
                <tr>
                  <th className="px-4 py-3">Waktu (WIB)</th>
                  <th className="px-4 py-3">ID Catatan</th>
                  <th className="px-4 py-3">Pengubah &amp; Aksi</th>
                  <th className="px-4 py-3">Alasan Wajib</th>
                  <th className="px-4 py-3">Nilai Lama</th>
                  <th className="px-4 py-3">Nilai Baru</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-soft">
                {items.map((item) => (
                  <tr key={item.id} className="align-top hover:bg-bg/60">
                    <td className="px-4 py-3 text-xs text-text-muted">
                      {formatTimestampWib(item.edited_at)}
                    </td>
                    <td className="px-4 py-3">
                      <code className="rounded bg-bg px-2 py-0.5 text-xs text-text">
                        {item.record_id}
                      </code>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-text">{item.editor}</p>
                      <div className="mt-1">
                        <StatusBadge
                          status={item.action === 'delete' ? 'risiko_tinggi' : 'informasi'}
                          label={item.action === 'delete' ? 'Hapus lunak' : 'Ubah'}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-text">{item.reason}</td>
                    <td className="px-4 py-3 text-xs text-text-muted">
                      {formatValuesSummary(item.old_values)}
                    </td>
                    <td className="px-4 py-3 text-xs text-text">
                      {formatValuesSummary(item.new_values)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {items.map((item) => (
              <article
                key={item.id}
                className="space-y-2 rounded-lg border border-primary-soft bg-surface p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <code className="rounded bg-bg px-2 py-0.5 text-xs font-semibold text-text">
                      {item.record_id}
                    </code>
                    <p className="mt-1 text-sm font-medium text-text">Oleh: {item.editor}</p>
                  </div>
                  <StatusBadge
                    status={item.action === 'delete' ? 'risiko_tinggi' : 'informasi'}
                    label={item.action === 'delete' ? 'Hapus lunak' : 'Ubah'}
                  />
                </div>
                <p className="text-sm text-text">Alasan: {item.reason}</p>
                <p className="text-xs text-text-muted">
                  Lama: {formatValuesSummary(item.old_values)}
                </p>
                <p className="text-xs text-text">Baru: {formatValuesSummary(item.new_values)}</p>
                <p className="text-xs text-text-muted">{formatTimestampWib(item.edited_at)}</p>
              </article>
            ))}
          </div>

          <PaginationControls
            page={page}
            totalPages={totalPages}
            ariaLabel="Navigasi halaman revisi catatan"
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
