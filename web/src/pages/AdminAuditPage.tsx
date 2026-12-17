import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminAuditLogsTab } from '../components/admin/AdminAuditLogsTab';
import { AdminRevisionsTab } from '../components/admin/AdminRevisionsTab';
import { AppLayout } from '../components/AppLayout';
import { SimulationBadge } from '../components/SimulationBadge';
import { cn } from '../utils/cn';

/** Halaman Administrasi Audit Log dan Revisi Catatan Panen (/admin/audit, Bagian 5 & TC-AKS-23) */
export function AdminAuditPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isSimulated, setIsSimulated] = useState(true);

  const activeTab = searchParams.get('tab') === 'revisi' ? 'revisi' : 'audit';

  function selectTab(nextTab: 'audit' | 'revisi') {
    if (nextTab === 'revisi') {
      setSearchParams({ tab: 'revisi' });
    } else {
      setSearchParams({});
    }
  }

  return (
    <AppLayout isSimulated={isSimulated}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-text">Admin: Audit Log &amp; Revisi Data</h1>
            <p className="mt-1 text-base text-text-muted">
              Catatan jejak aktivitas sistem dan riwayat koreksi catatan panen. Khusus peran
              Administrator.
            </p>
          </div>
          <SimulationBadge isSimulated={isSimulated} />
        </div>

        <div
          role="tablist"
          aria-label="Kategori catatan audit"
          className="flex flex-wrap gap-2 border-b border-primary-soft pb-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'audit'}
            onClick={() => selectTab('audit')}
            className={cn(
              'min-h-[44px] rounded-md px-4 py-2 text-sm font-semibold transition-colors',
              activeTab === 'audit'
                ? 'bg-primary text-on-primary'
                : 'border border-primary-soft bg-surface text-text hover:bg-primary-soft',
            )}
          >
            Audit Log
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'revisi'}
            onClick={() => selectTab('revisi')}
            className={cn(
              'min-h-[44px] rounded-md px-4 py-2 text-sm font-semibold transition-colors',
              activeTab === 'revisi'
                ? 'bg-primary text-on-primary'
                : 'border border-primary-soft bg-surface text-text hover:bg-primary-soft',
            )}
          >
            Revisi Catatan Panen
          </button>
        </div>

        {activeTab === 'audit' ? (
          <AdminAuditLogsTab onSimulatedChange={setIsSimulated} />
        ) : (
          <AdminRevisionsTab onSimulatedChange={setIsSimulated} />
        )}
      </div>
    </AppLayout>
  );
}
