# 026 · AI intent extractor

**Problem:** inbound messages ("can I move my appointment?", "how much is the package?", "my login doesn't work") need to go to different places. A workflow needs one clean intent label from the AI, and a bad AI answer must not break the flow.

**What it does:** `buildPrompt(message)` asks an LLM for strict JSON with an `intent` (`booking`, `pricing`, `support`, `other`), a `confidence` 0-1, an `urgency` (`low`, `normal`, `high`) and a short `summary`. `extractIntent(aiText)` validates the output (also when wrapped in markdown fences or chatter). Invalid or missing output becomes `other` with `fallback: true`, so a human reviews it. It never throws.

```js
extractIntent('{"intent":"pricing","confidence":0.8,"urgency":"low","summary":"Asks package cost"}')
// { intent: 'pricing', confidence: 0.8, urgency: 'low', summary: 'Asks package cost', fallback: false }
extractIntent('sorry, I cannot help')
// { intent: 'other', confidence: 0, urgency: 'normal', summary: 'fallback: AI output invalid', fallback: true }
```

**Use in n8n / GHL:** build the prompt in a Code node, send it to the OpenAI / Claude node, then paste the functions into a second Code node (snippet at the bottom of `intent.js`). Route on `intent` with a Switch node: `booking` to a calendar link, `pricing` to a pricing reply, `support` to a support task, `other` (or `fallback`) to a human.

**Tests:** all four intents, fenced and chatty output, 17 invalid shapes, boundary confidences, prompt content. Run `node --test` from the repo root.
