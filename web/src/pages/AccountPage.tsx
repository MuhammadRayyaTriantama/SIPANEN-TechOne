import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageScaffold } from '../components/PageScaffold';
import { useAuth } from '../contexts/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { authService } from '../services/authService';
import type { RegionItem, UserRole } from '../services/types';
import { isValidPassword, PASSWORD_RULE_MESSAGE } from '../utils/password';

const ROLE_LABELS: Record<UserRole, string> = {
  petani: 'Petani',
  penyuluh: 'Penyuluh Pertanian',
  pemda: 'Pemerintah Daerah (Pemda)',
  admin: 'Administrator Sistem',
};

// Halaman Akun Saya (/akun) dan mode wajib ganti password sementara (/akun?wajib=1)
export function AccountPage() {
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isMandatoryMode = Boolean(user?.must_change_password);
  const hasWajibParam = searchParams.get('wajib') === '1';

  // Pastikan URL selalu konsisten /akun?wajib=1 saat must_change_password aktif
  useEffect(() => {
    if (isMandatoryMode && !hasWajibParam) {
      navigate('/akun?wajib=1', { replace: true });
    }
  }, [isMandatoryMode, hasWajibParam, navigate]);

  // Ambil daftar nama wilayah saat mode normal agar wilayah asal/penugasan tampil ramah dibaca
  useEffect(() => {
    if (!user || isMandatoryMode) return;
    let cancelled = false;
    void authService
      .getRegions()
      .then((data) => {
        if (!cancelled) setRegions(data);
      })
      .catch(() => {
        // Biarkan kosong jika gagal memuat daftar nama wilayah
      });
    return () => {
      cancelled = true;
    };
  }, [user, isMandatoryMode]);

  if (!user) return null;

  const regionNameById = (regionId: string | null) => {
    if (!regionId) return '—';
    return regions.find((r) => r.id === regionId)?.name ?? regionId;
  };

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!currentPassword) {
      setErrorMessage('Password saat ini wajib diisi');
      return;
    }
    if (!isValidPassword(newPassword)) {
      setErrorMessage(PASSWORD_RULE_MESSAGE);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Konfirmasi password baru tidak cocok');
      return;
    }

    const wasMandatory = isMandatoryMode;
    setIsSubmitting(true);
    try {
      await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      await refreshProfile();
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      if (wasMandatory) {
        navigate('/dashboard', { replace: true });
      } else {
        setSuccessMessage('Password berhasil diperbarui.');
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Gagal mengganti password. Silakan coba lagi.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageScaffold
      title={isMandatoryMode ? 'Wajib Ganti Password' : 'Akun Saya'}
      description={
        isMandatoryMode
          ? 'Buat password baru sebelum membuka halaman lain di SIPANEN.'
          : 'Lihat informasi profil Anda dan perbarui password akun.'
      }
      hideNavLinks={isMandatoryMode}
      isSimulated={false}
    >
      {isMandatoryMode ? (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2 rounded-md bg-status-attention px-4 py-3 text-base font-medium text-on-status-attention"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>
            Anda masuk dengan password sementara dari Administrator. Silakan ganti password terlebih
            dahulu untuk melanjutkan, atau tekan Keluar.
          </span>
        </div>
      ) : (
        <section aria-labelledby="profil-heading" className="mb-8 rounded-lg bg-bg p-4">
          <h2 id="profil-heading" className="text-lg font-semibold text-text">
            Profil Saya
          </h2>
          <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-text-muted">Nama Lengkap</dt>
              <dd className="text-base font-medium text-text">{user.full_name}</dd>
            </div>
            <div>
              <dt className="text-sm text-text-muted">Username</dt>
              <dd className="text-base font-medium text-text">{user.username}</dd>
            </div>
            <div>
              <dt className="text-sm text-text-muted">Peran</dt>
              <dd className="text-base font-medium text-text">{ROLE_LABELS[user.role]}</dd>
            </div>
            <div>
              <dt className="text-sm text-text-muted">Nomor Telepon (hanya terlihat oleh Anda)</dt>
              <dd className="text-base font-medium text-text">{user.phone ?? 'Belum diisi'}</dd>
            </div>
            {user.region_id ? (
              <div>
                <dt className="text-sm text-text-muted">Wilayah Asal</dt>
                <dd className="text-base font-medium text-text">
                  {regionNameById(user.region_id)}
                </dd>
              </div>
            ) : null}
            {user.role === 'penyuluh' ? (
              <div>
                <dt className="text-sm text-text-muted">Kabupaten Penugasan</dt>
                <dd className="text-base font-medium text-text">
                  {user.assigned_region_ids.length > 0
                    ? user.assigned_region_ids.map((id) => regionNameById(id)).join(', ')
                    : 'Belum ditugaskan'}
                </dd>
              </div>
            ) : null}
          </dl>
        </section>
      )}

      <section aria-labelledby="password-heading" className="max-w-lg">
        <h2 id="password-heading" className="text-lg font-semibold text-text">
          Ganti Password
        </h2>
        <p className="mt-1 text-sm text-text-muted">{PASSWORD_RULE_MESSAGE}.</p>

        <form onSubmit={handleChangePassword} className="mt-4 space-y-4" noValidate>
          <div>
            <label htmlFor="current-password" className="block text-base font-medium text-text">
              Password Saat Ini
            </label>
            <input
              id="current-password"
              name="current_password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              disabled={isSubmitting}
              className="mt-1 block min-h-[44px] w-full rounded-md border border-neutral bg-surface px-3 py-2 text-base text-text"
            />
          </div>

          <div>
            <label htmlFor="new-password" className="block text-base font-medium text-text">
              Password Baru
            </label>
            <input
              id="new-password"
              name="new_password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={isSubmitting}
              className="mt-1 block min-h-[44px] w-full rounded-md border border-neutral bg-surface px-3 py-2 text-base text-text"
            />
          </div>

          <div>
            <label htmlFor="confirm-password" className="block text-base font-medium text-text">
              Konfirmasi Password Baru
            </label>
            <input
              id="confirm-password"
              name="confirm_password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isSubmitting}
              className="mt-1 block min-h-[44px] w-full rounded-md border border-neutral bg-surface px-3 py-2 text-base text-text"
            />
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-status-risk px-3 py-2.5 text-sm font-medium text-on-primary"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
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
            disabled={isSubmitting}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-5 py-2.5 text-base font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
          >
            {isSubmitting ? 'Menyimpan...' : 'Simpan Password Baru'}
          </button>
        </form>
      </section>
    </PageScaffold>
  );
}
