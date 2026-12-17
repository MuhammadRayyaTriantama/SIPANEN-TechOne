import { ArrowUp, BookOpen, ChevronDown, Info, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { GuideFarmerExtras } from '../components/GuideFarmerExtras';
import { PageHeaderBanner } from '../components/PageHeaderBanner';
import { SimulationBadge } from '../components/SimulationBadge';
import { GLOSSARY_ENTRIES } from '../content/glossary';
import {
  GUIDE_BADGES_SECTION,
  GUIDE_LOGIN_SECTION,
  GUIDE_ROLE_SECTIONS,
} from '../content/guideContent';
import { useAuth } from '../contexts/AuthContext';

const ROLE_TO_SECTION_ID: Record<string, string> = {
  petani: 'panduan-petani',
  penyuluh: 'panduan-penyuluh',
  pemda: 'panduan-pemda',
  admin: 'panduan-admin',
};

/** Halaman publik Panduan Pengguna & Glosarium 21 istilah dengan akordion, pencarian, dan TOC sticky */
export function GuidePage() {
  const { user } = useAuth();
  const { hash } = useLocation();
  const activeHashId = hash ? hash.slice(1) : '';
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [showScrollTop, setShowScrollTop] = useState(false);

  const defaultOpenRoleId = user?.role ? ROLE_TO_SECTION_ID[user.role] : 'panduan-petani';

  useEffect(() => {
    function handleScroll() {
      setShowScrollTop(window.scrollY > 360);
    }
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!activeHashId) return;
    const target = document.getElementById(activeHashId);
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [activeHashId]);

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return GLOSSARY_ENTRIES;
    return GLOSSARY_ENTRIES.filter(
      (entry) => entry.term.toLowerCase().includes(q) || entry.short.toLowerCase().includes(q),
    );
  }, [glossaryQuery]);

  const tocItems = [
    { id: 'cara-masuk', label: 'Cara Masuk' },
    ...GUIDE_ROLE_SECTIONS.map((sec) => ({
      id: sec.id,
      label: sec.title.replace(/^\d+\.\s+Panduan untuk\s+/, ''),
    })),
    { id: 'daftar-istilah', label: `Daftar Istilah (${GLOSSARY_ENTRIES.length})` },
  ];

  return (
    <AppLayout isSimulated={false}>
      <div id="panduan-atas" className="space-y-5">
        <PageHeaderBanner
          eyebrow="Bantuan & Glosarium SIPANEN"
          title="Panduan Pengguna"
          description={
            <p>
              Langkah singkat menggunakan SIPANEN sesuai peran, arti status, cara melapor data, dan
              daftar 21 istilah teknis.
            </p>
          }
        />

        {/* Bar gulir horizontal chip TOC khusus mobile (44px target sentuh) */}
        <nav
          aria-label="Daftar isi panduan"
          className="sipanen-no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 lg:hidden"
        >
          {tocItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="inline-flex min-h-[44px] shrink-0 snap-start items-center whitespace-nowrap rounded-lg border border-primary-soft bg-surface px-3.5 py-2 text-sm font-semibold text-primary hover:bg-primary-soft"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr] lg:items-start">
          {/* Sidebar TOC lengket di desktop */}
          <aside className="sipanen-card sticky top-[140px] hidden rounded-xl border border-primary-soft bg-surface p-4 lg:block">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              Lompat ke bagian
            </p>
            <ul className="mt-2.5 space-y-1 text-sm">
              {tocItems.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="flex min-h-[38px] items-center rounded-lg px-3 py-1.5 font-medium text-text hover:bg-primary-soft hover:text-primary"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </aside>

          <div className="min-w-0 space-y-4">
            {/* 1. Cara masuk dan lupa password */}
            <details
              id="cara-masuk"
              open
              className="sipanen-card group scroll-mt-32 rounded-xl border border-primary-soft bg-surface p-5"
            >
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 text-lg font-semibold text-text">
                <span>{GUIDE_LOGIN_SECTION.title}</span>
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-text-muted transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-base leading-relaxed text-text">
                {GUIDE_LOGIN_SECTION.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </details>

            {/* 2 sampai 5. Panduan per peran (akordion lipat agar bebas kelelahan scroll di mobile) */}
            {GUIDE_ROLE_SECTIONS.map((section) => {
              const shouldOpen = section.id === defaultOpenRoleId || section.id === activeHashId;
              return (
                <details
                  key={section.id}
                  id={section.id}
                  open={shouldOpen}
                  className="sipanen-card group scroll-mt-32 rounded-xl border border-primary-soft bg-surface p-5"
                >
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 text-lg font-semibold text-text">
                    <div>
                      <h2>{section.title}</h2>
                      <p className="mt-0.5 text-sm font-normal text-text-muted">{section.intro}</p>
                    </div>
                    <ChevronDown
                      className="h-5 w-5 shrink-0 text-text-muted transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>

                  <div className="mt-4 space-y-4">
                    <ol className="list-decimal space-y-2.5 pl-5 text-base leading-relaxed text-text">
                      {section.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>

                    {section.id === 'panduan-petani' ? <GuideFarmerExtras /> : null}
                  </div>
                </details>
              );
            })}

            {/* 6. Arti label Data simulasi dan tanda ⓘ */}
            <details
              id="arti-label"
              className="sipanen-card group scroll-mt-32 rounded-xl border border-primary-soft bg-surface p-5"
            >
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 text-lg font-semibold text-text">
                <span className="flex items-center gap-2">
                  <Info className="h-5 w-5 shrink-0 text-info" aria-hidden="true" />
                  <span>{GUIDE_BADGES_SECTION.title}</span>
                </span>
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-text-muted transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="mt-3 space-y-3">
                <SimulationBadge isSimulated />
                <ul className="list-disc space-y-2 pl-5 text-base leading-relaxed text-text">
                  {GUIDE_BADGES_SECTION.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </details>

            {/* 7. Daftar istilah teknis 8.2 dengan jangkar #id + pencarian cepat */}
            <section
              id="daftar-istilah"
              aria-labelledby="judul-glosarium"
              className="sipanen-card scroll-mt-32 space-y-4 rounded-xl border border-primary-soft bg-surface p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2
                    id="judul-glosarium"
                    className="flex items-center gap-2 text-lg font-semibold text-text"
                  >
                    <BookOpen className="h-5 w-5 text-primary" aria-hidden="true" />
                    <span>7. Daftar Istilah Teknis</span>
                  </h2>
                  <p className="mt-1 text-sm text-text-muted">
                    Penjelasan singkat seluruh 21 istilah bertanda ⓘ di aplikasi SIPANEN.
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <label htmlFor="glossary-search" className="sr-only">
                    Cari istilah glosarium
                  </label>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="glossary-search"
                    type="search"
                    value={glossaryQuery}
                    onChange={(e) => setGlossaryQuery(e.target.value)}
                    placeholder="Cari istilah..."
                    className="min-h-[44px] w-full rounded-lg border border-neutral bg-surface py-2 pl-9 pr-3 text-sm text-text"
                  />
                </div>
              </div>

              <dl className="divide-y divide-primary-soft">
                {filteredGlossary.map((entry) => {
                  const isFocused = activeHashId === entry.id;
                  return (
                    <div
                      key={entry.id}
                      id={entry.id}
                      className={`scroll-mt-32 py-3 ${
                        isFocused ? '-mx-3 rounded-lg bg-primary-soft/60 px-3' : ''
                      }`}
                    >
                      <dt className="text-base font-semibold text-text">{entry.term}</dt>
                      <dd className="mt-1 text-sm leading-relaxed text-text-muted">
                        {entry.short}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </section>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/tentang"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-soft"
              >
                Tentang SIPANEN
              </Link>
              <Link
                to="/kebijakan-privasi"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-neutral px-4 py-2 text-sm font-semibold text-text hover:bg-primary-soft"
              >
                Kebijakan Privasi
              </Link>
            </div>
          </div>
        </div>

        {/* Tombol mengambang kembali ke atas (tampil setelah halaman digulir > 360px) */}
        {showScrollTop ? (
          <a
            href="#panduan-atas"
            aria-label="Kembali ke atas halaman panduan"
            className="sipanen-card fixed bottom-5 right-4 z-30 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-md hover:bg-primary-hover"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
            <span>Ke Atas</span>
          </a>
        ) : null}
      </div>
    </AppLayout>
  );
}
