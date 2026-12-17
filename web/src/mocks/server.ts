import { setupServer } from 'msw/node';
import { handlers } from './handlers';

// Server MSW untuk pengujian otomatis di Vitest (jsdom)
export const server = setupServer(...handlers);
