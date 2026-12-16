const UPSTREAM_URL = 'https://www.gml.noaa.gov/webdata/ccgg/trends/co2/co2_annmean_gl.csv';
const MAX_RESPONSE_BYTES = 128 * 1024;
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

function validGlobalCo2Csv(csv) {
  if (typeof csv !== 'string' || csv.length < 80) return false;
  const lines = csv.replace(/^\uFEFF/, '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const headerIndex = lines.findIndex(line => /^year\s*,\s*mean\s*,\s*unc$/i.test(line));
  if (headerIndex < 0) return false;

  let previousYear = 1978;
  let validRows = 0;
  for (const line of lines.slice(headerIndex + 1)) {
    if (line.startsWith('#')) continue;
    const cells = line.split(',').map(value => value.trim());
    if (!/^\d{4}$/.test(cells[0] || '')) continue;
    const year = Number(cells[0]);
    const mean = Number(cells[1]);
    const uncertainty = Number(cells[2]);
    if (cells.length !== 3 || !cells[1] || !cells[2] || year <= previousYear || year > new Date().getUTCFullYear() + 1 ||
        !Number.isFinite(mean) || mean < 200 || mean > 600 ||
        !Number.isFinite(uncertainty) || uncertainty < 0 || uncertainty > 10) {
      return false;
    }
    previousYear = year;
    validRows += 1;
  }
  return validRows >= 10;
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
      return errorResponse('NOAA GML returned an unsuccessful response.', 502);
    }
    const declaredBytes = Number(upstream.headers.get('content-length') || 0);
    if (declaredBytes > MAX_RESPONSE_BYTES) {
      return errorResponse('NOAA global CO2 response exceeded the 128 KB limit.', 502);
    }
    const csv = await upstream.text();
    if (new TextEncoder().encode(csv).byteLength > MAX_RESPONSE_BYTES) {
      return errorResponse('NOAA global CO2 response exceeded the 128 KB limit.', 502);
    }
    if (!validGlobalCo2Csv(csv)) {
      return errorResponse('NOAA returned an unsupported global annual CO2 CSV structure.', 502);
    }

    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Cache-Control': 'public, max-age=0, s-maxage=1800, stale-while-revalidate=86400',
        'X-Content-Type-Options': 'nosniff',
        'X-Data-Source': 'NOAA GML globally averaged marine surface annual CO2'
      }
    });
  } catch (error) {
    if (error && error.name === 'AbortError') {
      return errorResponse('NOAA GML request timed out after 12 seconds.', 504);
    }
    console.error('[noaa-global-co2-proxy] upstream request failed', error && error.name, error && error.message);
    return errorResponse('NOAA GML global CO2 data is temporarily unavailable.', 502);
  } finally {
    clearTimeout(timeout);
  }
}
