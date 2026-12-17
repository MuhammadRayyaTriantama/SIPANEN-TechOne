import type { AnalyticsReviewType, RegionItem } from '../services/types';

interface ReviewFiltersBarProps {
  isAdmin: boolean;
  regions: RegionItem[];
  typeFilter: AnalyticsReviewType | '';
  statusFilter: string;
  regionFilter: string;
  onTypeChange: (value: AnalyticsReviewType | '') => void;
  onStatusChange: (value: string) => void;
  onRegionChange: (value: string) => void;
}

/** Baris filter untuk tab "Hasil perlu ditinjau" (jenis, status, dan wilayah khusus Admin) */
export function ReviewFiltersBar({
  isAdmin,
  regions,
  typeFilter,
  statusFilter,
  regionFilter,
  onTypeChange,
  onStatusChange,
  onRegionChange,
}: ReviewFiltersBarProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div>
        <label htmlFor="review-type-filter" className="block text-sm font-medium text-text">
          Jenis Hasil
        </label>
        <select
          id="review-type-filter"
          value={typeFilter}
          onChange={(e) => onTypeChange(e.target.value as AnalyticsReviewType | '')}
          className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
        >
          <option value="">Semua jenis</option>
          <option value="prediction">Prediksi panen</option>
          <option value="price">Estimasi harga</option>
        </select>
      </div>

      <div>
        <label htmlFor="review-status-filter" className="block text-sm font-medium text-text">
          Status Tinjauan
        </label>
        <select
          id="review-status-filter"
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
          className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
        >
          <option value="perlu_ditinjau,ditarik">Perlu ditinjau &amp; Ditarik</option>
          <option value="perlu_ditinjau">Perlu ditinjau</option>
          <option value="ditarik">Ditarik</option>
          {isAdmin ? <option value="normal">Normal</option> : null}
        </select>
      </div>

      {isAdmin ? (
        <div>
          <label htmlFor="review-region-filter" className="block text-sm font-medium text-text">
            Wilayah
          </label>
          <select
            id="review-region-filter"
            value={regionFilter}
            onChange={(e) => onRegionChange(e.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
          >
            <option value="">Semua wilayah</option>
            {regions.map((region) => (
              <option key={region.id} value={region.id}>
                {region.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
    </div>
  );
}
