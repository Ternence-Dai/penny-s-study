import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/exoplanet.js';

function request(url, method = 'GET') {
  return { request: new Request(url, { method }) };
}

async function withMockFetch(mock, run) {
  const original = globalThis.fetch;
  globalThis.fetch = mock;
  try {
    await run();
  } finally {
    globalThis.fetch = original;
  }
}

test('NASA TAP proxy validates name and limit before contacting the fixed upstream host', async () => {
  await withMockFetch(async () => {
    throw new Error('upstream must not be called for invalid inputs');
  }, async () => {
    const invalidName = await onRequest(request('https://penny-s-study.pages.dev/api/exoplanet?name=Kepler%27%3Bdrop%20table'));
    assert.equal(invalidName.status, 400);
    const tooShort = await onRequest(request('https://penny-s-study.pages.dev/api/exoplanet?name=A'));
    assert.equal(tooShort.status, 400);
    const tooMany = await onRequest(request('https://penny-s-study.pages.dev/api/exoplanet?name=Kepler&limit=101'));
    assert.equal(tooMany.status, 400);
    const malformedLimit = await onRequest(request('https://penny-s-study.pages.dev/api/exoplanet?name=Kepler&limit=1.5'));
    assert.equal(malformedLimit.status, 400);
  });
});

test('NASA TAP proxy issues a fixed bounded query and returns allowlisted planet fields', async () => {
  await withMockFetch(async (url, init) => {
    const target = new URL(url);
    assert.equal(target.origin, 'https://exoplanetarchive.ipac.caltech.edu');
    assert.equal(target.pathname, '/TAP/sync');
    assert.equal(init.method, 'GET');
    assert.equal(init.redirect, 'manual');
    const query = target.searchParams.get('query');
    assert.match(query, /^select top 2 pl_name,hostname,pl_rade,pl_masse,ra,dec from ps /);
    assert.match(query, /default_flag=1/);
    assert.match(query, /upper\(hostname\)=upper\('Kepler-186'\)/);
    assert.match(query, /upper\(pl_name\) like upper\('Kepler-186 %'\)/);
    assert.match(query, /order by pl_name$/);
    assert.equal(target.searchParams.get('format'), 'json');
    return new Response(JSON.stringify([{
      pl_name: 'Kepler-186 f',
      hostname: 'Kepler-186',
      pl_rade: 1.17,
      pl_masse: null,
      ra: 200.123,
      dec: 43.456,
      secret_extra_column: 'must not pass through'
    }]), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }, async () => {
    const response = await onRequest(request('https://penny-s-study.pages.dev/api/exoplanet?name=Kepler-186&limit=2'));
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control'), /s-maxage=300/);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.deepEqual(await response.json(), [{
      pl_name: 'Kepler-186 f',
      hostname: 'Kepler-186',
      pl_rade: 1.17,
      pl_masse: null,
      ra: 200.123,
      dec: 43.456
    }]);
  });
});

test('NASA TAP proxy converts metadata/data JSON tables into object rows', async () => {
  await withMockFetch(async () => new Response(JSON.stringify({
    metadata: [
      { name: 'pl_name' },
      { name: 'hostname' },
      { name: 'pl_rade' },
      { name: 'pl_masse' },
      { name: 'ra' },
      { name: 'dec' }
    ],
    data: [['Kepler-22 b', 'Kepler-22', 2.4, 36.0, 285.68, 47.9]]
  }), { status: 200 }), async () => {
    const response = await onRequest(request('https://penny-s-study.pages.dev/api/exoplanet?name=Kepler-22'));
    assert.equal(response.status, 200);
    const payload = await response.json();
    assert.equal(payload[0].pl_name, 'Kepler-22 b');
    assert.equal(payload[0].pl_rade, 2.4);
  });
});

test('NASA TAP proxy rejects unsupported response bodies and upstream failures safely', async t => {
  await t.test('non-JSON response', async () => {
    await withMockFetch(async () => new Response('<html>maintenance</html>', { status: 200 }), async () => {
      const response = await onRequest(request('https://penny-s-study.pages.dev/api/exoplanet?name=Kepler'));
      assert.equal(response.status, 502);
      assert.match((await response.json()).error, /invalid JSON/);
    });
  });
  await t.test('upstream HTTP failure', async () => {
    await withMockFetch(async () => new Response('rate limited', { status: 429 }), async () => {
      const response = await onRequest(request('https://penny-s-study.pages.dev/api/exoplanet?name=Kepler'));
      assert.equal(response.status, 502);
      assert.equal((await response.json()).upstreamStatus, 429);
    });
  });
  await t.test('non-GET method', async () => {
    await withMockFetch(async () => {
      throw new Error('upstream must not be called for non-GET');
    }, async () => {
      const response = await onRequest(request('https://penny-s-study.pages.dev/api/exoplanet?name=Kepler', 'POST'));
      assert.equal(response.status, 405);
      assert.equal(response.headers.get('allow'), 'GET');
    });
  });
});

test('NASA TAP proxy rejects payloads larger than 512 KB', async () => {
  await withMockFetch(async () => new Response(' '.repeat(512 * 1024 + 1), { status: 200 }), async () => {
    const response = await onRequest(request('https://penny-s-study.pages.dev/api/exoplanet?name=Kepler'));
    assert.equal(response.status, 502);
    assert.match((await response.json()).error, /512 KB/);
  });
});


test('NASA TAP proxy does not follow upstream redirects', async () => {
  await withMockFetch(async (_url, init) => {
    assert.equal(init.redirect, 'manual');
    return new Response(null, {
      status: 302,
      headers: { Location: 'https://example.invalid/redirect-target' }
    });
  }, async () => {
    const response = await onRequest(request('https://penny-s-study.pages.dev/api/exoplanet?name=Kepler-186'));
    assert.equal(response.status, 502);
    assert.equal((await response.json()).upstreamStatus, 302);
  });
});
