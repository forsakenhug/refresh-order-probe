import { assertNoRefreshRollback } from './refresh-order.mjs';

export function makeReport({ guarded = true } = {}) {
  let launched = 0;
  let report = { seconds: 0, taskTypes: [] };
  return {
    async refresh(load) {
      const ticket = ++launched;
      const data = await load();
      if (!guarded || ticket === launched) report = data;
    },
    read: () => report,
  };
}

export const older = { seconds: 0, taskTypes: [] };
export const newer = { seconds: 5400, taskTypes: ['Focus'] };

if (process.argv[1] && /[\\/]example\.mjs$/.test(process.argv[1])) {
  await assertNoRefreshRollback({ ...makeReport(), older, newer });
  console.log('Newer 5400-second result remained visible after older 0-second response.');
}
