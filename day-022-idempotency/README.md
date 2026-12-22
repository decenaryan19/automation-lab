# 022 · Idempotency key helper

**Problem:** webhook senders (GoHighLevel, Facebook, payment tools) retry deliveries. Without a guard, the same lead gets two texts, two contacts or two invoices.

**What it does:** builds a stable key per delivery (the event id if there is one, otherwise a SHA-256 of the payload with sorted keys) and remembers it for a TTL, so the second delivery is flagged as a duplicate.

```js
const store = createStore({ ttlMs: 24 * 3600 * 1000 });
store.check({ id: 'evt_1' })   // { duplicate: false, key: 'id:evt_1' }
store.check({ id: 'evt_1' })   // { duplicate: true,  key: 'id:evt_1' }
```

Options: `idFields` (which fields count as ids), `ignore` (noisy fields such as timestamps, left out of the hash).

**Use in n8n / GHL:** paste `makeKey` into a Code node and keep keys in `$getWorkflowStaticData('global')` (snippet at the bottom of `idempotency.js`); return no items for a duplicate so the flow stops. In GHL, send the contact id or workflow execution id in the webhook body so it can be used as the key.

**Limits:** the in-memory store resets on restart; for several n8n instances use Redis or a database table instead.

**Tests:** 8 cases (explicit ids, key order, ignore list, TTL expiry, odd payloads). Run `node --test` from the repo root.
