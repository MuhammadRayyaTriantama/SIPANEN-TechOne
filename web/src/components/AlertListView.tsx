import { Link } from 'react-router-dom';
import type { AlertItem, SensorVariable } from '../services/types';
import { formatNumberId } from '../utils/formatters';
import { DataTimestamp } from './DataTimestamp';
import { StatusBadge } from './StatusBadge';

const VARIABLE_LABELS: Record<SensorVariable, { label: string; unit: string }> = {
  soil_moisture: { label: 'Kelembapan tanah', unit: '%' },
  soil_ph: { label: 'pH tanah', unit: '' },
  temperature: { label: 'Suhu', unit: ' °C' },
  air_humidity: { label: 'Kelembapan udara', unit: '%' },
};

function formatTriggerDetail(alert: AlertItem): string {
  if (alert.type === 'sensor_ambang' && alert.variable) {
    const meta = VARIABLE_LABELS[alert.variable];
    const decimals = alert.variable === 'soil_ph' ? 2 : 1;
    return `${meta.label}: ${formatNumberId(alert.value, decimals)}${meta.unit}`;
  }
  return `Rasio baseline: ${formatNumberId(alert.value, 1)}%`;
}

interface AlertListViewProps {
  alerts: AlertItem[];
}

/** Daftar peringatan dini (tabel desktop dan kartu HP — DESIGN.md v2.0, F-06 d, TC-UI-02/03/07) */
export function AlertListView({ alerts }: AlertListViewProps) {
  return (
    <>
      <div className="sipanen-card hidden overflow-x-auto rounded-xl border border-primary-soft bg-surface md:block">
        <table className="w-full border-collapse text-left text-base">
          <caption className="sr-only">Daftar peringatan dini kondisi lahan dan prediksi</caption>
          <thead>
            <tr className="border-b border-primary-soft bg-primary-soft text-sm font-semibold text-text">
              <th scope="col" className="px-4 py-3">
                Tingkat
              </th>
              <th scope="col" className="px-4 py-3">
                Wilayah &amp; Sumber
              </th>
              <th scope="col" className="px-4 py-3">
                Variabel &amp; Nilai
              </th>
              <th scope="col" className="px-4 py-3">
                Pesan Peringatan
              </th>
              <th scope="col" className="px-4 py-3">
                Waktu
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-soft">
            {alerts.map((alert) => (
              <tr key={alert.id} className="hover:bg-bg">
                <td className="px-4 py-3 align-top">
                  <StatusBadge status={alert.severity} />
                </td>
                <td className="px-4 py-3 align-top text-sm">
                  <div className="font-semibold text-text">{alert.region_name}</div>
                  {alert.sensor_code ? (
                    <Link
                      to={`/pemantauan/${alert.sensor_code}`}
                      className="inline-flex min-h-[36px] items-center font-medium text-primary underline-offset-2 hover:underline"
                    >
                      Titik {alert.sensor_code}
                    </Link>
                  ) : alert.commodity_name ? (
                    <div className="text-text-muted">Prediksi {alert.commodity_name}</div>
                  ) : null}
                </td>
                <td className="whitespace-nowrap px-4 py-3 align-top text-sm font-medium tabular-nums text-text">
                  {formatTriggerDetail(alert)}
                </td>
                <td className="px-4 py-3 align-top text-sm text-text">{alert.message}</td>
                <td className="px-4 py-3 align-top">
                  <div className="space-y-1">
                    <div>
                      <DataTimestamp dataAt={alert.opened_at} prefix="Dibuka" />
                    </div>
                    {alert.resolved_at ? (
                      <div>
                        <DataTimestamp dataAt={alert.resolved_at} prefix="Selesai" />
                      </div>
                    ) : null}
                    <div>
                      <DataTimestamp dataAt={alert.data_at} />
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {alerts.map((alert) => (
          <article
            key={alert.id}
            className="sipanen-card rounded-xl border border-primary-soft bg-surface p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <StatusBadge status={alert.severity} />
              <span className="text-xs font-semibold text-text-muted">
                {alert.resolved_at ? 'Selesai' : 'Aktif'}
              </span>
            </div>
            <h2 className="mt-2 text-base font-semibold text-text">{alert.region_name}</h2>
            <p className="mt-0.5 text-sm font-medium tabular-nums text-text-muted">
              {formatTriggerDetail(alert)}
            </p>
            <p className="mt-2 text-sm text-text">{alert.message}</p>
            {alert.sensor_code ? (
              <Link
                to={`/pemantauan/${alert.sensor_code}`}
                className="mt-2 inline-flex min-h-[44px] items-center text-sm font-semibold text-primary underline"
              >
                Titik {alert.sensor_code}
              </Link>
            ) : null}
            <div className="mt-2 space-y-1 border-t border-primary-soft pt-2">
              <div>
                <DataTimestamp dataAt={alert.opened_at} prefix="Dibuka" />
              </div>
              {alert.resolved_at ? (
                <div>
                  <DataTimestamp dataAt={alert.resolved_at} prefix="Selesai" />
                </div>
              ) : null}
              <div>
                <DataTimestamp dataAt={alert.data_at} />
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
