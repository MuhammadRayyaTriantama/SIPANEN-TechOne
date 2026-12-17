import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SensorItem } from '../services/types';
import { formatNumberId } from '../utils/formatters';
import { DataTimestamp } from './DataTimestamp';
import { StatusBadge } from './StatusBadge';
import { TermHint } from './TermHint';

interface SensorListViewProps {
  sensors: SensorItem[];
}

/**
 * Daftar titik sensor: tabel aksesibel dengan angka rata kanan di desktop,
 * kartu ringkas full-clickable (stretched link) di layar HP 360px (DESIGN.md v2.0, TC-UI-03).
 */
export function SensorListView({ sensors }: SensorListViewProps) {
  return (
    <>
      <div className="sipanen-card hidden overflow-x-auto rounded-xl border border-primary-soft bg-surface md:block">
        <table className="w-full border-collapse text-left text-base">
          <caption className="sr-only">Daftar titik pemantauan kondisi lahan DIY</caption>
          <thead>
            <tr className="border-b border-primary-soft bg-primary-soft text-sm font-semibold text-text">
              <th scope="col" className="px-4 py-3">
                Kode Titik
              </th>
              <th scope="col" className="px-4 py-3">
                Kabupaten
              </th>
              <th scope="col" className="px-3 py-3 text-right">
                <TermHint termId="kelembapan-tanah" label="Kelembapan tanah" />
              </th>
              <th scope="col" className="px-3 py-3 text-right">
                <TermHint termId="ph-tanah" label="pH tanah" />
              </th>
              <th scope="col" className="px-3 py-3 text-right">
                <TermHint termId="suhu" label="Suhu" />
              </th>
              <th scope="col" className="px-3 py-3 text-right">
                <TermHint termId="kelembapan-udara" label="Kelembapan udara" />
              </th>
              <th scope="col" className="px-4 py-3">
                Status
              </th>
              <th scope="col" className="px-4 py-3">
                Waktu Data Terakhir
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-soft">
            {sensors.map((sensor) => (
              <tr key={sensor.code} className="hover:bg-bg">
                <td className="px-4 py-3">
                  <Link
                    to={`/pemantauan/${sensor.code}`}
                    className="inline-flex min-h-[36px] items-center font-semibold text-primary underline-offset-2 hover:underline"
                  >
                    {sensor.code}
                  </Link>
                  <div className="text-sm text-text-muted">{sensor.label}</div>
                </td>
                <td className="px-4 py-3 text-sm text-text">{sensor.region_name}</td>
                <td className="whitespace-nowrap px-3 py-3 text-right text-sm font-medium tabular-nums">
                  {sensor.latest ? `${formatNumberId(sensor.latest.soil_moisture)}%` : '—'}
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right text-sm font-medium tabular-nums">
                  {sensor.latest ? formatNumberId(sensor.latest.soil_ph, 2) : '—'}
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right text-sm font-medium tabular-nums">
                  {sensor.latest ? `${formatNumberId(sensor.latest.temperature)} °C` : '—'}
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right text-sm font-medium tabular-nums">
                  {sensor.latest ? `${formatNumberId(sensor.latest.air_humidity)}%` : '—'}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={sensor.is_offline ? 'offline' : sensor.status} />
                </td>
                <td className="px-4 py-3">
                  <DataTimestamp dataAt={sensor.measured_at} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Kartu mobile ringkas & seluruh kartu dapat diketuk (stretched link) */}
      <div className="space-y-2.5 md:hidden">
        {sensors.map((sensor) => (
          <article
            key={sensor.code}
            className="sipanen-card relative rounded-xl border border-primary-soft bg-surface p-3.5 transition-colors hover:border-primary"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link
                  to={`/pemantauan/${sensor.code}`}
                  className="inline-flex min-h-[36px] items-center text-base font-bold text-primary after:absolute after:inset-0 hover:underline"
                >
                  {sensor.code} — {sensor.label}
                </Link>
                <p className="text-sm text-text-muted">{sensor.region_name}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <StatusBadge
                  status={sensor.is_offline ? 'offline' : sensor.status}
                  className="px-2 py-0.5 text-xs"
                />
                <ChevronRight className="h-4 w-4 text-text-muted" aria-hidden="true" />
              </div>
            </div>

            <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-lg bg-bg p-2.5 text-sm">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-text-muted">Tanah</dt>
                <dd className="whitespace-nowrap font-bold tabular-nums text-text">
                  {sensor.latest ? `${formatNumberId(sensor.latest.soil_moisture)}%` : '—'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-text-muted">pH</dt>
                <dd className="whitespace-nowrap font-bold tabular-nums text-text">
                  {sensor.latest ? formatNumberId(sensor.latest.soil_ph, 2) : '—'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-text-muted">Suhu</dt>
                <dd className="whitespace-nowrap font-bold tabular-nums text-text">
                  {sensor.latest ? `${formatNumberId(sensor.latest.temperature)} °C` : '—'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-text-muted">Udara</dt>
                <dd className="whitespace-nowrap font-bold tabular-nums text-text">
                  {sensor.latest ? `${formatNumberId(sensor.latest.air_humidity)}%` : '—'}
                </dd>
              </div>
            </dl>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <DataTimestamp dataAt={sensor.measured_at} />
              <span className="text-sm font-semibold text-primary">Lihat rincian</span>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
