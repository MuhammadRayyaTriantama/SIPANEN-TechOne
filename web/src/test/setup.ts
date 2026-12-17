import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from '../mocks/server';
import { resetMockState } from '../mocks/state';

// Polyfill ringan ResizeObserver untuk Recharts ResponsiveContainer di lingkungan jsdom
if (typeof globalThis.ResizeObserver === 'undefined') {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver = ResizeObserverStub;
}

// Siklus hidup server MSW, reset state mock, dan pembersihan DOM pada setiap berkas tes
beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  server.resetHandlers();
  resetMockState();
  cleanup();
});

afterAll(() => {
  server.close();
});
