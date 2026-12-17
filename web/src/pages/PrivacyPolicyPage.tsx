import { Cookie, Lock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import {
  PRIVACY_ACCESS_RULES,
  PRIVACY_COOKIES,
  PRIVACY_INTRO,
  PRIVACY_LEGAL_NOTE,
  PRIVACY_RETENTION,
  PRIVACY_STORED_DATA,
} from '../content/privacyContent';

/** Halaman publik Kebijakan Privasi (/kebijakan-privasi, Bagian 5, 14, 16) */
export function PrivacyPolicyPage() {
  return (
    <AppLayout isSimulated={false}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-text">Kebijakan Privasi</h1>
          <p className="text-base leading-relaxed text-text-muted">{PRIVACY_INTRO}</p>
        </div>

        <section
          aria-labelledby="privasi-data-disimpan"
          className="space-y-3 rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
        >
          <h2
            id="privasi-data-disimpan"
            className="flex items-center gap-2 text-lg font-semibold text-text"
          >
            <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>Data Pribadi yang Disimpan</span>
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-base leading-relaxed text-text">
            {PRIVACY_STORED_DATA.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="privasi-hak-akses"
          className="space-y-3 rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
        >
          <h2
            id="privasi-hak-akses"
            className="flex items-center gap-2 text-lg font-semibold text-text"
          >
            <Lock className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>Siapa yang Boleh Melihat Data</span>
          </h2>
          <dl className="space-y-3">
            {PRIVACY_ACCESS_RULES.map((rule) => (
              <div key={rule.group} className="rounded-md border border-primary-soft bg-bg p-3.5">
                <dt className="text-base font-semibold text-primary">{rule.group}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-text">{rule.access}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          aria-labelledby="privasi-cookie"
          className="space-y-2 rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
        >
          <h2
            id="privasi-cookie"
            className="flex items-center gap-2 text-lg font-semibold text-text"
          >
            <Cookie className="h-5 w-5 text-secondary" aria-hidden="true" />
            <span>Penggunaan Cookie</span>
          </h2>
          <p className="text-base leading-relaxed text-text">{PRIVACY_COOKIES}</p>
        </section>

        <section
          aria-labelledby="privasi-retensi"
          className="space-y-2 rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
        >
          <h2 id="privasi-retensi" className="text-lg font-semibold text-text">
            Penyimpanan dan Retensi Data
          </h2>
          <p className="text-base leading-relaxed text-text">{PRIVACY_RETENTION}</p>
          <p className="text-sm leading-relaxed text-text-muted">{PRIVACY_LEGAL_NOTE}</p>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/tentang"
            className="inline-flex min-h-[44px] items-center rounded-md border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-soft"
          >
            Tentang SIPANEN
          </Link>
          <Link
            to="/panduan"
            className="inline-flex min-h-[44px] items-center rounded-md border border-neutral px-4 py-2 text-sm font-semibold text-text hover:bg-primary-soft"
          >
            Panduan Pengguna
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}
