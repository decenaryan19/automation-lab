'use strict';

const INTENTS = ['booking', 'pricing', 'support', 'other'];

// Used when the AI output is unusable: "other" sends the message to a human.
const FALLBACK = { intent: 'other', confidence: 0, urgency: 'normal', summary: 'fallback: AI output invalid', fallback: true };

const URGENCY = ['low', 'normal', 'high'];

function buildPrompt(message) {
  return [
    'You extract the intent of a customer message sent to a small business.',
    'Return ONLY a JSON object, no markdown, with exactly these keys:',
    '{"intent": "booking" | "pricing" | "support" | "other", "confidence": number 0-1, "urgency": "low" | "normal" | "high", "summary": short string, max 120 chars}',
    'booking = wants to schedule, move or cancel an appointment. pricing = asks about cost, packages or quotes.',
    'support = has a problem with something already bought or booked. other = anything else or unclear.',
    'Message:',
    JSON.stringify(String(message == null ? '' : message)),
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
  if (!INTENTS.includes(obj.intent)) return false;
  if (typeof obj.confidence !== 'number' || !(obj.confidence >= 0 && obj.confidence <= 1)) return false;
  if (!URGENCY.includes(obj.urgency)) return false;
  if (typeof obj.summary !== 'string' || obj.summary.length > 120) return false;
  return true;
}

// Never throws. Invalid AI output becomes intent "other" for human review.
function extractIntent(aiText) {
  const obj = extractJson(aiText);
  if (!validate(obj)) return { ...FALLBACK };
  return { intent: obj.intent, confidence: obj.confidence, urgency: obj.urgency, summary: obj.summary, fallback: false };
}

module.exports = { INTENTS, URGENCY, FALLBACK, buildPrompt, extractJson, validate, extractIntent };

// n8n Code node: paste the functions above, then
//   return $input.all().map(i => ({ json: { ...i.json, ...extractIntent(i.json.aiText) } }));
