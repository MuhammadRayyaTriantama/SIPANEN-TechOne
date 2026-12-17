import type {
  AdminSensorItem,
  AlertItem,
  AuditLogItem,
  HarvestMonthlyItem,
  RecordRevisionItem,
  SystemStatusResponse,
} from '../services/types';
import {
  createInitialAdminSensors,
  createInitialAuditLogs,
  createInitialRevisions,
  createInitialSystemStatus,
} from './data/admin';
import {
  createInitialHarvestMonthly,
  createInitialPredictions,
  type MockPredictionRecord,
} from './data/harvestAnalytics';
import {
  createInitialAlerts,
  createInitialPriceEstimates,
  type MockPriceEstimateRecord,
} from './data/priceAndAlerts';
import {
  createInitialProductionRecords,
  createInitialReports,
  type MockProductionRecord,
  type MockReportRecord,
} from './data/records';
import { createInitialMockUsers, type MockUserRecord } from './data/users';

export interface MockStore {
  currentUserId: string | null;
  users: MockUserRecord[];
  harvestMonthly: HarvestMonthlyItem[];
  predictions: MockPredictionRecord[];
  priceEstimates: MockPriceEstimateRecord[];
  alerts: AlertItem[];
  productionRecords: MockProductionRecord[];
  reports: MockReportRecord[];
  revisions: RecordRevisionItem[];
  auditLogs: AuditLogItem[];
  adminSensors: AdminSensorItem[];
  systemStatus: SystemStatusResponse;
  nextIdCounter: number;
}

function createFreshStore(): MockStore {
  return {
    currentUserId: null,
    users: createInitialMockUsers(),
    harvestMonthly: createInitialHarvestMonthly(),
    predictions: createInitialPredictions(),
    priceEstimates: createInitialPriceEstimates(),
    alerts: createInitialAlerts(),
    productionRecords: createInitialProductionRecords(),
    reports: createInitialReports(),
    revisions: createInitialRevisions(),
    auditLogs: createInitialAuditLogs(),
    adminSensors: createInitialAdminSensors(),
    systemStatus: createInitialSystemStatus(),
    nextIdCounter: 100,
  };
}

export const mockStore: MockStore = createFreshStore();

const MOCK_COOKIE_KEY = 'sipanen_mock_uid';

function isBrowserDevRuntime(): boolean {
  return typeof document !== 'undefined' && import.meta.env.MODE !== 'test';
}

function readMockCookieUserId(): string | null {
  if (!isBrowserDevRuntime()) return null;
  const match = document.cookie.split('; ').find((pair) => pair.startsWith(`${MOCK_COOKIE_KEY}=`));
  return match ? decodeURIComponent(match.slice(MOCK_COOKIE_KEY.length + 1)) : null;
}

/** Menyelaraskan cookie sesi tiruan MSW di browser agar F5 tidak melogout demo lokal (tanpa localStorage) */
export function persistMockSessionUserId(userId: string | null): void {
  mockStore.currentUserId = userId;
  if (!isBrowserDevRuntime()) return;
  if (userId) {
    document.cookie = `${MOCK_COOKIE_KEY}=${encodeURIComponent(userId)}; Path=/; SameSite=Lax`;
  } else {
    document.cookie = `${MOCK_COOKIE_KEY}=; Path=/; Max-Age=0; SameSite=Lax`;
  }
}

/** Mengembalikan seluruh state mock ke kondisi awal yang deterministik */
export function resetMockState(): void {
  Object.assign(mockStore, createFreshStore());
}

/** Mengatur sesi login aktif di mock secara langsung untuk kebutuhan pengujian */
export function setMockSessionByUsername(username: string | null): MockUserRecord | null {
  if (!username) {
    persistMockSessionUserId(null);
    return null;
  }
  const user = mockStore.users.find((u) => u.username === username) ?? null;
  persistMockSessionUserId(user ? user.id : null);
  return user;
}

export function getActiveMockUser(): MockUserRecord | null {
  const effectiveId = mockStore.currentUserId ?? readMockCookieUserId();
  if (!effectiveId) return null;
  mockStore.currentUserId = effectiveId;
  const user = mockStore.users.find((u) => u.id === effectiveId) ?? null;
  if (!user || !user.is_active) return null;
  return user;
}

export function nextMockId(prefix: string): string {
  mockStore.nextIdCounter += 1;
  return `${prefix}-${mockStore.nextIdCounter}`;
}
