const TAP_ORIGIN = 'https://exoplanetarchive.ipac.caltech.edu';
const MAX_ROWS = 100;
const MAX_RESPONSE_BYTES = 512 * 1024;
const FIELDS = Object.freeze([
  'pl_name',
  'hostname',
  'pl_rade',
  'pl_masse',
  'ra',
  'dec'
]);

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': status === 200
        ? 'public, max-age=60, s-maxage=300, stale-while-revalidate=60'
        : 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  });
}

function normalizeTapRows(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return null;

  if (Array.isArray(payload.results)) return payload.results;
  if (!Array.isArray(payload.data)) return null;

  const metadata = Array.isArray(payload.metadata)
    ? payload.metadata.map(column => column && typeof column.name === 'string' ? column.name : '')
    : [];

  if (!payload.data.length) return [];
  if (!Array.isArray(payload.data[0])) return payload.data;
  if (!metadata.length || metadata.some(name => !name)) return null;

  return payload.data.map(values => {
    if (!Array.isArray(values) || values.length !== metadata.length) return null;
    return Object.fromEntries(metadata.map((name, index) => [name, values[index]]));
  });
}

function buildNameFilter(name) {
  const escaped = name.replace(/'/g, "''");
  if (/^[A-Za-z][A-Za-z0-9. -]*\d+$/.test(name)) {
    return "(upper(hostname)=upper('" + escaped + "') or upper(pl_name)=upper('" +
      escaped + "') or upper(pl_name) like upper('" + escaped + " %'))";
  }
  if (/\s+[A-Za-z]$/i.test(name)) {
    return "upper(pl_name)=upper('" + escaped + "')";
  }
  return "upper(pl_name) like upper('%" + escaped + "%')";
}

function normalizePlanetRow(row) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
  return Object.fromEntries(FIELDS.map(field => [
    field,
    row[field] === undefined ? null : row[field]
  ]));
}

export async function onRequest({ request }) {
  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, { Allow: 'GET' });
  }

  const requestUrl = new URL(request.url);
  const name = String(requestUrl.searchParams.get('name') || '').trim();
  const limitValue = requestUrl.searchParams.get('limit') || '50';

  if (name.length < 2 || name.length > 80 ||
      !/^[A-Za-z0-9][A-Za-z0-9 .+-]{1,79}$/.test(name)) {
    return jsonResponse({
      error: 'Provide a 2–80 character planet or host name using letters, numbers, spaces, dots, plus signs or hyphens.'
    }, 400);
  }

  if (!/^\d{1,3}$/.test(limitValue)) {
    return jsonResponse({ error: 'Limit must be an integer from 1 to 100.' }, 400);
  }
  const limit = Number(limitValue);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_ROWS) {
    return jsonResponse({ error: 'Limit must be an integer from 1 to 100.' }, 400);
  }

  // The query structure, table, columns, and filters are fixed in code.
  // Only a validated name and a bounded integer can influence the ADQL.
  const adql = [
    'select top ' + limit + ' ' + FIELDS.join(','),
    'from ps',
    'where default_flag=1 and ' + buildNameFilter(name),
    'order by pl_name'
  ].join(' ');

  const upstreamUrl = new URL('/TAP/sync', TAP_ORIGIN);
  upstreamUrl.searchParams.set('query', adql);
  upstreamUrl.searchParams.set('format', 'json');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const upstream = await fetch(upstreamUrl.href, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      redirect: 'manual',
      cf: { cacheTtl: 300, cacheEverything: true },
      signal: controller.signal
    });

    if (!upstream.ok) {
      return jsonResponse({
        error: 'NASA Exoplanet Archive returned an unsuccessful response.',
        upstreamStatus: upstream.status
      }, 502);
    }

    const declaredBytes = Number(upstream.headers.get('content-length') || 0);
    if (declaredBytes > MAX_RESPONSE_BYTES) {
      return jsonResponse({ error: 'NASA response exceeded the 512 KB response limit.' }, 502);
    }

    const raw = await upstream.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_RESPONSE_BYTES) {
      return jsonResponse({ error: 'NASA response exceeded the 512 KB response limit.' }, 502);
    }

    let payload;
    try {
      payload = JSON.parse(raw);
    } catch (_) {
      return jsonResponse({ error: 'NASA returned an invalid JSON response.' }, 502);
    }

    const rows = normalizeTapRows(payload);
    if (!rows || rows.length > limit) {
      return jsonResponse({ error: 'NASA returned an unsupported TAP result structure.' }, 502);
    }

    const normalized = rows.map(normalizePlanetRow);
    if (normalized.some(row => row === null)) {
      return jsonResponse({ error: 'NASA returned a malformed planet record.' }, 502);
    }

    return jsonResponse(normalized);
  } catch (error) {
    if (error && error.name === 'AbortError') {
      return jsonResponse({ error: 'NASA Exoplanet Archive request timed out after 15 seconds.' }, 504);
    }
    console.error('[nasa-exoplanet-proxy] upstream request failed', error && error.name, error && error.message);
    return jsonResponse({ error: 'NASA Exoplanet Archive is temporarily unavailable.' }, 502);
  } finally {
    clearTimeout(timeout);
  }
}
