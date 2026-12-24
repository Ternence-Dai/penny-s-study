import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../assets/js/science-source-atlas-v1.js',import.meta.url),'utf8');
const sandbox={window:{URL,URLSearchParams,AbortController,setTimeout,clearTimeout,fetch:async()=>({ok:false,status:503,json:async()=>({})})}};
vm.runInNewContext(source,sandbox,{filename:'science-source-atlas-v1.js'});
const api=sandbox.window.PennyScienceSourceAtlas;
test('source atlas provides a broad cross-disciplinary global catalog',()=>{
  assert.equal(api.version,'1.3.0');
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
test('media source cards identify their endpoint as a media search and metadata entry',()=>{
  assert.match(source,/item\.category==='media'\?'媒体检索 \/ 元数据入口':'数据 \/ API 入口'/);
  assert.match(source,/escapeHtml\(item\.api\)/);
  assert.ok(api.sources.filter(item=>item.category==='media').length>=2);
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


test('media directory includes NASA and Wikimedia source records with distinct rights guidance',()=>{
  assert.ok(api.categories.some(item=>item.id==='media'&&item.label==='图片与多媒体'));
  const media=api.filterSources({category:'media'});
  assert.deepEqual(Array.from(media,item=>item.id),['nasa-images','wikimedia-commons']);
  assert.match(media[0].api,/images-api\.nasa\.gov\/search/);
  assert.match(media[0].license,/第三方版权/);
  assert.match(media[1].api,/commons\.wikimedia\.org\/w\/api\.php/);
  assert.match(media[1].license,/逐文件/);
});

test('NASA live search maps previews and keeps the NASA detail page as the source of record',async()=>{
  const requests=[];
  sandbox.window.fetch=async url=>{
    requests.push(String(url));
    return {
      ok:true,status:200,
      json:async()=>({collection:{items:[{
        data:[{nasa_id:'PIA123',title:'Mars rover panorama',description:'A rover image.',photographer:'NASA/JPL'}],
        links:[{rel:'preview',href:'https://images-assets.nasa.gov/image/PIA123/PIA123~thumb.jpg'}]
      }]}})
    };
  };
  const result=await api.searchMedia('mars rover','nasa');
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].provider,'NASA');
  assert.equal(result.items[0].title,'Mars rover panorama');
  assert.equal(result.items[0].attribution,'NASA/JPL');
  assert.equal(result.items[0].sourceUrl,'https://images.nasa.gov/details/PIA123');
  assert.match(requests[0],/media_type=image/);
  assert.match(requests[0],/q=mars\+rover/);
});

test('Wikimedia search preserves per-file author, license, thumbnail and attribution URL',async()=>{
  sandbox.window.fetch=async()=>({
    ok:true,status:200,
    json:async()=>({query:{pages:{
      42:{
        pageid:42,title:'File:Cell membrane diagram.svg',
        imageinfo:[{
          thumburl:'https://upload.wikimedia.org/thumb.jpg',
          descriptionurl:'https://commons.wikimedia.org/wiki/File:Cell_membrane_diagram.svg',
          extmetadata:{
            Artist:{value:'<a href="https://example.org">Jane Example</a>'},
            LicenseShortName:{value:'CC BY-SA 4.0'},
            LicenseUrl:{value:'https://creativecommons.org/licenses/by-sa/4.0/'}
          }
        }]
      }
    }}})
  });
  const result=await api.searchMedia('cell membrane','wikimedia');
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].title,'Cell membrane diagram.svg');
  assert.equal(result.items[0].attribution,'Jane Example');
  assert.equal(result.items[0].license,'CC BY-SA 4.0');
  assert.equal(result.items[0].licenseUrl,'https://creativecommons.org/licenses/by-sa/4.0/');
  assert.equal(result.items[0].sourceUrl,'https://commons.wikimedia.org/wiki/File:Cell_membrane_diagram.svg');
});

