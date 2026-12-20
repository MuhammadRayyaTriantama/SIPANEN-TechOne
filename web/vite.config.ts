/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// Konfigurasi Vite dan Vitest untuk frontend SIPANEN
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Proxy /api hanya dipakai saat pengembangan lokal; tidak ada host/port di kode aplikasi
  const apiProxyTarget = env.VITE_API_PROXY_TARGET || 'http://127.0.0.1/SIPANEN-TechOne';
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: apiProxyTarget,
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'dist',
    },
    test: {
      environment: 'jsdom',
      globals: false,
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      testTimeout: 15000,
    },
  };
});
