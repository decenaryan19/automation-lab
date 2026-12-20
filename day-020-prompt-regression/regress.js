'use strict';

// Prompt regression test: run the same inputs through a prompt and check
// that the outputs still pass the rules. `generate` is any async function
// (input) => text, e.g. a call to OpenAI / Claude. Tests use a fake one.

function extractJson(text) {
  if (typeof text !== 'string') return null;
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try { return JSON.parse(text.slice(start, end + 1)); } catch { return null; }
}

// expect: { json: true, keys: [], equals: {k: v}, oneOf: {k: [..]},
//           maxLength: {k: n}, mustMatch: /re/, mustNotMatch: /re/ }
// Returns a list of problems (empty list = pass).
function checkOutput(text, expect = {}) {
  const problems = [];
  if (typeof text !== 'string' || !text.trim()) return ['output is empty'];
  if (expect.mustMatch && !expect.mustMatch.test(text)) problems.push(`output does not match ${expect.mustMatch}`);
  if (expect.mustNotMatch && expect.mustNotMatch.test(text)) problems.push(`output matches forbidden ${expect.mustNotMatch}`);
  if (expect.json || expect.keys || expect.equals || expect.oneOf || expect.maxLength) {
    const obj = extractJson(text);
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) { problems.push('output is not a JSON object'); return problems; }
    for (const k of expect.keys || []) if (!(k in obj)) problems.push(`missing key "${k}"`);
    for (const [k, v] of Object.entries(expect.equals || {})) if (obj[k] !== v) problems.push(`"${k}" is ${JSON.stringify(obj[k])}, expected ${JSON.stringify(v)}`);
    for (const [k, list] of Object.entries(expect.oneOf || {})) if (!list.includes(obj[k])) problems.push(`"${k}" is ${JSON.stringify(obj[k])}, expected one of ${JSON.stringify(list)}`);
    for (const [k, n] of Object.entries(expect.maxLength || {})) if (typeof obj[k] !== 'string' || obj[k].length > n) problems.push(`"${k}" is not a string of at most ${n} characters`);
  }
  return problems;
}

// Runs every case. A thrown error from generate counts as a failure, never a crash.
async function runSuite(cases, generate) {
  const results = [];
  for (const c of cases) {
    let problems;
    try { problems = checkOutput(await generate(c.input), c.expect); }
    catch (e) { problems = ['generate failed: ' + (e && e.message ? e.message : String(e))]; }
    results.push({ name: c.name, pass: problems.length === 0, problems });
  }
  const failed = results.filter(r => !r.pass).length;
  return { total: results.length, passed: results.length - failed, failed, results };
}

// Compares two runs: which cases broke, which got fixed.
function diffRuns(baseline, current) {
  const was = new Map(baseline.results.map(r => [r.name, r.pass]));
  const regressions = [], fixed = [], added = [];
  for (const r of current.results) {
    if (!was.has(r.name)) { added.push(r.name); continue; }
    if (was.get(r.name) && !r.pass) regressions.push(r.name);
    if (!was.get(r.name) && r.pass) fixed.push(r.name);
  }
  return { regressions, fixed, added };
}

module.exports = { extractJson, checkOutput, runSuite, diffRuns };

// n8n Code node: paste the functions, then
// const cases = [...]; const report = await runSuite(cases, async (i) => /* call your AI */);
// Fail the workflow run (or send an alert) when report.failed > 0.
