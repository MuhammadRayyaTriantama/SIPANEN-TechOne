import L from 'leaflet';
import type {
  MapBoundariesFeatureCollection,
  MapBoundaryFeature,
  PointStatus,
  RegionStatus,
} from '../services/types';

/** Pusat dan batas kunci tampilan peta DIY agar tidak dapat digeser jauh dari DIY (F-07 a, TC-UI-08) */
export const DIY_CENTER: [number, number] = [-7.85, 110.38];
export const DIY_MAX_BOUNDS: [[number, number], [number, number]] = [
  [-8.26, 109.95],
  [-7.5, 110.88],
];
export const DIY_DEFAULT_ZOOM = 10;
export const DIY_MIN_ZOOM = 10;
export const DIY_MAX_ZOOM = 14;

/** Cincin luar dunia untuk topeng putih di luar poligon DIY */
const WORLD_OUTER_RING: [number, number][] = [
  [-85, -180],
  [-85, 180],
  [85, 180],
  [85, -180],
];

/** Konversi pasangan [lng, lat] GeoJSON menjadi [lat, lng] Leaflet */
function toLatLngRing(ring: number[][]): [number, number][] {
  return ring
    .filter((coord) => coord.length >= 2)
    .map((coord) => [coord[1], coord[0]] as [number, number]);
}

/**
 * Membangun cincin poligon topeng putih di luar DIY:
 * cincin pertama mencakup seluruh dunia, diikuti lubang (hole) dari setiap batas wilayah DIY.
 */
export function buildDiyOuterMaskRings(
  boundaries: MapBoundariesFeatureCollection,
): [number, number][][] {
  const holes: [number, number][][] = [];

  for (const feature of boundaries.features) {
    if (feature.geometry.type === 'Polygon') {
      const coords = feature.geometry.coordinates as number[][][];
      if (coords[0] && coords[0].length >= 3) {
        holes.push(toLatLngRing(coords[0]));
      }
    } else if (feature.geometry.type === 'MultiPolygon') {
      const polys = feature.geometry.coordinates as number[][][][];
      for (const poly of polys) {
        if (poly[0] && poly[0].length >= 3) {
          holes.push(toLatLngRing(poly[0]));
        }
      }
    }
  }

  return [WORLD_OUTER_RING, ...holes];
}

/** Menghitung titik tengah kotak pembatas fitur GeoJSON untuk penempatan label kabupaten */
export function computeFeatureCenter(feature: MapBoundaryFeature): [number, number] {
  const rings: [number, number][][] = [];
  if (feature.geometry.type === 'Polygon') {
    const coords = feature.geometry.coordinates as number[][][];
    if (coords[0]) rings.push(toLatLngRing(coords[0]));
  } else if (feature.geometry.type === 'MultiPolygon') {
    const polys = feature.geometry.coordinates as number[][][][];
    for (const poly of polys) {
      if (poly[0]) rings.push(toLatLngRing(poly[0]));
    }
  }

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  for (const ring of rings) {
    for (const [lat, lng] of ring) {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }
  }

  if (!Number.isFinite(minLat)) return DIY_CENTER;
  return [(minLat + maxLat) / 2, (minLng + maxLng) / 2];
}

export const REGION_STATUS_LABELS: Record<RegionStatus, string> = {
  aman: 'Aman',
  perhatian: 'Perhatian',
  risiko_tinggi: 'Risiko Tinggi',
  belum_ada_data: 'Belum ada data',
};

export const POINT_STATUS_LABELS: Record<PointStatus, string> = {
  aman: 'Aman',
  perhatian: 'Perhatian',
  risiko_tinggi: 'Risiko Tinggi',
  offline: 'Offline',
};

