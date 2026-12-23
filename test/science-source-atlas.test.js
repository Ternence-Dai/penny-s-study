import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../assets/js/science-source-atlas-v1.js',import.meta.url),'utf8');
const sandbox={window:{}};
vm.runInNewContext(source,sandbox,{filename:'science-source-atlas-v1.js'});
const api=sandbox.window.PennyScienceSourceAtlas;
test('source atlas provides a broad cross-disciplinary global catalog',()=>{
  assert.equal(api.version,'1.2.0');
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
  const versionedUrl=/science-source-atlas-v1\.js\?v=20261223-live-media-search-v1/;
  assert.match(html,versionedUrl);
  assert.match(worker,versionedUrl);
});


test('NASA image search returns HTTPS preview cards with source and rights guidance',async()=>{
  const calls=[];
  sandbox.window.URL=URL;
  sandbox.window.URLSearchParams=URLSearchParams;
  sandbox.window.fetch=async url=>{
    calls.push(new URL(url));
    return {ok:true,status:200,json:async()=>({collection:{items:[{
      data:[{nasa_id:'PIA123',title:'Mars rover panorama',description:'Rover on Mars.',photographer:'NASA/JPL'}],
      links:[{rel:'preview',href:'https://images-assets.nasa.gov/image/PIA123/PIA123~thumb.jpg'}]
    }]}})};
  };
  const result=await api.searchMedia('mars rover','nasa');
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].provider,'NASA');
  assert.equal(result.items[0].title,'Mars rover panorama');
  assert.equal(result.items[0].attribution,'NASA/JPL');
  assert.equal(result.items[0].sourceUrl,'https://images.nasa.gov/details/PIA123');
  assert.match(result.items[0].license,/核对/);
  assert.equal(calls[0].origin,'https://images-api.nasa.gov');
  assert.equal(calls[0].searchParams.get('media_type'),'image');
  assert.equal(calls[0].searchParams.get('q'),'mars rover');
});
test('Wikimedia discovery retains the file page, author and per-file license metadata',async()=>{
  sandbox.window.fetch=async url=>{
    const parsed=new URL(url);
    assert.equal(parsed.origin,'https://commons.wikimedia.org');
    assert.equal(parsed.searchParams.get('origin'),' *'.trim());
    assert.equal(parsed.searchParams.get('gsrnamespace'),'6');
    assert.match(parsed.searchParams.get('iiprop'),/extmetadata/);
    return {ok:true,status:200,json:async()=>({query:{pages:{
      42:{pageid:42,title:'File:Cell membrane.svg',imageinfo:[{
        thumburl:'https://upload.wikimedia.org/thumb.jpg',
        descriptionurl:'https://commons.wikimedia.org/wiki/File:Cell_membrane.svg',
        timestamp:'2026-12-20T10:00:00Z',
        extmetadata:{
          Artist:{value:'<a href="https://example.org">Jane Example</a>'},
          LicenseShortName:{value:'CC BY-SA 4.0'},
          LicenseUrl:{value:'https://creativecommons.org/licenses/by-sa/4.0/'},
          ImageDescription:{value:'A cell membrane diagram.'}
        }
      }]}
    }}})};
  };
  const result=await api.searchMedia('cell membrane','wikimedia');
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].title,'Cell membrane.svg');
  assert.equal(result.items[0].attribution,'Jane Example');
  assert.equal(result.items[0].license,'CC BY-SA 4.0');
  assert.equal(result.items[0].licenseUrl,'https://creativecommons.org/licenses/by-sa/4.0/');
  assert.equal(result.items[0].sourceUrl,'https://commons.wikimedia.org/wiki/File:Cell_membrane.svg');
  assert.equal(result.items[0].description,'A cell membrane diagram.');
});
test('combined image search preserves one provider when the other is unavailable',async()=>{
  sandbox.window.fetch=async url=>{
    if(new URL(url).hostname==='images-api.nasa.gov')return {ok:false,status:503};
    return {ok:true,status:200,json:async()=>({query:{pages:{
      7:{pageid:7,title:'File:Fuel cell.jpg',imageinfo:[{
        thumburl:'https://upload.wikimedia.org/fuel-cell.jpg',
        descriptionurl:'https://commons.wikimedia.org/wiki/File:Fuel_cell.jpg',
        extmetadata:{Artist:{value:'Research Group'},LicenseShortName:{value:'CC BY 4.0'},LicenseUrl:{value:'https://creativecommons.org/licenses/by/4.0/'}}
      }]}
    }}})};
  };
  const result=await api.searchMedia('fuel cell','all');
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].provider,'Wikimedia Commons');
  assert.equal(result.errors.length,1);
  assert.match(result.errors[0],/NASA/);
});
test('media search validates query length and provider selection',async()=>{
  await assert.rejects(()=>api.searchMedia(' ','all'),/至少两个字符/);
  await assert.rejects(()=>api.searchMedia('x','all'),/至少两个字符/);
  await assert.rejects(()=>api.searchMedia('x'.repeat(101),'all'),/不能超过 100/);
  await assert.rejects(()=>api.searchMedia('mars','google-images'),/来源筛选值无效/);
});
test('media previews reject untrusted image hosts and use safe metadata rendering helpers',()=>{
  assert.match(source,/MEDIA_IMAGE_HOSTS=new Set\(\['images-assets\.nasa\.gov','upload\.wikimedia\.org'\]\)/);
  assert.match(source,/escapeHtml\(item\.title\)/);
  assert.match(source,/referrerpolicy="no-referrer"/);
  assert.match(source,/rel="noopener noreferrer"/);
  assert.match(source,/function plainMetadata/);
});

test('Wikimedia results reject file-page links outside the official Commons host',async()=>{
  sandbox.window.fetch=async()=>({ok:true,status:200,json:async()=>({query:{pages:{
    99:{pageid:99,title:'File:Redirect bait.png',imageinfo:[{
      thumburl:'https://upload.wikimedia.org/wikipedia/commons/thumb/safe.jpg',
      descriptionurl:'https://attacker.example/fake-file-page',
      extmetadata:{LicenseShortName:{value:'CC BY 4.0'}}
    }]}
  }}})});
  const result=await api.searchMedia('redirect bait','wikimedia');
  assert.equal(result.items.length,0);
});
