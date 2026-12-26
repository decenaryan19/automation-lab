# Automation Lab

Small, working pieces of the automations I build for clients: n8n workflows, GoHighLevel helpers, webhook tools, AI prompts with JSON output, and the tests that keep them from breaking.

One small build at a time. Each folder runs on its own and has its own README.

**Portfolio:** https://ai.decenaryan.site
**Case study:** [AI lead pipeline in GoHighLevel + n8n](https://ai.decenaryan.site/case-lead-pipeline)

## Builds

| # | Build | What it does |
|---|---|---|
| 001 | [Phone normalizer](day-001-phone-normalizer/) | Turns messy phone numbers into E.164 format so SMS gets delivered. Drop-in for an n8n Code node. |
| 002 | [Email cleaner and validator](day-002-email-cleaner/) | Trims, lowercases and validates emails, fixes common domain typos, returns null for bad addresses. Drop-in for an n8n Code node. |
| 003 | [Lead de-duplication](day-003-lead-dedupe/) | Matches leads by email or phone (transitive), merges fields and tags into one record. Drop-in for an n8n Code node. |
| 004 | [AI lead scoring](day-004-lead-scoring/) | Prompt builder plus strict JSON check for AI lead scores; invalid output falls back to "warm" instead of breaking the flow. Drop-in for an n8n Code node. |
| 005 | [n8n lead intake workflow](day-005-n8n-lead-workflow/) | Importable n8n workflow: webhook, clean lead, score lead, respond with JSON. Tested by running its Code nodes. |
| 006 | [GHL upsert contact](day-006-ghl-upsert/) | Builds a clean upsert body and sends it to the GoHighLevel contacts API with tags; tested against a local mock server. Drop-in for an n8n Code node. |
| 007 | [Retry helper](day-007-retry-helper/) | Retries HTTP 429 / 5xx and network errors with exponential backoff and Retry-After support. Drop-in for an n8n Code node. |
| 008 | [Error alert payload builder](day-008-error-alert/) | Builds a clean, secret-redacted error alert and formats it for Slack or email. Drop-in for an n8n Code node. |
| 009 | [Airtable logger](day-009-airtable-logger/) | Builds clean Airtable rows (source + score, with fallbacks) and logs them in batches of 10. Drop-in for an n8n Code node. |
| 010 | [Local webhook tester](day-010-webhook-tester/) | Local server that logs every webhook request to a JSON Lines file, with secret headers redacted. |
| 011 | [HMAC webhook signature check](day-011-hmac-check/) | Verifies a webhook signature (HMAC sha256/sha1) in constant time, with optional replay protection. Drop-in for an n8n Code node. |
| 012 | [Facebook Lead Ads to clean lead](day-012-fb-lead-ads/) | Turns a Facebook Lead Ads Graph API lead (and webhook ids) into a flat, validated lead object. Drop-in for an n8n Code node. |
| 013 | [Google Sheets row to GHL contact](day-013-sheet-to-ghl/) | Maps sheet rows with messy headers to a clean GoHighLevel contact body: names, E.164 phone, tags, custom fields. Drop-in for an n8n Code node. |
| 014 | [Playwright funnel form test](day-014-playwright-funnel/) | Playwright test that submits a funnel form and checks the thank-you page, plus empty and bad-email cases. Config via env vars. |
| 015 | [Test data generator](day-015-test-data/) | Seeded generator of 50 fake leads with edge cases (bad emails and phones, odd names, duplicates) for testing automations. Drop-in for an n8n Code node. |
| 016 | [Webhook contract test](day-016-contract-test/) | Checks a webhook payload against a JSON-schema-style contract (types, required, enum, pattern, ranges, extra fields) and lists every problem with its path. Drop-in for an n8n Code node. |
| 017 | [Reply classifier](day-017-reply-classifier/) | Classifies prospect replies as interested / not now / stop / question with strict JSON checks; opt-out keywords are caught before the AI and bad output falls back to "question". Drop-in for an n8n Code node. |
| 018 | [SMS writer](day-018-sms-writer/) | Prompt builder plus strict JSON check for AI-written texts; enforces the real SMS limit (160 GSM-7, 70 with Unicode) and falls back to a safe template. Drop-in for an n8n Code node. |
| 019 | [Call-notes summarizer](day-019-call-notes/) | Prompt builder plus strict JSON check that turns a call transcript summary into a plain-text CRM note (outcome, action items, follow-up date); bad output falls back to a manual-review note. Drop-in for an n8n Code node. |
| 020 | [Prompt regression test](day-020-prompt-regression/) | Runs saved test inputs through a prompt and checks every output against rules (JSON keys, allowed values, max length, regex); lists regressions between runs. Works with any AI call, tested with a fake one. |
| 021 | [Send-window checker](day-021-send-window/) | Checks whether it is OK to text a lead now in their own timezone (default 08:00-20:00, optional weekdays only) and returns the next send time. Drop-in for an n8n Code node. |
| 022 | [Idempotency key helper](day-022-idempotency/) | Builds a stable key per webhook delivery (event id or payload hash) and flags repeats within a TTL so retries do not run twice. Drop-in for an n8n Code node. |
| 023 | [n8n error to Slack workflow](day-023-n8n-error-slack/) | Importable n8n workflow: Error Trigger, builds a redacted alert, posts it to Slack via a webhook URL from an env var. |
| 024 | [GHL custom-field mapper](day-024-ghl-field-mapper/) | Maps field names to GoHighLevel custom-field ids (by name, key or id) and reports missing and empty fields instead of silently dropping them. Drop-in for an n8n Code node. |
| 025 | [Rate limiter](day-025-rate-limiter/) | Queues async API calls so at most N start per second, in order, with per-call error isolation. Drop-in for an n8n Code node. |
| 026 | [AI intent extractor](day-026-intent-extractor/) | Prompt builder plus strict JSON check that labels messages as booking / pricing / support / other with urgency; invalid output falls back to "other" for human review. Drop-in for an n8n Code node. |

See [LOG.md](LOG.md) for the daily log and [TASKS.md](TASKS.md) for what's next.

## Run the tests

Needs Node.js 18 or newer. No packages to install.

```
node --test
```

## About me

Ryan Decena, AI developer and automation engineer, former QA automation engineer (Sun Life Financial, Globe Telecom). I build with GoHighLevel, n8n, Make, Zapier, Airtable and the OpenAI / Claude APIs, and I test everything before handover.
