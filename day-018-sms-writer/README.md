# 018 · SMS writer

**Problem:** AI-written texts often run past 160 characters or sneak in emojis and curly quotes. That splits one SMS into several billed parts, or switches it to Unicode where the limit drops to 70. A workflow needs a message that is guaranteed to be one SMS.

**What it does:** `buildPrompt(details)` asks an LLM for strict JSON `{"message": "..."}` with a 160-character, plain-text rule. `writeSms(details, aiText)` parses the output and checks the real SMS length: GSM-7 limit 160 (characters like `{ } [ ] ~ | € ^ \` count double), UCS-2 limit 70 when any other character appears. If the output is missing, invalid or too long, a safe template that always fits is used and `fallback: true` is returned with a reason. It never throws.

```js
writeSms({ firstName: 'Ana' }, '{"message":"Hi Ana, want to book Friday? Reply YES."}')
// { message: 'Hi Ana, ...', length: 41, encoding: 'GSM-7', limit: 160, fits: true, fallback: false }
writeSms({ firstName: 'Ana' }, '{"message":"<170 characters>"}')
// { message: "Hi Ana, thanks for your interest! Reply here and we'll help you.", ..., fallback: true, reason: 'too long: 170/160 (GSM-7)' }
```

**Use in n8n / GHL:** build the prompt in a Code node, send it to the OpenAI / Claude node, then paste the functions into a second Code node (snippet at the bottom of `sms.js`). Send `message` with the GHL "Send SMS" action or API; route `fallback: true` items to a review task if you want a human to check them.

**Tests:** 11 tests covering GSM-7 and extended characters, UCS-2 limit, prompt content, valid, too-long and invalid AI output, and fallback length. Run `node --test` from the repo root.
