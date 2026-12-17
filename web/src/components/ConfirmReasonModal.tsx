import { AlertTriangle, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { cn } from '../utils/cn';
import { validateReason } from '../utils/harvestValidation';
import { FieldErrorText } from './FieldErrorText';

interface ConfirmReasonModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  reasonLabel: string;
  reasonPlaceholder?: string;
  confirmLabel: string;
  confirmTone?: 'risk' | 'primary';
  isSubmitting?: boolean;
  serverError?: string | null;
  onCancel: () => void;
  onConfirm: (reason: string) => void | Promise<void>;
}

/**
 * Modal konfirmasi aksesibel dengan kolom alasan wajib minimal 5 karakter.
 * Dipakai untuk hapus lunak catatan panen (T-11) dan Tarik kembali / Loloskan hasil (T-13).
 */
export function ConfirmReasonModal({
  isOpen,
  title,
  description,
  reasonLabel,
  reasonPlaceholder = 'Tulis alasan minimal 5 karakter',
  confirmLabel,
  confirmTone = 'risk',
  isSubmitting = false,
  serverError = null,
  onCancel,
  onConfirm,
}: ConfirmReasonModalProps) {
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setReason('');
      setReasonError(null);
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isSubmitting) {
        onCancel();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isSubmitting, onCancel]);

  if (!isOpen) return null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = validateReason(reason);
    if (validationError) {
      setReasonError(validationError);
      return;
    }
    setReasonError(null);
    void onConfirm(reason.trim());
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text/50 px-4 py-6"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-reason-title"
        className="w-full max-w-lg rounded-lg border border-primary-soft bg-surface p-5 shadow-lg sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="confirm-reason-title" className="text-lg font-bold text-text">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            aria-label="Tutup dialog"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-text-muted hover:bg-primary-soft hover:text-text"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2 text-base text-text-muted">{description}</p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <div>
            <label htmlFor="modal-reason-input" className="block text-base font-medium text-text">
              {reasonLabel}
            </label>
            <textarea
              id="modal-reason-input"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (reasonError) setReasonError(null);
              }}
              placeholder={reasonPlaceholder}
              aria-invalid={Boolean(reasonError)}
              aria-describedby={reasonError ? 'modal-reason-error' : undefined}
              disabled={isSubmitting}
              className="mt-1 block w-full rounded-md border border-neutral bg-surface px-3 py-2 text-base text-text"
            />
            <FieldErrorText id="modal-reason-error" message={reasonError ?? undefined} />
          </div>

          {serverError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-status-risk px-3 py-2.5 text-sm font-medium text-on-primary"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="min-h-[44px] rounded-md border border-neutral bg-surface px-4 py-2 text-base font-medium text-text hover:bg-primary-soft disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={cn(
                'min-h-[44px] rounded-md px-4 py-2 text-base font-semibold text-on-primary disabled:opacity-60',
                confirmTone === 'risk'
                  ? 'bg-status-risk hover:opacity-90'
                  : 'bg-primary hover:bg-primary-hover',
              )}
            >
              {isSubmitting ? 'Memproses...' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
