import { Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from './Navbar';
import { SimulationBadge } from './SimulationBadge';

interface AppLayoutProps {
  children: ReactNode;
  isSimulated?: boolean;
  hideNavLinks?: boolean;
}

/**
 * Tata letak portal informasi SIPANEN (Skip Link, Two-Tier Civic Header, Pita Simulasi Mobile, Main, Footer 2 tingkat).
 * Memakai overflow-x-clip agar layar sempit 360px bebas gulir horizontal tanpa mematahkan sticky.
 */
export function AppLayout({ children, isSimulated = true, hideNavLinks = false }: AppLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-bg text-text">
      <a
        href="#main-content"
        className="sr-only text-sm font-semibold text-on-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:shadow-md"
      >
        Lewati ke konten utama
      </a>

      <Navbar isSimulated={isSimulated} hideNavLinks={hideNavLinks} />

      {/* Pita tipis khusus mobile (< md) agar lencana tidak menabrak tombol Keluar di header 360px */}
      {isSimulated && !hideNavLinks ? (
        <div className="border-b border-info/20 bg-info/10 px-4 py-1.5 text-xs font-medium text-text md:hidden">
          <div className="mx-auto flex max-w-7xl items-center gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0 text-info" aria-hidden="true" />
            <span>Data simulasi — untuk pemantauan &amp; uji coba</span>
          </div>
        </div>
      ) : null}

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 focus:outline-none sm:px-6 sm:py-7"
      >
        {children}
      </main>

      <footer className="border-t border-primary-soft bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          {hideNavLinks ? (
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-text-muted">
              <span>SIPANEN — Selesaikan penggantian password atau pilih Keluar.</span>
              <SimulationBadge isSimulated={isSimulated} />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="max-w-lg space-y-1">
                  <p className="text-base font-bold tracking-tight text-primary">SIPANEN</p>
                  <p className="text-sm text-text-muted">
                    Portal Pemantauan Panen &amp; Harga Wilayah Daerah Istimewa Yogyakarta (Sleman,
                    Bantul, Kulon Progo, Gunungkidul, Kota Yogyakarta).
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:items-end">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium">
                    <Link
                      to="/tentang"
                      className="inline-flex min-h-[44px] items-center text-primary hover:underline sm:min-h-[36px]"
                    >
                      Tentang
                    </Link>
                    <Link
                      to="/panduan"
                      className="inline-flex min-h-[44px] items-center text-primary hover:underline sm:min-h-[36px]"
                    >
                      Panduan
                    </Link>
                    <Link
                      to="/kebijakan-privasi"
                      className="inline-flex min-h-[44px] items-center text-primary hover:underline sm:min-h-[36px]"
                    >
                      Kebijakan Privasi
                    </Link>
                  </div>
                  <SimulationBadge isSimulated={isSimulated} />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary-soft pt-3 text-xs text-text-muted">
                <span>Sistem Informasi Pemantauan Pertanian Wilayah DIY</span>
                <span>Data prediksi dan estimasi bersifat perkiraan, bukan jaminan.</span>
              </div>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
