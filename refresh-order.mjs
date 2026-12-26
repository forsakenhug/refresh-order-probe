import assert from 'node:assert/strict';

/**
 * Drive two same-scope refreshes in a known completion order.
 * refresh(load) must resolve after it finishes applying (or discarding) the result.
 * read() reads the observable state (e.g. a rendered total), not the response.
 */
export function assertNoRefreshRollback({ refresh, read, older, newer, expected = newer }) {
  return check({ refresh, read, newer, expected, deliverOlder: resolve => resolve(older),
    failureMessage: 'older in-flight refresh overwrote the newer result' });
}

/** Include the visible error or offline status, not only the data, in read(). */
export function assertNoStaleRefreshError({ refresh, read, newer, expected = newer,
  reason = new Error('synthetic stale refresh failure') }) {
  return check({ refresh, read, newer, expected, deliverOlder: (_, reject) => reject(reason),
    failureMessage: 'older failed refresh changed the newer visible state' });
}

async function check({ refresh, read, newer, expected, deliverOlder, failureMessage }) {
  let resolveOld;
  let resolveNew;
  let rejectOld;
  const oldResult = new Promise((resolve, reject) => { resolveOld = resolve; rejectOld = reject; });
  oldResult.catch(() => {}); // A broken test adapter may never consume load().
  const newResult = new Promise(resolve => { resolveNew = resolve; });
  const first = Promise.resolve().then(() => refresh(() => oldResult));
  const second = Promise.resolve().then(() => refresh(() => newResult));
  // Observe the first rejection immediately, even while the other lane is completing.
  first.catch(() => {});
  try {
    resolveNew(newer);
    await second;
    assert.deepEqual(await read(), expected, 'newer refresh did not become visible (positive control failed)');
    deliverOlder(resolveOld, rejectOld);
    await first;
    assert.deepEqual(await read(), expected, failureMessage);
  } finally {
    deliverOlder(resolveOld, rejectOld);
    resolveNew(newer);
    await Promise.allSettled([first, second]);
  }
}
