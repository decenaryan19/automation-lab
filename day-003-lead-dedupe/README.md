# 003 · Lead de-duplication

**Problem:** the same person submits a form twice, or arrives from Facebook and your website, once with only an email and once with only a phone. Duplicate contacts mean double SMS, split history and messy reports in GoHighLevel.

**What it does:** groups leads that share an email (case-insensitive) or a phone number (compared by the last 10 digits, so `+63 917 123 4567` equals `0917-123-4567`). Matches are transitive: A matches B by email and B matches C by phone, so all three become one. Each group is merged into one lead: the earliest record wins, later records only fill empty fields, and arrays such as `tags` are combined. Leads with neither email nor phone are never merged. Input is not mutated.

```js
dedupeLeads([
  { email: 'Maria@x.com', name: 'Maria', tags: ['fb'] },
  { email: 'maria@x.com', phone: '0917 123 4567', tags: ['web'] },
]);
// { leads: [{ email: 'Maria@x.com', name: 'Maria', phone: '0917 123 4567',
//             tags: ['fb', 'web'], mergedFrom: [0, 1] }], duplicatesRemoved: 1 }
```

**Use in n8n / GHL:** paste `dedupe.js` into an n8n Code node ("Run Once for All Items"), see the snippet at the bottom of the file. Put it after the email and phone cleaners (001, 002) and before "create contact" in GHL. `mergedFrom` lists the original positions for logging.

**Tests:** 10 cases (key normalization, email/phone matching, merge rules, transitive groups, junk input). Run `node --test` from the repo root.
