# 014 · Playwright test: funnel form to thank-you page

**Problem:** a funnel form can look fine and still lose leads: a renamed field, a broken redirect, or a missing thank-you page, and nobody notices until the leads stop coming.

**What it does:** a Playwright test (`funnel-form.pw.js`) that opens the funnel, fills name / email / phone, submits, and checks that the thank-you page loads. It also checks that an empty submit and a bad email do **not** reach the thank-you page.

```
FUNNEL_URL=https://your-funnel-url THANK_YOU_PATH=/thank-you npx playwright test funnel-form.pw.js
```

**Use with GHL / n8n:** point `FUNNEL_URL` at a GoHighLevel funnel or form page (use a test email like `qa+timestamp@example.com` so test leads are easy to filter out and delete). Run it on a schedule, for example from CI or an n8n Execute Command node, and send the failure to the alert builder from day 008. Adjust the label and button selectors to match your form.

**Tests:** `funnel-form.test.js` uses `node:test` and needs no Playwright install. It checks that the spec parses, imports `@playwright/test`, has at least 3 tests that each navigate and assert, covers the thank-you page plus the negative cases, and has no hardcoded secrets. The browser test itself runs only in a project where Playwright is installed. Run `node --test` from the repo root.
