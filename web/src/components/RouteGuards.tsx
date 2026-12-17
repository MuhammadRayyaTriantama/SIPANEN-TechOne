import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../services/types';

function AuthLoadingScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-bg px-4 text-text"
    >
      <div className="rounded-lg bg-surface px-6 py-4 shadow-sm">
        <p className="text-base text-text-muted">Memeriksa sesi masuk...</p>
      </div>
    </div>
  );
}

/** Pengalihan beranda "/": belum login -> /login, wajib ganti password -> /akun?wajib=1, lainnya -> /dashboard */
export function HomeRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <AuthLoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.must_change_password) return <Navigate to="/akun?wajib=1" replace />;
  return <Navigate to="/dashboard" replace />;
}

interface PublicOnlyRouteProps {
  children: ReactNode;
}

/** Rute khusus pengunjung belum login (misalnya /login) */
export function PublicOnlyRoute({ children }: PublicOnlyRouteProps) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <AuthLoadingScreen />;
  if (user) {
    return <Navigate to={user.must_change_password ? '/akun?wajib=1' : '/dashboard'} replace />;
  }
  return <>{children}</>;
}

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  allowWhenMustChangePassword?: boolean;
  children: ReactNode;
}

/** Penjaga rute terautentikasi berdasarkan sesi, status wajib ganti password, dan peran Bagian 5 */
export function ProtectedRoute({
  allowedRoles,
  allowWhenMustChangePassword = false,
  children,
}: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <AuthLoadingScreen />;

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
          sessionExpiredMessage: 'Sesi berakhir, silakan masuk lagi',
        }}
      />
    );
  }

  if (user.must_change_password && !allowWhenMustChangePassword) {
    return <Navigate to="/akun?wajib=1" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }

  return <>{children}</>;
}
