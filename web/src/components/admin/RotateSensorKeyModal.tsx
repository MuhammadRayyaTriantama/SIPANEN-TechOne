import { Check, Copy, KeyRound, ShieldAlert, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AdminSensorItem } from '../../services/types';

interface RotateSensorKeyModalProps {
  sensor: AdminSensorItem | null;
  newDeviceKey: string | null;
  isSubmitting: boolean;
  serverError: string | null;
  onConfirm: (sensorCode: string) => Promise<void>;
  onClose: () => void;
}

/**
 * Modal konfirmasi putar ulang kunci perangkat sensor (Bagian 6 & 13).
 * Kunci baru hanya ditampilkan sekali setelah rotasi berhasil.
 */
export function RotateSensorKeyModal({
  sensor,
  newDeviceKey,
  isSubmitting,
  serverError,
  onConfirm,
  onClose,
}: RotateSensorKeyModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [sensor, newDeviceKey]);

  useEffect(() => {
    if (!sensor) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [sensor, isSubmitting, onClose]);

  if (!sensor) return null;

  async function handleCopy() {
    if (!newDeviceKey) return;
    try {
      await navigator.clipboard.writeText(newDeviceKey);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rotate-key-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-text/50 p-4"
    >
      <div className="w-full max-w-md rounded-lg border border-primary-soft bg-surface p-5 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            {newDeviceKey ? (
              <KeyRound className="h-5 w-5 text-primary" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-status-risk" aria-hidden="true" />
            )}
            <h2 id="rotate-key-modal-title" className="text-lg font-bold text-text">
              {newDeviceKey ? 'Kunci Perangkat Baru Dibuat' : 'Konfirmasi Putar Ulang Kunci'}
            </h2>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Tutup dialog"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-text-muted hover:bg-primary-soft hover:text-text"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-1 text-sm text-text-muted">
          Titik sensor: <span className="font-semibold text-text">{sensor.code}</span> (
          {sensor.label}, {sensor.region_name})
        </p>

        {serverError ? (
          <div
            role="alert"
            className="mt-3 rounded-md bg-status-risk px-3 py-2 text-sm text-on-primary"
          >
            {serverError}
          </div>
        ) : null}

        {newDeviceKey ? (
          <div className="mt-4 space-y-3">
            <div className="rounded-md border border-status-attention bg-status-attention/20 p-3 text-sm text-text">
              Salin dan simpan kunci ini sekarang. Kunci perangkat{' '}
              <strong>hanya tampil sekali</strong> dan tidak dapat dilihat kembali setelah jendela
              ini ditutup.
            </div>

            <div>
              <p className="text-xs font-medium text-text-muted">
                Kunci Perangkat Baru (X-Device-Key)
              </p>
              <div className="mt-1 flex items-center gap-2 rounded-md border border-primary-soft bg-bg p-2.5">
                <code className="break-all text-sm font-semibold text-text">{newDeviceKey}</code>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  void handleCopy();
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-soft"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Salin Kunci</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover"
              >
                Selesai &amp; Tutup
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <p className="text-sm text-text">
              Memutar ulang kunci akan segera <strong>mencabut kunci lama</strong> (awalan{' '}
              <code>{sensor.key_prefix}</code>). Simulator atau perangkat sensor harus diperbarui
              memakai kunci baru agar pengiriman data tetap diterima.
            </p>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center rounded-md border border-neutral px-4 py-2 text-sm font-semibold text-text hover:bg-primary-soft"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  void onConfirm(sensor.code);
                }}
                className="inline-flex min-h-[44px] items-center rounded-md bg-status-risk px-4 py-2 text-sm font-semibold text-on-primary hover:opacity-90 disabled:opacity-60"
              >
                {isSubmitting ? 'Memproses...' : 'Ya, Putar Ulang Kunci'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
