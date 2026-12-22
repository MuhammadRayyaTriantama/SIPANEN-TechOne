import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/index.css';

async function enableMocking(): Promise<void> {
  // MSW aktif bila VITE_ENABLE_MOCKS=true, baik saat pengembangan maupun hasil build di Docker.
  // Endpoint yang sudah dibuat di backend PHP tidak dipalsukan (lihat ENDPOINT_ASLI di mocks/browser.ts).
  if (import.meta.env.VITE_ENABLE_MOCKS !== 'true') {
    return;
  }

  const { worker } = await import('./mocks/browser');
  await worker.start({ onUnhandledRequest: 'bypass' });
}

void enableMocking().then(() => {
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error('Elemen root tidak ditemukan.');
  }

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
