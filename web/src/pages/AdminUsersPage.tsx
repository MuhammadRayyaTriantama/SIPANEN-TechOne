import { AlertTriangle, CheckCircle2, RefreshCw, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AdminCreateUserModal } from '../components/admin/AdminCreateUserModal';
import {
  AdminUserActionModals,
  type ActiveUserModal,
} from '../components/admin/AdminUserActionModals';
import { AdminUsersFiltersBar } from '../components/admin/AdminUsersFiltersBar';
import { AdminUsersListView } from '../components/admin/AdminUsersListView';
import { AppLayout } from '../components/AppLayout';
import { PageHeaderBanner } from '../components/PageHeaderBanner';
import { PaginationControls } from '../components/PaginationControls';
import { useAuth } from '../contexts/AuthContext';
import { adminService } from '../services/adminService';
import { ApiClientError } from '../services/apiClient';
import type {
  AdminUserItem,
  CreateAdminUserRequest,
  RegionItem,
  UserRole,
} from '../services/types';

const PAGE_SIZE = 20;

/** Halaman Administrasi Pengguna & Penugasan Penyuluh (/admin/pengguna, F-08 e, f, g) */
export function AdminUsersPage() {
  const { user: currentUser } = useAuth();

  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [activeFilter, setActiveFilter] = useState<'' | 'true' | 'false'>('');
  const [isSimulated, setIsSimulated] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveUserModal | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void adminService
      .getRegions()
      .then((res) => {
        if (!cancelled) setRegions(res.data);
      })
      .catch(() => {
        // Error ditangani saat memuat daftar akun
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await adminService.getUsers({
        role: roleFilter,
        isActive: activeFilter,
        page,
        pageSize: PAGE_SIZE,
      });
      setUsers(res.data);
      setTotal(res.meta.total ?? res.data.length);
      setIsSimulated(Boolean(res.meta.data_simulasi));
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal memuat daftar akun pengguna. Silakan coba lagi.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [roleFilter, activeFilter, page]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function handleCreateUser(payload: CreateAdminUserRequest) {
    setIsSubmitting(true);
    setModalError(null);
    setFeedbackMessage(null);
    try {
      await adminService.createUser(payload);
      setIsCreateOpen(false);
      setFeedbackMessage(
        `Akun ${payload.username} berhasil dibuat. Pengguna wajib mengganti password sementara saat masuk.`,
      );
      await loadUsers();
    } catch (err) {
      setModalError(
        err instanceof ApiClientError ? err.message : 'Gagal membuat akun baru. Silakan coba lagi.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function runUserUpdate(task: () => Promise<void>, successText: string) {
    setIsSubmitting(true);
    setModalError(null);
    setFeedbackMessage(null);
    try {
      await task();
      setActiveModal(null);
      setFeedbackMessage(successText);
      await loadUsers();
    } catch (err) {
      setModalError(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal menyimpan perubahan akun. Silakan coba lagi.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <AppLayout isSimulated={isSimulated}>
      <div className="space-y-5">
        <PageHeaderBanner
          eyebrow="Administrasi Sistem SIPANEN"
          title="Admin: Pengguna"
          description={
            <p>
              Buat akun baru, atur peran, aktif/nonaktif akun, password sementara, dan kabupaten
              penugasan penyuluh. Nomor telepon tidak ditampilkan pada daftar ini.
            </p>
          }
          actions={
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setIsCreateOpen(true);
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-sm hover:bg-primary-hover"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Buat Akun Baru</span>
            </button>
          }
        />

        <AdminUsersFiltersBar
          roleFilter={roleFilter}
          activeFilter={activeFilter}
          onRoleChange={(value) => {
            setRoleFilter(value);
            setPage(1);
          }}
          onActiveChange={(value) => {
            setActiveFilter(value);
            setPage(1);
          }}
        />

        {feedbackMessage ? (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg bg-status-safe px-4 py-3 text-base font-medium text-on-primary"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{feedbackMessage}</span>
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-status-risk px-4 py-3 text-base text-on-primary"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                void loadUsers();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-surface px-3.5 py-2 text-sm font-semibold text-text hover:bg-primary-soft"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : null}

        {isLoading ? (
          <div role="status" aria-label="Memuat daftar pengguna" className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-20 animate-pulse rounded-lg border border-primary-soft bg-surface"
              />
            ))}
          </div>
        ) : users.length === 0 ? (
          <section className="rounded-lg border border-primary-soft bg-surface p-6 text-center shadow-sm">
            <p className="text-base font-medium text-text">
              Tidak ada akun yang cocok dengan filter ini.
            </p>
          </section>
        ) : (
          <>
            <AdminUsersListView
              users={users}
              regions={regions}
              currentUserId={currentUser?.id}
              onOpenModal={(mode, target) => {
                setModalError(null);
                setActiveModal({ mode, target });
              }}
            />
            <PaginationControls
              page={page}
              totalPages={totalPages}
              ariaLabel="Navigasi halaman daftar pengguna"
              onPageChange={setPage}
            />
          </>
        )}

        <AdminCreateUserModal
          isOpen={isCreateOpen}
          regions={regions}
          isSubmitting={isSubmitting}
          serverError={modalError}
          onCancel={() => {
            setIsCreateOpen(false);
            setModalError(null);
          }}
          onSubmit={handleCreateUser}
        />

        <AdminUserActionModals
          modal={activeModal}
          regions={regions}
          isSubmitting={isSubmitting}
          serverError={modalError}
          onCancel={() => {
            setActiveModal(null);
            setModalError(null);
          }}
          onConfirmRole={(userId, role) =>
            runUserUpdate(async () => {
              await adminService.updateUser(userId, { role });
            }, 'Peran pengguna berhasil diperbarui.')
          }
          onConfirmPassword={(userId, tempPassword) =>
            runUserUpdate(async () => {
              await adminService.updateUser(userId, { temp_password: tempPassword });
            }, 'Password sementara berhasil diatur. Pengguna wajib menggantinya saat masuk berikutnya.')
          }
          onConfirmAssignments={(userId, regionIds) =>
            runUserUpdate(async () => {
              await adminService.updatePenyuluhAssignments(userId, regionIds);
            }, 'Wilayah penugasan penyuluh berhasil diperbarui.')
          }
          onConfirmToggleActive={(userId, nextActive) =>
            runUserUpdate(
              async () => {
                await adminService.updateUser(userId, { is_active: nextActive });
              },
              nextActive ? 'Akun berhasil diaktifkan kembali.' : 'Akun berhasil dinonaktifkan.',
            )
          }
        />
      </div>
    </AppLayout>
  );
}
