# 019 · Call-notes summarizer

**Problem:** after a sales call, notes are either missing or a wall of text. A CRM needs a short, consistent note with an outcome and next steps, and an AI answer that is broken JSON must not break the workflow.

**What it does:** `buildPrompt({ transcript, contactName })` asks an LLM for strict JSON: `summary` (max 500 characters), `outcome` (`interested`, `follow_up`, `not_interested`, `no_answer`), `actionItems` (max 5) and `followUpDate` (`YYYY-MM-DD` or null). `summarizeCall(input, aiText)` parses and checks the output, then formats a plain-text CRM note. If the output is missing or invalid, a safe note asking for manual review is returned with `fallback: true` and a reason. It never throws.

```js
summarizeCall({ contactName: 'Ana' }, '{"summary":"Wants a quote.","outcome":"interested","actionItems":["Send quote"],"followUpDate":"2026-12-22"}').text
// Call summary - Ana
// Outcome: interested
//
// Wants a quote.
//
// Action items:
// - Send quote
//
// Follow up: 2026-12-22
```

**Use in n8n / GHL:** build the prompt in a Code node, send it to the OpenAI / Claude node, then paste the functions into a second Code node (snippet at the bottom of `notes.js`). Send `text` to the GHL "Add Note" action or the contact notes API; use `note.followUpDate` to create a task, and route `fallback: true` items to a review task.

**Tests:** 8 tests covering the prompt, JSON extraction, validation of every field, note formatting, valid output and fallbacks. Run `node --test` from the repo root.
