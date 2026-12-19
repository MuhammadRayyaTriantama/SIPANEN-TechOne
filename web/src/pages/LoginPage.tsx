import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Eye,
  EyeOff,
  Info,
  Radio,
  TrendingUp,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ApiClientError } from '../services/apiClient';

interface LoginLocationState {
  sessionExpiredMessage?: string;
}

const PORTAL_HIGHLIGHTS = [
  {
    Icon: Radio,
    text: 'Pemantauan 15 titik sensor kondisi lahan secara berkala di 4 kabupaten DIY',
  },
  {
    Icon: TrendingUp,
    text: 'Prediksi hasil panen 3 bulan dan estimasi arah harga komoditas 4 minggu',
  },
  {
    Icon: BellRing,
    text: 'Peringatan dini risiko gagal panen dan alur pelaporan data lapangan',
  },
];

/** Halaman Login bergaya portal informasi pemerintahan modern (DESIGN.md, Stitch v2, Bagian 6, F-08) */
export function LoginPage() {
  const { login, sessionMessage, clearSessionMessage } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state as LoginLocationState | null) ?? null;

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const expiredBanner = sessionMessage ?? locationState?.sessionExpiredMessage ?? null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    clearSessionMessage();

    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
      setErrorMessage('Username dan password wajib diisi');
      return;
    }

    setIsSubmitting(true);
    try {
      const profile = await login({ username: trimmedUsername, password });
      if (profile.must_change_password) {
        navigate('/akun?wajib=1', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Gagal masuk ke sistem. Silakan coba lagi.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-between overflow-x-clip bg-bg text-text">
      <div className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-3 py-6 sm:px-6 sm:py-8">
        <div className="sipanen-card grid w-full grid-cols-1 overflow-hidden rounded-2xl border border-primary-soft bg-surface lg:grid-cols-2">
          {/* Panel kiri: identitas portal SIPANEN (tanpa logo gambar, tanpa nama tim, tanpa foto stok) */}
          <header className="relative flex flex-col justify-between bg-gradient-to-br from-primary to-primary-hover p-5 text-on-primary sm:p-8 lg:p-10">
            <div className="space-y-4">
              <span className="inline-block rounded-full bg-surface/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-on-primary">
                Portal Informasi Pertanian DIY
              </span>
              <h1 className="text-3xl font-bold tracking-tight text-on-primary">SIPANEN</h1>
              <p className="text-base leading-relaxed text-on-primary/90">
                Sistem Informasi Pemantauan Panen dan Harga Komoditas Pertanian di wilayah DIY.
              </p>

              <ul className="hidden space-y-3.5 border-t border-on-primary/15 pt-5 lg:block">
                {PORTAL_HIGHLIGHTS.map(({ Icon, text }) => (
                  <li key={text} className="flex items-start gap-3">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface/15">
                      <Icon className="h-4 w-4 text-on-primary" aria-hidden="true" />
                    </span>
                    <span className="pt-1 text-sm leading-snug text-on-primary/95">{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="mt-6 hidden border-t border-on-primary/15 pt-4 text-xs text-on-primary/80 lg:block">
              Cakupan: Sleman · Bantul · Kulon Progo · Gunungkidul · Kota Yogyakarta
            </p>
          </header>

          {/* Panel kanan: formulir login */}
          <main className="p-5 sm:p-8 lg:p-10">
            <h2 className="text-xl font-bold text-text">Masuk ke SIPANEN</h2>
            <p className="mt-1 text-sm text-text-muted">
              Gunakan username dan password yang diberikan oleh Administrator.
            </p>

            {expiredBanner && !errorMessage ? (
              <div
                role="status"
                className="mt-4 flex items-start gap-2 rounded-lg bg-info px-3.5 py-2.5 text-sm font-medium text-on-primary"
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{expiredBanner}</span>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="username" className="block text-sm font-semibold text-text">
                  Username
                </label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isSubmitting}
                  className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text transition-colors focus:border-primary"
                  placeholder="Masukkan username"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-text">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isSubmitting}
                    className="block min-h-[44px] w-full rounded-lg border border-neutral bg-surface py-2 pl-3.5 pr-12 text-base text-text transition-colors focus:border-primary"
                    placeholder="Masukkan password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute inset-y-0 right-0 inline-flex min-w-[44px] items-center justify-center text-text-muted hover:text-text"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Eye className="h-5 w-5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Pesan error tampil tepat di atas tombol Masuk sesuai wireframe Bagian 6 */}
              {errorMessage ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg bg-status-risk px-3.5 py-2.5 text-sm font-medium text-on-primary"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-base font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-hover disabled:opacity-60"
              >
                <span>{isSubmitting ? 'Memproses...' : 'Masuk'}</span>
                {!isSubmitting ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
              </button>
            </form>

            <div className="mt-5 flex items-start gap-2 border-t border-primary-soft pt-4 text-sm text-text-muted">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden="true" />
              <p>Belum punya akun? Hubungi Administrator. | Lupa password? Hubungi Administrator.</p>
            </div>
          </main>
        </div>
      </div>

      <footer className="border-t border-primary-soft bg-surface px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-text-muted">SIPANEN — Portal Pemantauan Panen &amp; Harga DIY</span>
          <nav aria-label="Tautan informasi SIPANEN" className="flex flex-wrap items-center gap-4">
            <Link
              to="/tentang"
              className="inline-flex min-h-[44px] items-center font-medium text-primary hover:underline sm:min-h-[36px]"
            >
              Tentang
            </Link>
            <Link
              to="/panduan"
              className="inline-flex min-h-[44px] items-center font-medium text-primary hover:underline sm:min-h-[36px]"
            >
              Panduan
            </Link>
            <Link
              to="/kebijakan-privasi"
              className="inline-flex min-h-[44px] items-center font-medium text-primary hover:underline sm:min-h-[36px]"
            >
              Kebijakan Privasi
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
