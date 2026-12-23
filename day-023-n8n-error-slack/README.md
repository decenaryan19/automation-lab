# 023 · n8n workflow: error trigger → alert payload → Slack

**Problem:** an automation fails at night and nobody notices until a lead complains. n8n can run a separate workflow when another one errors, but it needs a clean message, not a raw stack trace with tokens in it.

**What it does:** an importable n8n workflow (`workflow.json`) with three nodes: Error Trigger → Build alert (Code node: workflow name, failed node, redacted error message, execution link; simplified from build 008) → Send to Slack (HTTP Request POST to an incoming-webhook URL read from the `SLACK_WEBHOOK_URL` environment variable, so no secret lives in the file).

Example Slack text:

```
:rotating_light: *Automation failed*
*Workflow:* Lead intake
*Node:* Upsert contact
*Error:* Request failed with status 401 Bearer [redacted] token=[redacted]
*Execution:* 1234
<https://n8n.example.com/execution/1234|Open execution>
```

**Use in n8n:** Workflows → Import from file → `workflow.json`. Set `SLACK_WEBHOOK_URL` in the n8n environment, activate it, then in each workflow you want watched open Settings → Error workflow and pick this one.

**Tests:** 8 cases check the nodes, connections, that the Slack URL comes from an env var, and run the Code node against sample errors (redaction, missing fields, truncation). Run `node --test` from the repo root.