/** Gaya batas poligon kabupaten: warna token + garis tebal + pola garis berbeda per status (F-07 a, b) */
export function getRegionBoundaryStyle(status: RegionStatus, isSelected: boolean): L.PathOptions {
  const weight = isSelected ? 4 : 3;
  switch (status) {
    case 'aman':
      return {
        color: 'var(--color-status-safe)',
        fillColor: 'var(--color-status-safe)',
        fillOpacity: isSelected ? 0.28 : 0.16,
        weight,
      };
    case 'perhatian':
      return {
        color: 'var(--color-status-attention)',
        fillColor: 'var(--color-status-attention)',
        fillOpacity: isSelected ? 0.34 : 0.2,
        weight,
        dashArray: '8 4',
      };
    case 'risiko_tinggi':
      return {
        color: 'var(--color-status-risk)',
        fillColor: 'var(--color-status-risk)',
        fillOpacity: isSelected ? 0.32 : 0.2,
        weight,
        dashArray: '10 4 2 4',
      };
    case 'belum_ada_data':
      return {
        color: 'var(--color-neutral)',
        fillColor: 'var(--color-neutral)',
        fillOpacity: isSelected ? 0.2 : 0.1,
        weight,
        dashArray: '4 6',
      };
  }
}

/**
 * Membuat ikon marker titik sensor dengan bentuk dan warna token berbeda per status (Bagian 7 & F-07 b):
 * - Aman: lingkaran + centang
 * - Perhatian: persegi + tanda seru (teks gelap)
 * - Risiko Tinggi: segitiga + tanda seru
 * - Offline: segi delapan + silang putus
 */
export function createStatusMarkerIcon(
  status: PointStatus,
  code: string,
  isHighlighted: boolean,
): L.DivIcon {
  const statusLabel = POINT_STATUS_LABELS[status];
  const ringClass = isHighlighted ? 'scale-110 ring-2 ring-primary ring-offset-1' : '';

  let shape = 'circle';
  let svg = '';

  if (status === 'aman') {
    shape = 'circle';
    svg = `<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
      <circle cx="14" cy="14" r="12" fill="var(--color-status-safe)" stroke="var(--color-surface)" stroke-width="2" />
      <path d="M9 14.5l3.2 3.2L19 10.8" fill="none" stroke="var(--color-on-primary)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
    </svg>`;
  } else if (status === 'perhatian') {
    shape = 'square';
    svg = `<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
      <rect x="3" y="3" width="22" height="22" rx="3" fill="var(--color-status-attention)" stroke="var(--color-surface)" stroke-width="2" />
      <path d="M14 8v7" stroke="var(--color-on-status-attention)" stroke-width="2.6" stroke-linecap="round" />
      <circle cx="14" cy="19.5" r="1.5" fill="var(--color-on-status-attention)" />
    </svg>`;
  } else if (status === 'risiko_tinggi') {
    shape = 'triangle';
    svg = `<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
      <polygon points="14,2 26,24 2,24" fill="var(--color-status-risk)" stroke="var(--color-surface)" stroke-width="2" stroke-linejoin="round" />
      <path d="M14 10v6" stroke="var(--color-on-primary)" stroke-width="2.4" stroke-linecap="round" />
      <circle cx="14" cy="20" r="1.4" fill="var(--color-on-primary)" />
    </svg>`;
  } else {
    shape = 'octagon';
    svg = `<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
      <polygon points="9,2 19,2 26,9 26,19 19,26 9,26 2,19 2,9" fill="var(--color-neutral)" stroke="var(--color-surface)" stroke-width="2" stroke-linejoin="round" />
      <path d="M10 10l8 8M18 10l-8 8" stroke="var(--color-on-primary)" stroke-width="2.2" stroke-linecap="round" />
    </svg>`;
  }

  return L.divIcon({
    className: 'sipanen-marker-icon',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -14],
    html: `<div class="flex h-8 w-8 items-center justify-center rounded-full ${ringClass}" data-sensor-code="${code}" data-status="${status}" data-shape="${shape}" title="${code} — ${statusLabel}">${svg}</div>`,
  });
}
