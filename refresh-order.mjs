import assert from 'node:assert/strict';

/**
 * Drive two same-scope refreshes in a known completion order.
 * refresh(load) must resolve after it finishes applying (or discarding) the result.
 * read() reads the observable state (e.g. a rendered total), not the response.
 */
export async function assertNoRefreshRollback({ refresh, read, older, newer, expected = newer }) {
  let resolveOld;
  let resolveNew;
  const oldResult = new Promise(resolve => { resolveOld = resolve; });
  const newResult = new Promise(resolve => { resolveNew = resolve; });
  const first = Promise.resolve().then(() => refresh(() => oldResult));
  const second = Promise.resolve().then(() => refresh(() => newResult));
  // Observe the first rejection immediately, even while the other lane is completing.
  first.catch(() => {});
  try {
    resolveNew(newer);
    await second;
    assert.deepEqual(await read(), expected, 'newer refresh did not become visible (positive control failed)');
    resolveOld(older);
    await first;
    assert.deepEqual(await read(), expected, 'older in-flight refresh overwrote the newer result');
  } finally {
    resolveOld(older);
    resolveNew(newer);
    await Promise.allSettled([first, second]);
  }
}