test('combined media search keeps successful results when one public provider fails',async()=>{
  sandbox.window.fetch=async url=>{
    if(String(url).includes('images-api.nasa.gov')){
      return {ok:false,status:503,json:async()=>({})};
    }
    return {
      ok:true,
      status:200,
      json:async()=>({query:{pages:{
        42:{
          pageid:42,
          title:'File:Fuel cell stack.jpg',
          imageinfo:[{
            thumburl:'https://upload.wikimedia.org/wikipedia/commons/thumb/fuel-cell-stack.jpg',
            descriptionurl:'https://commons.wikimedia.org/wiki/File:Fuel_cell_stack.jpg',
            extmetadata:{
              Artist:{value:'Fuel Cell Research Team'},
              LicenseShortName:{value:'CC BY 4.0'},
              LicenseUrl:{value:'https://creativecommons.org/licenses/by/4.0/'}
            }
          }]
        }
      }}})
    };
  };
  const result=await api.searchMedia('fuel cell','all');
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].id,'commons:42');
  assert.equal(result.items[0].provider,'Wikimedia Commons');
  assert.equal(result.items[0].title,'Fuel cell stack.jpg');
  assert.equal(result.items[0].attribution,'Fuel Cell Research Team');
  assert.equal(result.items[0].license,'CC BY 4.0');
  assert.equal(result.items[0].imageUrl,'https://upload.wikimedia.org/wikipedia/commons/thumb/fuel-cell-stack.jpg');
  assert.equal(result.items[0].sourceUrl,'https://commons.wikimedia.org/wiki/File:Fuel_cell_stack.jpg');
  assert.equal(result.items[0].licenseUrl,'https://creativecommons.org/licenses/by/4.0/');
  assert.equal(result.errors.length,1);
  assert.match(result.errors[0],/NASA/);
});

test('live media search rejects empty queries and unsupported providers',async()=>{
  await assert.rejects(()=>api.searchMedia(' ','all'),/至少两个字符/);
  await assert.rejects(()=>api.searchMedia('mars','unknown'),/筛选值无效/);
});

test('live media catalog is versioned consistently in the page and offline shell',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const worker=fs.readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
  assert.match(html,/science-source-atlas-v1\.js\?v=20261224-media-source-label-v1/);
  assert.match(html,/science-source-atlas-v1\.css\?v=20261222-media-search-v1/);
  assert.match(worker,/science-source-atlas-v1\.js\?v=20261224-media-source-label-v1/);
  assert.match(worker,/science-source-atlas-v1\.css\?v=20261222-media-search-v1/);
  assert.match(worker,/penny-study-shell-v148/);
});


test('NASA image mapper rejects untrusted preview hosts and malformed identifiers',async()=>{
  sandbox.window.fetch=async()=>({
    ok:true,status:200,
    json:async()=>({collection:{items:[
      {
        data:[{nasa_id:'PIA-SAFE_123',title:'Trusted NASA image'}],
        links:[{rel:'preview',href:'https://images-assets.nasa.gov/image/PIA-SAFE_123/thumb.jpg'}]
      },
      {
        data:[{nasa_id:'PIA-EVIL',title:'Untrusted preview'}],
        links:[{rel:'preview',href:'https://attacker.example/tracker.png'}]
      },
      {
        data:[{nasa_id:'../redirect',title:'Malformed NASA identifier'}],
        links:[{rel:'preview',href:'https://images-assets.nasa.gov/image/redirect/thumb.jpg'}]
      }
    ]}})
  });
  const result=await api.searchMedia('planet','nasa');
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].id,'nasa:PIA-SAFE_123');
  assert.equal(new URL(result.items[0].imageUrl).hostname,'images-assets.nasa.gov');
});
test('Wikimedia image mapper accepts only upload previews and official file pages',async()=>{
  sandbox.window.fetch=async()=>({
    ok:true,status:200,
    json:async()=>({query:{pages:{
      42:{pageid:42,title:'File:Trusted diagram.svg',imageinfo:[{
        thumburl:'https://upload.wikimedia.org/wikipedia/commons/thumb/trusted.jpg',
        descriptionurl:'https://commons.wikimedia.org/wiki/File:Trusted_diagram.svg',
        extmetadata:{LicenseShortName:{value:'CC BY 4.0'}}
      }]},
      43:{pageid:43,title:'File:Remote tracker.jpg',imageinfo:[{
        thumburl:'https://attacker.example/tracker.jpg',
        descriptionurl:'https://commons.wikimedia.org/wiki/File:Remote_tracker.jpg',
        extmetadata:{LicenseShortName:{value:'CC BY 4.0'}}
      }]},
      44:{pageid:44,title:'File:Fake source.jpg',imageinfo:[{
        thumburl:'https://upload.wikimedia.org/wikipedia/commons/thumb/fake.jpg',
        descriptionurl:'https://attacker.example/forged-file-page',
        extmetadata:{LicenseShortName:{value:'CC BY 4.0'}}
      }]}
    }}})
  });
  const result=await api.searchMedia('diagram','wikimedia');
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].id,'commons:42');
  assert.equal(new URL(result.items[0].imageUrl).hostname,'upload.wikimedia.org');
  assert.equal(new URL(result.items[0].sourceUrl).hostname,'commons.wikimedia.org');
});
test('live media search rejects oversized terms instead of silently truncating them',async()=>{
  await assert.rejects(()=>api.searchMedia('x'.repeat(101),'nasa'),/不能超过 100/);
});
