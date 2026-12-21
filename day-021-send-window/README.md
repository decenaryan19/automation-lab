# 021 · Send-window checker

**Problem:** automations text leads the moment they opt in, even at 2 a.m. their time. That annoys people, risks complaints, and breaks quiet-hours rules in many regions.

**What it does:** checks whether "now" falls inside a sending window (default 08:00-20:00) in the lead's own timezone, optionally weekdays only. If not, it says why and returns the next opening time as an ISO timestamp to schedule for.

```js
checkSendWindow({ timeZone: 'America/New_York', now: '2026-01-15T02:00:00Z' })
// { allowed: false, reason: 'too late', sendAt: '2026-01-15T13:00:00.000Z' }
```

Options: `timeZone` (IANA name, required), `start`, `end` (`HH:MM`), `weekdaysOnly`, `now` (for testing).

**Use in n8n / GHL:** paste the functions into a Code node (see the note at the bottom of `send-window.js`), then use an IF node on `allowed`, or a Wait node set to `sendAt`. In GHL, store the contact's timezone in a custom field and pass it in with the webhook.

**Limits:** the next-open time is computed by minute offset, so it can be an hour off when a DST change falls between now and then. Public holidays are not handled.

**Tests:** 9 cases (inside/outside window, boundaries, other timezones, weekends, custom hours, bad input). Run `node --test` from the repo root.
