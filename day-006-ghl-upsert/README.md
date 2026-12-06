# 006 · GHL upsert contact with tags

**Problem:** creating a contact in GoHighLevel on every form submit makes duplicates. The upsert endpoint matches by email or phone, but you still need a clean request body, the right headers, and clear errors when the token or location is wrong.

**What it does:** `buildUpsertBody` cleans a lead (drops empty fields, de-duplicates tags, checks there is an email or phone). `upsertContact` sends it to `POST /contacts/upsert` and returns `{ id, isNew }`. Failed calls throw an error with `.status`, so a retry or alert step can react. `mock-server.js` is a small local fake of the endpoint so the tests need no account or network.

```js
const r = await upsertContact(
  { email: 'ana@example.com', phone: '+639171234567', tags: ['new-lead', 'warm'] },
  { token: process.env.GHL_TOKEN, locationId: process.env.GHL_LOCATION_ID }
);
// { id: 'abc123', isNew: true }
```

**Use in n8n / GHL:** paste both functions into a Code node (see the note at the bottom of `upsert.js`), or copy the URL, headers and body into an HTTP Request node. Keep the token in an n8n credential or environment variable, never in the workflow. Feed it the output of the phone and email cleaners (001, 002).

**Tests:** 8 cases against the mock server: create, update, tag merge, match by phone, bad token (401), missing fields, missing contact id. Run `node --test` from the repo root.
