import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../assets/js/science-noaa-co2-case-v1.js',import.meta.url),'utf8');
const sandbox={window:{}};
vm.runInNewContext(source,sandbox);
const co2=sandbox.window.PennyScienceNoaaCo2Case;
function fixture(count=12){
  const lines=['# NOAA GML global annual CO2','# CO2 expressed as a mole fraction in dry air, micromol/mol, abbreviated as ppm','year,mean,unc'];
  for(let index=0;index<count;index+=1)lines.push([1979+index,(336.85+index*1.8).toFixed(2),'0.08'].join(','));
  return lines.join('\n')+'\n';
}

test('NOAA parser reads commented global annual data and keeps uncertainty as ppm',()=>{
 const rows=co2.parseCsv(fixture(12));
 assert.equal(rows.length,12);
 assert.deepEqual(Array.from([rows[0].year,rows[0].meanPpm,rows[0].uncertaintyPpm]),[1979,336.85,0.08]);
 assert.deepEqual(Array.from([rows[11].year,rows[11].meanPpm]),[1990,356.65]);
});

test('NOAA parser rejects wrong schema, duplicate years, impossible values and truncated records',()=>{
 assert.throws(()=>co2.parseCsv('# NOAA\nwrong,header,fields\n'+'# padding to validate minimum size\n'.repeat(8)),/缺少/);
 assert.throws(()=>co2.parseCsv(['# NOAA','year,mean,unc','1979,336.85,0.08','1979,336.90,0.08',...Array.from({length:10},(_,i)=>(1980+i)+',338.00,0.08')].join('\n')),/递增/);
 assert.throws(()=>co2.parseCsv(['# NOAA','year,mean,unc','1979,999.00,0.08',...Array.from({length:10},(_,i)=>(1980+i)+',338.00,0.08')].join('\n')),/超出预期范围/);
 assert.throws(()=>co2.parseCsv(['# NOAA','year,mean,unc','1979,336.85'].concat(Array.from({length:10},(_,i)=>(1980+i)+',338.00,0.08')).join('\n')),/必须包含/);
 assert.throws(()=>co2.parseCsv(fixture(9)),/不足 10 年/);
});

test('NOAA case teaches ppm concentration, uncertainty and distinction from temperature anomaly',()=>{
 const html=co2.render();
 assert.match(html,/NOAA GML 全球 CO₂ 年均数据说明/);
 assert.match(html,/ppm/);
 assert.match(html,/不确定度/);
 assert.match(html,/浓度是大气中 CO₂ 的存量指标/);
 assert.match(html,/不能单独证明因果关系/);
 assert.ok(source.includes("const ENDPOINT = '/api/noaa-global-co2'"));
 assert.doesNotMatch(html,/336\.85|425\.65/);
});

test('validated NOAA data is stored locally and can be reused for offline study',async()=>{
 const storage={values:new Map(),getItem(key){return this.values.get(key)||null;},setItem(key,value){this.values.set(key,String(value));}};
 function create(fetchImpl){
  const handlers={},button={disabled:false},status={textContent:''},output={innerHTML:''};
  const root={dataset:{},addEventListener(name,handler){handlers[name]=handler;},querySelector(selector){
    if(selector==='[data-noaa-co2-status]')return status;
    if(selector==='[data-noaa-co2-output]')return output;
    if(selector==='[data-noaa-co2-load]')return button;
    return null;
  }};
  const env={window:{},localStorage:storage,fetch:fetchImpl};
  vm.runInNewContext(source,env);
  env.window.PennyScienceNoaaCo2Case.mount({querySelector:()=>root});
  return {handlers,button,status,output};
 }
 const first=create(async()=>({ok:true,text:async()=>fixture(12)}));
 await first.handlers.click({target:{closest:selector=>selector==='[data-noaa-co2-load]'?first.button:null}});
 const saved=JSON.parse(storage.getItem('penny-noaa-global-co2-cache-v1'));
 assert.equal(saved.source,'NOAA GML global annual CO2');
 assert.match(first.status.textContent,/1979—1990/);
 const second=create(async()=>{throw new Error('offline');});
 await second.handlers.click({target:{closest:selector=>selector==='[data-noaa-co2-load]'?second.button:null}});
 assert.match(second.status.textContent,/本机缓存/);
 assert.match(second.output.innerHTML,/本地缓存/);
});

test('NOAA interactive rendering exposes an accessible chart and year selector',()=>{
 const rows=co2.parseCsv(fixture(12));
 const html=co2.render();
 assert.match(html,/data-noaa-co2-load/);
 assert.match(html,/aria-live="polite"/);
 assert.match(source,/aria-labelledby="skp-noaa-co2-chart-title skp-noaa-co2-chart-desc"/);
 assert.equal(rows[0].year,1979);
});
