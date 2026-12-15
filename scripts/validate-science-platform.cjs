'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
const worker = fs.readFileSync('service-worker.js','utf8');
const js = fs.readFileSync('assets/js/science-knowledge-platform-v1.js','utf8');
const css = fs.readFileSync('assets/css/science-knowledge-platform-v1.css','utf8');
assert.doesNotThrow(()=>new vm.Script(js,{filename:'science-knowledge-platform-v1.js'}),'science platform module must parse');
assert.ok(html.includes('Penny Science Lab · 全科学知识学习平台'),'document title must identify the new platform');
assert.ok(html.includes('./assets/css/science-knowledge-platform-v1.css?v=20261215-science-v1'),'page must load the platform stylesheet');
assert.ok(html.includes('./assets/js/science-knowledge-platform-v1.js?v=20261215-science-v1'),'page must load the platform module');
assert.ok(worker.includes("'./assets/css/science-knowledge-platform-v1.css?v=20261215-science-v1'"),'science stylesheet must be precached');
assert.ok(worker.includes("'./assets/js/science-knowledge-platform-v1.js?v=20261215-science-v1'"),'science module must be precached');
assert.match(worker,/const CACHE_NAME = 'penny-study-shell-v46'/,'new offline shell version must invalidate stale platform shell');
for(const id of ['math','physics','chemistry','biology','computer','earth','engineering','space']){
  assert.ok(js.includes("id:'"+id+"'"),'missing discipline '+id);
}
for(const source of ['OpenStax','Jupyter Book','PhET Interactive Simulations','OpenAlex','NASA Exoplanet Archive','PubChem','GBIF','Our World in Data']){
  assert.ok(js.includes(source),'missing open science source '+source);
}
assert.ok(js.includes('https://api.openalex.org/works?search='),'research discovery must query the public OpenAlex works API');
assert.ok(js.includes('target.replaceChildren()') && js.includes('title.textContent = item.title'),'untrusted research metadata must be inserted as text, not HTML');
assert.ok(js.includes("parsedUrl.protocol === 'https:'"),'external research result links must reject non-HTTPS protocols');
assert.ok(js.includes('localStorage.setItem(STORE_KEY'),'learning progress must persist locally');
assert.ok(js.includes('validIds.has(id)'),'local mastery records must reject unknown topic identifiers');
assert.ok(js.includes('class="skp-modal-close" type="button" data-skp-close'),'topic dialog must expose a working close control');
assert.ok(js.includes('data-skp-complete'),'learner can record topic completion');
assert.ok(css.includes('.skp-subject-grid') && css.includes('.skp-research-form') && css.includes('@media(max-width:520px)'),'platform must provide distinct subject, research and mobile layouts');
console.log('Penny Science Platform integration, evidence-source, local-progress and offline-shell checks passed.');
