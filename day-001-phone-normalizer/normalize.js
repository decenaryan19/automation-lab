// Phone normalizer: turns messy phone numbers into E.164 (+639171234567).
// Built for lead pipelines, where a badly formatted number means the SMS never arrives.
// Supports Philippine and US/Canada numbers. Returns null when the number can't be trusted.

function normalizePhone(input, defaultCountry = 'PH') {
  if (input === null || input === undefined) return null;
  const raw = String(input).trim();
  if (!raw) return null;

  const hasPlus = raw.startsWith('+');
  let digits = raw.replace(/\D/g, '');
  if (raw.startsWith('00')) digits = digits.slice(2); // 00 63 917... international prefix

  if (hasPlus || raw.startsWith('00')) {
    return isValidE164(digits) ? '+' + digits : null;
  }

  if (defaultCountry === 'PH') {
    if (/^63\d{10}$/.test(digits)) return '+' + digits;     // 639171234567
    if (/^09\d{9}$/.test(digits)) return '+63' + digits.slice(1); // 09171234567
    if (/^9\d{9}$/.test(digits)) return '+63' + digits;     // 9171234567
    return null;
  }

  if (defaultCountry === 'US') {
    if (/^1\d{10}$/.test(digits)) return '+' + digits;
    if (/^\d{10}$/.test(digits)) return '+1' + digits;
    return null;
  }

  return null;
}

function isValidE164(digits) {
  if (!/^[1-9]\d{7,14}$/.test(digits)) return false;
  if (digits.startsWith('63')) return /^63\d{10}$/.test(digits);
  if (digits.startsWith('1')) return /^1\d{10}$/.test(digits);
  return true;
}

module.exports = { normalizePhone };

// n8n Code node ("Run Once for Each Item"):
//   const { phone } = $json;
//   return { json: { ...$json, phone: normalizePhone(phone, 'PH') } };
// Paste the normalizePhone and isValidE164 functions above that code.
