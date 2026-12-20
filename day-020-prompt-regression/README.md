# 020 · Prompt regression test

**Problem:** changing a prompt or switching the AI model can quietly break a workflow: the label is no longer one of the allowed values, the JSON has a new shape, the SMS gets too long. Nobody notices until leads get wrong messages.

**What it does:** `runSuite(cases, generate)` sends the same saved inputs through your prompt (`generate` is any async function that returns the AI text) and checks each output against simple rules: valid JSON object, required keys, exact values, allowed values (`oneOf`), max string length, and text that must or must not match a regex. Every problem is listed per case. A failed or timed-out AI call counts as a failed case, never a crash. `diffRuns(baseline, current)` compares two runs and lists regressions, fixed cases and new cases.

```js
const report = await runSuite(
  [{ name: 'opt-out', input: 'STOP texting me', expect: { oneOf: { label: ['stop'] } } }],
  async (input) => callMyAi(input)
);
// { total: 1, passed: 0, failed: 1, results: [{ name: 'opt-out', pass: false,
//   problems: ['"label" is "question", expected one of ["stop"]'] }] }
```

**Use in n8n / GHL:** keep a list of cases (real-looking test messages, no customer data) in a Code node or a Google Sheet. Run the suite on a schedule or after every prompt change: paste the functions into a Code node, call your OpenAI / Claude node as `generate`, and send an alert (see day 008) when `report.failed > 0` or `diffRuns` shows regressions.

**Tests:** 7 tests with a fake AI function: JSON extraction, every rule type, thrown errors, and regression / fixed / new-case detection. No API calls. Run `node --test` from the repo root.
