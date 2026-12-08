'use strict';

const SECRET_KEY = /(key|token|secret|password|authorization|bearer)/i;
const LEVELS = ['info', 'warning', 'error', 'critical'];

// Hide secrets and cut long strings so an alert never leaks credentials.
function redact(value, maxLen = 200, depth = 0) {
  if (value == null) return value;
  if (typeof value === 'string') return value.length > maxLen ? value.slice(0, maxLen) + '…' : value;
  if (typeof value !== 'object') return value;
  if (depth >= 3) return '[nested]';
  if (Array.isArray(value)) return value.slice(0, 10).map((v) => redact(v, maxLen, depth + 1));
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    out[k] = SECRET_KEY.test(k) ? '[redacted]' : redact(v, maxLen, depth + 1);
  }
  return out;
}

function toMessage(error) {
  if (!error) return 'Unknown error';
  if (typeof error === 'string') return error;
  return error.message || String(error);
}

function buildAlert({ workflow, node, error, context, level = 'error', at } = {}) {
  if (!workflow) throw new Error('workflow is required');
  if (!LEVELS.includes(level)) throw new Error(`level must be one of ${LEVELS.join(', ')}`);
  return {
    level,
    workflow: String(workflow),
    node: node ? String(node) : null,
    message: toMessage(error),
    context: redact(context || {}),
    at: (at instanceof Date ? at : at ? new Date(at) : new Date()).toISOString(),
  };
}

const ICON = { info: 'ℹ️', warning: '⚠️', error: '🚨', critical: '🔥' };

function toSlack(alert) {
  const lines = [
    `${ICON[alert.level]} *${alert.level.toUpperCase()}* in *${alert.workflow}*` + (alert.node ? ` (node: ${alert.node})` : ''),
    `> ${alert.message}`,
  ];
  const ctx = Object.entries(alert.context);
  if (ctx.length) lines.push(ctx.map(([k, v]) => `• ${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join('\n'));
  lines.push(`_${alert.at}_`);
  return { text: lines.join('\n') };
}

function toEmail(alert, to) {
  const body = [
    `Workflow: ${alert.workflow}`,
    `Node: ${alert.node || '-'}`,
    `Level: ${alert.level}`,
    `Time: ${alert.at}`,
    '',
    `Error: ${alert.message}`,
    '',
    'Context:',
    JSON.stringify(alert.context, null, 2),
  ].join('\n');
  return { to, subject: `[${alert.level.toUpperCase()}] ${alert.workflow} failed`, text: body };
}

module.exports = { buildAlert, toSlack, toEmail, redact, LEVELS };

// n8n Code node (after an Error Trigger): paste the functions above, then e.g.
//   const e = $json;
//   const alert = buildAlert({ workflow: e.workflow.name, node: e.execution.lastNodeExecuted, error: e.execution.error });
//   return [{ json: { slack: toSlack(alert), email: toEmail(alert, 'me@example.com') } }];
