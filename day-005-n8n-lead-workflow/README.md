# 005 · n8n workflow: webhook → clean → score → respond

**Problem:** a lead form posts to a webhook and the sender needs an immediate answer, while the lead is cleaned and scored in between.

**What it does:** an importable n8n workflow (`workflow.json`) with four nodes: Webhook (POST `/lead-intake`) → Clean lead (trims, lowercases email, normalizes phone to E.164, nulls bad values) → Score lead (simple rule-based placeholder: hot / warm / cold) → Respond (JSON back to the caller). The Code nodes are simplified versions of builds 001, 002 and 004; swap the score node for an AI call plus the day-004 validator.

Example request and response:

```
POST /webhook/lead-intake
{ "name": "Ana", "email": "ANA@example.com", "phone": "0917 123 4567", "message": "Interested in a demo next week" }

{ "ok": true, "score": 100, "label": "hot" }
```

**Use in n8n:** Workflows → Import from file → `workflow.json`. Activate it and point a GHL workflow webhook action or a form at the production URL.

**Tests:** 7 cases check the nodes, connections, webhook settings, and run the Code nodes' JavaScript against sample leads. Run `node --test` from the repo root.
