import { AlertTriangle, CheckCircle2, ExternalLink, RefreshCw } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiClientError } from '../services/apiClient';
import { reportService } from '../services/reportService';
import type { ReportDetailItem, ReportStatus } from '../services/types';
import { REPORT_STATUS_OPTIONS } from '../utils/reportLabels';
import { FieldErrorText } from './FieldErrorText';

interface ReportHandlerPanelProps {
  report: ReportDetailItem;
  canRecalculate: boolean;
  onUpdated: () => Promise<void>;
}

/** Panel penanganan laporan dan tombol "Hitung ulang wilayah ini" khusus Penyuluh & Admin (F-03 k) */
export function ReportHandlerPanel({ report, canRecalculate, onUpdated }: ReportHandlerPanelProps) {
  const [status, setStatus] = useState<ReportStatus>(report.status);
  const [handlerNote, setHandlerNote] = useState(report.handler_note ?? '');
  const [noteError, setNoteError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [isRecalculating, setIsRecalculating] = useState(false);
  const [recalcMessage, setRecalcMessage] = useState<string | null>(null);
  const [recalcError, setRecalcError] = useState<string | null>(null);

  const needsNote = status === 'selesai' || status === 'ditutup_tanpa_perubahan';

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setSuccessMessage(null);

    if (needsNote && handlerNote.trim().length < 5) {
      setNoteError('Catatan penanganan wajib diisi minimal 5 karakter');
      return;
    }

    setNoteError(null);
    setIsSaving(true);
    try {
      await reportService.updateReport(report.id, {
        status,
        handler_note: handlerNote.trim() || undefined,
      });
      await onUpdated();
      setSuccessMessage('Status dan catatan penanganan laporan berhasil disimpan.');
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal menyimpan penanganan laporan. Silakan coba lagi.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRecalculate() {
    setRecalcMessage(null);
    setRecalcError(null);
    setIsRecalculating(true);
    try {
      await reportService.recalculateRegion(report.region_id, report.commodity_id);
      setRecalcMessage(
        `Hitung ulang prediksi panen dan estimasi harga untuk ${report.region_name} telah dijalankan dengan rumus tetap.`,
      );
    } catch (err) {
      setRecalcError(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal menjalankan hitung ulang wilayah. Silakan coba lagi.',
      );
    } finally {
      setIsRecalculating(false);
    }
  }

  const relatedRecordLink = report.record_id
    ? `/input-panen/${report.record_id}/ubah`
    : report.data_type === 'hasil_panen'
      ? '/input-panen/riwayat'
      : null;

  return (
    <section
      aria-labelledby="penanganan-heading"
      className="rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
    >
      <h2 id="penanganan-heading" className="text-lg font-semibold text-text">
        Penanganan Laporan
      </h2>

      {/* Aksi cepat: hitung ulang wilayah dan tautan catatan panen terkait */}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {canRecalculate ? (
          <button
            type="button"
            disabled={isRecalculating}
            onClick={() => {
              void handleRecalculate();
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-primary bg-surface px-4 py-2 text-base font-medium text-primary hover:bg-primary-soft disabled:opacity-60"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>{isRecalculating ? 'Menghitung ulang...' : 'Hitung ulang wilayah ini'}</span>
          </button>
        ) : null}

        {relatedRecordLink ? (
          <Link
            to={relatedRecordLink}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-neutral bg-surface px-4 py-2 text-base font-medium text-text hover:bg-primary-soft"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span>
              {report.record_id ? 'Buka catatan panen terkait' : 'Lihat riwayat catatan panen'}
            </span>
          </Link>
        ) : null}
      </div>

      {recalcMessage ? (
        <div
          role="status"
          className="mt-3 flex items-start gap-2 rounded-md bg-status-safe px-3 py-2.5 text-sm font-medium text-on-primary"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{recalcMessage}</span>
        </div>
      ) : null}

      {recalcError ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-md bg-status-risk px-3 py-2.5 text-sm font-medium text-on-primary"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{recalcError}</span>
        </div>
      ) : null}

      <form onSubmit={handleSave} className="mt-5 space-y-4" noValidate>
        <div>
          <label htmlFor="handler-status" className="block text-base font-medium text-text">
            Status Laporan
          </label>
          <select
            id="handler-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as ReportStatus);
              if (noteError) setNoteError(null);
            }}
            disabled={isSaving}
            className="mt-1 min-h-[44px] w-full max-w-sm rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
          >
            {REPORT_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="handler-note" className="block text-base font-medium text-text">
            Catatan Penanganan {needsNote ? '(wajib)' : '(opsional)'}
          </label>
          <textarea
            id="handler-note"
            rows={3}
            maxLength={1000}
            value={handlerNote}
            onChange={(e) => {
              setHandlerNote(e.target.value);
              if (noteError) setNoteError(null);
            }}
            placeholder="Jelaskan hasil pemeriksaan atau tindakan yang dilakukan"
            aria-invalid={Boolean(noteError)}
            aria-describedby={noteError ? 'handler-note-error' : undefined}
            disabled={isSaving}
            className="mt-1 block w-full rounded-md border border-neutral bg-surface px-3 py-2 text-base text-text"
          />
          <FieldErrorText id="handler-note-error" message={noteError ?? undefined} />
        </div>

        {submitError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md bg-status-risk px-3 py-2.5 text-sm font-medium text-on-primary"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-md bg-status-safe px-3 py-2.5 text-sm font-medium text-on-primary"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-5 py-2.5 text-base font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
        >
          {isSaving ? 'Menyimpan...' : 'Simpan Penanganan'}
        </button>
      </form>
    </section>
  );
}
