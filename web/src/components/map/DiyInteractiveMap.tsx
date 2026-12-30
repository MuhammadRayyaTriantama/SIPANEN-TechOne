import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Hand, Info, Lock } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { GeoJSON, MapContainer, Marker, Pane, Polygon, Popup, TileLayer } from 'react-leaflet';
import type {
  MapBoundariesFeatureCollection,
  MapPointFeature,
  RegionCode,
  RegionItem,
  RegionStatus,
} from '../../services/types';
import { cn } from '../../utils/cn';
import {
  buildDiyOuterMaskRings,
  computeFeatureCenter,
  createStatusMarkerIcon,
  DIY_CENTER,
  DIY_DEFAULT_ZOOM,
  DIY_MAX_BOUNDS,
  DIY_MAX_ZOOM,
  DIY_MIN_ZOOM,
  getRegionBoundaryStyle,
  REGION_STATUS_LABELS,
} from '../../utils/mapGeometry';
import { DataTimestamp } from '../DataTimestamp';
import {
  createRegionLabelIcon,
  MapInteractionSync,
  POINT_STATUS_ARIA_LABELS,
  SensorMarkerPopup,
} from './SensorMarkerPopup';

interface DiyInteractiveMapProps {
  regions: RegionItem[];
  points: MapPointFeature[];
  boundaries: MapBoundariesFeatureCollection | null;
  selectedRegionId: string;
  isSimulated: boolean;
  onSelectRegion: (regionId: string) => void;
}

/**
 * Peta interaktif DIY (F-07 a-g; TC-UI-08, 09, 12) dengan isolasi z-index (isolate z-0),
 * basemap OSM DIY selalu tampil, proteksi anti scroll-trap mobile, & tombol kabupaten keyboard.
 */
