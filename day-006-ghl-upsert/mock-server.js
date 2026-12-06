'use strict';
const http = require('node:http');

// Tiny fake of the GHL upsert endpoint. Contacts are matched by email or phone.
function createMockGhl({ token = 'test-token' } = {}) {
  const contacts = [];
  const requests = [];
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      const send = (status, obj) => {
        res.writeHead(status, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(obj));
      };
      const body = raw ? JSON.parse(raw) : {};
      requests.push({ method: req.method, url: req.url, headers: req.headers, body });
      if (req.headers.authorization !== `Bearer ${token}`) return send(401, { message: 'Invalid token' });
      if (req.method !== 'POST' || req.url !== '/contacts/upsert') return send(404, { message: 'Not found' });
      if (!body.locationId) return send(422, { message: 'locationId missing' });
      let c = contacts.find((x) => (body.email && x.email === body.email) || (body.phone && x.phone === body.phone));
      const isNew = !c;
      if (isNew) {
        c = { id: `c${contacts.length + 1}`, tags: [] };
        contacts.push(c);
      }
      const { tags = [], ...rest } = body;
      Object.assign(c, rest, { tags: [...new Set([...c.tags, ...tags])] });
      send(isNew ? 201 : 200, { new: isNew, contact: c });
    });
  });
  return {
    contacts,
    requests,
    start: () => new Promise((r) => server.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${server.address().port}`))),
    stop: () => new Promise((r) => server.close(r)),
  };
}

module.exports = { createMockGhl };
