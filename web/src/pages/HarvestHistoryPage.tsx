import { AlertTriangle, CheckCircle2, Pencil, PlusCircle, RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { ConfirmReasonModal } from '../components/ConfirmReasonModal';
import { HarvestHistoryList } from '../components/HarvestHistoryList';
import { PaginationControls } from '../components/PaginationControls';
import { SimulationBadge } from '../components/SimulationBadge';
import { useAuth } from '../contexts/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { harvestService } from '../services/harvestService';
import type { CommodityItem, ProductionRecordItem } from '../services/types';
import { formatDateId, formatNumberId } from '../utils/formatters';

const PAGE_SIZE = 20;

interface HistoryLocationState {
  flashMessage?: string;
}

// Halaman Riwayat input data panen beserta koreksi Ubah/Hapus untuk Penyuluh & Admin (F-03 c-h)
export function HarvestHistoryPage() {
  const { user } = useAuth();
  const location = useLocation();
  const initialFlash = (location.state as HistoryLocationState | null)?.flashMessage ?? null;

  const canCorrect = user?.role === 'penyuluh' || user?.role === 'admin';
  const canCreateRecord = user?.role === 'petani' || user?.role === 'penyuluh';

  const [commodities, setCommodities] = useState<CommodityItem[]>([]);
  const [selectedCommodityId, setSelectedCommodityId] = useState('');
  const [page, setPage] = useState(1);
  const [records, setRecords] = useState<ProductionRecordItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isSimulated, setIsSimulated] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(initialFlash);

  const [deleteTarget, setDeleteTarget] = useState<ProductionRecordItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void harvestService
      .getCommodities()
      .then((res) => {
        if (!cancelled) setCommodities(res.data);
      })
      .catch(() => {
        // Error ditangani saat memuat catatan
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadRecords = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await harvestService.getRecords({
        page,
        pageSize: PAGE_SIZE,
        commodityId: selectedCommodityId || undefined,
      });
      setRecords(res.data);
      setTotal(res.meta.total ?? res.data.length);
      setIsSimulated(Boolean(res.meta.data_simulasi));
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal memuat riwayat catatan panen. Silakan coba lagi.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, selectedCommodityId]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  async function handleConfirmDelete(reason: string) {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await harvestService.deleteRecord(deleteTarget.id, { reason });
      setDeleteTarget(null);
      setStatusMessage(
        'Catatan panen berhasil dihapus. Prediksi wilayah terdampak sedang dihitung ulang.',
      );
      await loadRecords();
    } catch (err) {
      setDeleteError(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal menghapus catatan panen. Silakan coba lagi.',
      );
    } finally {
      setIsDeleting(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <AppLayout isSimulated={isSimulated}>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text">
              {user?.role === 'admin' ? 'Data Panen' : 'Riwayat Input Panen'}
            </h1>
            <p className="mt-1 text-base text-text-muted">
              {user?.role === 'petani'
                ? 'Daftar catatan hasil panen yang telah Anda kirim.'
                : user?.role === 'penyuluh'
                  ? 'Daftar catatan panen petani di kabupaten penugasan Anda.'
                  : 'Daftar catatan panen petani dari seluruh wilayah DIY.'}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <SimulationBadge isSimulated={isSimulated} />
              <span className="text-sm text-text-muted">Total catatan: {total}</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="w-full sm:w-56">
              <label htmlFor="commodity-filter" className="block text-sm font-medium text-text">
                Filter Komoditas
              </label>
              <select
                id="commodity-filter"
                value={selectedCommodityId}
                onChange={(e) => {
                  setSelectedCommodityId(e.target.value);
                  setPage(1);
                }}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
              >
                <option value="">Semua komoditas</option>
                {commodities.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            {canCreateRecord ? (
              <Link
                to="/input-panen"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2 text-base font-semibold text-on-primary hover:bg-primary-hover"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>Input Data Panen</span>
              </Link>
            ) : null}
          </div>
        </div>

        {statusMessage ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg bg-status-safe px-4 py-3 text-base font-medium text-on-primary"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        ) : null}

        {user?.role === 'petani' ? (
          <p className="rounded-md border border-primary-soft bg-primary-soft px-4 py-2.5 text-sm text-text">
            Jika ada catatan panen yang tidak sesuai, sampaikan melalui{' '}
            <Link to="/laporan/baru" className="font-semibold text-primary underline">
              Laporkan Data Tidak Sesuai
            </Link>{' '}
            agar diperiksa penyuluh wilayah.
          </p>
        ) : null}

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
                void loadRecords();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-surface px-3 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : null}

        {isLoading ? (
          <div role="status" aria-label="Memuat riwayat panen" className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-20 animate-pulse rounded-lg border border-primary-soft bg-surface"
              />
            ))}
          </div>
        ) : records.length === 0 ? (
          <section className="rounded-lg border border-primary-soft bg-surface p-6 text-center shadow-sm">
            <p className="text-base font-medium text-text">
              Belum ada catatan panen untuk filter ini.
            </p>
          </section>
        ) : (
          <>
            <HarvestHistoryList
              records={records}
              showFarmerName={canCorrect}
              renderActions={
                canCorrect
                  ? (rec) => (
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/input-panen/${rec.id}/ubah`}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-primary bg-surface px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary-soft md:min-h-[38px]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Ubah</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteTarget(rec);
                          }}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-status-risk bg-surface px-3 py-1.5 text-sm font-medium text-status-risk hover:bg-status-risk hover:text-on-primary md:min-h-[38px]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    )
                  : undefined
              }
            />

            <PaginationControls
              page={page}
              totalPages={totalPages}
              ariaLabel="Navigasi halaman riwayat"
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <ConfirmReasonModal
        isOpen={Boolean(deleteTarget)}
        title="Hapus Catatan Panen"
        description={
          deleteTarget
            ? `Catatan ${deleteTarget.commodity_name} (${formatNumberId(deleteTarget.quantity_kg, 0)} kg, panen ${formatDateId(deleteTarget.harvest_date)}) milik ${deleteTarget.farmer_name ?? 'petani'} akan dihapus lunak dari daftar dan agregat.`
            : ''
        }
        reasonLabel="Alasan penghapusan"
        confirmLabel="Hapus Catatan"
        confirmTone="risk"
        isSubmitting={isDeleting}
        serverError={deleteError}
        onCancel={() => {
          setDeleteTarget(null);
          setDeleteError(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </AppLayout>
  );
}
