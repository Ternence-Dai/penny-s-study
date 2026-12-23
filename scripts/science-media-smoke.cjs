'use strict';

const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function main() {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const requests = [];
    const cors = { 'access-control-allow-origin': '*' };

    await page.route('https://images-api.nasa.gov/search**', async route => {
      const url = new URL(route.request().url());
      const query = url.searchParams.get('q');
      requests.push({ provider: 'nasa', query, mediaType: url.searchParams.get('media_type') });

      if (query === 'fuel cell') {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          headers: cors,
          body: '{"error":"temporary outage"}'
        });
        return;
      }

      if (query === 'untrusted image') {
        await route.fulfill({
          headers: cors,
          json: { collection: { items: [{
            data: [{ nasa_id: 'PIA-EVIL', title: 'Untrusted preview' }],
            links: [{ rel: 'preview', href: 'https://attacker.example/tracker.png' }]
          }] } }
        });
        return;
      }

      await route.fulfill({
        headers: cors,
        json: { collection: { items: [{
          data: [{
            nasa_id: 'PIA12345',
            title: 'Mars rover panorama',
            description: 'A rover traverses the Martian surface.',
            photographer: 'NASA/JPL'
          }],
          links: [{ rel: 'preview', href: 'https://images-assets.nasa.gov/image/PIA12345/PIA12345~thumb.jpg' }]
        }] } }
      });
    });

    await page.route('https://commons.wikimedia.org/w/api.php**', async route => {
      const url = new URL(route.request().url());
      const query = url.searchParams.get('gsrsearch');
      requests.push({
        provider: 'commons',
        query,
        origin: url.searchParams.get('origin'),
        namespace: url.searchParams.get('gsrnamespace')
      });

      const id = query.includes('fuel cell') ? 72 : 42;
      const title = query.includes('fuel cell') ? 'File:Fuel cell stack.svg' : 'File:Cell membrane.svg';
      await route.fulfill({
        headers: cors,
        json: { query: { pages: {
          [id]: {
            pageid: id,
            title,
            imageinfo: [{
              thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/example.jpg',
              descriptionurl: 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(title.replace(/ /g, '_')),
              user: 'CommonsUploader',
              extmetadata: {
                Artist: { value: '<a href="https://example.org">Jane Example</a>' },
                LicenseShortName: { value: 'CC BY 4.0' },
                LicenseUrl: { value: 'https://creativecommons.org/licenses/by/4.0/' }
              }
            }]
          }
        } } }
      });
    });

    await page.setContent(
      '<main id="root" class="skp-section">' +
      '<header class="skp-section-heading"><p>Scientific resources</p></header>' +
      '<div class="skp-source-grid"></div></main>'
    );
    await page.addStyleTag({ path: 'assets/css/science-source-atlas-v1.css' });
    await page.addScriptTag({ path: 'assets/js/science-source-atlas-v1.js' });

    const mounted = await page.evaluate(() =>
      window.PennyScienceSourceAtlas.mount(document.querySelector('#root'))
    );
    assert.equal(mounted, true, 'the source atlas should mount once');

    await page.locator('[data-psa-filter="media"]').click();
    assert.equal(await page.locator('.psa-media-explorer').isVisible(), true);
    await page.locator('.psa-media-form input[name="query"]').fill('mars rover');
    await page.locator('.psa-media-form button[type="submit"]').click();
    await page.locator('.psa-media-card').nth(1).waitFor({ state: 'visible', timeout: 10000 });

    assert.equal(await page.locator('.psa-media-card').count(), 2, 'NASA and Commons results should render');
    assert.equal(await page.getByText('NASA/JPL', { exact: true }).count(), 1);
    assert.equal(await page.getByText('Jane Example', { exact: true }).count(), 1);
    assert.equal(await page.getByText('CC BY 4.0', { exact: true }).count(), 1);
    assert.equal(await page.locator('.psa-media-card img[onerror]').count(), 0, 'metadata must not inject executable HTML');
    const imageHosts = await page.locator('.psa-media-card img').evaluateAll(images =>
      images.map(image => new URL(image.src).hostname).sort()
    );
    assert.deepEqual(imageHosts, ['images-assets.nasa.gov', 'upload.wikimedia.org'].sort());
    assert.equal(await page.locator('.psa-media-card a[href^="https://creativecommons.org/"]').count(), 1);

    await page.locator('.psa-media-form input[name="query"]').fill('fuel cell');
    await page.locator('.psa-media-form button[type="submit"]').click();
    await page.locator('.psa-media-card').waitFor({ state: 'visible', timeout: 10000 });
    assert.equal(await page.locator('.psa-media-card').count(), 1, 'one provider failure must preserve the other provider');
    assert.match(await page.locator('.psa-media-status').innerText(), /部分来源暂不可用/);

    await page.locator('.psa-media-form input[name="query"]').fill('untrusted image');
    await page.locator('.psa-media-form select[name="provider"]').selectOption('nasa');
    await page.locator('.psa-media-form button[type="submit"]').click();
    await page.getByText(/0 条结果/).waitFor({ timeout: 10000 });
    assert.equal(await page.locator('.psa-media-card').count(), 0, 'untrusted preview hosts must be rejected');

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileColumns = await page.locator('.psa-media-results').evaluate(node =>
      getComputedStyle(node).gridTemplateColumns.split(' ').length
    );
    assert.equal(mobileColumns, 1, 'media gallery should collapse to one column on mobile');

    await page.setViewportSize({ width: 1280, height: 900 });
    const desktopColumns = await page.locator('.psa-media-results').evaluate(node =>
      getComputedStyle(node).gridTemplateColumns.split(' ').length
    );
    assert.equal(desktopColumns, 3, 'media gallery should use three columns on desktop');

    assert.ok(requests.some(item => item.provider === 'nasa' && item.mediaType === 'image'));
    assert.ok(requests.some(item => item.provider === 'commons' && item.origin === '*' && item.namespace === '6'));

    console.log('Science media browser smoke passed: trusted previews, source attribution, partial failure and responsive gallery.');
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
