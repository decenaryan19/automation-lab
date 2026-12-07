# 007 · Retry helper for HTTP 429 / 5xx

**Problem:** APIs like GoHighLevel rate-limit (429) and sometimes fail with 5xx. A flow that gives up on the first error drops leads; one that retries instantly makes the rate limit worse.

**What it does:** `withRetry(fn)` calls your request function and retries on 429, 5xx and thrown network errors, with exponential backoff (`base * 2^attempt`, capped). A `Retry-After` header (seconds or date) overrides the backoff. 4xx errors other than 429 are returned immediately. When retries run out, the last response is returned (or the last error thrown) so you can log it.

```js
const res = await withRetry(() => callApi(), { retries: 3, baseMs: 500 });
backoffDelay(2, { baseMs: 500 })  // 2000
parseRetryAfter('2')              // 2000
```

**Use in n8n / GHL:** paste the functions into a Code node and wrap the HTTP call (see the note at the bottom of `retry.js`). n8n's built-in "Retry On Fail" is simpler; use this when you need `Retry-After` support or custom logging via `onRetry`.

**Tests:** 10 cases using a fake sleep, so they run instantly. Run `node --test` from the repo root.
