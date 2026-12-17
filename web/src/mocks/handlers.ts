import { authHandlers } from './handlers/authHandlers';
import { groupAHandlers } from './handlers/groupAHandlers';
import { groupBRecordsHandlers } from './handlers/groupBRecordsHandlers';
import { groupBReportsReviewsHandlers } from './handlers/groupBReportsReviewsHandlers';
import { groupCHandlers } from './handlers/groupCHandlers';

// Gabungan seluruh handler MSW sesuai draf kontrak API di docs/API_CONTRACT.md
export const handlers = [
  ...authHandlers,
  ...groupAHandlers,
  ...groupBRecordsHandlers,
  ...groupBReportsReviewsHandlers,
  ...groupCHandlers,
];
