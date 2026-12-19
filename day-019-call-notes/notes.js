'use strict';

const OUTCOMES = ['interested', 'follow_up', 'not_interested', 'no_answer'];
const MAX_SUMMARY = 500;

function buildPrompt({ transcript, contactName } = {}) {
  return [
    'You summarize a sales call for a CRM note.',
    'Return ONLY a JSON object, no markdown, with exactly these keys:',
    `{"summary": string (max ${MAX_SUMMARY} characters), "outcome": one of ${JSON.stringify(OUTCOMES)}, "actionItems": string[] (max 5), "followUpDate": "YYYY-MM-DD" or null}`,
    'Use only facts from the transcript. Do not invent dates, prices or promises. If unsure, use null or an empty list.',
    'Contact: ' + JSON.stringify(contactName || null),
    'Transcript:',
    typeof transcript === 'string' ? transcript : '',
  ].join('\n');
}

function extractJson(text) {
  if (typeof text !== 'string') return null;
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try { return JSON.parse(text.slice(start, end + 1)); } catch { return null; }
}

function validDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}

// Returns { ok, note, errors }. Never throws.
function checkNote(obj) {
  const errors = [];
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, note: null, errors: ['not an object'] };
  const summary = typeof obj.summary === 'string' ? obj.summary.trim() : '';
  if (!summary) errors.push('summary missing');
  else if (summary.length > MAX_SUMMARY) errors.push(`summary too long: ${summary.length}/${MAX_SUMMARY}`);
  if (!OUTCOMES.includes(obj.outcome)) errors.push('outcome invalid');
  let items = [];
  if (obj.actionItems === undefined) items = [];
  else if (!Array.isArray(obj.actionItems) || obj.actionItems.some(x => typeof x !== 'string')) errors.push('actionItems invalid');
  else items = obj.actionItems.map(x => x.trim()).filter(Boolean);
  if (items.length > 5) errors.push('too many actionItems');
  const date = obj.followUpDate === undefined ? null : obj.followUpDate;
  if (date !== null && !validDate(date)) errors.push('followUpDate invalid');
  if (errors.length) return { ok: false, note: null, errors };
  return { ok: true, note: { summary, outcome: obj.outcome, actionItems: items, followUpDate: date }, errors: [] };
}

// Plain-text CRM note (GHL notes accept text only).
function formatNote(note, contactName) {
  const lines = [`Call summary${contactName ? ' - ' + contactName : ''}`, `Outcome: ${note.outcome}`, '', note.summary];
  if (note.actionItems.length) lines.push('', 'Action items:', ...note.actionItems.map(a => `- ${a}`));
  if (note.followUpDate) lines.push('', `Follow up: ${note.followUpDate}`);
  return lines.join('\n');
}

// Never throws. Bad AI output gives a safe note that asks for manual review.
function summarizeCall(input, aiText) {
  const { contactName } = input || {};
  const obj = extractJson(aiText);
  const res = checkNote(obj);
  if (res.ok) return { ok: true, fallback: false, note: res.note, text: formatNote(res.note, contactName) };
  const note = { summary: 'AI summary unavailable. Please review the call recording.', outcome: 'follow_up', actionItems: ['Review call manually'], followUpDate: null };
  return { ok: true, fallback: true, reason: obj ? res.errors.join('; ') : 'AI output invalid', note, text: formatNote(note, contactName) };
}

module.exports = { OUTCOMES, MAX_SUMMARY, buildPrompt, extractJson, checkNote, formatNote, summarizeCall };

// n8n Code node: paste the functions above, then
//   return $input.all().map(i => ({ json: { ...i.json, ...summarizeCall(i.json, i.json.aiText) } }));
// Send `text` to the GHL "Add Note" action / POST /contacts/{id}/notes as the body.
