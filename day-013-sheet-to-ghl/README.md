# 013 · Google Sheets row to GHL contact mapper

**Problem:** lead lists live in Google Sheets with headers nobody keeps consistent (`First Name`, `first_name`, `E-mail`, `Mobile`). Pushing them into GoHighLevel needs a clean contact body, valid phone and email, tags and custom fields.

**What it does:** `mapSheet` takes a sheet range (first row = headers) and returns one result per non-empty row with its sheet row number. `mapRow` maps a single `{header: value}` object. Headers are matched loosely through aliases. Names are title-cased (or split from a single `Name` column), email is validated, phone becomes E.164 (PH default, US option), tags are split on `,` `;` `|`, lowercased and de-duplicated, and unknown columns go to `customFields`. A row is `ok` when it has at least one valid email or phone, and `errors` explains what was dropped.

```js
mapRow({ Name: 'maria santos', 'Email Address': ' M@Example.com ', Mobile: '0917 123 4567', Tags: 'Hot, webinar' })
// { ok: true, errors: [], contact: { firstName: 'Maria', lastName: 'Santos', email: 'm@example.com',
//   phone: '+639171234567', tags: ['hot', 'webinar'], source: 'google_sheets', ... } }
```

**Use in n8n / GHL:** Google Sheets node (get rows or range) -> Code node with these functions (note at the bottom of `sheet-map.js`) -> IF `ok` -> GHL upsert (see day 006). Send rows where `ok` is false to a review sheet.

**Tests:** 8 tests (loose headers, name split, tags, custom fields, invalid values, partial channels, whole sheet, bad input). Run `node --test` from the repo root.
