'use strict';

// Common domain typos -> correct domain.
const TYPOS = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com',
  'gmail.con': 'gmail.com', 'gmail.co': 'gmail.com', 'gmaill.com': 'gmail.com',
  'yaho.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'yahooo.com': 'yahoo.com',
  'hotmial.com': 'hotmail.com', 'hotmail.con': 'hotmail.com',
  'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com',
};

const LOCAL_RE = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;
const LABEL_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

function cleanEmail(input) {
  if (typeof input !== 'string') return null;
  let s = input.trim().toLowerCase().replace(/^mailto:/, '');
  s = s.replace(/^[<"'\s]+|[>"'\s.,;]+$/g, '');
  const parts = s.split('@');
  if (parts.length !== 2) return null;
  let [local, domain] = parts;
  domain = TYPOS[domain] || domain;
  if (!local || local.length > 64 || !domain || domain.length > 253) return null;
  if (!LOCAL_RE.test(local)) return null;
  const labels = domain.split('.');
  if (labels.length < 2) return null;
  if (!labels.every((l) => l.length > 0 && l.length <= 63 && LABEL_RE.test(l))) return null;
  if (!/^[a-z]{2,}$/.test(labels[labels.length - 1])) return null;
  return `${local}@${domain}`;
}

function isValidEmail(input) {
  return cleanEmail(input) !== null;
}

module.exports = { cleanEmail, isValidEmail };

// n8n Code node ("Run Once for Each Item"):
//   const email = cleanEmail($json.email);
//   return { json: { ...$json, email, emailValid: email !== null } };
// Paste the cleanEmail function (and TYPOS, LOCAL_RE, LABEL_RE) above that code.
