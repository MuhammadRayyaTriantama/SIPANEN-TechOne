import type { CommodityItem, FarmerOption } from '../services/types';
import { formatDateId } from '../utils/formatters';
import {
  getMinHarvestDateWib,
  getTodayWibDateString,
  type HarvestFormErrors,
  type HarvestFormValues,
} from '../utils/harvestValidation';
import { FieldErrorText } from './FieldErrorText';
import { TermHint } from './TermHint';

interface HarvestFormFieldsProps {
  values: HarvestFormValues;
  errors: HarvestFormErrors;
  commodities: CommodityItem[];
  farmers?: FarmerOption[];
  showFarmerSelect?: boolean;
  disabled?: boolean;
  onChange: <K extends keyof HarvestFormValues>(field: K, value: HarvestFormValues[K]) => void;
}

/** Kumpulan kolom formulir data panen sesuai F-03 a-d (DESIGN.md v2.0 — lokalisasi tanggal & bantuan satuan) */
export function HarvestFormFields({
  values,
  errors,
  commodities,
  farmers = [],
  showFarmerSelect = false,
  disabled = false,
  onChange,
}: HarvestFormFieldsProps) {
  const formattedDatePreview =
    values.harvestDate && /^\d{4}-\d{2}-\d{2}$/.test(values.harvestDate)
      ? formatDateId(values.harvestDate)
      : null;

  return (
    <div className="space-y-4">
      {showFarmerSelect ? (
        <div>
          <label htmlFor="farmer-select" className="block text-base font-medium text-text">
            Pilih Petani (Kabupaten Penugasan)
          </label>
          <select
            id="farmer-select"
            name="farmer_id"
            value={values.farmerId ?? ''}
            onChange={(e) => onChange('farmerId', e.target.value)}
            aria-invalid={Boolean(errors.farmerId)}
            aria-describedby={errors.farmerId ? 'farmer-error' : undefined}
            disabled={disabled}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
          >
            <option value="">-- Pilih petani --</option>
            {farmers.map((farmer) => (
              <option key={farmer.id} value={farmer.id}>
                {farmer.full_name}
              </option>
            ))}
          </select>
          <FieldErrorText id="farmer-error" message={errors.farmerId} />
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="commodity-select" className="text-base font-medium text-text">
              Komoditas
            </label>
            <TermHint termId="komoditas" iconOnly />
          </div>
          <select
            id="commodity-select"
            name="commodity_id"
            value={values.commodityId}
            onChange={(e) => onChange('commodityId', e.target.value)}
            aria-invalid={Boolean(errors.commodityId)}
            aria-describedby={errors.commodityId ? 'commodity-error' : undefined}
            disabled={disabled}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
          >
            <option value="">-- Pilih komoditas --</option>
            {commodities.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <FieldErrorText id="commodity-error" message={errors.commodityId} />
        </div>

        <div>
          <label htmlFor="harvest-date" className="block text-base font-medium text-text">
            Tanggal Panen
          </label>
          <input
            id="harvest-date"
            name="harvest_date"
            type="date"
            min={getMinHarvestDateWib()}
            max={getTodayWibDateString()}
            value={values.harvestDate}
            onChange={(e) => onChange('harvestDate', e.target.value)}
            aria-invalid={Boolean(errors.harvestDate)}
            aria-describedby={errors.harvestDate ? 'harvest-date-error' : 'harvest-date-hint'}
            disabled={disabled}
            className="mt-1 block min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
          />
          {formattedDatePreview ? (
            <p id="harvest-date-hint" className="mt-1 text-sm font-medium text-primary">
              Tanggal dipilih: {formattedDatePreview}
            </p>
          ) : null}
          <FieldErrorText id="harvest-date-error" message={errors.harvestDate} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="area-ha" className="text-base font-medium text-text">
              Luas Panen (hektar)
            </label>
            <TermHint termId="luas-panen" iconOnly />
          </div>
          <input
            id="area-ha"
            name="area_ha"
            type="text"
            inputMode="decimal"
            placeholder="Contoh: 0,5"
            value={values.areaHa}
            onChange={(e) => onChange('areaHa', e.target.value)}
            aria-invalid={Boolean(errors.areaHa)}
            aria-describedby={errors.areaHa ? 'area-error' : 'area-hint'}
            disabled={disabled}
            className="mt-1 block min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
          />
          <p id="area-hint" className="mt-1.5 text-sm text-text-muted">
            1 hektar = 10.000 m² (contoh: sawah 2.500 m² diisi 0,25)
          </p>
          <FieldErrorText id="area-error" message={errors.areaHa} />
        </div>

        <div>
          <label htmlFor="quantity-kg" className="block text-base font-medium text-text">
            Jumlah Hasil Panen (kg)
          </label>
          <input
            id="quantity-kg"
            name="quantity_kg"
            type="text"
            inputMode="decimal"
            placeholder="Contoh: 2500"
            value={values.quantityKg}
            onChange={(e) => onChange('quantityKg', e.target.value)}
            aria-invalid={Boolean(errors.quantityKg)}
            aria-describedby={errors.quantityKg ? 'quantity-error' : undefined}
            disabled={disabled}
            className="mt-1 block min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
          />
          <FieldErrorText id="quantity-error" message={errors.quantityKg} />
        </div>
      </div>

      <div>
        <label htmlFor="harvest-notes" className="block text-base font-medium text-text">
          Catatan (opsional)
        </label>
        <textarea
          id="harvest-notes"
          name="notes"
          rows={2}
          maxLength={500}
          placeholder="Contoh: Kondisi gabah baik saat panen"
          value={values.notes}
          onChange={(e) => onChange('notes', e.target.value)}
          aria-invalid={Boolean(errors.notes)}
          aria-describedby={errors.notes ? 'notes-error' : undefined}
          disabled={disabled}
          className="mt-1 block w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
        />
        <FieldErrorText id="notes-error" message={errors.notes} />
      </div>
    </div>
  );
}
