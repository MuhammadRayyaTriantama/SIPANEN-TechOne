import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

// Worker MSW untuk pengembangan lokal di browser sebelum backend siap
export const worker = setupWorker(...handlers);
