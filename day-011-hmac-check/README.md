# 011 · HMAC webhook signature check

**Problem:** a public webhook URL accepts anything. Without checking the signature, anyone who finds the URL can push fake leads or trigger automations. Many senders (Stripe-style, GitHub-style, custom) sign the raw body with a shared secret.

**What it does:** recomputes the HMAC (sha256 by default, sha1 optional) of the raw body, compares it in constant time with the signature header, and returns `{ valid, reason }`. Accepts `sha256=abc...` or plain hex, any case. Optional timestamp tolerance blocks replayed requests. Never throws on bad input.

```js
const sig = sign('{"email":"a@b.com"}', 'my-secret');
verifySignature({ rawBody: '{"email":"a@b.com"}', signature: sig, secret: 'my-secret' });
// { valid: true, reason: 'ok' }
verifySignature({ rawBody: '{"email":"x@b.com"}', signature: sig, secret: 'my-secret' });
// { valid: false, reason: 'signature_mismatch' }
```

**Use in n8n / GHL:** turn on "Raw Body" in the Webhook node, paste the functions into a Code node (see the note at the bottom of `hmac.js`), keep the secret in an environment variable, and route `valid: false` to a Respond node with status 401. In a GHL workflow webhook, sign the body on the sending side with the same secret.

**Tests:** 12 cases (valid, prefix and case, tampered body, wrong secret, malformed header, sha1, timestamp window). Run `node --test` from the repo root.
