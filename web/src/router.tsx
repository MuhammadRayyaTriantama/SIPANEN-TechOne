import { Navigate, Route, Routes } from 'react-router-dom';
import { HomeRedirect, ProtectedRoute, PublicOnlyRoute } from './components/RouteGuards';
import { AboutPage } from './pages/AboutPage';
import { AccountPage } from './pages/AccountPage';
import { AdminAuditPage } from './pages/AdminAuditPage';
import { AdminSensorsPage } from './pages/AdminSensorsPage';
import { AdminServiceStatusPage } from './pages/AdminServiceStatusPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AlertsPage } from './pages/AlertsPage';
import { DashboardPage } from './pages/DashboardPage';
import { ForbiddenPage } from './pages/ForbiddenPage';
import { GuidePage } from './pages/GuidePage';
import { HarvestEditPage } from './pages/HarvestEditPage';
import { HarvestHistoryPage } from './pages/HarvestHistoryPage';
import { HarvestInputPage } from './pages/HarvestInputPage';
import { LoginPage } from './pages/LoginPage';
import { MapPage } from './pages/MapPage';
import { MonitoringPage } from './pages/MonitoringPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PredictionPage } from './pages/PredictionPage';
import { PriceEstimatePage } from './pages/PriceEstimatePage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { ReportCreatePage } from './pages/ReportCreatePage';
import { ReportDetailPage } from './pages/ReportDetailPage';
import { ReportsPage } from './pages/ReportsPage';
import { SensorDetailPage } from './pages/SensorDetailPage';
import type { UserRole } from './services/types';

const ALL_AUTHENTICATED_ROLES: UserRole[] = ['petani', 'penyuluh', 'pemda', 'admin'];

// Daftar lengkap rute beserta penjaga akses per peran sesuai Bagian 5 spesifikasi
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route path="/masuk" element={<Navigate to="/login" replace />} />

      {/* Halaman publik tanpa data pertanian */}
      <Route path="/tentang" element={<AboutPage />} />
      <Route path="/panduan" element={<GuidePage />} />
      <Route path="/kebijakan-privasi" element={<PrivacyPolicyPage />} />

      {/* Halaman Kelompok A — semua peran yang login */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={ALL_AUTHENTICATED_ROLES}>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pemantauan"
        element={
          <ProtectedRoute allowedRoles={ALL_AUTHENTICATED_ROLES}>
            <MonitoringPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pemantauan/:kodeTitik"
        element={
          <ProtectedRoute allowedRoles={ALL_AUTHENTICATED_ROLES}>
            <SensorDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/prediksi"
        element={
          <ProtectedRoute allowedRoles={ALL_AUTHENTICATED_ROLES}>
            <PredictionPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/harga"
        element={
          <ProtectedRoute allowedRoles={ALL_AUTHENTICATED_ROLES}>
            <PriceEstimatePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/peringatan"
        element={
          <ProtectedRoute allowedRoles={ALL_AUTHENTICATED_ROLES}>
            <AlertsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/peta"
        element={
          <ProtectedRoute allowedRoles={ALL_AUTHENTICATED_ROLES}>
            <MapPage />
          </ProtectedRoute>
        }
      />

      {/* Halaman Kelompok B — input panen, riwayat, koreksi, laporan */}
      <Route
        path="/input-panen"
        element={
          <ProtectedRoute allowedRoles={['petani', 'penyuluh']}>
            <HarvestInputPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/input-panen/riwayat"
        element={
          <ProtectedRoute allowedRoles={['petani', 'penyuluh', 'admin']}>
            <HarvestHistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/input-panen/:id/ubah"
        element={
          <ProtectedRoute allowedRoles={['penyuluh', 'admin']}>
            <HarvestEditPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/laporan"
        element={
          <ProtectedRoute allowedRoles={['petani', 'penyuluh', 'admin']}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/laporan/baru"
        element={
          <ProtectedRoute allowedRoles={['petani']}>
            <ReportCreatePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/laporan/:id"
        element={
          <ProtectedRoute allowedRoles={['petani', 'penyuluh', 'admin']}>
            <ReportDetailPage />
          </ProtectedRoute>
        }
      />

      {/* Akun saya & mode wajib ganti password (/akun?wajib=1) */}
      <Route
        path="/akun"
        element={
          <ProtectedRoute allowedRoles={ALL_AUTHENTICATED_ROLES} allowWhenMustChangePassword>
            <AccountPage />
          </ProtectedRoute>
        }
      />

      {/* Halaman Kelompok C — hanya Admin */}
      <Route
        path="/admin/pengguna"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminUsersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/sensor"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminSensorsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/audit"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminAuditPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/layanan"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminServiceStatusPage />
          </ProtectedRoute>
        }
      />

      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
