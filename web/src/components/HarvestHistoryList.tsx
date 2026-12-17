import type { ReactNode } from 'react';
import type { ProductionRecordItem } from '../services/types';
import { formatDateId, formatNumberId, formatTimestampWib } from '../utils/formatters';
import { TermHint } from './TermHint';

interface HarvestHistoryListProps {
  records: ProductionRecordItem[];
  showFarmerName: boolean;
  /** Slot opsional untuk aksi koreksi Ubah/Hapus (diaktifkan pada T-11 untuk Penyuluh & Admin) */
  renderActions?: (record: ProductionRecordItem) => ReactNode;
}

/** Daftar catatan panen: tabel di layar lebar, kartu di layar HP (Bagian 6, F-03 c/e/g) */
export function HarvestHistoryList({
  records,
  showFarmerName,
  renderActions,
}: HarvestHistoryListProps) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-lg border border-primary-soft bg-surface shadow-sm md:block">
        <table className="w-full border-collapse text-left text-base">
          <thead>
            <tr className="border-b border-primary-soft bg-primary-soft text-sm font-semibold text-text">
              <th className="px-4 py-3">Tanggal Panen</th>
              <th className="px-4 py-3">
                <TermHint termId="komoditas" label="Komoditas" />
              </th>
              <th className="px-4 py-3">
                <TermHint termId="luas-panen" label="Luas (ha)" />
              </th>
              <th className="px-4 py-3">Jumlah (kg)</th>
              {showFarmerName ? <th className="px-4 py-3">Nama Petani</th> : null}
              <th className="px-4 py-3">Tanggal Dikirim</th>
              {renderActions ? <th className="px-4 py-3">Aksi</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-soft">
            {records.map((rec) => (
              <tr key={rec.id} className="hover:bg-bg">
                <td className="px-4 py-3 text-sm font-medium text-text">
                  {formatDateId(rec.harvest_date)}
                </td>
                <td className="px-4 py-3 text-sm text-text">
                  <div className="font-medium">{rec.commodity_name}</div>
                  {rec.notes ? <div className="text-xs text-text-muted">{rec.notes}</div> : null}
                </td>
                <td className="px-4 py-3 text-sm">{formatNumberId(rec.area_ha, 2)} ha</td>
                <td className="px-4 py-3 text-sm font-semibold">
                  {formatNumberId(rec.quantity_kg, 0)} kg
                </td>
                {showFarmerName ? (
                  <td className="px-4 py-3 text-sm text-text">
                    <div>{rec.farmer_name ?? '—'}</div>
                    <div className="text-xs text-text-muted">{rec.region_name}</div>
                  </td>
                ) : null}
                <td className="px-4 py-3 text-[13px] text-text-muted">
                  Dikirim: {formatTimestampWib(rec.created_at)}
                </td>
                {renderActions ? <td className="px-4 py-3">{renderActions(rec)}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {records.map((rec) => (
          <article
            key={rec.id}
            className="rounded-lg border border-primary-soft bg-surface p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-text">{rec.commodity_name}</h2>
                <p className="text-sm text-text-muted">Panen: {formatDateId(rec.harvest_date)}</p>
              </div>
              <p className="text-base font-bold text-primary">
                {formatNumberId(rec.quantity_kg, 0)} kg
              </p>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-md bg-bg p-2">
                <dt className="text-text-muted">Luas panen</dt>
                <dd className="font-semibold text-text">{formatNumberId(rec.area_ha, 2)} ha</dd>
              </div>
              {showFarmerName ? (
                <div className="rounded-md bg-bg p-2">
                  <dt className="text-text-muted">Petani</dt>
                  <dd className="font-semibold text-text">{rec.farmer_name ?? '—'}</dd>
                </div>
              ) : null}
            </dl>

            {rec.notes ? (
              <p className="mt-2 text-sm text-text-muted">Catatan: {rec.notes}</p>
            ) : null}

            <p className="mt-3 text-[13px] text-text-muted">
              Dikirim: {formatTimestampWib(rec.created_at)}
            </p>

            {renderActions ? <div className="mt-3">{renderActions(rec)}</div> : null}
          </article>
        ))}
      </div>
    </>
  );
}
