import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/gistemp.js';

const fixture = [
  'Land-Ocean: Global Means',
  'Year,Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec,J-D,D-N,DJF,MAM,JJA,SON',
  '1880,-.19,-.25,-.10,-.17,-.11,-.22,-.19,-.11,-.15,-.24,-.23,-.18,-.18,***,***,-.13,-.17,-.21',
  '1881,-.20,-.15,.03,.04,.05,-.19,.00,-.04,-.16,-.22,-.19,-.07,-.09,-.10,-.18,.04,-.08,-.19'
].join('\n');

function request(method = 'GET') {
  return { request: new Request('https://penny-s-study.pages.dev/api/gistemp', { method }) };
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

test('NASA GISTEMP proxy uses a fixed public CSV endpoint without request parameters', async () => {
  await withMockFetch(async (url, init) => {
    assert.equal(url, 'https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv');
    assert.equal(init.method, 'GET');
    assert.equal(init.redirect, 'manual');
    assert.match(init.headers.Accept, /text\/csv/);
    return new Response(fixture, { status: 200, headers: { 'Content-Type': 'text/csv' } });
  }, async () => {
    const response = await onRequest(request());
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/csv/);
    assert.match(response.headers.get('cache-control'), /s-maxage=1800/);
    assert.equal(response.headers.get('x-data-source'), 'NASA GISS GISTEMP v4');
    assert.equal(await response.text(), fixture);
  });
});

test('NASA GISTEMP proxy rejects non-GET and never calls upstream', async () => {
  await withMockFetch(async () => {
    throw new Error('upstream must not be called');
  }, async () => {
    const response = await onRequest(request('POST'));
    assert.equal(response.status, 405);
    assert.match((await response.json()).error, /Method not allowed/);
  });
});

test('NASA GISTEMP proxy rejects unexpected payloads, redirects and oversized data', async t => {
  await t.test('unexpected HTML response', async () => {
    await withMockFetch(async () => new Response('<html>maintenance</html>', { status: 200 }), async () => {
      const response = await onRequest(request());
      assert.equal(response.status, 502);
      assert.match((await response.json()).error, /unsupported GISTEMP CSV structure/);
    });
  });
  await t.test('upstream redirect is not followed', async () => {
    await withMockFetch(async (_url, init) => {
      assert.equal(init.redirect, 'manual');
      return new Response(null, { status: 302, headers: { Location: 'https://example.invalid/' } });
    }, async () => {
      const response = await onRequest(request());
      assert.equal(response.status, 502);
    });
  });
  await t.test('oversized payload', async () => {
    await withMockFetch(async () => new Response(
      'Land-Ocean: Global Means\nYear,Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec,J-D,D-N,DJF,MAM,JJA,SON\n' +
      'x'.repeat(256 * 1024),
      { status: 200 }
    ), async () => {
      const response = await onRequest(request());
      assert.equal(response.status, 502);
      assert.match((await response.json()).error, /256 KB/);
    });
  });
});

test('NASA GISTEMP proxy maps upstream failures and timeouts to bounded errors', async t => {
  await t.test('upstream HTTP error', async () => {
    await withMockFetch(async () => new Response('unavailable', { status: 503 }), async () => {
      const response = await onRequest(request());
      assert.equal(response.status, 502);
      assert.match((await response.json()).error, /unsuccessful response/);
    });
  });
  await t.test('abort', async () => {
    await withMockFetch(async () => {
      const error = new Error('aborted');
      error.name = 'AbortError';
      throw error;
    }, async () => {
      const response = await onRequest(request());
      assert.equal(response.status, 504);
      assert.match((await response.json()).error, /12 seconds/);
    });
  });
});
