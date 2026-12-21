'use strict';

// Local hour/minute/weekday of a moment in an IANA timezone.
function localParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hour: 'numeric', minute: 'numeric', weekday: 'short', hourCycle: 'h23',
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t).value;
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return { hour: Number(get('hour')), minute: Number(get('minute')), day: days.indexOf(get('weekday')) };
}

function parseTime(s) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s));
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) throw new Error(`Bad time "${s}", use HH:MM`);
  return Number(m[1]) * 60 + Number(m[2]);
}

/**
 * Is it OK to text this lead right now, in THEIR timezone?
 * options: { timeZone, start='08:00', end='20:00', weekdaysOnly=false, now=new Date() }
 * Returns { allowed, reason, sendAt } where sendAt is an ISO time to schedule for (or null if allowed now).
 * Note: the next-open time is computed by minute offset, so it can be off by an hour across a DST change.
 */
function checkSendWindow(options = {}) {
  const { timeZone, start = '08:00', end = '20:00', weekdaysOnly = false } = options;
  const now = options.now ? new Date(options.now) : new Date();
  if (Number.isNaN(now.getTime())) throw new Error('Invalid "now" date');
  if (!timeZone) throw new Error('timeZone is required');
  const s = parseTime(start);
  const e = parseTime(end);
  if (s >= e) throw new Error('start must be before end');
  let p;
  try { p = localParts(now, timeZone); } catch { throw new Error(`Unknown timeZone "${timeZone}"`); }

  const minutes = p.hour * 60 + p.minute;
  const weekend = p.day === 0 || p.day === 6;
  const inHours = minutes >= s && minutes < e;
  if (inHours && !(weekdaysOnly && weekend)) return { allowed: true, reason: 'inside window', sendAt: null };

  // Find the next opening by walking forward day by day (max 8 days).
  let wait = minutes < s ? s - minutes : 1440 - minutes + s;
  let day = minutes < s ? p.day : (p.day + 1) % 7;
  for (let i = 0; i < 8; i++) {
    if (!(weekdaysOnly && (day === 0 || day === 6))) break;
    wait += 1440;
    day = (day + 1) % 7;
  }
  const sendAt = new Date(now.getTime() + wait * 60000);
  sendAt.setUTCSeconds(0, 0);
  const reason = weekdaysOnly && weekend ? 'weekend' : minutes < s ? 'too early' : 'too late';
  return { allowed: false, reason, sendAt: sendAt.toISOString() };
}

module.exports = { checkSendWindow, localParts, parseTime };

// n8n Code node: paste the functions above, then:
//   const r = checkSendWindow({ timeZone: $json.timezone || 'America/New_York' });
//   return [{ json: { ...$json, ...r } }];  // route "allowed" to an IF node, or Wait until sendAt