export function DiyInteractiveMap({
  regions,
  points,
  boundaries,
  selectedRegionId,
  onSelectRegion,
}: DiyInteractiveMapProps) {
  const [mobileDragUnlocked, setMobileDragUnlocked] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 768,
  );

  useEffect(() => {
    function handleResize() {
      if (window.innerWidth >= 768) {
        setMobileDragUnlocked(true);
      }
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const regionByCode = useMemo(() => {
    const map = new Map<RegionCode, RegionItem>();
    for (const region of regions) map.set(region.code, region);
    return map;
  }, [regions]);

  const selectedRegionCode = useMemo(
    () => regions.find((r) => r.id === selectedRegionId)?.code ?? null,
    [regions, selectedRegionId],
  );

  const maskRings = useMemo(
    () => (boundaries ? buildDiyOuterMaskRings(boundaries) : null),
    [boundaries],
  );

  const latestMapDataAt = useMemo(() => {
    const timestamps = points
      .map((pt) => pt.properties.data_at)
      .filter((ts): ts is string => Boolean(ts))
      .sort();
    return timestamps[timestamps.length - 1] ?? null;
  }, [points]);

  const hasBoundaries = Boolean(boundaries && boundaries.features.length > 0 && maskRings);

  return (
    <section
      aria-label="Peta interaktif wilayah DIY"
      data-has-boundaries={hasBoundaries ? 'true' : 'false'}
      data-diy-mask={hasBoundaries ? 'active' : 'fallback'}
      data-max-bounds-locked="true"
      className="sipanen-card overflow-hidden rounded-xl border border-primary-soft bg-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary-soft bg-primary-soft/40 px-4 py-3.5 sm:px-5">
        <div>
          <h2 className="text-lg font-semibold text-text">
            Peta Wilayah &amp; {points.length} Titik Pemantauan DIY
          </h2>
          <p className="text-sm text-text-muted">
            Klik titik sensor untuk ringkasan kondisi lahan; peta dikunci pada wilayah DIY.
          </p>
        </div>
        <DataTimestamp dataAt={latestMapDataAt} />
      </div>

      {/* Pilihan cepat 5 wilayah aksesibel keyboard (sinkron dengan peta & grafik) */}
      {regions.length > 0 ? (
        <div
          aria-label="Pilih wilayah pada peta"
          className="sipanen-no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto border-b border-primary-soft bg-bg/70 px-4 py-2.5 lg:flex-wrap lg:overflow-visible"
        >
          {regions.map((region) => {
            const isSelected = region.id === selectedRegionId;
            return (
              <button
                key={region.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectRegion(region.id)}
                className={cn(
                  'inline-flex min-h-[44px] shrink-0 snap-start items-center whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors',
                  isSelected
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-primary-soft bg-surface text-text hover:border-primary hover:bg-primary-soft/50',
                )}
              >
                {region.name} ({REGION_STATUS_LABELS[region.status]})
              </button>
            );
          })}
        </div>
      ) : null}

      {!hasBoundaries ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-primary-soft bg-bg px-4 py-2 text-sm text-text-muted"
        >
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-info" aria-hidden="true" />
            <span>Batas wilayah belum tersedia</span>
          </div>
          <span className="text-xs">Peta dasar DIY tetap ditampilkan sebagai panduan lokasi.</span>
        </div>
      ) : null}

      {/* Kontainer terisolasi (isolate z-0) agar pane Leaflet TIDAK menembus header sticky z-40 */}
      <div className="relative isolate z-0 h-[340px] w-full bg-surface sm:h-[460px] lg:h-[500px]">
        <MapContainer
          center={DIY_CENTER}
          zoom={DIY_DEFAULT_ZOOM}
          minZoom={DIY_MIN_ZOOM}
          maxZoom={DIY_MAX_ZOOM}
          maxBounds={DIY_MAX_BOUNDS}
          maxBoundsViscosity={1.0}
          attributionControl={false}
          scrollWheelZoom={false}
          dragging={mobileDragUnlocked}
          className="h-full w-full"
          style={{ backgroundColor: 'var(--color-surface)' }}
        >
          <MapInteractionSync interactiveDrag={mobileDragUnlocked} />
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />

          {hasBoundaries && maskRings ? (
            <Pane name="diy-mask-pane" style={{ zIndex: 350 }}>
              <Polygon
                positions={maskRings}
                pathOptions={{
                  stroke: false,
                  fillColor: 'var(--color-surface)',
                  fillOpacity: 1,
                  fillRule: 'evenodd',
                }}
                interactive={false}
              />
            </Pane>
          ) : null}

          {hasBoundaries && boundaries ? (
            <Pane name="diy-boundaries-pane" style={{ zIndex: 420 }}>
              {boundaries.features.map((feature) => {
                const region = regionByCode.get(feature.properties.code);
                const status: RegionStatus = region?.status ?? 'belum_ada_data';
                const isSelected = selectedRegionCode === feature.properties.code;
                return (
                  <GeoJSON
                    key={`${feature.properties.code}-${status}-${String(isSelected)}`}
                    data={feature}
                    style={() => getRegionBoundaryStyle(status, isSelected)}
                    eventHandlers={{
                      click: () => {
                        if (region) onSelectRegion(region.id);
                      },
                    }}
                  />
                );
              })}
            </Pane>
          ) : null}

          {hasBoundaries && boundaries
            ? boundaries.features.map((feature) => {
                const region = regionByCode.get(feature.properties.code);
                const status: RegionStatus = region?.status ?? 'belum_ada_data';
                const center = computeFeatureCenter(feature);
                const labelName = region?.name ?? feature.properties.name;
                return (
                  <Marker
                    key={`label-${feature.properties.code}-${status}`}
                    position={center}
                    icon={createRegionLabelIcon(labelName, status)}
                    interactive={false}
                    zIndexOffset={-50}
                  />
                );
              })
            : null}

          {points.map((feature) => {
            const [lng, lat] = feature.geometry.coordinates;
            const props = feature.properties;
            const region = regionByCode.get(props.region_code);
            const isHighlighted = selectedRegionCode === props.region_code;
            const statusText = POINT_STATUS_ARIA_LABELS[props.status];
            const markerAria = `${props.code} ${props.label}, ${region?.name ?? props.region_code} — Status: ${statusText}`;

            return (
              <Marker
                key={`${props.code}-${props.status}`}
                position={[lat, lng]}
                icon={createStatusMarkerIcon(props.status, props.code, isHighlighted)}
                alt={markerAria}
                eventHandlers={{
                  add: (e) => {
                    const el = (e.target as L.Marker).getElement();
                    if (el) {
                      el.setAttribute('aria-label', markerAria);
                      el.setAttribute('role', 'button');
                    }
                  },
                }}
              >
                <Popup>
                  <SensorMarkerPopup props={props} regionName={region?.name ?? props.region_code} />
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>

        {/* Tombol anti-scroll-trap khusus mobile */}
        <button
          type="button"
          onClick={() => setMobileDragUnlocked((prev) => !prev)}
          className="sipanen-card absolute bottom-3 right-3 z-[500] inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary-soft bg-surface/95 px-3.5 py-2 text-xs font-semibold text-text hover:bg-primary-soft md:hidden"
        >
          {mobileDragUnlocked ? (
            <>
              <Lock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Kunci Peta</span>
            </>
          ) : (
            <>
              <Hand className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Geser Peta</span>
            </>
          )}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary-soft bg-bg px-4 py-2 text-xs text-text-muted">
        <div className="flex flex-wrap items-center gap-1.5">
          <span>Batas wilayah: geoBoundaries (CC BY 4.0)</span>
          {!hasBoundaries ? <span>· belum termuat di mode simulasi</span> : null}
        </div>
        <span>© OpenStreetMap contributors</span>
      </div>
    </section>
  );
}
