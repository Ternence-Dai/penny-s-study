import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync('assets/js/science-exoplanet-investigation-v1.js','utf8');
function api(){const sandbox={window:{},URL,Math,Number,String,Array,Object,Date};vm.runInNewContext(source,sandbox,{filename:'science-exoplanet-investigation-v1.js'});return sandbox.window.PennyScienceExoplanetInvestigation;}
test('NASA exoplanet records are normalized only when radius and orbital period are finite and positive',()=>{
 const rows=api().normalizeRows([
  {pl_name:'Kepler-1 b',hostname:'Kepler-1',discoverymethod:'Transit',disc_year:2010,pl_rade:1.2,pl_bmasse:2,pl_orbper:4.2,sy_dist:100},
  {pl_name:'bad radius',pl_rade:-1,pl_orbper:2},
  {pl_name:'missing period',pl_rade:1}
 ]);
 assert.equal(rows.length,1);assert.equal(rows[0].radius,1.2);assert.equal(rows[0].period,4.2);
});
test('method filter returns an isolated subset and median handles odd/even inputs',()=>{
 const a=api(),rows=a.normalizeRows([
  {pl_name:'A',pl_rade:1,pl_orbper:2,discoverymethod:'Transit'},
  {pl_name:'B',pl_rade:2,pl_orbper:4,discoverymethod:'Imaging'},
  {pl_name:'C',pl_rade:3,pl_orbper:8,discoverymethod:'Transit'}
 ]);
 assert.equal(a.filterRows(rows,'Transit').length,2);assert.equal(a.filterRows(rows,'all').length,3);
 assert.match(a.toCsv(rows),/^"planet","host","discovery_method"/);
 assert.match(a.toCsv([{name:'A "quoted"',host:'Host',method:'Transit',year:null,radius:1,mass:null,period:2,distance:null}]),/"A ""quoted"""/);
 assert.match(a.toCsv(rows),/\r\n/);
 assert.equal(a.median([1,3,2]),2);assert.equal(a.median([1,3,2,4]),2.5);assert.equal(a.median([]),null);
});
test('chart labels log-scaled axes and includes only supplied observations',()=>{
 const a=api(),rows=a.normalizeRows([{pl_name:'Kepler-22 b',pl_rade:2.4,pl_orbper:289.9},{pl_name:'TRAPPIST-1 e',pl_rade:.9,pl_orbper:6.1}]);
 const svg=a.chartMarkup(rows,[]);
 assert.match(svg,/对数尺度/);assert.match(svg,/Kepler-22 b/);assert.match(svg,/TRAPPIST-1 e/);
 assert.doesNotMatch(svg,/synthetic|sample data/i);
 assert.match(source,/同一行星的不同字段可能来自不同文献/);
});
test('lesson integration mounts the explorer and offline shell includes its assets',()=>{
 const html=fs.readFileSync('index.html','utf8'),platform=fs.readFileSync('assets/js/science-knowledge-platform-v1.js','utf8'),worker=fs.readFileSync('service-worker.js','utf8');
 assert.ok(html.includes('science-exoplanet-investigation-v1.js'));assert.ok(html.includes('science-exoplanet-investigation-v1.css'));
 assert.ok(source.includes('data-pex-export'));assert.ok(source.includes('toCsv(filtered)'));
 assert.ok(platform.includes('PennyScienceExoplanetInvestigation.mount(modal)'));
 assert.ok(worker.includes('./assets/js/science-exoplanet-investigation-v1.js?v=20261218-exoplanet-investigation-v2'));
 assert.ok(worker.includes('./assets/css/science-exoplanet-investigation-v1.css?v=20261218-exoplanet-investigation-v2'));
 assert.match(worker,/const CACHE_NAME = 'penny-study-shell-v\d+'/);
});
