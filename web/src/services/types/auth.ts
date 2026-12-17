import type { UserRole } from './common';

// Tipe endpoint autentikasi, kesehatan layanan, dan profil pengguna sendiri

export interface HealthResponse {
  status: 'ok' | 'degraded';
  db: 'ok' | 'error';
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthUser {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  region_id: string | null;
  must_change_password: boolean;
  assigned_region_ids: string[];
}

export interface LoginResponse {
  user: AuthUser;
}

export interface UserProfile extends AuthUser {
  phone: string | null;
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}
