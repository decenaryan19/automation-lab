'use strict';

// Minimal JSON-schema-style contract checker for webhook payloads.
// Supported keywords: type (string|number|integer|boolean|object|array|null, or an array of types),
// required, properties, additionalProperties (false), items, enum, minLength, maxLength,
// pattern, minimum, maximum, minItems, maxItems, format ("email").

function typeOf(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
  return typeof v;
}

function matchesType(value, type) {
  const actual = typeOf(value);
  if (type === 'number') return actual === 'number' || actual === 'integer';
  return actual === type;
}

function validate(value, schema, path = '$', errors = []) {
  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => matchesType(value, t))) {
      errors.push({ path, message: `expected ${types.join(' or ')}, got ${typeOf(value)}` });
      return errors;
    }
  }
  if (schema.enum && !schema.enum.includes(value)) {
    errors.push({ path, message: `must be one of ${schema.enum.join(', ')}` });
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) errors.push({ path, message: `shorter than ${schema.minLength}` });
    if (schema.maxLength !== undefined && value.length > schema.maxLength) errors.push({ path, message: `longer than ${schema.maxLength}` });
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push({ path, message: `does not match ${schema.pattern}` });
    if (schema.format === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors.push({ path, message: 'not a valid email' });
  }
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push({ path, message: `below minimum ${schema.minimum}` });
    if (schema.maximum !== undefined && value > schema.maximum) errors.push({ path, message: `above maximum ${schema.maximum}` });
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) errors.push({ path, message: `fewer than ${schema.minItems} items` });
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push({ path, message: `more than ${schema.maxItems} items` });
    if (schema.items) value.forEach((v, i) => validate(v, schema.items, `${path}[${i}]`, errors));
  }
  if (typeOf(value) === 'object') {
    for (const key of schema.required || []) {
      if (!(key in value)) errors.push({ path: `${path}.${key}`, message: 'is required' });
    }
    const props = schema.properties || {};
    for (const [key, sub] of Object.entries(props)) {
      if (key in value) validate(value[key], sub, `${path}.${key}`, errors);
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!(key in props)) errors.push({ path: `${path}.${key}`, message: 'unexpected field' });
      }
    }
  }
  return errors;
}

function checkContract(payload, schema) {
  const errors = validate(payload, schema);
  return { valid: errors.length === 0, errors };
}

// Example contract: a lead webhook sent to the pipeline.
const leadWebhookSchema = {
  type: 'object',
  required: ['email', 'source'],
  additionalProperties: false,
  properties: {
    email: { type: 'string', format: 'email' },
    phone: { type: ['string', 'null'], pattern: '^\\+[1-9]\\d{7,14}$' },
    name: { type: 'string', minLength: 1, maxLength: 100 },
    source: { type: 'string', enum: ['facebook', 'website', 'referral'] },
    score: { type: 'integer', minimum: 0, maximum: 100 },
    tags: { type: 'array', items: { type: 'string' }, maxItems: 10 },
  },
};

module.exports = { checkContract, validate, leadWebhookSchema };

// n8n Code node ("Run Once for Each Item"):
//   const result = checkContract($json.body, leadWebhookSchema);
//   if (!result.valid) throw new Error('Contract broken: ' + JSON.stringify(result.errors));
//   return { json: $json };
// Paste typeOf, matchesType, validate and checkContract above that code.
