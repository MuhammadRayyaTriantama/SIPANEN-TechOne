import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

// Endpoint yang sudah dilayani backend PHP asli, jadi TIDAK dipalsukan oleh MSW
const ENDPOINT_ASLI = ['/api/v1/commodities'];

const mockHandlers = handlers.filter(
  (h) => !ENDPOINT_ASLI.includes(String((h.info as { path?: unknown }).path)),
);

export const worker = setupWorker(...mockHandlers);