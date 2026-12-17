import { LogOut, User } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import type { UserRole } from '../services/types';
import { cn } from '../utils/cn';

export interface NavItem {
  label: string;
  to: string;
}

interface MobileNavDrawerProps {
  navItems: NavItem[];
  adminItems: NavItem[];
  role: UserRole;
  onClose: () => void;
  onLogout: () => void;
}

/**
 * Panel navigasi seluler responsif (360px+) dengan scroll internal aman untuk 15 item Admin,
 * backdrop klik-luar, dan tombol Keluar diletakkan aman di bawah (jauh dari tombol ☰).
 */
export function MobileNavDrawer({
  navItems,
  adminItems,
  role,
  onClose,
  onLogout,
}: MobileNavDrawerProps) {
  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-x-0 bottom-0 top-[65px] z-30 bg-text/25 lg:hidden"
      />
      <nav
        id="mobile-nav-panel"
        aria-label="Menu navigasi seluler"
        className="relative z-40 max-h-[calc(100dvh-65px)] space-y-1 overflow-y-auto border-t border-primary-soft bg-surface px-4 py-3 shadow-md lg:hidden"
      >
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                'flex min-h-[44px] items-center rounded-lg px-3 py-2 text-base font-medium',
                isActive
                  ? 'bg-primary text-on-primary'
                  : 'text-text hover:bg-primary-soft hover:text-primary',
              )
            }
          >
            {item.label}
          </NavLink>
        ))}

        {role === 'admin' ? (
          <div className="border-t border-primary-soft pt-2">
            <p className="px-3 py-1 text-xs font-semibold uppercase tracking-wide text-text-muted">
              Admin
            </p>
            {adminItems.map((sub) => (
              <NavLink
                key={sub.to}
                to={sub.to}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-[44px] items-center rounded-lg px-3 py-2 text-base font-medium',
                    isActive
                      ? 'bg-primary text-on-primary'
                      : 'text-text hover:bg-primary-soft hover:text-primary',
                  )
                }
              >
                {sub.label}
              </NavLink>
            ))}
          </div>
        ) : null}

        <div className="space-y-1 border-t border-primary-soft pt-2">
          <Link
            to="/akun"
            onClick={onClose}
            className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 py-2 text-base font-medium text-text hover:bg-primary-soft"
          >
            <User className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Akun Saya</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="flex min-h-[44px] w-full items-center gap-2 rounded-lg border border-primary-soft bg-bg px-3 py-2 text-left text-base font-semibold text-status-risk hover:border-status-risk hover:bg-surface"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </nav>
    </>
  );
}
