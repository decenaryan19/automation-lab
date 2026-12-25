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
- [x] 010 Local webhook tester: log every request to a file
- [x] 011 HMAC webhook signature check
- [x] 012 Facebook Lead Ads payload -> clean lead object
- [x] 013 Google Sheets row -> GHL contact mapper

## QA for automations
- [x] 014 Playwright test: submit a funnel form and check the thank-you page
- [x] 015 Test data generator: 50 fake leads with edge cases
- [x] 016 Contract test: check a webhook payload against a JSON schema

## AI helpers
- [x] 017 Reply classifier prompt: interested / not now / stop / question
- [x] 018 SMS writer prompt with 160-character check
- [x] 019 Call-notes summarizer to CRM note format
- [x] 020 Prompt regression test: same inputs, check the outputs still pass

## Round 2: sending, QA and workflow helpers
- [x] 021 Send-window checker: only text leads 8am-8pm in their timezone
- [x] 022 Idempotency key helper: skip duplicate webhook deliveries
- [x] 023 n8n workflow JSON: error trigger -> alert payload -> Slack
- [x] 024 GHL custom-field mapper: field names to ids with missing-field report
- [x] 025 Rate limiter: queue API calls to N per second
- [ ] 026 AI intent extractor prompt (booking / pricing / support) with JSON check
- [ ] 027 UTM parameter parser: URL to clean lead-source fields
- [ ] 028 Appointment reminder scheduler: compute 24h / 2h reminder times
- [ ] 029 Payload diff tool: compare two webhook payloads and list changes
- [ ] 030 Workflow smoke test: post sample payloads to a webhook and check responses
