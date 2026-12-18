'use strict';

const LIMIT_GSM = 160;
const LIMIT_UCS2 = 70;

// GSM-7 basic set; extended chars cost 2 each. Anything else forces UCS-2 (70 chars per SMS).
const GSM_BASIC = '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà';
const GSM_EXT = '^{}\\[~]|€';

function smsInfo(text) {
  const s = typeof text === 'string' ? text : '';
  let units = 0;
  let unicode = false;
  for (const ch of s) {
    if (GSM_BASIC.includes(ch)) units += 1;
    else if (GSM_EXT.includes(ch)) units += 2;
    else { unicode = true; break; }
  }
  if (unicode) units = [...s].reduce((n, ch) => n + (ch.codePointAt(0) > 0xffff ? 2 : 1), 0);
  const limit = unicode ? LIMIT_UCS2 : LIMIT_GSM;
  return { length: units, encoding: unicode ? 'UCS-2' : 'GSM-7', limit, fits: units > 0 && units <= limit };
}

function buildPrompt({ firstName, business, goal, offer } = {}) {
  return [
    'You write one SMS for a small business to send to a lead.',
    'Return ONLY a JSON object, no markdown, with exactly one key: {"message": string}.',
    'Rules: max 160 characters, plain ASCII only (no emojis, no curly quotes), friendly, one clear next step.',
    'Do not invent prices, discounts or deadlines that are not in the details.',
    'Details: ' + JSON.stringify({
      firstName: firstName || null,
      business: business || null,
      goal: goal || null,
      offer: offer || null,
    }),
  ].join('\n');
}

function extractJson(text) {
  if (typeof text !== 'string') return null;
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try { return JSON.parse(text.slice(start, end + 1)); } catch { return null; }
}

// Safe template used when the AI output is missing, invalid or too long.
function fallbackMessage({ firstName, business } = {}) {
  const name = firstName ? `Hi ${firstName}` : 'Hi';
  const biz = business ? ` from ${business}` : '';
  let msg = `${name}, it's us${biz}. Thanks for your interest! Reply here and we'll help you right away.`;
  if (!smsInfo(msg).fits) msg = `${name}, thanks for your interest! Reply here and we'll help you.`;
  if (!smsInfo(msg).fits) msg = 'Hi, thanks for your interest! Reply here and we will help you.';
  return msg;
}

// Never throws. Valid AI message that fits one SMS wins; otherwise the template is used.
function writeSms(details, aiText) {
  const obj = extractJson(aiText);
  const raw = obj && typeof obj.message === 'string' ? obj.message.trim() : '';
  const info = smsInfo(raw);
  if (raw && info.fits) return { message: raw, ...info, fallback: false };
  const message = fallbackMessage(details || {});
  const reason = !raw ? 'AI output invalid' : `too long: ${info.length}/${info.limit} (${info.encoding})`;
  return { message, ...smsInfo(message), fallback: true, reason };
}

module.exports = { LIMIT_GSM, LIMIT_UCS2, smsInfo, buildPrompt, extractJson, fallbackMessage, writeSms };

// n8n Code node: paste the functions above, then
//   return $input.all().map(i => ({ json: { ...i.json, ...writeSms(i.json, i.json.aiText) } }));
