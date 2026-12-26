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

## Check an older failure too

`assertNoStaleRefreshError({ refresh, read, newer, expected })` rejects the
older load after the newer success has rendered. Include the visible online,
error or status indicator in `read`, not just the returned data. Your refresh
adapter should complete once it has handled the obsolete error; unexpected
exceptions still fail the check.

In an isolated reproduction of [KYUU #80](https://github.com/Link2theWorld/kyuu/issues/80)
at `b2e4f7e`, the original refresh functions kept the newer score but flipped
the UI offline after the older failure. A generation check in both the success
and failure paths preserved the newer data and status. This used mocked API
responses and repaint, not the live dashboard.
