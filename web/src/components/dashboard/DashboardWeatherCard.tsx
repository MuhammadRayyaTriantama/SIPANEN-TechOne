import { Cloud, CloudLightning, CloudRain, CloudSun, Sun, type LucideIcon } from 'lucide-react';
import type { WeatherCondition, WeatherResponse } from '../../services/types';
import { formatDateId, formatNumberId } from '../../utils/formatters';
import { DataTimestamp } from '../DataTimestamp';
import { TermHint } from '../TermHint';

const WEATHER_INFO: Record<WeatherCondition, { label: string; Icon: LucideIcon }> = {
  cerah: { label: 'Cerah', Icon: Sun },
  berawan: { label: 'Berawan', Icon: Cloud },
  hujan_ringan: { label: 'Hujan ringan', Icon: CloudRain },
  hujan_lebat: { label: 'Hujan lebat', Icon: CloudLightning },
};

interface DashboardWeatherCardProps {
  weather: WeatherResponse;
  regionName: string;
}

/** Kartu cuaca saat ini dan prakiraan 3 hari (DESIGN.md v2.0, F-01 e, F-02 a) */
export function DashboardWeatherCard({ weather, regionName }: DashboardWeatherCardProps) {
  const currentMeta = WEATHER_INFO[weather.current.condition];
  const CurrentIcon = currentMeta.Icon;

  return (
    <section
      aria-labelledby="weather-card-heading"
      className="sipanen-card flex flex-col justify-between overflow-hidden rounded-xl border border-primary-soft bg-surface"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-primary-soft bg-primary-soft/50 px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary-soft bg-surface text-primary">
            <CloudSun className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="weather-card-heading" className="text-lg font-semibold text-text">
              Cuaca Wilayah
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              Kondisi terkini dan prakiraan 3 hari di {regionName}
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-primary-soft bg-bg p-4">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <CurrentIcon className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-medium text-text-muted">{currentMeta.label}</p>
              <p className="whitespace-nowrap text-3xl font-bold tabular-nums tracking-tight text-text">
                {formatNumberId(weather.current.temperature)} °C
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-x-5 gap-y-1 text-sm">
            <div>
              <dt className="text-sm text-text-muted">Kelembapan udara</dt>
              <dd className="font-semibold tabular-nums text-text">
                {formatNumberId(weather.current.air_humidity)}%
              </dd>
            </div>
            <div>
              <dt className="text-sm text-text-muted">
                <TermHint termId="curah-hujan" label="Curah hujan" />
              </dt>
              <dd className="whitespace-nowrap font-semibold tabular-nums text-text">
                {formatNumberId(weather.current.rainfall_mm)} mm/jam
              </dd>
            </div>
          </dl>
        </div>

        {/* 3 prakiraan harian: baris ringkas di HP 360px, 3 kartu sejajar di tablet/desktop */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
          {weather.forecast.map((day) => {
            const meta = WEATHER_INFO[day.condition];
            const DayIcon = meta.Icon;
            return (
              <div
                key={day.date}
                className="flex items-center justify-between gap-3 rounded-lg border border-primary-soft bg-bg p-3 sm:flex-col sm:items-stretch sm:justify-between sm:p-3.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text-muted sm:text-xs sm:uppercase sm:tracking-wide">
                    {formatDateId(day.date)}
                  </p>
                  <div className="mt-1 flex items-center gap-2 sm:mt-2">
                    <DayIcon className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                    <span className="text-sm font-semibold text-text">{meta.label}</span>
                  </div>
                </div>
                <div className="shrink-0 space-y-0.5 text-right text-sm sm:mt-3 sm:space-y-1 sm:border-t sm:border-primary-soft sm:pt-2.5 sm:text-left">
                  <p className="whitespace-nowrap font-semibold tabular-nums text-text">
                    {formatNumberId(day.temp_min)} – {formatNumberId(day.temp_max)} °C
                  </p>
                  <p className="text-sm text-text-muted">Peluang hujan: {day.rain_probability}%</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary-soft bg-bg/60 px-4 py-3 sm:px-5">
        <DataTimestamp dataAt={weather.current.data_at} />
        <span className="text-xs text-text-muted">Prakiraan 3 hari wilayah DIY</span>
      </div>
    </section>
  );
}
