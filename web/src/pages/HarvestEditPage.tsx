import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { FieldErrorText } from '../components/FieldErrorText';
import { HarvestFormFields } from '../components/HarvestFormFields';
import { ApiClientError } from '../services/apiClient';
import { harvestService } from '../services/harvestService';
import type { CommodityItem, ProductionRecordItem } from '../services/types';
import { formatTimestampWib } from '../utils/formatters';
import {
  type HarvestFormErrors,
  type HarvestFormValues,
  validateHarvestForm,
  validateReason,
} from '../utils/harvestValidation';

// Halaman Ubah catatan panen dengan kolom alasan wajib (F-03 f-h, Bagian 5 & 6)
export function HarvestEditPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();

  const [record, setRecord] = useState<ProductionRecordItem | null>(null);
  const [commodities, setCommodities] = useState<CommodityItem[]>([]);
  const [values, setValues] = useState<HarvestFormValues>({
    commodityId: '',
    harvestDate: '',
    areaHa: '',
    quantityKg: '',
    notes: '',
  });
  const [reason, setReason] = useState('');
  const [fieldErrors, setFieldErrors] = useState<HarvestFormErrors>({});
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    async function loadRecord() {
      setIsLoading(true);
      setNotFound(false);
      setLoadError(null);
      try {
        const [recordRes, commoditiesRes] = await Promise.all([
          harvestService.getRecordById(id),
          harvestService.getCommodities(),
        ]);
        if (cancelled) return;
        const rec = recordRes.data;
        setRecord(rec);
        setCommodities(commoditiesRes.data);
        setValues({
          commodityId: rec.commodity_id,
          harvestDate: rec.harvest_date,
          areaHa: String(rec.area_ha),
          quantityKg: String(rec.quantity_kg),
          notes: rec.notes ?? '',
        });
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiClientError && err.status === 404) {
          setNotFound(true);
        } else {
          setLoadError(
            err instanceof ApiClientError
              ? err.message
              : 'Gagal memuat detail catatan panen. Silakan coba lagi.',
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadRecord();
    return () => {
      cancelled = true;
    };
  }, [id]);

  function handleFieldChange<K extends keyof HarvestFormValues>(
    field: K,
    value: HarvestFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const { errors, parsed } = validateHarvestForm(values, { requireFarmer: false });
    const reasonValidation = validateReason(reason);

    setFieldErrors(errors);
    setReasonError(reasonValidation);
    if (!parsed || reasonValidation) return;

    setIsSubmitting(true);
    try {
      await harvestService.updateRecord(id, {
        commodity_id: parsed.commodity_id,
        harvest_date: parsed.harvest_date,
        area_ha: parsed.area_ha,
        quantity_kg: parsed.quantity_kg,
        notes: parsed.notes,
        reason: reason.trim(),
      });
      navigate('/input-panen/riwayat', {
        replace: true,
        state: {
          flashMessage:
            'Perubahan catatan panen berhasil disimpan. Prediksi wilayah terdampak sedang dihitung ulang.',
        },
      });
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal menyimpan perubahan catatan panen. Silakan coba lagi.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          to="/input-panen/riwayat"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-base font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke riwayat panen</span>
        </Link>

        <div>
          <h1 className="text-2xl font-bold text-text">Ubah Catatan Panen</h1>
          <p className="mt-1 text-base text-text-muted">
            Setiap perubahan wajib menyertakan alasan dan akan dicatat pada log revisi serta memicu
            hitung ulang prediksi.
          </p>
        </div>

        {loadError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-status-risk px-4 py-3 text-base text-on-primary"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
        ) : null}

        {isLoading ? (
          <div role="status" aria-label="Memuat detail catatan" className="space-y-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-12 animate-pulse rounded-md bg-surface" />
            ))}
          </div>
        ) : notFound || !record ? (
          <section className="rounded-lg border border-primary-soft bg-surface p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-text">Catatan Panen Tidak Ditemukan</h2>
            <p className="mt-2 text-base text-text-muted">
              Catatan panen tidak ditemukan atau berada di luar wilayah penugasan Anda.
            </p>
          </section>
        ) : (
          <section className="rounded-lg border border-primary-soft bg-surface p-5 shadow-sm sm:p-6">
            <dl className="mb-5 grid grid-cols-1 gap-3 rounded-md bg-bg p-3.5 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-text-muted">Petani</dt>
                <dd className="font-semibold text-text">{record.farmer_name ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-text-muted">Wilayah</dt>
                <dd className="font-semibold text-text">{record.region_name}</dd>
              </div>
              <div>
                <dt className="text-text-muted">Dikirim</dt>
                <dd className="font-semibold text-text">{formatTimestampWib(record.created_at)}</dd>
              </div>
            </dl>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <HarvestFormFields
                values={values}
                errors={fieldErrors}
                commodities={commodities}
                disabled={isSubmitting}
                onChange={handleFieldChange}
              />

              <div>
                <label htmlFor="edit-reason" className="block text-base font-medium text-text">
                  Alasan perubahan
                </label>
                <textarea
                  id="edit-reason"
                  name="reason"
                  rows={3}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (reasonError) setReasonError(null);
                  }}
                  placeholder="Contoh: Penyesuaian hasil timbangan ulang bersama kelompok tani"
                  aria-invalid={Boolean(reasonError)}
                  aria-describedby={reasonError ? 'edit-reason-error' : undefined}
                  disabled={isSubmitting}
                  className="mt-1 block w-full rounded-md border border-neutral bg-surface px-3 py-2 text-base text-text"
                />
                <FieldErrorText id="edit-reason-error" message={reasonError ?? undefined} />
              </div>

              {submitError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md bg-status-risk px-3 py-2.5 text-sm font-medium text-on-primary"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              ) : null}

              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <Link
                  to="/input-panen/riwayat"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-neutral bg-surface px-5 py-2.5 text-base font-medium text-text hover:bg-primary-soft"
                >
                  Batal
                </Link>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-5 py-2.5 text-base font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </AppLayout>
  );
}
