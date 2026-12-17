import type { AdminUserItem, RegionItem, UserRole } from '../../services/types';
import { formatTimestampWib } from '../../utils/formatters';
import { StatusBadge } from '../StatusBadge';
import type { UserModalMode } from './AdminUserActionModals';

const ROLE_LABELS: Record<UserRole, string> = {
  petani: 'Petani',
  penyuluh: 'Penyuluh',
  pemda: 'Pemda',
  admin: 'Admin',
};

interface AdminUsersListViewProps {
  users: AdminUserItem[];
  regions: RegionItem[];
  currentUserId: string | undefined;
  onOpenModal: (mode: UserModalMode, user: AdminUserItem) => void;
}

/**
 * Daftar akun pengguna responsif (tabel seragam Title Case hijau lembut di desktop, kartu di HP)
 * tanpa kolom nomor telepon (DESIGN.md v2.0, TC-AKS-07).
 */
export function AdminUsersListView({
  users,
  regions,
  currentUserId,
  onOpenModal,
}: AdminUsersListViewProps) {
  const regionNameById = new Map(regions.map((r) => [r.id, r.name]));

  function formatAssignments(user: AdminUserItem): string {
    if (user.role !== 'penyuluh') return '—';
    if (user.assigned_region_ids.length === 0) return 'Belum ditugaskan';
    return user.assigned_region_ids.map((id) => regionNameById.get(id) ?? id).join(', ');
  }

  function renderActions(item: AdminUserItem) {
    const isSelf = item.id === currentUserId;
    return (
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onOpenModal('role', item)}
          className="inline-flex min-h-[44px] items-center rounded-lg border border-primary bg-surface px-3 py-1.5 text-sm font-semibold text-primary hover:bg-primary-soft md:min-h-[40px]"
        >
          Ubah Peran
        </button>
        <button
          type="button"
          onClick={() => onOpenModal('password', item)}
          className="inline-flex min-h-[44px] items-center rounded-lg border border-primary-soft bg-bg px-3 py-1.5 text-sm font-medium text-text hover:border-primary hover:bg-primary-soft/50 md:min-h-[40px]"
        >
          Password Sementara
        </button>
        {item.role === 'penyuluh' ? (
          <button
            type="button"
            onClick={() => onOpenModal('assignments', item)}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-primary-soft bg-bg px-3 py-1.5 text-sm font-medium text-text hover:border-primary hover:bg-primary-soft/50 md:min-h-[40px]"
          >
            Penugasan
          </button>
        ) : null}
        {!isSelf ? (
          <button
            type="button"
            onClick={() => onOpenModal('toggle_active', item)}
            className={`inline-flex min-h-[44px] items-center rounded-lg border border-primary-soft bg-surface px-3 py-1.5 text-sm font-semibold md:min-h-[40px] ${
              item.is_active
                ? 'text-status-risk hover:border-status-risk hover:bg-status-risk hover:text-on-primary'
                : 'text-status-safe hover:border-status-safe hover:bg-status-safe hover:text-on-primary'
            }`}
          >
            {item.is_active ? 'Nonaktifkan' : 'Aktifkan'}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <div className="sipanen-card hidden overflow-x-auto rounded-xl border border-primary-soft bg-surface md:block">
        <table className="min-w-full divide-y divide-primary-soft text-left text-sm">
          <caption className="sr-only">Daftar akun pengguna SIPANEN</caption>
          <thead className="bg-primary-soft text-sm font-semibold text-text">
            <tr>
              <th scope="col" className="px-4 py-3">
                Pengguna
              </th>
              <th scope="col" className="px-4 py-3">
                Peran
              </th>
              <th scope="col" className="px-4 py-3">
                Wilayah / Penugasan
              </th>
              <th scope="col" className="px-4 py-3">
                Status
              </th>
              <th scope="col" className="px-4 py-3">
                Login Terakhir (WIB)
              </th>
              <th scope="col" className="px-4 py-3">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-primary-soft">
            {users.map((item) => (
              <tr key={item.id} className="align-top hover:bg-bg/60">
                <td className="px-4 py-3.5">
                  <p className="text-sm font-semibold text-text">{item.full_name}</p>
                  <p className="text-sm text-text-muted">{item.username}</p>
                </td>
                <td className="px-4 py-3.5 font-medium text-text">{ROLE_LABELS[item.role]}</td>
                <td className="px-4 py-3.5 text-text">
                  <p>{item.region_name ?? '—'}</p>
                  {item.role === 'penyuluh' ? (
                    <p className="mt-0.5 text-sm text-text-muted">
                      Tugas: {formatAssignments(item)}
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-3.5">
                  <StatusBadge
                    status={item.is_active ? 'aman' : 'offline'}
                    label={item.is_active ? 'Aktif' : 'Nonaktif'}
                  />
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-sm text-text-muted">
                  {item.last_login_at ? formatTimestampWib(item.last_login_at) : 'Belum pernah'}
                </td>
                <td className="px-4 py-3.5">{renderActions(item)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {users.map((item) => (
          <article
            key={item.id}
            className="sipanen-card space-y-3 rounded-xl border border-primary-soft bg-surface p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-text">{item.full_name}</h2>
                <p className="text-sm text-text-muted">
                  {item.username} · {ROLE_LABELS[item.role]}
                </p>
              </div>
              <StatusBadge
                status={item.is_active ? 'aman' : 'offline'}
                label={item.is_active ? 'Aktif' : 'Nonaktif'}
              />
            </div>

            <dl className="grid grid-cols-1 gap-1.5 text-sm">
              <div>
                <dt className="text-xs text-text-muted">Wilayah asal</dt>
                <dd className="font-medium text-text">{item.region_name ?? '—'}</dd>
              </div>
              {item.role === 'penyuluh' ? (
                <div>
                  <dt className="text-xs text-text-muted">Penugasan kabupaten</dt>
                  <dd className="font-medium text-text">{formatAssignments(item)}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs text-text-muted">Login terakhir</dt>
                <dd className="text-sm text-text-muted">
                  {item.last_login_at ? formatTimestampWib(item.last_login_at) : 'Belum pernah'}
                </dd>
              </div>
            </dl>

            <div className="border-t border-primary-soft pt-3">{renderActions(item)}</div>
          </article>
        ))}
      </div>
    </>
  );
}
