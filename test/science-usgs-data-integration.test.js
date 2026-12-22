import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root=new URL('../',import.meta.url);
const html=fs.readFileSync(new URL('index.html',root),'utf8');
const worker=fs.readFileSync(new URL('service-worker.js',root),'utf8');
const validator=fs.readFileSync(new URL('scripts/validate-pwa.cjs',root),'utf8');
const platform=fs.readFileSync(new URL('assets/js/science-knowledge-platform-v1.js',root),'utf8');
const workbench=fs.readFileSync(new URL('assets/js/science-data-workbench-v1.js',root),'utf8');
const usgs=fs.readFileSync(new URL('assets/js/science-usgs-water-data-v1.js',root),'utf8');
const timeSeries=fs.readFileSync(new URL('assets/js/science-time-series-analysis-v1.js',root),'utf8');

test('USGS source uses modern OGC v1 and is connected to the live open-data lab and importer',()=>{
  assert.match(usgs,/ogcapi\/v1\/collections/);
  assert.match(platform,/USGS_WATER\.buildRequest/);
  assert.match(platform,/value="usgs"/);
  assert.match(platform,/source==='usgs'/);
  assert.match(workbench,/'usgs'/);
  assert.match(workbench,/PROVENANCE_HOSTS/);
  assert.match(workbench,/linearRegression,/);
  assert.doesNotMatch(platform,/waterservices\.usgs\.gov/);
});

test('data workbench exposes descriptive linear regression with residual diagnostics',()=>{
  assert.match(workbench,/function linearRegression/);
  assert.match(workbench,/function renderRegression/);
  assert.match(workbench,/root\.PennyScienceDataWorkbench = Object\.freeze/);
  assert.match(workbench,/linearRegression,/);
  assert.match(workbench,/RMSE/);
  assert.match(workbench,/不代表因果/);
});

test('USGS and time-series research workbench assets load and remain available offline at shell v109',()=>{
  const assets=[
    './assets/css/science-research-workbench-v1.css?v=20261218-federated-research-ui-v2',
    './assets/js/science-usgs-water-data-v1.js?v=20261217-usgs-regression-v1',
    './assets/css/science-time-series-analysis-v1.css?v=20261217-time-series-lab-v1',
    './assets/js/science-time-series-analysis-v1.js?v=20261217-time-series-lab-v1',
    './assets/css/science-observatory-visual-system-v1.css?v=20261217-observatory-visual-v1',
    './assets/css/science-course-cockpit-v1.css?v=20261221-mobile-subject-actions-v1'
  ];
  for(const asset of assets){
    assert.ok(html.includes(asset),'index.html must load '+asset);
    assert.ok(worker.includes("'"+asset+"'"),'service worker must precache '+asset);
    assert.ok(validator.includes("'"+asset+"'"),'PWA validator must require '+asset);
  }
  assert.match(worker,/const CACHE_NAME = 'penny-study-shell-v\d+'/);
  assert.match(validator,/cacheVersion >= 111/);
  assert.match(timeSeries,/PennyScienceTimeSeriesAnalysis/);
  assert.match(workbench,/PennyScienceTimeSeriesAnalysis\.render/);
});
