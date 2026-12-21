import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../assets/js/science-source-atlas-v1.js',import.meta.url),'utf8');
const sandbox={window:{}};
vm.runInNewContext(source,sandbox,{filename:'science-source-atlas-v1.js'});
const api=sandbox.window.PennyScienceSourceAtlas;
test('source atlas provides a broad cross-disciplinary global catalog',()=>{
  assert.equal(api.version,'1.1.0');
  assert.ok(api.sources.length>=20);
  for(const id of ['openstax','phet','openalex','crossref','europepmc','nasa-exoplanet','nasa-earthdata','pubchem','gbif','noaa','usgs','worldbank','owid','uci','materials-project','github']){
    assert.ok(api.sources.some(item=>item.id===id),'missing '+id);
  }
});
test('every source has a stable identity, official URL, API entry and explicit license boundary',()=>{
  const ids=new Set();
  for(const item of api.sources){
    assert.ok(item.id&& !ids.has(item.id),'source IDs must be unique');ids.add(item.id);
    assert.match(item.url,/^https:\/\//);
    assert.match(item.api,/^https:\/\//);
    assert.ok(item.license.length>12);
    assert.ok(item.description.length>15);
  }
});
test('category and text filters are deterministic and do not mutate the catalog',()=>{
  const before=api.sources.length;
  assert.equal(api.filterSources({category:'data'}).length,10);
  assert.ok(api.filterSources({query:'化学'}).some(item=>item.id==='pubchem'));
  assert.ok(api.filterSources({category:'code'}).some(item=>item.id==='github'));
  assert.equal(api.filterSources({query:'not-a-real-database'}).length,0);
  assert.equal(api.sources.length,before);
});
test('rendered source cards escape untrusted text and use safe external link attributes',()=>{
  const cards=api.sources.map(item=>item.id).join(',');
  assert.ok(cards.includes('github'));
  const sourceText=source;
  assert.match(sourceText,/rel="noopener noreferrer"/);
  assert.match(sourceText,/escapeHtml\(item\.api\)/);
  assert.match(sourceText,/escapeHtml\(item\.license\)/);
});
test('source atlas is wired into the science home and precached for offline access',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const worker=fs.readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
  const platform=fs.readFileSync(new URL('../assets/js/science-knowledge-platform-v1.js',import.meta.url),'utf8');
  assert.match(html,/science-source-atlas-v1\.js/);
  assert.match(html,/science-source-atlas-v1\.css/);
  assert.match(worker,/science-source-atlas-v1\.js/);
  assert.match(worker,/science-source-atlas-v1\.css/);
  assert.match(platform,/PennyScienceSourceAtlas\.mount\(root\)/);
});

test('media category includes NASA and Wikimedia discovery sources with item-level rights guidance',()=>{
  assert.ok(api.categories.some(item=>item.id==='media'&&item.label==='图片与多媒体'));
  const media=api.filterSources({category:'media'});
  assert.deepEqual(Array.from(media,item=>item.id),['nasa-images','wikimedia-commons']);
  const nasa=media.find(item=>item.id==='nasa-images');
  assert.equal(nasa.url,'https://images.nasa.gov/');
  assert.equal(nasa.api,'https://images-api.nasa.gov/search');
  assert.match(nasa.license,/第三方/);
  const commons=media.find(item=>item.id==='wikimedia-commons');
  assert.equal(commons.url,'https://commons.wikimedia.org/');
  assert.equal(commons.api,'https://commons.wikimedia.org/w/api.php');
  assert.match(commons.license,/逐文件/);
});

test('media source discovery keeps metadata endpoints distinct from dataset APIs',()=>{
  assert.match(source,/item\.category==='media'\?'媒体检索 \/ 元数据入口':'数据 \/ API 入口'/);
  assert.ok(api.filterSources({category:'media',query:'NASA'}).some(item=>item.id==='nasa-images'));
  assert.ok(api.filterSources({category:'media',query:'Wikimedia'}).some(item=>item.id==='wikimedia-commons'));
});


test('media catalog script URL is versioned consistently in the page and offline shell',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const worker=fs.readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
  const versionedUrl=/science-source-atlas-v1\\.js\\?v=20261221-media-source-atlas-v1/;
  assert.match(html,versionedUrl);
  assert.match(worker,versionedUrl);
});
