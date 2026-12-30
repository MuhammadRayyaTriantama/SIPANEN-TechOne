import { UserPlus, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { CreateAdminUserRequest, RegionItem, UserRole } from '../../services/types';
import { isValidPassword, PASSWORD_RULE_MESSAGE } from '../../utils/password';
import { FieldErrorText } from '../FieldErrorText';

interface AdminCreateUserModalProps {
  isOpen: boolean;
  regions: RegionItem[];
  isSubmitting: boolean;
  serverError: string | null;
  onCancel: () => void;
  onSubmit: (payload: CreateAdminUserRequest) => Promise<void>;
}

const USERNAME_PATTERN = /^[a-z0-9_.]{4,32}$/;

/** Modal pembuatan akun baru oleh Admin (F-08 e, f, g) */
export function AdminCreateUserModal({
  isOpen,
  regions,
  isSubmitting,
  serverError,
  onCancel,
  onSubmit,
}: AdminCreateUserModalProps) {
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('petani');
  const [regionId, setRegionId] = useState('');
  const [phone, setPhone] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) {
      setUsername('');
      setFullName('');
      setRole('petani');
      setRegionId('');
      setPhone('');
      setTempPassword('');
      setErrors({});
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isSubmitting) onCancel();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isSubmitting, onCancel]);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    const normalizedUsername = username.trim().toLowerCase();

    if (!USERNAME_PATTERN.test(normalizedUsername)) {
      nextErrors.username = 'Username harus 4–32 karakter (huruf kecil, angka, titik, atau garis bawah).';
    }
    if (fullName.trim().length < 2) {
      nextErrors.fullName = 'Nama lengkap wajib diisi.';
    }
    if (role === 'petani' && !regionId) {
      nextErrors.regionId = 'Wilayah asal wajib dipilih untuk peran Petani.';
    }
    if (!isValidPassword(tempPassword)) {
      nextErrors.tempPassword = PASSWORD_RULE_MESSAGE;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    await onSubmit({
      username: normalizedUsername,
      full_name: fullName.trim(),
      role,
      region_id: regionId || null,
      phone: phone.trim() || null,
      temp_password: tempPassword,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-user-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-text/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-primary-soft bg-surface p-5 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 id="create-user-modal-title" className="text-lg font-bold text-text">
              Buat Akun Baru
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
          Pengguna baru akan dipaksa mengganti password sementara saat pertama kali masuk.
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
          <div>
            <label htmlFor="create-username" className="block text-sm font-medium text-text">
              Username
            </label>
            <input
              id="create-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="misal: petani_sleman_baru"
              className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
            />
            <FieldErrorText id="create-username-error" message={errors.username} />
          </div>

          <div>
            <label htmlFor="create-full-name" className="block text-sm font-medium text-text">
              Nama Lengkap
            </label>
            <input
              id="create-full-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
            />
            <FieldErrorText id="create-full-name-error" message={errors.fullName} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="create-role" className="block text-sm font-medium text-text">
                Peran
              </label>
              <select
                id="create-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
              >
                <option value="petani">Petani</option>
                <option value="penyuluh">Penyuluh Pertanian</option>
                <option value="pemda">Pemda</option>
                <option value="admin">Administrator</option>
              </select>
            </div>

            <div>
              <label htmlFor="create-region" className="block text-sm font-medium text-text">
                Wilayah Asal {role === 'petani' ? '(Wajib)' : '(Opsional)'}
              </label>
              <select
                id="create-region"
                value={regionId}
                onChange={(e) => setRegionId(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
              >
                <option value="">— Pilih wilayah —</option>
                {regions.map((reg) => (
                  <option key={reg.id} value={reg.id}>
                    {reg.name}
                  </option>
                ))}
              </select>
              <FieldErrorText id="create-region-error" message={errors.regionId} />
            </div>
          </div>

          <div>
            <label htmlFor="create-phone" className="block text-sm font-medium text-text">
              Nomor Telepon (Opsional)
            </label>
            <input
              id="create-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
            />
            <p className="mt-1 text-xs text-text-muted">
              Hanya terlihat oleh pemilik akun pada halaman Akun Saya; tidak tampil di daftar Admin.
            </p>
          </div>

          <div>
            <label htmlFor="create-temp-password" className="block text-sm font-medium text-text">
              Password Sementara
            </label>
            <input
              id="create-temp-password"
              type="password"
              value={tempPassword}
              onChange={(e) => setTempPassword(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
            />
            <FieldErrorText id="create-temp-password-error" message={errors.tempPassword} />
          </div>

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
              className="inline-flex min-h-[44px] items-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Akun'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
