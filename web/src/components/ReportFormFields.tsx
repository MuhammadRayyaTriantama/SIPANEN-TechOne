import type { CommodityItem, RegionItem, ReportDataType } from '../services/types';
import { COMMODITY_RELEVANT_TYPES, REPORT_DATA_TYPE_OPTIONS } from '../utils/reportLabels';
import { FieldErrorText } from './FieldErrorText';
import { TermHint } from './TermHint';

export interface ReportFormValues {
  dataType: ReportDataType;
  regionId: string;
  commodityId: string;
  shownText: string;
  actualText: string;
  suggestedValue: string;
}

export interface ReportFormErrors {
  regionId?: string;
  shownText?: string;
  actualText?: string;
  suggestedValue?: string;
}

interface ReportFormFieldsProps {
  values: ReportFormValues;
  errors: ReportFormErrors;
  regions: RegionItem[];
  commodities: CommodityItem[];
  disabled: boolean;
  onChange: <K extends keyof ReportFormValues>(field: K, value: ReportFormValues[K]) => void;
}

/** Kolom-kolom formulir laporan ketidaksesuaian data (F-03 i) */
export function ReportFormFields({
  values,
  errors,
  regions,
  commodities,
  disabled,
  onChange,
}: ReportFormFieldsProps) {
  const showCommodityField = COMMODITY_RELEVANT_TYPES.has(values.dataType);

  return (
    <>
      <div>
        <div className="flex items-center gap-1.5">
          <label htmlFor="report-data-type" className="text-base font-medium text-text">
            Jenis Data
          </label>
          <TermHint termId="laporan-data" iconOnly />
        </div>
        <select
          id="report-data-type"
          value={values.dataType}
          onChange={(e) => onChange('dataType', e.target.value as ReportDataType)}
          disabled={disabled}
          className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
        >
          {REPORT_DATA_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="report-region" className="block text-base font-medium text-text">
          Wilayah
        </label>
        <select
          id="report-region"
          value={values.regionId}
          onChange={(e) => onChange('regionId', e.target.value)}
          aria-invalid={Boolean(errors.regionId)}
          aria-describedby={errors.regionId ? 'report-region-error' : undefined}
          disabled={disabled}
          className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
        >
          <option value="">-- Pilih wilayah --</option>
          {regions.map((region) => (
            <option key={region.id} value={region.id}>
              {region.name}
            </option>
          ))}
        </select>
        <FieldErrorText id="report-region-error" message={errors.regionId} />
      </div>

      {showCommodityField ? (
        <div>
          <label htmlFor="report-commodity" className="block text-base font-medium text-text">
            Komoditas (opsional)
          </label>
          <select
            id="report-commodity"
            value={values.commodityId}
            onChange={(e) => onChange('commodityId', e.target.value)}
            disabled={disabled}
            className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
          >
            <option value="">-- Pilih komoditas jika relevan --</option>
            {commodities.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div>
        <label htmlFor="report-shown" className="block text-base font-medium text-text">
          Yang tampil di website
        </label>
        <textarea
          id="report-shown"
          rows={3}
          maxLength={1000}
          value={values.shownText}
          onChange={(e) => onChange('shownText', e.target.value)}
          placeholder="Tulis angka atau status yang sedang tampil di website (minimal 10 karakter)"
          aria-invalid={Boolean(errors.shownText)}
          aria-describedby={errors.shownText ? 'report-shown-error' : undefined}
          disabled={disabled}
          className="mt-1 block w-full rounded-md border border-neutral bg-surface px-3 py-2 text-base text-text"
        />
        <FieldErrorText id="report-shown-error" message={errors.shownText} />
      </div>

      <div>
        <label htmlFor="report-actual" className="block text-base font-medium text-text">
          Kondisi sebenarnya di lapangan
        </label>
        <textarea
          id="report-actual"
          rows={3}
          maxLength={1000}
          value={values.actualText}
          onChange={(e) => onChange('actualText', e.target.value)}
          placeholder="Jelaskan kenyataan yang Anda temui di lapangan (minimal 10 karakter)"
          aria-invalid={Boolean(errors.actualText)}
          aria-describedby={errors.actualText ? 'report-actual-error' : undefined}
          disabled={disabled}
          className="mt-1 block w-full rounded-md border border-neutral bg-surface px-3 py-2 text-base text-text"
        />
        <FieldErrorText id="report-actual-error" message={errors.actualText} />
      </div>

      <div>
        <label htmlFor="report-suggested" className="block text-base font-medium text-text">
          Nilai menurut Anda (opsional)
        </label>
        <input
          id="report-suggested"
          type="text"
          maxLength={200}
          value={values.suggestedValue}
          onChange={(e) => onChange('suggestedValue', e.target.value)}
          placeholder="Contoh: Harga gabah di desa saat ini Rp 6.800/kg"
          aria-invalid={Boolean(errors.suggestedValue)}
          aria-describedby={errors.suggestedValue ? 'report-suggested-error' : undefined}
          disabled={disabled}
          className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
        />
        <FieldErrorText id="report-suggested-error" message={errors.suggestedValue} />
      </div>
    </>
  );
}
