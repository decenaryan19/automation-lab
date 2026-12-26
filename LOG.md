# Daily log

## 2026-12-26 · 026 AI intent extractor
Prompt builder plus strict JSON check that labels inbound messages booking / pricing / support / other with confidence and urgency; bad AI output falls back to "other". 29 tests pass.

## 2026-12-25 · 025 Rate limiter
Queues async API calls so at most N start per time window, in order, with injectable clock for fast tests. 8 tests pass.

## 2026-12-24 · 024 GHL custom-field mapper
Matches field names to GoHighLevel custom-field ids (case and punctuation tolerant) and reports missing and skipped fields. 9 tests pass.

## 2026-12-23 · 023 n8n error-to-Slack workflow
Importable n8n workflow: Error Trigger, a Code node that builds a secret-redacted alert, and an HTTP node posting to Slack with the URL read from an env var. 8 tests pass.

## 2026-12-22 · 022 Idempotency key helper
Builds a stable key per webhook delivery (event id or order-independent payload hash) and flags duplicates within a TTL. 8 tests pass.

## 2026-12-21 · 021 Send-window checker
Checks whether now is inside a sending window (default 08:00-20:00, optional weekdays only) in the lead's timezone and returns the next send time. 9 tests pass.

## 2026-12-20 · 020 Prompt regression test
Runs the same saved inputs through a prompt and checks outputs against simple rules, with a diff that lists regressions and fixes between runs. 7 tests pass.

## 2026-12-19 · 019 Call-notes summarizer
Prompt builder and strict JSON check that turns AI call summaries into a plain-text CRM note with outcome, action items and follow-up date, with a manual-review fallback. 8 tests pass.

## 2026-12-18 · 018 SMS writer
Prompt builder and strict JSON check for AI-written texts that enforces the real SMS limit (160 GSM-7, 70 for Unicode) and falls back to a safe template. 11 tests pass.

## 2026-12-17 · 017 Reply classifier
Prompt builder and strict JSON check that labels replies interested / not now / stop / question, with keyword opt-out first and a "question" fallback. 30 tests pass.

## 2026-12-16 · 016 Webhook contract test
Small JSON-schema-style contract checker that reports every problem in a webhook payload with its path. 11 tests pass.

## 2026-12-15 · 015 Test data generator
Seeded generator of fake leads where half carry known edge cases (bad emails, phones, odd names, duplicates), with expected-outcome hints. 8 tests pass.

## 2026-12-14 · 014 Playwright funnel form test
Playwright spec that submits a funnel form and checks the thank-you page plus negative cases; a node:test file checks it is well formed. 8 tests pass.

## 2026-12-13 · 013 Google Sheets row to GHL contact mapper
Maps sheet rows with loose headers to a clean GHL contact body (names, phone, tags, custom fields) with per-row errors. 8 tests pass.

## 2026-12-12 · 012 Facebook Lead Ads to clean lead
Extracts lead ids from the webhook and flattens the Graph API field_data into a validated lead object. 6 tests pass.

## 2026-12-11 · 011 HMAC webhook signature check
Verifies webhook HMAC signatures in constant time with optional timestamp tolerance against replays. 12 tests pass.

## 2026-12-10 · 010 Local webhook tester
Local HTTP server that logs every request (method, URL, headers, body) to a JSON Lines file with secret headers redacted. 6 tests pass.

## 2026-12-09 · 009 Airtable logger
Builds clean lead rows (source, score, contact) and logs them to Airtable in batches of 10, tested with a fake fetch. 7 tests pass.

## 2026-12-08 · 008 Error alert builder
Builds a clean error alert with secrets redacted and formats it for Slack or email. 7 tests pass.

## 2026-12-07 · 007 Retry helper
Retries HTTP 429 / 5xx and network errors with exponential backoff, honoring Retry-After. 10 tests pass.

## 2026-12-06 · 006 GHL upsert contact
Upserts a contact with tags through the GHL API, with a local mock server so the tests need no account. 8 tests pass.

## 2026-12-05 · 005 n8n lead workflow
Importable n8n workflow (webhook → clean → score → respond) with tests that check its nodes, connections and Code node logic. 7 tests pass.

## 2026-12-04 · 004 AI lead scoring
Prompt builder and JSON validator for AI lead scores; bad or missing AI output falls back to a "warm" lead. 19 tests pass.

## 2026-12-03 · 003 Lead de-duplication
Merges duplicate leads by email or phone, including transitive matches, filling empty fields and combining tags. 10 tests pass.

## 2026-12-03 · 002 Email cleaner and validator
Cleans and validates lead emails, fixes common domain typos, returns null when invalid. 32 tests pass.

## 2026-12-03 · 001 Phone normalizer
Cleans phone numbers to E.164 for SMS in GHL. 18 tests pass.
