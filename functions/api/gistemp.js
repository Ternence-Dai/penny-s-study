const UPSTREAM_URL = 'https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv';
const MAX_RESPONSE_BYTES = 256 * 1024;
const TIMEOUT_MS = 12000;

function errorResponse(error, status) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

function validGistempCsv(csv) {
  if (typeof csv !== 'string' || !csv.trim()) return false;
  const lines = csv.replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
  if (lines.length < 3 || !/^Land-Ocean:/i.test(lines[0].trim())) return false;
  const header = lines.find(line => /^\s*"?Year"?\s*,/i.test(line));
  if (!header) return false;
  const columns = header.split(',').map(value => value.trim().replace(/^"|"$/g, ''));
  return columns.includes('Year') && columns.includes('J-D') &&
    ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      .every(month => columns.includes(month));
}

export async function onRequest({ request }) {
  if (request.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed.' }), {
      status: 405,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'Allow': 'GET',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const upstream = await fetch(UPSTREAM_URL, {
      method: 'GET',
      headers: { Accept: 'text/csv,text/plain;q=0.9' },
      redirect: 'manual',
      cf: { cacheTtl: 1800, cacheEverything: true },
      signal: controller.signal
    });

    if (!upstream.ok) {
      return errorResponse('NASA GISS GISTEMP returned an unsuccessful response.', 502);
    }

    const declaredBytes = Number(upstream.headers.get('content-length') || 0);
    if (declaredBytes > MAX_RESPONSE_BYTES) {
      return errorResponse('NASA GISTEMP response exceeded the 256 KB limit.', 502);
    }

    const csv = await upstream.text();
    if (new TextEncoder().encode(csv).byteLength > MAX_RESPONSE_BYTES) {
      return errorResponse('NASA GISTEMP response exceeded the 256 KB limit.', 502);
    }
    if (!validGistempCsv(csv)) {
      return errorResponse('NASA returned an unsupported GISTEMP CSV structure.', 502);
    }

    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Cache-Control': 'public, max-age=0, s-maxage=1800, stale-while-revalidate=86400',
        'X-Content-Type-Options': 'nosniff',
        'X-Data-Source': 'NASA GISS GISTEMP v4'
      }
    });
  } catch (error) {
    if (error && error.name === 'AbortError') {
      return errorResponse('NASA GISTEMP request timed out after 12 seconds.', 504);
    }
    console.error('[nasa-gistemp-proxy] upstream request failed', error && error.name, error && error.message);
    return errorResponse('NASA GISS GISTEMP is temporarily unavailable.', 502);
  } finally {
    clearTimeout(timeout);
  }
}
