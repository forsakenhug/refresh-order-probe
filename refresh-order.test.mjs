import test from 'node:test';
import assert from 'node:assert/strict';
import { assertNoRefreshRollback, assertNoStaleRefreshError } from './refresh-order.mjs';
import { makeReport, older, newer } from './example.mjs';

test('reproduces rollback from 5400 back to zero with an unguarded report', async () => {
  const report = makeReport({ guarded: false });
  await assert.rejects(assertNoRefreshRollback({ ...report, older, newer }), /older in-flight refresh/);
  assert.deepEqual(report.read(), older);
});
test('a sequence check keeps both total and task category visible', async () => {
  const report = makeReport();
  await assertNoRefreshRollback({ ...report, older, newer });
  assert.deepEqual(report.read(), newer);
});
test('reports a failed positive control when the UI never reflects the newer data', async () => {
  await assert.rejects(assertNoRefreshRollback({ refresh: load => load(), read: () => older, older, newer }), /positive control failed/);
});
test('accepts an async read and a projection from response to display', async () => {
  const report = makeReport();
  await assertNoRefreshRollback({ ...report, read: async () => report.read().seconds / 60, older, newer, expected: 90 });
});
test('propagates a real older-refresh failure rather than treating it as a pass', async () => {
  let called = 0;
  await assert.rejects(assertNoRefreshRollback({
    async refresh(load) {
      const mine = called++;
      await load();
      if (mine === 0) throw new Error('render failed');
    },
    read: () => newer, older, newer,
  }), /render failed/);
});

function statusView(guarded) {
  let runs = 0;
  let state = { total: 0, offline: false };
  return {
    async refresh(load) {
      const mine = ++runs;
      try {
        const total = await load();
        if (!guarded || mine === runs) state = { total, offline: false };
      } catch {
        if (!guarded || mine === runs) state = { ...state, offline: true };
      }
    },
    read: () => state,
  };
}

test('detects an older error overwriting newer online status', async () => {
  const v = statusView(false);
  await assert.rejects(assertNoStaleRefreshError({ ...v, newer: 80,
    expected: { total: 80, offline: false } }), /older failed refresh/);
  assert.deepEqual(v.read(), { total: 80, offline: true });
});
test('ignores an obsolete error after a newer success', async () => {
  await assertNoStaleRefreshError({ ...statusView(true), newer: 80,
    expected: { total: 80, offline: false } });
});
test('does not pass an unobserved positive control', async () => {
  await assert.rejects(assertNoStaleRefreshError({ refresh: () => {}, read: () => 0,
    newer: 80 }), /positive control failed/);
});
