import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, mock, test } from 'node:test';
import app from '../src/app';
import Url from '../src/models/urlModel';
import { normalizeUrl } from '../src/utils/normalizeUrl';

const store = new Map<string, { originalUrl: string; shortId: string; clicks: number }>();
let base = '';
let server: ReturnType<typeof app.listen>;

before(async () => {
  mock.method(Url, 'findOne', async (q: { originalUrl: string }) =>
    [...store.values()].find((u) => u.originalUrl === q.originalUrl) ?? null);
  mock.method(Url, 'create', async (doc: { originalUrl: string; shortId: string }) => {
    store.set(doc.shortId, { ...doc, clicks: 0 });
    return doc;
  });
  mock.method(Url, 'findOneAndUpdate', async (q: { shortId: string }) => {
    const url = store.get(q.shortId);
    if (url) url.clicks++;
    return url ?? null;
  });
  await new Promise<void>((resolve) => { server = app.listen(0, resolve); });
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
after(() => { server.close(); });

const shorten = (originalUrl: unknown) =>
  fetch(`${base}/api/shorten`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ originalUrl }),
  });

test('normalizeUrl accepts web links and adds a missing scheme', () => {
  assert.equal(normalizeUrl(' example.com/a?b=1 '), 'https://example.com/a?b=1');
  assert.equal(normalizeUrl('http://example.com'), 'http://example.com/');
  assert.equal(normalizeUrl('example.com:8080/x'), 'https://example.com:8080/x');
});

test('normalizeUrl rejects everything else', () => {
  for (const bad of ['', 'hello', 'javascript:alert(1)', 'data:text/html,x', 'ftp://example.com', 42, null, 'x'.repeat(3000)]) {
    assert.equal(normalizeUrl(bad), null, String(bad).slice(0, 30));
  }
});

test('shortens, redirects and counts the click', async () => {
  const res = await shorten('https://example.com/long');
  assert.equal(res.status, 201);
  const { shortUrl } = (await res.json()) as { shortUrl: string };
  assert.ok(shortUrl.startsWith(`${base}/api/`));

  const hop = await fetch(shortUrl, { redirect: 'manual' });
  assert.equal(hop.status, 302);
  assert.equal(hop.headers.get('location'), 'https://example.com/long');
  assert.equal([...store.values()][0].clicks, 1);
});

test('returns the same link for the same URL', async () => {
  const [a, b] = [await shorten('https://example.com/same'), await shorten('https://example.com/same')];
  assert.deepEqual(await a.json(), await b.json());
});

test('rejects unsafe input and unknown ids', async () => {
  assert.equal((await shorten('javascript:alert(1)')).status, 400);
  assert.equal((await fetch(`${base}/api/nope`)).status, 404);
});
