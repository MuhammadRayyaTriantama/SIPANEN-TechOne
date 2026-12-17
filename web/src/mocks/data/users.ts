import type { UserRole } from '../../services/types';

export interface MockUserRecord {
  id: string;
  username: string;
  password: string;
  full_name: string;
  role: UserRole;
  region_id: string | null;
  phone: string | null;
  is_active: boolean;
  must_change_password: boolean;
  assigned_region_ids: string[];
  failed_login_count: number;
  locked_until: string | null;
  last_login_at: string | null;
  created_at: string;
}

// Password uji seragam hanya untuk mock MSW lokal (bukan kredensial nyata)
export const MOCK_DEMO_PASSWORD = 'demo1234';

// 16 akun demo sesuai Bagian 18.6: 1 admin, 1 pemda, 4 penyuluh, 10 petani
export function createInitialMockUsers(): MockUserRecord[] {
  const createdAt = '2026-12-01T00:00:00Z';
  const lastLogin = '2026-12-16T05:00:00Z';

  return [
    {
      id: 'u-admin-1',
      username: 'admin_sipanen',
      password: MOCK_DEMO_PASSWORD,
      full_name: 'Administrator Demo SIPANEN',
      role: 'admin',
      region_id: null,
      phone: '081200000000',
      is_active: true,
      must_change_password: false,
      assigned_region_ids: [],
      failed_login_count: 0,
      locked_until: null,
      last_login_at: lastLogin,
      created_at: createdAt,
    },
    {
      id: 'u-pemda-1',
      username: 'pemda_diy',
      password: MOCK_DEMO_PASSWORD,
      full_name: 'Pemda Demo DIY',
      role: 'pemda',
      region_id: null,
      phone: '081200000010',
      is_active: true,
      must_change_password: false,
      assigned_region_ids: [],
      failed_login_count: 0,
      locked_until: null,
      last_login_at: lastLogin,
      created_at: createdAt,
    },
    {
      id: 'u-penyuluh-sleman',
      username: 'penyuluh_sleman',
      password: MOCK_DEMO_PASSWORD,
      full_name: 'Penyuluh Demo Sleman',
      role: 'penyuluh',
      region_id: 'reg-sleman',
      phone: '081200000021',
      is_active: true,
      must_change_password: false,
      assigned_region_ids: ['reg-sleman'],
      failed_login_count: 0,
      locked_until: null,
      last_login_at: lastLogin,
      created_at: createdAt,
    },
    {
      id: 'u-penyuluh-bantul',
      username: 'penyuluh_bantul',
      password: MOCK_DEMO_PASSWORD,
      full_name: 'Penyuluh Demo Bantul',
      role: 'penyuluh',
      region_id: 'reg-bantul',
      phone: '081200000022',
      is_active: true,
      must_change_password: false,
      assigned_region_ids: ['reg-bantul'],
      failed_login_count: 0,
      locked_until: null,
      last_login_at: lastLogin,
      created_at: createdAt,
    },
    {
      id: 'u-penyuluh-kp',
      username: 'penyuluh_kulonprogo',
      password: MOCK_DEMO_PASSWORD,
      full_name: 'Penyuluh Demo Kulon Progo',
      role: 'penyuluh',
      region_id: 'reg-kulon-progo',
      phone: '081200000023',
      is_active: true,
      must_change_password: false,
      assigned_region_ids: ['reg-kulon-progo'],
      failed_login_count: 0,
      locked_until: null,
      last_login_at: lastLogin,
      created_at: createdAt,
    },
    {
      id: 'u-penyuluh-gk',
      username: 'penyuluh_gunungkidul',
      password: MOCK_DEMO_PASSWORD,
      full_name: 'Penyuluh Demo Gunungkidul',
      role: 'penyuluh',
      region_id: 'reg-gunungkidul',
      phone: '081200000024',
      is_active: true,
      must_change_password: false,
      assigned_region_ids: ['reg-gunungkidul'],
      failed_login_count: 0,
      locked_until: null,
      last_login_at: lastLogin,
      created_at: createdAt,
    },
    // Sleman: 3 petani demo
    ...[1, 2, 3].map((n) => ({
      id: `u-petani-sleman-${n}`,
      username: `petani_sleman_${n}`,
      password: MOCK_DEMO_PASSWORD,
      full_name: `Petani Demo Sleman ${n}`,
      role: 'petani' as const,
      region_id: 'reg-sleman',
      phone: `08120000010${n}`,
      is_active: true,
      must_change_password: false,
      assigned_region_ids: [],
      failed_login_count: 0,
      locked_until: null,
      last_login_at: lastLogin,
      created_at: createdAt,
    })),
    // Bantul: 2 petani demo
    ...[1, 2].map((n) => ({
      id: `u-petani-bantul-${n}`,
      username: `petani_bantul_${n}`,
      password: MOCK_DEMO_PASSWORD,
      full_name: `Petani Demo Bantul ${n}`,
      role: 'petani' as const,
      region_id: 'reg-bantul',
      phone: `08120000020${n}`,
      is_active: true,
      must_change_password: false,
      assigned_region_ids: [],
      failed_login_count: 0,
      locked_until: null,
      last_login_at: lastLogin,
      created_at: createdAt,
    })),
    // Kulon Progo: 3 petani demo
    ...[1, 2, 3].map((n) => ({
      id: `u-petani-kp-${n}`,
      username: `petani_kulonprogo_${n}`,
      password: MOCK_DEMO_PASSWORD,
      full_name: `Petani Demo Kulon Progo ${n}`,
      role: 'petani' as const,
      region_id: 'reg-kulon-progo',
      phone: `08120000030${n}`,
      is_active: true,
      must_change_password: false,
      assigned_region_ids: [],
      failed_login_count: 0,
      locked_until: null,
      last_login_at: lastLogin,
      created_at: createdAt,
    })),
    // Gunungkidul: 2 petani demo
    ...[1, 2].map((n) => ({
      id: `u-petani-gk-${n}`,
      username: `petani_gunungkidul_${n}`,
      password: MOCK_DEMO_PASSWORD,
      full_name: `Petani Demo Gunungkidul ${n}`,
      role: 'petani' as const,
      region_id: 'reg-gunungkidul',
      phone: `08120000040${n}`,
      is_active: true,
      must_change_password: false,
      assigned_region_ids: [],
      failed_login_count: 0,
      locked_until: null,
      last_login_at: lastLogin,
      created_at: createdAt,
    })),
  ];
}
