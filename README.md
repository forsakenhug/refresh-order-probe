# Refresh Order Probe

A dependency-free Node test helper for dashboards that refresh the same view
from more than one trigger, such as a timer, tab focus, or a manual refresh.

```sh
node --test
node example.mjs
```

Adapt the small example to your refresh function:

```js
await assertNoRefreshRollback({
  refresh: load => view.refresh(load), // resolve after state is applied or intentionally discarded
  read: () => view.visibleTotal(),    // browser adapters may make this async
  older: { seconds: 0 },
  newer: { seconds: 5400 },
  expected: '1h 30m',
});
```

The fixture starts two same-scope refreshes, delivers the newer result first,
verifies a positive control, then delivers the older result and repeats the
assertion. It does not use sleeps, fake clock thresholds, or network timing.
For an assertion to represent UI state, `read` must inspect the effective
render; if your UI batches asynchronously, make the adapter await its commit.
This is a regression check, not a fetch wrapper or a network interceptor.

`example.mjs` demonstrates a per-view sequence check. Own the sequence at
the same scope as the visible state; invalidate it on scope change or disposal.
Guard error state and loading-state writes too if those can be overwritten by
late responses. Do not apply this strategy to writes, pagination accumulation,
or independent queries.

The bundled regression uses synthetic data corresponding to a reported
0/5400-second dashboard refresh race in
[Timebox #426](https://github.com/crimsoncaius/timebox/issues/426).
It is not a patch, an upstream test, or a validation against Timebox's API.
