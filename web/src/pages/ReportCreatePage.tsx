import { AlertTriangle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import {
  type ReportFormErrors,
  ReportFormFields,
  type ReportFormValues,
} from '../components/ReportFormFields';
import { useAuth } from '../contexts/AuthContext';
import { ApiClientError } from '../services/apiClient';
import { reportService } from '../services/reportService';
import type { CommodityItem, RegionItem } from '../services/types';
import { COMMODITY_RELEVANT_TYPES } from '../utils/reportLabels';

function validateReportValues(values: ReportFormValues): ReportFormErrors {
  const next: ReportFormErrors = {};
  if (!values.regionId) next.regionId = 'Wilayah wajib dipilih';

  const shownLen = values.shownText.trim().length;
  if (shownLen < 10 || shownLen > 1000) {
    next.shownText = 'Yang tampil di website wajib diisi (10 sampai 1000 karakter)';
  }

  const actualLen = values.actualText.trim().length;
  if (actualLen < 10 || actualLen > 1000) {
    next.actualText = 'Kondisi sebenarnya di lapangan wajib diisi (10 sampai 1000 karakter)';
  }

  if (values.suggestedValue.trim().length > 200) {
    next.suggestedValue = 'Nilai menurut Anda maksimal 200 karakter';
  }
  return next;
}

// Halaman Buat laporan data tidak sesuai (khusus Petani — F-03 i, wireframe Bagian 6)
export function ReportCreatePage() {
  const { user } = useAuth();

  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [commodities, setCommodities] = useState<CommodityItem[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [values, setValues] = useState<ReportFormValues>({
    dataType: 'kondisi_lahan',
    regionId: user?.region_id ?? '',
    commodityId: '',
    shownText: '',
    actualText: '',
    suggestedValue: '',
  });
  const [errors, setErrors] = useState<ReportFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdReportId, setCreatedReportId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadOptions() {
      setIsLoadingOptions(true);
      setLoadError(null);
      try {
        const [regionsRes, commoditiesRes] = await Promise.all([
          reportService.getRegions(),
          reportService.getCommodities(),
        ]);
        if (cancelled) return;
        setRegions(regionsRes.data);
        setCommodities(commoditiesRes.data);
        setValues((prev) => ({
          ...prev,
          regionId: prev.regionId || user?.region_id || regionsRes.data[0]?.id || '',
        }));
      } catch (err) {
        if (cancelled) return;
        setLoadError(
          err instanceof ApiClientError
            ? err.message
            : 'Gagal memuat pilihan formulir laporan. Silakan coba lagi.',
        );
      } finally {
        if (!cancelled) setIsLoadingOptions(false);
      }
    }
    void loadOptions();
    return () => {
      cancelled = true;
    };
  }, [user?.region_id]);

  function handleFieldChange<K extends keyof ReportFormValues>(
    field: K,
    value: ReportFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (field in errors) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setCreatedReportId(null);

    const validationErrors = validateReportValues(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      const res = await reportService.createReport({
        data_type: values.dataType,
        region_id: values.regionId,
        commodity_id:
          COMMODITY_RELEVANT_TYPES.has(values.dataType) && values.commodityId
            ? values.commodityId
            : null,
        shown_text: values.shownText.trim(),
        actual_text: values.actualText.trim(),
        suggested_value: values.suggestedValue.trim() ? values.suggestedValue.trim() : null,
      });
      setCreatedReportId(res.data.id);
      setValues((prev) => ({
        ...prev,
        commodityId: '',
        shownText: '',
        actualText: '',
        suggestedValue: '',
      }));
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError ? err.message : 'Gagal mengirim laporan. Silakan coba lagi.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          to="/laporan"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-base font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke daftar laporan</span>
        </Link>

        <div>
          <h1 className="text-2xl font-bold text-text">Laporkan Data Tidak Sesuai</h1>
          <p className="mt-1 text-base text-text-muted">
            Jika data di website berbeda dengan kenyataan di lapangan, tulis di sini. Penyuluh
            wilayah akan memeriksanya.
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

        {createdReportId ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-status-safe px-4 py-3 text-base font-medium text-on-primary"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Laporan terkirim. Penyuluh wilayah akan memeriksa.</span>
            </div>
            <Link
              to={`/laporan/${createdReportId}`}
              className="rounded-md bg-surface px-3 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              Lihat Laporan
            </Link>
          </div>
        ) : null}

        <section className="rounded-lg border border-primary-soft bg-surface p-5 shadow-sm sm:p-6">
          {isLoadingOptions ? (
            <div role="status" aria-label="Memuat formulir laporan" className="space-y-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-12 animate-pulse rounded-md bg-bg" />
              ))}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <ReportFormFields
                values={values}
                errors={errors}
                regions={regions}
                commodities={commodities}
                disabled={isSubmitting}
                onChange={handleFieldChange}
              />

              {submitError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md bg-status-risk px-3 py-2.5 text-sm font-medium text-on-primary"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-primary px-5 py-2.5 text-base font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60 sm:w-auto"
              >
                {isSubmitting ? 'Mengirim...' : 'Kirim Laporan'}
              </button>
            </form>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
