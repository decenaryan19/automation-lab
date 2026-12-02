# 001 · Phone normalizer

**Problem:** leads type phone numbers any way they like (`0917 123 4567`, `+63-917...`, `(415) 555-0132`). GoHighLevel and SMS providers need E.164 (`+639171234567`), or the text is never delivered.

**What it does:** cleans the number, adds the country code, and returns `null` when the number can't be trusted, so the pipeline can switch that lead to email-only instead of failing.

```js
normalizePhone('0917 123 4567')          // '+639171234567'
normalizePhone('(415) 555-0132', 'US')   // '+14155550132'
normalizePhone('12345')                  // null
```

**Use in n8n:** paste the functions into a Code node; see the note at the bottom of `normalize.js`.

**Tests:** 18 cases (PH, US, international prefix, junk input). Run `node --test` from the repo root.

Used in step 2 of the [lead pipeline case study](https://ai.decenaryan.site/case-lead-pipeline).
