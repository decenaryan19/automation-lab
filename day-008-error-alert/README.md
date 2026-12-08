# 008 · Error alert payload builder

**Problem:** when an n8n or GHL automation fails at night, the default error message is either missing or a wall of raw JSON, and it can leak API keys or customer data into a Slack channel.

**What it does:** builds one clean alert object (level, workflow, node, message, context, ISO time), redacts secret-looking keys (`apiKey`, `token`, `Authorization`, ...), truncates long values, and formats it as a Slack message or an email.

```js
const alert = buildAlert({ workflow: 'Lead intake', node: 'GHL upsert', error: 'HTTP 500', context: { leadId: 7, apiKey: 'sk-1' } });
toSlack(alert).text   // 🚨 *ERROR* in *Lead intake* (node: GHL upsert) ...
toEmail(alert, 'me@example.com').subject   // [ERROR] Lead intake failed
```

**Use in n8n / GHL:** in an n8n Error Trigger workflow, paste the functions into a Code node (example at the bottom of `alert.js`), then send `slack.text` to a Slack node or a webhook, and `email` to a Send Email node. The same payload can be posted to a GHL inbound webhook.

**Tests:** 7 cases (fields, defaults, validation, redaction, truncation, Slack and email output). Run `node --test` from the repo root.
