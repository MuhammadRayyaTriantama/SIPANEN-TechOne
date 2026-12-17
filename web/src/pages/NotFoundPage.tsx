import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { useAuth } from '../contexts/AuthContext';

/** Halaman 404 — halaman tidak ditemukan (Bagian 5) */
export function NotFoundPage() {
  const { user } = useAuth();
  const primaryTo = user ? '/dashboard' : '/login';
  const primaryLabel = user ? 'Kembali ke Dashboard' : 'Kembali ke Beranda';

  return (
    <AppLayout isSimulated={false}>
      <section
        aria-labelledby="not-found-heading"
        className="mx-auto my-8 max-w-lg rounded-lg border border-primary-soft bg-surface p-6 text-center shadow-sm sm:p-8"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-info text-on-primary">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>

        <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-text-muted">
          Kesalahan 404
        </p>
        <h1 id="not-found-heading" className="mt-1 text-2xl font-bold text-text">
          Halaman Tidak Ditemukan (404)
        </h1>
        <p className="mt-2 text-base text-text">Halaman tidak ditemukan.</p>
        <p className="mt-2 text-sm text-text-muted">
          Alamat yang Anda buka mungkin salah ketik atau sudah dipindahkan.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to={primaryTo}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-base font-semibold text-on-primary hover:bg-primary-hover"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{primaryLabel}</span>
          </Link>
          <Link
            to="/panduan"
            className="inline-flex min-h-[44px] items-center rounded-md border border-primary bg-surface px-4 py-2.5 text-base font-semibold text-primary hover:bg-primary-soft"
          >
            Panduan Pengguna
          </Link>
        </div>
      </section>
    </AppLayout>
  );
}
