# 009 · Airtable logger: lead source + score row

**Problem:** after a lead is cleaned and scored, you want one row per lead in Airtable (source, score, contact, time) so you can see which channels bring warm and hot leads. Airtable rejects more than 10 records per request and bad field values break the whole call.

**What it does:** `buildRecord` turns a lead into an Airtable record (trims, lowercases the email, limits score to hot / warm / cold with a "warm" fallback, source defaults to "unknown", needs an email or phone). `logLeads` sends records in batches of 10 and returns `{ count, ids }`. Failed calls throw an error with `.status`.

```js
await logLeads(
  [{ name: 'Ana', email: 'ANA@example.com', source: 'facebook', score: 'hot' }],
  { token: process.env.AIRTABLE_TOKEN, baseId: 'appXXXX', table: 'Lead Log' }
);
// { count: 1, ids: ['recXXXX'] }
```

**Use in n8n:** paste `buildRecord` into a Code node, then send `{ records: [...] }` with an HTTP Request node (or use the Airtable node). Keep the token in an n8n credential. Create the table with fields Source, Score, Logged At, Email, Phone, Name. In GHL, trigger it from a webhook action after scoring (004).

**Tests:** 7 cases using an injected fake fetch (no account or network): field mapping, fallbacks, validation, batching, auth header, error status, missing credentials. Run `node --test` from the repo root.
