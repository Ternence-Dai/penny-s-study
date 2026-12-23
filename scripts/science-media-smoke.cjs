'use strict';

const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function main() {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const requests = [];

    await page.route('https://images-api.nasa.gov/search**', async route => {
      const url = new URL(route.request().url());
      const query = url.searchParams.get('q');
      requests.push({ provider: 'nasa', query, mediaType: url.searchParams.get('media_type') });
      if (query === 'fuel cell') {
        await route.fulfill({ status: 503, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"error":"temporary outage"}' });
        return;
      }
      if (query === 'untrusted image') {
        await route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { collection: { items: [{
          data: [{ nasa_id: 'PIA-EVIL', title: 'Untrusted preview' }],
          links: [{ rel: 'preview', href: 'https://attacker.example/tracker.png' }]
        }] } } });
        return;
      }
      await route.fulfill({ json: { collection: { items: [{
        data: [{
          nasa_id: 'PIA12345',
          title: 'Mars rover panorama',
          description: 'A rover traverses the Martian surface.',
          photographer: 'NASA/JPL',
          date_created: '2026-12-20T12:00:00Z'
        }],
        links: [{ rel: 'preview', href: 'https://images-assets.nasa.gov/image/PIA12345/PIA12345~thumb.jpg' }]
      }] } } });
    });

    await page.route('https://commons.wikimedia.org/w/api.php**', async route => {
      const url = new URL(route.request().url());
      const query = url.searchParams.get('gsrsearch');
      requests.push({ provider: 'commons', query, origin: url.searchParams.get('origin'), namespace: url.searchParams.get('gsrnamespace') });
      const title = query === 'fuel cell' ? 'File:Fuel cell stack.svg' : 'File:Cell membrane.svg';
      const id = query === 'fuel cell' ? 72 : 42;
      await route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { query: { pages: {
        [id]: {
          pageid: id,
          title,
          imageinfo: [{
            thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/example.jpg',
            descriptionurl: 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(title.replace(/ /g, '_')),
            timestamp: '2026-12-19T10:00:00Z',
            user: 'CommonsUploader',
            extmetadata: {
              Artist: { value: '<a href="https://example.org">Jane Example</a>' },
              LicenseShortName: { value: 'CC BY 4.0' },
              LicenseUrl: { value: 'https://creativecommons.org/licenses/by/4.0/' },
              ImageDescription: { value: 'A scientific learning illustration.' }
            }
          }]
        }
      } } } });
    });

    await page.setContent('<main id="root" class="skp-section"><header class="skp-section-heading"><p>Scientific resources</p></header><div class="skp-source-grid"></div></main>');
    await page.addStyleTag({ path: 'assets/css/science-source-atlas-v1.css' });
    await page.addScriptTag({ path: 'assets/js/science-source-atlas-v1.js' });

    const mounted = await page.evaluate(() => window.PennyScienceSourceAtlas.mount(document.querySelector('#root')));
    assert.equal(mounted, true, 'media atlas should mount once into the science resource section');

    await page.locator('[data-psa-filter="media"]').click();
    assert.equal(await page.locator('.psa-media-panel').isVisible(), true, 'media panel should appear for media category');
    await page.locator('#psa-media-query').fill('mars rover');
    await page.locator('.psa-media-form button[type="submit"]').click();
    await page.locator('.psa-media-card').nth(1).waitFor({ state: 'visible', timeout: 10000 });

    assert.equal(await page.locator('.psa-media-card').count(), 2, 'NASA and Commons results should both render');
    assert.equal(await page.getByText('NASA/JPL', { exact: true }).count(), 1, 'NASA photographer attribution should be visible');
    assert.equal(await page.getByText('Jane Example', { exact: true }).count(), 1, 'Commons HTML attribution should be rendered as text');
    assert.equal(await page.getByText('CC BY 4.0', { exact: true }).count(), 1, 'per-file license should be visible');
    assert.equal(await page.locator('.psa-media-card img[onerror]').count(), 0, 'provider metadata must not inject executable HTML');
    const imageHosts = await page.locator('.psa-media-card img').evaluateAll(images => images.map(image => new URL(image.src).hostname));
    assert.deepEqual(imageHosts.sort(), ['images-assets.nasa.gov', 'upload.wikimedia.org'].sort(), 'only allowlisted HTTPS preview hosts should render');
    assert.equal(await page.locator('.psa-media-copy a[href^="https://creativecommons.org/"]').count(), 1, 'license terms should link to the item license');

    await page.locator('#psa-media-query').fill('fuel cell');
    await page.locator('.psa-media-form button[type="submit"]').click();
    await page.locator('.psa-media-card').waitFor({ state: 'visible', timeout: 10000 });
    assert.equal(await page.locator('.psa-media-card').count(), 1, 'one provider failure must not discard the other provider results');
    assert.match(await page.locator('.psa-media-status').innerText(), /部分来源暂不可用/, 'partial provider failure should be disclosed');

    await page.locator('#psa-media-query').fill('untrusted image');
    await page.locator('.psa-media-form select').selectOption('nasa');
    await page.locator('.psa-media-form button[type="submit"]').click();
    await page.getByText(/找到 0 张可显示的图片/).waitFor({ timeout: 10000 });
    assert.equal(await page.locator('.psa-media-card').count(), 0, 'untrusted image hosts must be rejected');

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileColumns = await page.locator('.psa-media-results').evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length);
    assert.equal(mobileColumns, 1, 'media results should collapse to one column on mobile');
    await page.setViewportSize({ width: 1280, height: 900 });
    const desktopColumns = await page.locator('.psa-media-results').evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length);
    assert.equal(desktopColumns, 3, 'media results should use a three-column desktop grid');
    assert.ok(requests.some(item => item.provider === 'nasa' && item.mediaType === 'image'), 'NASA requests should be restricted to images');
    assert.ok(requests.some(item => item.provider === 'commons' && item.origin === '*' && item.namespace === '6'), 'Commons requests should use public CORS and the file namespace');

    console.log('Science media browser smoke passed: NASA + Commons search, rights attribution, partial failure, URL safety, responsive layout.');
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
