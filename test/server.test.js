const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../index');

let server;
let base;

before(async () => {
    server = createApp({ messagesPerMinute: 8 }).listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const post = (body, headers = { 'Content-Type': 'application/json' }) =>
    fetch(`${base}/message`, { method: 'POST', headers, body });

test('a message gets a reply, suggestions and the context', async () => {
    const res = await post(JSON.stringify({ message: 'I want to book' }));
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.context, 'booking-date');
    assert.ok(data.suggestions.length > 0);
});

test('broken JSON gets a short JSON error, not a stack trace', async () => {
    const res = await post('{"message":');
    assert.equal(res.status, 400);
    const text = await res.text();
    assert.deepEqual(JSON.parse(text), { error: "That message couldn't be read." });
});

test('very long messages are refused', async () => {
    assert.equal((await post(JSON.stringify({ message: 'x'.repeat(501) }))).status, 400);
    assert.equal((await post(JSON.stringify({ message: 'x'.repeat(20_000) }))).status, 413);
});

test('the page is served with a content security policy', async () => {
    const res = await fetch(base);
    assert.match(await res.text(), /<title>/);
    assert.match(res.headers.get('content-security-policy'), /default-src 'self'/);
    assert.equal(res.headers.get('x-powered-by'), null);
});

test('one address can only send so many messages a minute', async () => {
    let last;
    for (let i = 0; i < 9; i++) last = await post(JSON.stringify({ message: 'hi' }));
    assert.equal(last.status, 429);
});
