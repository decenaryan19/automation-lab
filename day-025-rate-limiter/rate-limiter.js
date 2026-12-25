'use strict';

/**
 * Rate limiter: queue async calls so at most `perSecond` start in any
 * rolling window of `intervalMs` (default 1000 ms). Calls run in order.
 * `now` and `sleep` can be injected so tests do not need real time.
 */
function createRateLimiter(opts = {}) {
  const perSecond = opts.perSecond;
  const intervalMs = opts.intervalMs === undefined ? 1000 : opts.intervalMs;
  if (!Number.isInteger(perSecond) || perSecond < 1) {
    throw new Error('perSecond must be an integer >= 1');
  }
  if (!(intervalMs > 0)) throw new Error('intervalMs must be > 0');
  const now = opts.now || (() => Date.now());
  const sleep = opts.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));

  const starts = []; // start times inside the current window
  const queue = [];
  let running = false;

  async function drain() {
    if (running) return;
    running = true;
    while (queue.length) {
      const t = now();
      while (starts.length && t - starts[0] >= intervalMs) starts.shift();
      if (starts.length >= perSecond) {
        await sleep(starts[0] + intervalMs - t);
        continue;
      }
      const job = queue.shift();
      starts.push(now());
      // Start the call without waiting for it to finish (rate = starts/sec).
      let result;
      try { result = job.fn(); } catch (e) { result = Promise.reject(e); }
      Promise.resolve(result).then(job.resolve, job.reject);
    }
    running = false;
  }

  return {
    /** Queue fn; resolves/rejects with its result. */
    schedule(fn) {
      return new Promise((resolve, reject) => {
        queue.push({ fn, resolve, reject });
        drain();
      });
    },
    pending() { return queue.length; },
  };
}

module.exports = { createRateLimiter };

// n8n Code node: paste the function above, then
//   const limiter = createRateLimiter({ perSecond: 5 });
//   const out = await Promise.all($input.all().map(i =>
//     limiter.schedule(() => this.helpers.httpRequest({ url: i.json.url }))));
//   return out.map(json => ({ json }));
