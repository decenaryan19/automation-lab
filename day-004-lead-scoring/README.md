# 004 · AI lead scoring: prompt, JSON check, "warm" fallback

**Problem:** an LLM asked to score a lead sometimes returns markdown fences, extra text, a score as a string, or nothing at all. If the next node expects clean JSON, the whole workflow stops on one bad answer.

**What it does:** `buildPrompt(lead)` makes a prompt that demands strict JSON. `parseScore(text)` pulls the JSON out of the reply, checks it (integer score 0-100, category hot/warm/cold, reason up to 200 chars) and never throws. Anything invalid becomes `{ score: 50, category: 'warm', fallback: true }`, so the lead still moves on and can be reviewed later.

```js
parseScore('```json\n{"score": 82, "category": "hot", "reason": "Asked for a quote"}\n```')
// { score: 82, category: 'hot', reason: 'Asked for a quote', fallback: false }
parseScore('Sorry, I cannot score this')
// { score: 50, category: 'warm', reason: 'fallback: AI output invalid', fallback: true }
```

**Use in n8n / GHL:** build the prompt in a Code node, send it to the OpenAI / Claude node, then paste `extractJson`, `validate` and `parseScore` into a second Code node (snippet at the bottom of `score.js`). Use the `category` to add a GHL tag (hot / warm / cold) and `fallback` to flag leads that need a human look.

**Tests:** 19 cases (valid output, fenced output, 13 invalid shapes, edge values, prompt content). Run `node --test` from the repo root.
