import { ChevronDown, LogOut, Menu, User, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../services/types';
import { cn } from '../utils/cn';
import { MobileNavDrawer, type NavItem } from './MobileNavDrawer';
import { SimulationBadge } from './SimulationBadge';

const READ_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Pemantauan', to: '/pemantauan' },
  { label: 'Prediksi', to: '/prediksi' },
  { label: 'Harga', to: '/harga' },
  { label: 'Peringatan', to: '/peringatan' },
  { label: 'Peta', to: '/peta' },
];

const ADMIN_SUBMENU_ITEMS: NavItem[] = [
  { label: 'Pengguna', to: '/admin/pengguna' },
  { label: 'Sensor', to: '/admin/sensor' },
  { label: 'Audit Log', to: '/admin/audit' },
  { label: 'Layanan', to: '/admin/layanan' },
];

// Daftar menu per peran persis sesuai Bagian 6 spesifikasi
function getMainNavItems(role: UserRole): NavItem[] {
  if (role === 'pemda') {
    return [...READ_NAV_ITEMS, { label: 'Panduan', to: '/panduan' }];
  }
  if (role === 'admin') {
    return [
      ...READ_NAV_ITEMS,
      { label: 'Data Panen', to: '/input-panen/riwayat' },
      { label: 'Laporan', to: '/laporan' },
      { label: 'Panduan', to: '/panduan' },
    ];
  }
  return [
    ...READ_NAV_ITEMS,
    { label: 'Input Panen', to: '/input-panen' },
    { label: 'Laporan', to: '/laporan' },
    { label: 'Panduan', to: '/panduan' },
  ];
}

interface NavbarProps {
  isSimulated?: boolean;
  hideNavLinks?: boolean;
}

/**
 * Header bertingkat dua (two-tier civic portal header) sesuai DESIGN.md & Bagian 6.
 * Tanpa logo gambar dan tanpa nama tim; hanya teks "SIPANEN".
 */
export function Navbar({ isSimulated = true, hideNavLinks = false }: NavbarProps) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const adminMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!adminMenuOpen && !mobileOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setAdminMenuOpen(false);
        setMobileOpen(false);
      }
    }

    function handleOutsideClick(event: MouseEvent) {
      const target = event.target as Node | null;
      if (
        adminMenuOpen &&
        adminMenuRef.current &&
        target &&
        !adminMenuRef.current.contains(target)
      ) {
        setAdminMenuOpen(false);
      }
      if (mobileOpen && headerRef.current && target && !headerRef.current.contains(target)) {
        setMobileOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [adminMenuOpen, mobileOpen]);

  const restrictNav = hideNavLinks || Boolean(user?.must_change_password);
  const navItems = user ? getMainNavItems(user.role) : [];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'inline-flex min-h-[40px] items-center whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-semibold transition-colors xl:px-3.5',
      isActive
        ? 'bg-primary text-on-primary shadow-sm'
        : 'text-text hover:bg-primary-soft hover:text-primary',
    );

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-primary-soft bg-surface shadow-sm"
    >
      {/* Bar atas: identitas SIPANEN, subtitle portal, lencana simulasi desktop, dan aksi akun */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex min-h-[64px] items-center justify-between gap-3 py-2">
          <div className="flex min-w-0 items-center gap-3">
            {restrictNav || !user ? (
              <span className="text-xl font-bold tracking-tight text-primary">SIPANEN</span>
            ) : (
              <Link
                to="/dashboard"
                className="inline-flex min-h-[44px] items-center text-xl font-bold tracking-tight text-primary"
              >
                SIPANEN
              </Link>
            )}
            <span aria-hidden="true" className="hidden h-5 w-px bg-primary-soft md:inline-block" />
            <span className="hidden truncate text-sm text-text-muted md:inline">
              Portal Pemantauan Panen &amp; Harga DIY
            </span>
            {user && !restrictNav ? (
              <SimulationBadge isSimulated={isSimulated} className="hidden md:inline-flex" />
            ) : null}
          </div>

          {user ? (
            <div className="flex shrink-0 items-center gap-2">
              {!restrictNav ? (
                <Link
                  to="/akun"
                  className="hidden min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-text hover:bg-primary-soft hover:text-primary lg:inline-flex"
                >
                  <User className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Akun Saya</span>
                </Link>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  void logout();
                }}
                className={cn(
                  'min-h-[44px] items-center gap-1.5 rounded-lg border border-primary-soft bg-surface px-3.5 py-1.5 text-sm font-semibold text-text shadow-sm hover:border-neutral hover:bg-bg',
                  restrictNav ? 'inline-flex' : 'hidden lg:inline-flex',
                )}
              >
                <LogOut className="h-4 w-4 text-text-muted" aria-hidden="true" />
                <span>Keluar</span>
              </button>

              {!restrictNav ? (
                <button
                  type="button"
                  onClick={() => setMobileOpen((prev) => !prev)}
                  aria-expanded={mobileOpen}
                  aria-controls="mobile-nav-panel"
                  aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-primary-soft bg-bg text-text hover:bg-primary-soft lg:hidden"
                >
                  {mobileOpen ? (
                    <X className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Menu className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              ) : null}
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-on-primary shadow-sm hover:bg-primary-hover"
            >
              Masuk
            </Link>
          )}
        </div>
      </div>

      {/* Bar kedua (desktop): strip navigasi portal berlatar terang lembut */}
      {user && !restrictNav ? (
        <div className="hidden border-t border-primary-soft bg-bg/90 lg:block">
          <nav
            aria-label="Navigasi utama"
            className="mx-auto flex max-w-7xl flex-wrap items-center gap-1 px-4 py-2 sm:px-6"
          >
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass}>
                {item.label}
              </NavLink>
            ))}

            {user.role === 'admin' ? (
              <div ref={adminMenuRef} className="relative">
                <button
                  type="button"
                  aria-haspopup="true"
                  aria-expanded={adminMenuOpen}
                  onClick={() => setAdminMenuOpen((prev) => !prev)}
                  className="inline-flex min-h-[40px] items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-semibold text-text hover:bg-primary-soft hover:text-primary xl:px-3.5"
                >
                  <span>Admin</span>
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                </button>
                {adminMenuOpen ? (
                  <div className="sipanen-card absolute left-0 top-full z-50 mt-1.5 w-52 rounded-xl border border-primary-soft bg-surface p-1.5">
                    {ADMIN_SUBMENU_ITEMS.map((sub) => (
                      <NavLink
                        key={sub.to}
                        to={sub.to}
                        onClick={() => setAdminMenuOpen(false)}
                        className={({ isActive }) =>
                          cn(
                            'block rounded-lg px-3 py-2 text-sm font-medium',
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
              </div>
            ) : null}
          </nav>
        </div>
      ) : null}

      {/* Panel menu mobile responsif (360px+) dengan tombol Keluar aman di bawah */}
      {user && !restrictNav && mobileOpen ? (
        <MobileNavDrawer
          navItems={navItems}
          adminItems={ADMIN_SUBMENU_ITEMS}
          role={user.role}
          onClose={() => setMobileOpen(false)}
          onLogout={() => {
            void logout();
          }}
        />
      ) : null}
    </header>
  );
}
