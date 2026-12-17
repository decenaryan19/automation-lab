# 017 · Reply classifier

**Problem:** prospects answer automated texts in free form ("maybe next month", "what's the price?", "STOP"). A workflow needs one clean label to decide what happens next, and an opt-out must never be missed.

**What it does:** `buildPrompt(reply)` asks an LLM for strict JSON with a label (`interested`, `not_now`, `stop`, `question`), a confidence 0-1 and a short reason. `classify(reply, aiText)` first checks opt-out keywords (STOP, unsubscribe, "remove me", "don't text me") so those never depend on the AI, then validates the AI output. Invalid or missing output becomes `question` with `fallback: true`, so a human reviews it. It never throws.

```js
classify('Yes, book me Friday', '{"label":"interested","confidence":0.9,"reason":"Wants Friday"}')
// { label: 'interested', confidence: 0.9, reason: 'Wants Friday', fallback: false, source: 'ai' }
classify('STOP', null)
// { label: 'stop', confidence: 1, reason: 'opt-out keyword', fallback: false, source: 'keyword' }
classify('hello', 'not json')
// { label: 'question', confidence: 0, reason: 'fallback: AI output invalid', fallback: true, source: 'fallback' }
```

**Use in n8n / GHL:** build the prompt in a Code node, send it to the OpenAI / Claude node, then paste the functions into a second Code node (snippet at the bottom of `classify.js`). Route on `label` with a Switch node: `interested` to a booking step, `not_now` to a follow-up wait, `stop` to a GHL Do Not Disturb tag, `question` (or `fallback`) to a human task.

**Tests:** keyword and non-keyword cases, valid and fenced output, 11 invalid shapes, prompt content. Run `node --test` from the repo root.
