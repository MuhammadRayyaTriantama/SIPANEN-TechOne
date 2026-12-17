import type { AlertItem } from '../services/types';
import { DataTimestamp } from './DataTimestamp';
import { SimulationBadge } from './SimulationBadge';
import { StatusBadge } from './StatusBadge';
import { TermHint } from './TermHint';

interface SensorAlertsSectionProps {
  alerts: AlertItem[];
  isSimulated: boolean;
}

/** Daftar peringatan khusus untuk satu titik sensor pada /pemantauan/:kodeTitik */
export function SensorAlertsSection({ alerts, isSimulated }: SensorAlertsSectionProps) {
  return (
    <section
      aria-labelledby="peringatan-titik-heading"
      className="rounded-lg border border-primary-soft bg-surface p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="peringatan-titik-heading" className="text-lg font-semibold text-text">
          <TermHint termId="peringatan-dini" label="Peringatan Titik Ini" />
        </h2>
        <SimulationBadge isSimulated={isSimulated} />
      </div>

      {alerts.length === 0 ? (
        <p className="mt-3 text-base text-text-muted">Tidak ada peringatan untuk titik ini.</p>
      ) : (
        <ul className="mt-3 divide-y divide-primary-soft">
          {alerts.map((alert) => (
            <li
              key={alert.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={alert.severity} />
                  <span className="text-sm font-medium text-text-muted">
                    {alert.resolved_at ? 'Selesai' : 'Aktif'}
                  </span>
                </div>
                <p className="text-base text-text">{alert.message}</p>
              </div>
              <DataTimestamp dataAt={alert.data_at} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
