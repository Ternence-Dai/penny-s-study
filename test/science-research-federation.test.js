import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../assets/js/science-research-federation-v1.js',import.meta.url),'utf8');
const sandbox={window:{},URL,URLSearchParams,AbortController,setTimeout,clearTimeout};
vm.runInNewContext(source,sandbox,{filename:'science-research-federation-v1.js'});
const api=sandbox.window.PennyScienceResearchFederation;
const response=data=>({ok:true,status:200,json:async()=>data});

test('federation exposes three public scholarly metadata providers without API-key requirements',()=>{
  assert.equal(api.version,'1.0.0');
  assert.deepEqual(Array.from(api.providers,x=>x.id),['openalex','crossref','europepmc']);
  for(const id of ['openalex','crossref','europepmc'])assert.match(api.buildRequest(id,'fuel cell'),/^https:\/\//);
});
test('queries are bounded and URL-encoded for all providers',()=>{
  assert.equal(api.cleanQuery('  solid\n  oxide   fuel cells  '),'solid oxide fuel cells');
  assert.throws(()=>api.buildRequest('openalex','  '),/请输入/);
  const urls=['openalex','crossref','europepmc'].map(id=>api.buildRequest(id,'PEM fuel cell & catalyst'));
  assert.ok(urls.every(url=>url.includes('PEM+')||url.includes('PEM%20')));
  assert.ok(urls.every(url=>url.includes('%26')));\n  assert.match(api.buildRequest('europepmc','fuel cell'),/resultType=lite/);
});
test('normalizers preserve DOI, year, journal, authors, access evidence and safe HTTPS links',()=>{
  const a=api.normalizeOpenAlex({id:'https://openalex.org/W1',doi:'https://doi.org/10.1234/ABC',title:'Fuel cell study',publication_year:2025,type:'article',authorships:[{author:{display_name:'A Author'}}],open_access:{is_oa:true},primary_location:{landing_page_url:'https://publisher.example/paper'}});
  assert.equal(a.doi,'10.1234/abc');assert.equal(a.year,2025);assert.equal(a.authors[0],'A Author');assert.equal(a.openAccess,true);
  const b=api.normalizeCrossref({DOI:'10.5555/test',title:['Crossref title'],published:{'date-parts':[[2024,3,1]]},author:[{given:'B',family:'Writer'}], 'container-title':['Journal X'],URL:'https://doi.org/10.5555/test'});
  assert.equal(b.year,2024);assert.equal(b.journal,'Journal X');assert.equal(b.authors[0],'B Writer');
  const c=api.normalizeEuropePmc({doi:'10.9999/z',title:'PMC title',pubYear:'2023',authorString:'C Author, D Author',isOpenAccess:'Y',pmcid:'PMC123'});
  assert.equal(c.year,2023);assert.equal(c.openAccess,true);assert.match(c.url,/europepmc.org\/articles\/PMC123/);
});
test('deduplication merges cross-provider DOI matches and preserves source provenance',()=>{
  const merged=api.deduplicate([
    {source:'openalex',sourceName:'OpenAlex',doi:'10.1234/x',title:'One paper',year:2024,url:'https://doi.org/10.1234/x',authors:['A'],citedBy:10,openAccess:false},
    {source:'crossref',sourceName:'Crossref',doi:'10.1234/x',title:'One paper',year:2024,url:'https://doi.org/10.1234/x',authors:['A'],citedBy:14,openAccess:true},
    {source:'europepmc',sourceName:'Europe PMC',doi:'',title:'Another work',year:2020,url:'https://europepmc.org/article/MED/1',authors:[],citedBy:0,openAccess:false}
  ]);
  assert.equal(merged.length,2);
  assert.deepEqual(Array.from(merged[0].sources),['OpenAlex','Crossref']);
  assert.equal(merged[0].citedBy,14);assert.equal(merged[0].openAccess,true);
});
test('parallel search tolerates one provider outage and reports source-specific errors',async()=>{
  const calls=[];
  const fetcher=async url=>{
    calls.push(url);
    if(url.includes('api.crossref.org'))throw new Error('temporary failure');
    if(url.includes('api.openalex.org'))return response({results:[{id:'https://openalex.org/W1',doi:'https://doi.org/10.5555/shared',title:'Shared paper',publication_year:2024,authorships:[],open_access:{is_oa:false}}]});
    return response({resultList:{result:[{doi:'10.5555/shared',title:'Shared paper',pubYear:'2024',isOpenAccess:'N',pmid:'123'}]}});
  };
  const result=await api.search('fuel cell',['openalex','crossref','europepmc'],fetcher);
  assert.equal(calls.length,3);assert.equal(result.providers.length,3);
  assert.equal(result.failed,1);assert.equal(result.results.length,1);
  assert.deepEqual(Array.from(result.results[0].sources),['OpenAlex','Europe PMC']);
  assert.equal(result.providers.find(x=>x.id==='crossref').ok,false);
});
test('unknown providers are ignored and an empty provider selection falls back to all sources',async()=>{
  const fetcher=async url=>response(url.includes('openalex')?{results:[]} : url.includes('crossref')?{message:{items:[]}}:{resultList:{result:[]}});
  await assert.rejects(api.search('machine learning',['not-real'],fetcher),/至少选择一个有效的科研文献来源/);
  const all=await api.search('machine learning',[],fetcher);
  assert.equal(all.providers.length,3);assert.equal(all.total,0);
});
test('research federation module is loaded before the platform and covered by static validation',()=>{
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const platform=fs.readFileSync(new URL('../assets/js/science-knowledge-platform-v1.js',import.meta.url),'utf8');
  const worker=fs.readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');
  assert.ok(html.indexOf('science-research-federation-v1.js')<html.indexOf('science-knowledge-platform-v1.js'));
  assert.match(worker,/science-research-federation-v1\.js/);
  assert.match(platform,/federation\.search/);
});
