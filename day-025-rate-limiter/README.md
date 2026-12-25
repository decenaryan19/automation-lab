# 025 · Rate limiter

**Problem:** GoHighLevel and other APIs return HTTP 429 when a workflow fires too many calls at once (for example a loop over 500 contacts). Retrying helps, but it is better not to hit the limit at all.

**What it does:** queues async calls and starts at most N of them per time window (default 1 second), in order. A failing call rejects only its own promise. The clock and sleep are injectable, so tests run instantly.

```js
const limiter = createRateLimiter({ perSecond: 5 });
const results = await Promise.all(
  contacts.map((c) => limiter.schedule(() => upsertContact(c)))
);
```

**Use in n8n:** paste `createRateLimiter` into a Code node and wrap each HTTP call in `limiter.schedule(...)`; see the note at the bottom of `rate-limiter.js`. Combine it with the retry helper from day 007 for the occasional 429 that still gets through.

**Tests:** 8 cases (option checks, under the limit, window limit, order, error isolation, custom interval, real clock). Run `node --test` from the repo root.
