import type { UserRole } from '../../services/types';

interface AdminUsersFiltersBarProps {
  roleFilter: UserRole | '';
  activeFilter: '' | 'true' | 'false';
  onRoleChange: (value: UserRole | '') => void;
  onActiveChange: (value: '' | 'true' | 'false') => void;
}

/** Baris filter peran dan status akun untuk halaman /admin/pengguna */
export function AdminUsersFiltersBar({
  roleFilter,
  activeFilter,
  onRoleChange,
  onActiveChange,
}: AdminUsersFiltersBarProps) {
  return (
    <section
      aria-label="Filter daftar pengguna"
      className="sipanen-card grid grid-cols-1 gap-3 rounded-xl border border-primary-soft bg-surface p-4 sm:grid-cols-2"
    >
      <div>
        <label htmlFor="admin-user-role-filter" className="block text-sm font-medium text-text">
          Peran
        </label>
        <select
          id="admin-user-role-filter"
          value={roleFilter}
          onChange={(e) => onRoleChange(e.target.value as UserRole | '')}
          className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
        >
          <option value="">Semua peran</option>
          <option value="petani">Petani</option>
          <option value="penyuluh">Penyuluh</option>
          <option value="pemda">Pemda</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      <div>
        <label htmlFor="admin-user-status-filter" className="block text-sm font-medium text-text">
          Status Akun
        </label>
        <select
          id="admin-user-status-filter"
          value={activeFilter}
          onChange={(e) => onActiveChange(e.target.value as '' | 'true' | 'false')}
          className="mt-1 min-h-[44px] w-full rounded-lg border border-neutral bg-surface px-3.5 py-2 text-base text-text"
        >
          <option value="">Semua status</option>
          <option value="true">Aktif</option>
          <option value="false">Nonaktif</option>
        </select>
      </div>
    </section>
  );
}
