import test from 'node:test';
import assert from 'node:assert/strict';
import { assertNoRefreshRollback } from './refresh-order.mjs';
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
