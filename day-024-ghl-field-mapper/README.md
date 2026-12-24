# 024 · GHL custom-field mapper

**Problem:** the GoHighLevel API wants custom fields as `{ id, value }`, but forms and sheets give you names like `Preferred Time`. A renamed or missing field makes the value vanish without any error.

**What it does:** matches field names (case, spaces and punctuation ignored; also `fieldKey` such as `contact.budget`, or the id itself) against the custom-field definitions and returns the `customFields` array. Anything it can't match is listed in `missing`, empty values in `skipped`, and `ok` is false when something is missing, so the flow can alert instead of losing data.

```js
mapCustomFields({ budget: '5000', 'Shoe Size': '9' },
  [{ id: 'f1', name: 'Budget', fieldKey: 'contact.budget' }]);
// { customFields: [{ id: 'f1', value: '5000' }], missing: ['Shoe Size'], skipped: [], ok: false }
```

**Use in n8n / GHL:** fetch the location's custom fields with an HTTP Request node, then paste the functions into a Code node (example at the bottom of `field-mapper.js`). Put `customFields` in the contact upsert body and route `ok === false` to your alert step.

**Tests:** 9 cases (name, key and id matching, missing, empty, duplicates, bad input). Run `node --test` from the repo root.
