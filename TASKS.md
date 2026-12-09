# Backlog

One small build per day, 15-30 minutes each. Every build must run and have at least one test or a sample run.

## Lead pipeline pieces (from the case study)
- [x] 001 Phone normalizer (PH + US numbers to E.164)
- [x] 002 Email cleaner and validator
- [x] 003 Lead de-duplication: match by email or phone, merge fields
- [x] 004 AI lead-scoring prompt + JSON schema check + "warm" fallback
- [x] 005 n8n workflow JSON: webhook -> clean -> score -> respond
- [x] 006 GHL API: upsert contact with tags (with a mock server for tests)
- [x] 007 Retry helper for HTTP 429 / 5xx with backoff
- [x] 008 Error alert payload builder (email / Slack)
- [x] 009 Airtable logger: lead source + score row

## Webhooks and APIs
- [ ] 010 Local webhook tester: log every request to a file
- [ ] 011 HMAC webhook signature check
- [ ] 012 Facebook Lead Ads payload -> clean lead object
- [ ] 013 Google Sheets row -> GHL contact mapper

## QA for automations
- [ ] 014 Playwright test: submit a funnel form and check the thank-you page
- [ ] 015 Test data generator: 50 fake leads with edge cases
- [ ] 016 Contract test: check a webhook payload against a JSON schema

## AI helpers
- [ ] 017 Reply classifier prompt: interested / not now / stop / question
- [ ] 018 SMS writer prompt with 160-character check
- [ ] 019 Call-notes summarizer to CRM note format
- [ ] 020 Prompt regression test: same inputs, check the outputs still pass
