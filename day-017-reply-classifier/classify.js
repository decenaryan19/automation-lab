'use strict';

const LABELS = ['interested', 'not_now', 'stop', 'question'];

// Used when the AI output is unusable: a human should look at it, so it is treated as a question.
const FALLBACK = { label: 'question', confidence: 0, reason: 'fallback: AI output invalid', fallback: true };

// Opt-out words are checked BEFORE the AI, so a "stop" is never missed or delayed.
const STOP_RE = /^\s*(stop|stopall|unsubscribe|cancel|end|quit|opt[\s-]?out)\s*[.!]*\s*$|\b(stop (texting|messaging|contacting|sending)|remove me|do not (text|contact|call)|don'?t (text|contact|call))\b/i;

function isStopKeyword(text) {
  return typeof text === 'string' && STOP_RE.test(text);
}

function buildPrompt(reply) {
  return [
    'You classify a prospect\'s reply to a sales or appointment text message.',
    'Return ONLY a JSON object, no markdown, with exactly these keys:',
    '{"label": "interested" | "not_now" | "stop" | "question", "confidence": number 0-1, "reason": short string, max 120 chars}',
    'interested = wants to go ahead or book. not_now = maybe later, busy, call back next month.',
    'stop = wants no more messages. question = asks something or the intent is unclear.',
    'Reply:',
    JSON.stringify(String(reply == null ? '' : reply)),
  ].join('\n');
}

function extractJson(text) {
  if (typeof text !== 'string') return null;
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

function validate(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  if (!LABELS.includes(obj.label)) return false;
  if (typeof obj.confidence !== 'number' || !(obj.confidence >= 0 && obj.confidence <= 1)) return false;
  if (typeof obj.reason !== 'string' || obj.reason.length > 120) return false;
  return true;
}

// Never throws. Keyword stop wins over the AI; invalid AI output becomes a "question" for human review.
function classify(reply, aiText) {
  if (isStopKeyword(reply)) {
    return { label: 'stop', confidence: 1, reason: 'opt-out keyword', fallback: false, source: 'keyword' };
  }
  const obj = extractJson(aiText);
  if (!validate(obj)) return { ...FALLBACK, source: 'fallback' };
  return { label: obj.label, confidence: obj.confidence, reason: obj.reason, fallback: false, source: 'ai' };
}

module.exports = { LABELS, FALLBACK, isStopKeyword, buildPrompt, extractJson, validate, classify };

// n8n Code node: paste the functions above, then
//   return $input.all().map(i => ({ json: { ...i.json, ...classify(i.json.reply, i.json.aiText) } }));
