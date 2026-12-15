# 015 · Test data generator

**Problem:** automations are usually tested with two or three tidy leads, then break on the first real one: an uppercase email, a phone typed as `n/a`, a name with an emoji, a duplicate submission.

**What it does:** generates fake leads (default 50) where about half carry a known edge case. Output is seeded, so the same seed always gives the same leads and a failing test can be reproduced. Each lead has an `edgeCase` name and an `expect` hint describing what a good pipeline should do. All data is made up.

```js
const { generateLeads } = require('./generate');
generateLeads({ count: 50, seed: 1, edgeRatio: 0.5 });
// { id: 'fake-007', firstName: 'MARIA', ..., email: 'maria.santos7@gmail.com',
//   edgeCase: 'name-all-caps', expect: { name: 'fixable' } }
```

Edge cases: uppercase or spaced emails, domain typos, missing `@`, empty email, local-format / too-short / text / null phones, all-caps names, missing last name, 300-character names, emoji, HTML in names, and duplicates of an earlier lead.

**Use it:** `node day-015-test-data/generate.js 50 1 > leads.json`, then POST the leads to a test webhook or run them through the cleaners from days 001-003. In n8n, paste the functions into a Code node (see the note at the bottom of `generate.js`) and feed the items into the workflow in a test environment, not into a live GHL sub-account.

**Tests:** 8 cases (count, determinism, unique ids, every edge case present, ratio limits, duplicates, specific cases, bad input). Run `node --test` from the repo root.
