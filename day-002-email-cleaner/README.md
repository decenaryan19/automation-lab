# 002 · Email cleaner and validator

**Problem:** form leads arrive with `  Maria@Gmail.com `, `mailto:` prefixes, angle brackets, or typo domains like `gmial.com`. Bad addresses bounce, hurt sender reputation, and break GoHighLevel contact matching.

**What it does:** trims, lowercases, strips wrappers (`mailto:`, `<>`, quotes, trailing punctuation), fixes a short list of common domain typos, and validates the structure. Returns the clean address, or `null` when it can't be trusted so the pipeline can flag the lead instead of failing.

```js
cleanEmail('  Maria.Santos@Gmail.com ')  // 'maria.santos@gmail.com'
cleanEmail('ana@gmial.com')              // 'ana@gmail.com'
cleanEmail('a..b@example.com')           // null
isValidEmail('plainaddress')             // false
```

**Use in n8n / GHL:** paste the code into an n8n Code node before the "create contact" step; see the note at the bottom of `email.js`. Route `emailValid === false` to a review branch instead of GHL.

**Tests:** 32 cases (cleaning, typo fixes, structural rules, junk input). Run `node --test` from the repo root.
