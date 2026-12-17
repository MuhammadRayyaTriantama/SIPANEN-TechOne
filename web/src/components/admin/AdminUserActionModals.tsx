import { KeyRound, MapPin, Shield, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { AdminUserItem, RegionItem, UserRole } from '../../services/types';
import { isValidPassword, PASSWORD_RULE_MESSAGE } from '../../utils/password';
import { FieldErrorText } from '../FieldErrorText';

export type UserModalMode = 'role' | 'password' | 'assignments' | 'toggle_active';

export interface ActiveUserModal {
  mode: UserModalMode;
  target: AdminUserItem;
}

interface AdminUserActionModalsProps {
  modal: ActiveUserModal | null;
  regions: RegionItem[];
  isSubmitting: boolean;
  serverError: string | null;
  onCancel: () => void;
  onConfirmRole: (userId: string, role: UserRole) => Promise<void>;
  onConfirmPassword: (userId: string, tempPassword: string) => Promise<void>;
  onConfirmAssignments: (userId: string, regionIds: string[]) => Promise<void>;
  onConfirmToggleActive: (userId: string, nextActive: boolean) => Promise<void>;
}

/** Modal aksi pengelolaan akun: ubah peran, password sementara, penugasan penyuluh, atau aktif/nonaktif */
export function AdminUserActionModals({
  modal,
  regions,
  isSubmitting,
  serverError,
  onCancel,
  onConfirmRole,
  onConfirmPassword,
  onConfirmAssignments,
  onConfirmToggleActive,
}: AdminUserActionModalsProps) {
  const [role, setRole] = useState<UserRole>('petani');
  const [tempPassword, setTempPassword] = useState('');
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [fieldError, setFieldError] = useState<string | null>(null);

  useEffect(() => {
    if (!modal) return;
    setRole(modal.target.role);
    setTempPassword('');
    setSelectedRegions(modal.target.assigned_region_ids);
    setFieldError(null);
  }, [modal]);

  useEffect(() => {
    if (!modal) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isSubmitting) onCancel();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modal, isSubmitting, onCancel]);

  if (!modal) return null;

  const { mode, target } = modal;
  const assignableRegions = regions.filter((r) => r.has_data);

  function toggleRegion(regionId: string) {
    setSelectedRegions((prev) =>
      prev.includes(regionId) ? prev.filter((id) => id !== regionId) : [...prev, regionId],
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFieldError(null);

    if (mode === 'role') {
      await onConfirmRole(target.id, role);
      return;
    }
    if (mode === 'password') {
      if (!isValidPassword(tempPassword)) {
        setFieldError(PASSWORD_RULE_MESSAGE);
        return;
      }
      await onConfirmPassword(target.id, tempPassword);
      return;
    }
    if (mode === 'assignments') {
      await onConfirmAssignments(target.id, selectedRegions);
      return;
    }
    await onConfirmToggleActive(target.id, !target.is_active);
  }

  const titleMap: Record<UserModalMode, string> = {
    role: 'Ubah Peran Pengguna',
    password: 'Atur Password Sementara',
    assignments: 'Atur Wilayah Penugasan Penyuluh',
    toggle_active: target.is_active ? 'Nonaktifkan Akun' : 'Aktifkan Kembali Akun',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-action-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-text/50 p-4"
    >
      <div className="w-full max-w-md rounded-lg border border-primary-soft bg-surface p-5 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            {mode === 'password' ? (
              <KeyRound className="h-5 w-5 text-primary" aria-hidden="true" />
            ) : mode === 'assignments' ? (
              <MapPin className="h-5 w-5 text-primary" aria-hidden="true" />
            ) : (
              <Shield className="h-5 w-5 text-primary" aria-hidden="true" />
            )}
            <h2 id="user-action-modal-title" className="text-lg font-bold text-text">
              {titleMap[mode]}
            </h2>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            aria-label="Tutup dialog"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-text-muted hover:bg-primary-soft hover:text-text"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-1 text-sm text-text-muted">
          Akun: <span className="font-semibold text-text">{target.full_name}</span> (
          {target.username})
        </p>

        {serverError ? (
          <div
            role="alert"
            className="mt-3 rounded-md bg-status-risk px-3 py-2 text-sm text-on-primary"
          >
            {serverError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          {mode === 'role' ? (
            <div>
              <label htmlFor="edit-user-role" className="block text-sm font-medium text-text">
                Peran Baru
              </label>
              <select
                id="edit-user-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
              >
                <option value="petani">Petani</option>
                <option value="penyuluh">Penyuluh Pertanian</option>
                <option value="pemda">Pemda</option>
                <option value="admin">Administrator</option>
              </select>
              <p className="mt-1 text-xs text-text-muted">
                Perubahan peran langsung berlaku pada permintaan API berikutnya.
              </p>
            </div>
          ) : null}

          {mode === 'password' ? (
            <div>
              <label htmlFor="reset-temp-password" className="block text-sm font-medium text-text">
                Password Sementara Baru
              </label>
              <input
                id="reset-temp-password"
                type="password"
                value={tempPassword}
                onChange={(e) => setTempPassword(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
              />
              <FieldErrorText id="reset-temp-password-error" message={fieldError ?? undefined} />
              <p className="mt-1 text-xs text-text-muted">
                Pengguna wajib mengganti password ini saat masuk berikutnya.
              </p>
            </div>
          ) : null}

          {mode === 'assignments' ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-text">Pilih Kabupaten Penugasan</legend>
              {assignableRegions.map((reg) => (
                <label
                  key={reg.id}
                  className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-md border border-primary-soft px-3 py-2 hover:bg-primary-soft/50"
                >
                  <input
                    type="checkbox"
                    checked={selectedRegions.includes(reg.id)}
                    onChange={() => toggleRegion(reg.id)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span className="text-base text-text">{reg.name}</span>
                </label>
              ))}
            </fieldset>
          ) : null}

          {mode === 'toggle_active' ? (
            <p className="text-sm text-text">
              {target.is_active
                ? 'Akun yang dinonaktifkan tidak dapat masuk dan sesi aktifnya ditolak server.'
                : 'Akun akan diaktifkan kembali sehingga pengguna dapat masuk ke SIPANEN.'}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onCancel}
              className="inline-flex min-h-[44px] items-center rounded-md border border-neutral px-4 py-2 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`inline-flex min-h-[44px] items-center rounded-md px-4 py-2 text-sm font-semibold text-on-primary disabled:opacity-60 ${
                mode === 'toggle_active' && target.is_active
                  ? 'bg-status-risk hover:opacity-90'
                  : 'bg-primary hover:bg-primary-hover'
              }`}
            >
              {isSubmitting ? 'Memproses...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
