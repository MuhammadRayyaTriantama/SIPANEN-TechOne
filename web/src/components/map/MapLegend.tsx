import { TermHint } from '../TermHint';

/** Legenda peta: membedakan status dengan warna, bentuk marker/pola garis, dan teks (F-07 b, Bagian 6) */
export function MapLegend() {
  return (
    <section
      aria-label="Legenda status peta"
      className="rounded-lg border border-primary-soft bg-surface p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-text">Legenda Status Wilayah &amp; Titik</h2>
        <span className="text-xs text-text-muted">
          Menampilkan <TermHint termId="sensor" /> dan ringkasan <TermHint termId="agregat" />{' '}
          kabupaten (bukan lokasi lahan petani).
        </span>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2.5 text-sm text-text">
        <li className="inline-flex items-center gap-2">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <circle
              cx="12"
              cy="12"
              r="10"
              fill="var(--color-status-safe)"
              stroke="var(--color-surface)"
              strokeWidth="1.5"
            />
            <path
              d="M7.5 12.5l3 3 6-6"
              fill="none"
              stroke="var(--color-on-primary)"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>
            <TermHint termId="status-aman" label="Aman" /> (lingkaran)
          </span>
        </li>

        <li className="inline-flex items-center gap-2">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <rect
              x="2.5"
              y="2.5"
              width="19"
              height="19"
              rx="2.5"
              fill="var(--color-status-attention)"
              stroke="var(--color-surface)"
              strokeWidth="1.5"
            />
            <path
              d="M12 7v6"
              stroke="var(--color-on-status-attention)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="12" cy="16.8" r="1.3" fill="var(--color-on-status-attention)" />
          </svg>
          <span>
            <TermHint termId="status-perhatian" label="Perhatian" /> (persegi)
          </span>
        </li>

        <li className="inline-flex items-center gap-2">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <polygon
              points="12,2 22,20 2,20"
              fill="var(--color-status-risk)"
              stroke="var(--color-surface)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M12 8.5v5"
              stroke="var(--color-on-primary)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="12" cy="16.8" r="1.2" fill="var(--color-on-primary)" />
          </svg>
          <span>
            <TermHint termId="status-risiko-tinggi" label="Risiko Tinggi" /> (segitiga)
          </span>
        </li>

        <li className="inline-flex items-center gap-2">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <polygon
              points="7.5,2 16.5,2 22,7.5 22,16.5 16.5,22 7.5,22 2,16.5 2,7.5"
              fill="var(--color-neutral)"
              stroke="var(--color-surface)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M8.5 8.5l7 7M15.5 8.5l-7 7"
              stroke="var(--color-on-primary)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <span>
            <TermHint termId="offline" label="Offline" /> (segi delapan)
          </span>
        </li>

        <li className="inline-flex items-center gap-2">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <rect
              x="2.5"
              y="5"
              width="19"
              height="14"
              rx="2"
              fill="var(--color-surface)"
              stroke="var(--color-neutral)"
              strokeWidth="2"
              strokeDasharray="3 3"
            />
          </svg>
          <span>Belum ada data (garis putus-putus)</span>
        </li>
      </ul>
    </section>
  );
}
