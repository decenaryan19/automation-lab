# 012 · Facebook Lead Ads payload to clean lead

**Problem:** Facebook Lead Ads sends a webhook with only a `leadgen_id`. The lead itself comes from the Graph API as a `field_data` list of `{name, values[]}` pairs, with messy names, `p:` phone prefixes and custom question fields. That shape is awkward to map into GoHighLevel or a sheet.

**What it does:** `extractLeadIds` reads the lead ids from the webhook notification. `cleanLead` turns the Graph API lead into a flat object: split and title-cased names, validated lowercase email, digits-only phone (keeps `+`), source, ids, and any custom questions under `extra`. Bad email or phone becomes `null`, and `contactable` says whether at least one channel is usable.

```js
cleanLead({ id: '444', field_data: [
  { name: 'full_name', values: ['  JUAN dela CRUZ '] },
  { name: 'email', values: [' Juan@Example.COM '] },
  { name: 'phone_number', values: ['p:+639171234567'] },
] })
// { firstName: 'Juan', lastName: 'Dela Cruz', email: 'juan@example.com', phone: '+639171234567',
//   source: 'facebook_lead_ads', contactable: true, ... }
```

**Use in n8n / GHL:** Webhook node (Facebook) -> Code node with `extractLeadIds` -> HTTP Request to the Graph API lead endpoint (token in n8n credentials) -> Code node with `cleanLead` -> GHL upsert (see day 006). Notes at the bottom of `fb-lead.js`.

**Tests:** 6 tests (full lead, name precedence, invalid values, empty input, phone/email helpers, webhook ids). Run `node --test` from the repo root.
