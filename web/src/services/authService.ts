import { apiFetch, type ApiFetchOptions } from './apiClient';
import type {
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
  OkResponse,
  RegionItem,
  UserProfile,
} from './types';

// Layanan pemanggilan endpoint autentikasi dan profil pengguna sendiri
export const authService = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const res = await apiFetch<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipRefresh: true,
      skipSessionExpiredNotice: true,
    });
    return res.data;
  },

  async logout(): Promise<void> {
    await apiFetch<OkResponse>('/auth/logout', {
      method: 'POST',
      skipRefresh: true,
      skipSessionExpiredNotice: true,
    });
  },

  async getMe(options?: Pick<ApiFetchOptions, 'skipSessionExpiredNotice'>): Promise<UserProfile> {
    const res = await apiFetch<UserProfile>('/me', {
      method: 'GET',
      skipSessionExpiredNotice: options?.skipSessionExpiredNotice,
    });
    return res.data;
  },

  async changePassword(payload: ChangePasswordRequest): Promise<OkResponse> {
    const res = await apiFetch<OkResponse>('/me/password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async getRegions(): Promise<RegionItem[]> {
    const res = await apiFetch<RegionItem[]>('/regions', { method: 'GET' });
    return res.data;
  },
};
