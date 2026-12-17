import { BookOpen, Info, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import {
  ABOUT_COVERAGE,
  ABOUT_DATA_SOURCES,
  ABOUT_LIMITATIONS,
  ABOUT_ROLES,
  ABOUT_SUMMARY,
} from '../content/aboutContent';

/** Halaman publik Tentang SIPANEN (/tentang, Bagian 5, 6, 8.1, TC-UI-10) */
export function AboutPage() {
  return (
    <AppLayout isSimulated={false}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-text">Tentang SIPANEN</h1>
          <p className="text-base leading-relaxed text-text-muted">{ABOUT_SUMMARY}</p>
        </div>

        {/* 1. Pengguna dan peran */}
        <section
          aria-labelledby="tentang-peran"
          className="space-y-3 rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
        >
          <h2 id="tentang-peran" className="text-lg font-semibold text-text">
            Siapa yang Memakai SIPANEN
          </h2>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ABOUT_ROLES.map((item) => (
              <div key={item.role} className="rounded-md border border-primary-soft bg-bg p-3.5">
                <dt className="text-base font-semibold text-primary">{item.role}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-text">{item.description}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* 2. Cakupan wilayah */}
        <section
          aria-labelledby="tentang-cakupan"
          className="space-y-3 rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
        >
          <h2 id="tentang-cakupan" className="text-lg font-semibold text-text">
            Cakupan Wilayah dan Komoditas
          </h2>
          <p className="text-base text-text">
            Wilayah pemantauan pertanian aktif mencakup 4 kabupaten di DIY:
          </p>
          <ul className="flex flex-wrap gap-2">
            {ABOUT_COVERAGE.activeRegions.map((name) => (
              <li
                key={name}
                className="rounded-full bg-primary-soft px-3 py-1 text-sm font-medium text-text"
              >
                {name}
              </li>
            ))}
          </ul>
          <p className="text-sm leading-relaxed text-text-muted">
            {ABOUT_COVERAGE.emptyRegionNote}
          </p>
          <p className="text-sm leading-relaxed text-text">{ABOUT_COVERAGE.commoditiesNote}</p>
        </section>

        {/* 3. Sumber data */}
        <section
          aria-labelledby="tentang-sumber-data"
          className="space-y-3 rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
        >
          <h2
            id="tentang-sumber-data"
            className="flex items-center gap-2 text-lg font-semibold text-text"
          >
            <Info className="h-5 w-5 text-info" aria-hidden="true" />
            <span>Sumber Data</span>
          </h2>
          <dl className="space-y-3">
            {ABOUT_DATA_SOURCES.map((src) => (
              <div key={src.name} className="border-l-4 border-primary pl-3">
                <dt className="text-base font-semibold text-text">{src.name}</dt>
                <dd className="mt-0.5 text-sm leading-relaxed text-text-muted">{src.detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* 4. Batas sistem */}
        <section
          aria-labelledby="tentang-batas"
          className="space-y-3 rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
        >
          <h2 id="tentang-batas" className="text-lg font-semibold text-text">
            Batas Sistem
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-base leading-relaxed text-text">
            {ABOUT_LIMITATIONS.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>

        <nav aria-label="Tautan terkait" className="flex flex-wrap gap-3">
          <Link
            to="/panduan"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Baca Panduan Pengguna</span>
          </Link>
          <Link
            to="/kebijakan-privasi"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-soft"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Kebijakan Privasi</span>
          </Link>
        </nav>
      </div>
    </AppLayout>
  );
}
