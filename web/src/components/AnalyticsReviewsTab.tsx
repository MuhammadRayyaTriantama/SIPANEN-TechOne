import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { alertsReviewService } from '../services/alertsReviewService';
import { reportService } from '../services/reportService';
import type { AnalyticsReviewItem, AnalyticsReviewType, RegionItem } from '../services/types';
import { ConfirmReasonModal } from './ConfirmReasonModal';
import { PaginationControls } from './PaginationControls';
import { ReviewFiltersBar } from './ReviewFiltersBar';
import { ReviewListView } from './ReviewListView';
import { SimulationBadge } from './SimulationBadge';
import { TermHint } from './TermHint';

const PAGE_SIZE = 20;

interface ModalActionState {
  mode: 'withdraw' | 'approve';
  item: AnalyticsReviewItem;
}

/** Tab "Hasil perlu ditinjau" pada /laporan?tab=tinjau khusus Penyuluh & Admin (Bagian 6 & 18.5) */
export function AnalyticsReviewsTab() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<AnalyticsReviewType | ''>('');
  const [regionFilter, setRegionFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('perlu_ditinjau,ditarik');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<AnalyticsReviewItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isSimulated, setIsSimulated] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const [recalculatingId, setRecalculatingId] = useState<string | null>(null);
  const [modalAction, setModalAction] = useState<ModalActionState | null>(null);
  const [isSubmittingModal, setIsSubmittingModal] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    void alertsReviewService
      .getRegions()
      .then((res) => {
        if (!cancelled) setRegions(res.data);
      })
      .catch(() => {
        // Error ditangani saat memuat antrean
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  const loadReviews = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await alertsReviewService.getReviews({
        type: typeFilter,
        regionId: isAdmin ? regionFilter || undefined : undefined,
        status: statusFilter,
        page,
        pageSize: PAGE_SIZE,
      });
      setItems(res.data);
      setTotal(res.meta.total ?? res.data.length);
      setIsSimulated(Boolean(res.meta.data_simulasi));
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal memuat antrean hasil perlu ditinjau. Silakan coba lagi.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [typeFilter, isAdmin, regionFilter, statusFilter, page]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  async function handleRecalculate(item: AnalyticsReviewItem) {
    setFeedbackMessage(null);
    setErrorMessage(null);
    setRecalculatingId(item.id);
    try {
      await reportService.recalculateRegion(item.region_id, item.commodity_id);
      setFeedbackMessage(
        `Hitung ulang ${item.commodity_name} (${item.region_name}) telah dijalankan dengan rumus tetap.`,
      );
      await loadReviews();
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal menjalankan hitung ulang. Silakan coba lagi.',
      );
    } finally {
      setRecalculatingId(null);
    }
  }

  async function handleConfirmModal(reason: string) {
    if (!modalAction) return;
    setIsSubmittingModal(true);
    setModalError(null);
    try {
      if (modalAction.mode === 'withdraw') {
        await alertsReviewService.withdrawResult(
          modalAction.item.type,
          modalAction.item.id,
          reason,
        );
        setFeedbackMessage(
          `Hasil ${modalAction.item.commodity_name} (${modalAction.item.region_name}) berhasil ditarik kembali.`,
        );
      } else {
        await alertsReviewService.approveResult(modalAction.item.type, modalAction.item.id, reason);
        setFeedbackMessage(
          `Hasil ${modalAction.item.commodity_name} (${modalAction.item.region_name}) berhasil diloloskan menjadi Normal.`,
        );
      }
      setModalAction(null);
      await loadReviews();
    } catch (err) {
      setModalError(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal memproses keputusan tinjauan. Silakan coba lagi.',
      );
    } finally {
      setIsSubmittingModal(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-base text-text-muted">
          Daftar prediksi panen dan estimasi harga yang <TermHint termId="sedang-diperiksa" /> atau
          ditarik. Nilai tidak dapat diketik manual; gunakan Hitung ulang atau keputusan Admin.
        </p>
        <SimulationBadge isSimulated={isSimulated} />
      </div>

      {/* Filter: jenis, wilayah (Admin), dan status (Normal khusus Admin) */}
      <ReviewFiltersBar
        isAdmin={isAdmin}
        regions={regions}
        typeFilter={typeFilter}
        statusFilter={statusFilter}
        regionFilter={regionFilter}
        onTypeChange={(value) => {
          setTypeFilter(value);
          setPage(1);
        }}
        onStatusChange={(value) => {
          setStatusFilter(value);
          setPage(1);
        }}
        onRegionChange={(value) => {
          setRegionFilter(value);
          setPage(1);
        }}
      />

      {feedbackMessage ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg bg-status-safe px-4 py-3 text-base font-medium text-on-primary"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{feedbackMessage}</span>
        </div>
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
              void loadReviews();
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-surface px-3 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Coba lagi</span>
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div role="status" aria-label="Memuat hasil perlu ditinjau" className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-lg border border-primary-soft bg-surface"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <section className="rounded-lg border border-primary-soft bg-surface p-6 text-center shadow-sm">
          <p className="text-base font-medium text-text">
            Tidak ada hasil analitik pada filter ini.
          </p>
        </section>
      ) : (
        <>
          <ReviewListView
            items={items}
            isAdmin={isAdmin}
            recalculatingId={recalculatingId}
            onRecalculate={(item) => {
              void handleRecalculate(item);
            }}
            onWithdraw={(item) => {
              setModalError(null);
              setModalAction({ mode: 'withdraw', item });
            }}
            onApprove={(item) => {
              setModalError(null);
              setModalAction({ mode: 'approve', item });
            }}
          />
          <PaginationControls
            page={page}
            totalPages={totalPages}
            ariaLabel="Navigasi halaman tinjauan analitik"
            onPageChange={setPage}
          />
        </>
      )}

      <ConfirmReasonModal
        isOpen={Boolean(modalAction)}
        title={
          modalAction?.mode === 'withdraw'
            ? 'Tarik Kembali Hasil Analitik'
            : 'Loloskan Hasil Analitik'
        }
        description={
          modalAction
            ? modalAction.mode === 'withdraw'
              ? `Hasil ${modalAction.item.commodity_name} di ${modalAction.item.region_name} akan disembunyikan tanpa angka ("Hasil ditarik, sedang diperiksa") dan peringatan terkait ditutup.`
              : `Hasil ${modalAction.item.commodity_name} di ${modalAction.item.region_name} akan diloloskan apa adanya (tanpa mengubah angka) menjadi status Normal.`
            : ''
        }
        reasonLabel={
          modalAction?.mode === 'withdraw' ? 'Alasan penarikan kembali' : 'Alasan pelolosan hasil'
        }
        confirmLabel={modalAction?.mode === 'withdraw' ? 'Tarik Kembali' : 'Loloskan Hasil'}
        confirmTone={modalAction?.mode === 'withdraw' ? 'risk' : 'primary'}
        isSubmitting={isSubmittingModal}
        serverError={modalError}
        onCancel={() => {
          setModalAction(null);
          setModalError(null);
        }}
        onConfirm={handleConfirmModal}
      />
    </div>
  );
}
