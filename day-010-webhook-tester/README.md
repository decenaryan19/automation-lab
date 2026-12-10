# 010 · Local webhook tester

**Problem:** when building an n8n or GoHighLevel automation, you often need to see exactly what the other side sends (headers, body, query string) before writing any mapping. Online request catchers work, but you can't keep the data private or script against the log.

**What it does:** starts a tiny local HTTP server that answers `200 {"ok":true}` and appends every request to a JSON Lines file. Secret headers (`authorization`, `x-api-key`, `cookie`, `x-hub-signature-256`) are redacted before they are written. JSON bodies are parsed; anything else is kept as text.

```
node webhook-tester.js 3000 webhook-log.jsonl
curl -X POST localhost:3000/lead -H 'content-type: application/json' -d '{"email":"a@b.com"}'
```

Log line:

```json
{"time":"2026-12-10T01:00:00.000Z","method":"POST","url":"/lead","headers":{"content-type":"application/json"},"body":{"email":"a@b.com"}}
```

**Use in n8n / GHL:** expose the port with a tunnel of your choice and paste that URL as the webhook target (a GHL workflow "Webhook" action, or an n8n HTTP Request node). Then read the log (`readLog(file)`) to copy real payloads into your mapping and tests.

**Tests:** 6 tests with `node:test`, including a real request against the server on a random port. Run `node --test` from the repo root.
