'use strict';

const CATEGORIES = ['hot', 'warm', 'cold'];

const SCHEMA = {
  type: 'object',
  required: ['score', 'category', 'reason'],
  properties: {
    score: { type: 'integer', minimum: 0, maximum: 100 },
    category: { type: 'string', enum: CATEGORIES },
    reason: { type: 'string', maxLength: 200 },
  },
};

const FALLBACK = { score: 50, category: 'warm', reason: 'fallback: AI output invalid', fallback: true };

function buildPrompt(lead) {
  return [
    'You score inbound leads for a service business.',
    'Return ONLY a JSON object, no markdown, with exactly these keys:',
    '{"score": integer 0-100, "category": "hot" | "warm" | "cold", "reason": short string, max 200 chars}',
    'hot = 70-100, warm = 40-69, cold = 0-39.',
    'Lead:',
    JSON.stringify(lead),
  ].join('\n');
}

// Pulls the first JSON object out of text, tolerating ```json fences and chatter.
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
  if (!Number.isInteger(obj.score) || obj.score < 0 || obj.score > 100) return false;
  if (!CATEGORIES.includes(obj.category)) return false;
  if (typeof obj.reason !== 'string' || obj.reason.length > 200) return false;
  return true;
}

// Never throws: invalid or missing AI output becomes a "warm" lead so the pipeline keeps moving.
function parseScore(text) {
  const obj = extractJson(text);
  if (!validate(obj)) return { ...FALLBACK };
  return { score: obj.score, category: obj.category, reason: obj.reason, fallback: false };
}

module.exports = { buildPrompt, extractJson, validate, parseScore, SCHEMA, FALLBACK };

// n8n Code node: paste the functions above, then
//   return $input.all().map(i => ({ json: { ...i.json, ...parseScore(i.json.aiText) } }));
