# 016 · Webhook contract test

**Problem:** automations break quietly when a webhook sender renames a field, changes a type or adds something unexpected. The first sign is a failed run, or worse, bad data in the CRM.

**What it does:** checks a payload against a small JSON-schema-style contract (type, required, enum, pattern, min/max, array items, no extra fields, email format) and returns every problem with its path instead of stopping at the first.

```js
checkContract({ source: 'tiktok', score: -1 }, leadWebhookSchema)
// { valid: false, errors: [
//   { path: '$.email',  message: 'is required' },
//   { path: '$.source', message: 'must be one of facebook, website, referral' },
//   { path: '$.score',  message: 'below minimum 0' } ] }
```

**Use in n8n / GHL:** paste the functions into a Code node right after the Webhook node (see the note at the bottom of `contract.js`) and throw on `valid: false` so the error workflow alerts you. Use the same schema in a scheduled QA test against a sample payload from the sender.

**Tests:** 11 cases (valid, optional, required, types, ranges, enum, pattern, email, extra fields, array items, multiple errors, non-objects). Run `node --test` from the repo root.
