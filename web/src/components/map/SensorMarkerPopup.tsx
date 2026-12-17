import L from 'leaflet';
import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import type { MapPointFeature, PointStatus, RegionStatus } from '../../services/types';
import { formatNumberId } from '../../utils/formatters';
import { REGION_STATUS_LABELS } from '../../utils/mapGeometry';
import { DataTimestamp } from '../DataTimestamp';
import { StatusBadge } from '../StatusBadge';

export const POINT_STATUS_ARIA_LABELS: Record<PointStatus, string> = {
  aman: 'Aman',
  perhatian: 'Perhatian',
  risiko_tinggi: 'Risiko Tinggi',
  offline: 'Offline',
};

export function MapInteractionSync({ interactiveDrag }: { interactiveDrag: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (interactiveDrag) {
      map.dragging?.enable();
    } else {
      map.dragging?.disable();
    }
  }, [map, interactiveDrag]);
  return null;
}

export function createRegionLabelIcon(regionName: string, status: RegionStatus): L.DivIcon {
  const shortName = regionName.replace(/^Kabupaten\s+/i, '');
  const statusText = REGION_STATUS_LABELS[status];
  return L.divIcon({
    className: 'sipanen-region-label-icon',
    iconSize: [140, 36],
    iconAnchor: [70, 18],
    html: `<div class="pointer-events-none inline-flex flex-col items-center rounded bg-surface/90 px-2 py-0.5 text-center shadow-sm ring-1 ring-primary-soft">
      <span class="text-xs font-semibold leading-tight text-text">${shortName}</span>
      <span class="text-[11px] font-medium leading-tight text-text-muted">${statusText}</span>
    </div>`,
  });
}

interface SensorMarkerPopupProps {
  props: MapPointFeature['properties'];
  regionName: string;
}

/** Konten popup ringkasan titik sensor pada peta DIY tanpa data pribadi petani */
export function SensorMarkerPopup({ props, regionName }: SensorMarkerPopupProps) {
  return (
    <div className="min-w-[220px] space-y-2 text-sm text-text">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-text">
            {props.code} · {props.label}
          </p>
          <p className="text-xs text-text-muted">{regionName}</p>
        </div>
        <StatusBadge status={props.status} />
      </div>
      {props.latest ? (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-lg bg-bg p-2 text-xs">
          <div>
            <dt className="text-text-muted">Kelembapan tanah</dt>
            <dd className="font-semibold tabular-nums text-text">
              {formatNumberId(props.latest.soil_moisture, 1)}%
            </dd>
          </div>
          <div>
            <dt className="text-text-muted">pH tanah</dt>
            <dd className="font-semibold tabular-nums text-text">
              {formatNumberId(props.latest.soil_ph, 2)}
            </dd>
          </div>
          <div>
            <dt className="text-text-muted">Suhu udara</dt>
            <dd className="font-semibold tabular-nums text-text">
              {formatNumberId(props.latest.temperature, 1)} °C
            </dd>
          </div>
          <div>
            <dt className="text-text-muted">Kelembapan udara</dt>
            <dd className="font-semibold tabular-nums text-text">
              {formatNumberId(props.latest.air_humidity, 1)}%
            </dd>
          </div>
        </dl>
      ) : (
        <p className="text-xs text-text-muted">Nilai terbaru belum tersedia.</p>
      )}
      <div className="flex items-center justify-between gap-2 pt-1">
        <DataTimestamp dataAt={props.data_at} />
        <Link
          to={`/pemantauan/${encodeURIComponent(props.code)}`}
          className="inline-flex min-h-[44px] items-center text-sm font-semibold text-primary underline hover:text-primary-hover"
        >
          Detail titik
        </Link>
      </div>
    </div>
  );
}
