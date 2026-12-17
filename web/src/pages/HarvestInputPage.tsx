import { AlertTriangle, CheckCircle2, ClipboardList } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { HarvestFormFields } from '../components/HarvestFormFields';
import { PageHeaderBanner } from '../components/PageHeaderBanner';
import { useAuth } from '../contexts/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { harvestService } from '../services/harvestService';
import type { CommodityItem, FarmerOption } from '../services/types';
import {
  getTodayWibDateString,
  type HarvestFormErrors,
  type HarvestFormValues,
  validateHarvestForm,
} from '../utils/harvestValidation';

function createInitialValues(): HarvestFormValues {
  return {
    farmerId: '',
    commodityId: '',
    harvestDate: getTodayWibDateString(),
    areaHa: '',
    quantityKg: '',
    notes: '',
  };
}

// Halaman Input data hasil panen (F-03 a sampai d, wireframe Bagian 6)
export function HarvestInputPage() {
  const { user } = useAuth();
  const isPenyuluh = user?.role === 'penyuluh';

  const [commodities, setCommodities] = useState<CommodityItem[]>([]);
  const [farmers, setFarmers] = useState<FarmerOption[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [values, setValues] = useState<HarvestFormValues>(createInitialValues);
  const [fieldErrors, setFieldErrors] = useState<HarvestFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadFormOptions() {
      setIsLoadingOptions(true);
      setLoadError(null);
      try {
        const [commoditiesRes, farmersRes] = await Promise.all([
          harvestService.getCommodities(),
          isPenyuluh ? harvestService.getFarmers() : Promise.resolve(null),
        ]);
        if (cancelled) return;
        setCommodities(commoditiesRes.data);
        if (farmersRes) setFarmers(farmersRes.data);
      } catch (err) {
        if (cancelled) return;
        setLoadError(
          err instanceof ApiClientError
            ? err.message
            : 'Gagal memuat pilihan form. Silakan muat ulang halaman.',
        );
      } finally {
        if (!cancelled) setIsLoadingOptions(false);
      }
    }
    void loadFormOptions();
    return () => {
      cancelled = true;
    };
  }, [isPenyuluh]);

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
    setSuccessMessage(null);

    const { errors, parsed } = validateHarvestForm(values, { requireFarmer: isPenyuluh });
    if (!parsed) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await harvestService.createRecord(parsed);
      setSuccessMessage('Data panen berhasil dikirim');
      setValues(createInitialValues());
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal mengirim data panen. Silakan coba lagi.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-4xl space-y-5">
        <PageHeaderBanner
          eyebrow="Pencatatan Produksi Lapangan"
          title="Input Data Panen"
          description={
            <p>
              {isPenyuluh
                ? 'Catat data hasil panen untuk petani di kabupaten penugasan Anda.'
                : 'Catat dan kirim data hasil panen Anda. Data yang dikirim tidak dapat diubah langsung oleh petani.'}
            </p>
          }
          actions={
            <Link
              to="/input-panen/riwayat"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-primary bg-surface px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-soft"
            >
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
              <span>Lihat Riwayat Input</span>
            </Link>
          }
        />

        {loadError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-status-risk px-4 py-3 text-base text-on-primary"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{loadError}</span>
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-status-safe px-4 py-3 text-base font-medium text-on-primary"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
            <Link
              to="/input-panen/riwayat"
              className="inline-flex min-h-[40px] items-center rounded-lg bg-surface px-3.5 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              Buka Riwayat
            </Link>
          </div>
        ) : null}

        <section className="sipanen-card rounded-xl border border-primary-soft bg-surface p-5 sm:p-6">
          {isLoadingOptions ? (
            <div role="status" aria-label="Memuat formulir" className="space-y-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-12 animate-pulse rounded-lg bg-bg" />
              ))}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <HarvestFormFields
                values={values}
                errors={fieldErrors}
                commodities={commodities}
                farmers={farmers}
                showFarmerSelect={isPenyuluh}
                disabled={isSubmitting}
                onChange={handleFieldChange}
              />

              {submitError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg bg-status-risk px-3.5 py-2.5 text-sm font-medium text-on-primary"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary-soft pt-4">
                <p className="text-sm text-text-muted">
                  Pastikan komoditas, tanggal, luas, dan berat panen sudah benar sebelum mengirim.
                </p>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-primary px-6 py-2.5 text-base font-semibold text-on-primary shadow-sm hover:bg-primary-hover disabled:opacity-60 sm:w-auto"
                >
                  {isSubmitting ? 'Mengirim...' : 'Kirim Data'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
