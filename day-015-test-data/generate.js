'use strict';

// Seeded PRNG (mulberry32) so the same seed always gives the same leads.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ['Maria', 'Juan', 'Angela', 'Carlo', 'Sofia', 'Miguel', 'Bea', 'John', 'Emily', 'Daniel'];
const LAST = ['Santos', 'Reyes', 'Cruz', 'Garcia', "O'Brien", 'Dela Peña', 'Smith', 'Nguyen', 'Lopez', 'Tan'];
const SOURCES = ['facebook', 'google', 'referral', 'website', 'sheet'];

// Each edge case changes one valid lead into a tricky one. `expect` says what a good pipeline should do.
const EDGE_CASES = [
  { name: 'uppercase-email', apply: (l) => ({ ...l, email: l.email.toUpperCase() }), expect: { email: 'valid' } },
  { name: 'email-with-spaces', apply: (l) => ({ ...l, email: `  ${l.email} ` }), expect: { email: 'valid' } },
  { name: 'email-domain-typo', apply: (l) => ({ ...l, email: l.email.replace('gmail.com', 'gmial.com') }), expect: { email: 'fixable' } },
  { name: 'email-missing-at', apply: (l) => ({ ...l, email: l.email.replace('@', '') }), expect: { email: 'invalid' } },
  { name: 'email-empty', apply: (l) => ({ ...l, email: '' }), expect: { email: 'missing' } },
  { name: 'phone-local-format', apply: (l) => ({ ...l, phone: '0917 123 4567' }), expect: { phone: 'valid' } },
  { name: 'phone-too-short', apply: (l) => ({ ...l, phone: '12345' }), expect: { phone: 'invalid' } },
  { name: 'phone-text', apply: (l) => ({ ...l, phone: 'n/a' }), expect: { phone: 'invalid' } },
  { name: 'phone-null', apply: (l) => ({ ...l, phone: null }), expect: { phone: 'missing' } },
  { name: 'name-all-caps', apply: (l) => ({ ...l, firstName: l.firstName.toUpperCase(), lastName: l.lastName.toUpperCase() }), expect: { name: 'fixable' } },
  { name: 'name-only-first', apply: (l) => ({ ...l, lastName: '' }), expect: { name: 'partial' } },
  { name: 'name-very-long', apply: (l) => ({ ...l, firstName: 'A'.repeat(300) }), expect: { name: 'invalid' } },
  { name: 'unicode-emoji-name', apply: (l) => ({ ...l, firstName: `${l.firstName} 😀` }), expect: { name: 'fixable' } },
  { name: 'html-in-name', apply: (l) => ({ ...l, firstName: '<script>alert(1)</script>' }), expect: { name: 'invalid' } },
  { name: 'duplicate-marker', apply: (l) => ({ ...l }), expect: { duplicate: true } },
];

function baseLead(rand, i) {
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const firstName = pick(FIRST);
  const lastName = pick(LAST);
  const slug = `${firstName}.${lastName}`.toLowerCase().replace(/[^a-z.]/g, '');
  const digits = String(Math.floor(rand() * 9e7) + 1e7); // 8 digits
  return {
    id: `fake-${String(i + 1).padStart(3, '0')}`,
    firstName,
    lastName,
    email: `${slug}${i + 1}@gmail.com`,
    phone: `+63917${digits.slice(0, 7)}`,
    source: pick(SOURCES),
    expect: {},
    edgeCase: null,
  };
}

/**
 * generateLeads({ count, seed, edgeRatio })
 * Returns `count` fake leads. Roughly `edgeRatio` of them are edge cases
 * (cycling through EDGE_CASES so every one appears when count is big enough).
 */
function generateLeads({ count = 50, seed = 1, edgeRatio = 0.5 } = {}) {
  if (!Number.isInteger(count) || count < 0) throw new Error('count must be a non-negative integer');
  if (edgeRatio < 0 || edgeRatio > 1) throw new Error('edgeRatio must be between 0 and 1');
  const rand = rng(seed);
  const edgeCount = Math.round(count * edgeRatio);
  const leads = [];
  for (let i = 0; i < count; i++) {
    let lead = baseLead(rand, i);
    if (i < edgeCount) {
      const ec = EDGE_CASES[i % EDGE_CASES.length];
      lead = { ...ec.apply(lead), id: lead.id, source: lead.source, edgeCase: ec.name, expect: ec.expect };
    }
    leads.push(lead);
  }
  // Duplicate-marker leads share email/phone with an earlier clean lead, so dedupe has work to do.
  const clean = leads.filter((l) => !l.edgeCase);
  leads.forEach((l) => {
    if (l.edgeCase === 'duplicate-marker' && clean.length) {
      const src = clean[Math.floor(rand() * clean.length)];
      l.email = src.email;
      l.phone = src.phone;
    }
  });
  // Shuffle deterministically so edge cases are not all at the start.
  for (let i = leads.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [leads[i], leads[j]] = [leads[j], leads[i]];
  }
  return leads;
}

module.exports = { generateLeads, EDGE_CASES };

if (require.main === module) {
  const count = Number(process.argv[2] || 50);
  const seed = Number(process.argv[3] || 1);
  console.log(JSON.stringify(generateLeads({ count, seed }), null, 2));
}

// n8n Code node: paste rng, baseLead, EDGE_CASES and generateLeads, then:
//   return generateLeads({ count: 50, seed: 1 }).map((l) => ({ json: l }));
