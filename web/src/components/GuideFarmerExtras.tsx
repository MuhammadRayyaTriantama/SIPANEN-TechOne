import { GUIDE_FARMER_EXAMPLE, GUIDE_REPORT_STATUSES } from '../content/guideContent';
import { StatusBadge } from './StatusBadge';

/** Lampiran panduan khusus petani: arti lencana status, contoh isian panen, dan status laporan */
export function GuideFarmerExtras() {
  return (
    <div className="space-y-4 border-t border-primary-soft pt-4">
      <div>
        <h3 className="text-base font-semibold text-text">Arti Lencana Status</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          <StatusBadge status="aman" />
          <StatusBadge status="perhatian" />
          <StatusBadge status="risiko_tinggi" />
          <StatusBadge status="offline" />
          <StatusBadge status="sedang_diperiksa" />
          <StatusBadge status="ditarik" />
        </div>
      </div>

      <div className="rounded-lg border border-primary-soft bg-bg p-4">
        <h3 className="text-base font-semibold text-text">Contoh Pengisian Form Input Panen</h3>
        <dl className="mt-2 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-text-muted">Komoditas</dt>
            <dd className="font-medium text-text">{GUIDE_FARMER_EXAMPLE.commodity}</dd>
          </div>
          <div>
            <dt className="text-text-muted">Tanggal panen</dt>
            <dd className="font-medium text-text">{GUIDE_FARMER_EXAMPLE.harvestDate}</dd>
          </div>
          <div>
            <dt className="text-text-muted">Luas panen</dt>
            <dd className="font-medium text-text">{GUIDE_FARMER_EXAMPLE.areaHa}</dd>
          </div>
          <div>
            <dt className="text-text-muted">Jumlah hasil panen</dt>
            <dd className="font-medium text-text">{GUIDE_FARMER_EXAMPLE.quantityKg}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-text-muted">Catatan</dt>
            <dd className="font-medium text-text">{GUIDE_FARMER_EXAMPLE.notes}</dd>
          </div>
        </dl>
      </div>

      <div>
        <h3 className="text-base font-semibold text-text">Arti Status Laporan Data</h3>
        <dl className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {GUIDE_REPORT_STATUSES.map((st) => (
            <div key={st.name} className="rounded-lg border border-primary-soft p-3">
              <dt className="text-sm font-semibold text-primary">{st.name}</dt>
              <dd className="mt-0.5 text-sm text-text-muted">{st.meaning}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
