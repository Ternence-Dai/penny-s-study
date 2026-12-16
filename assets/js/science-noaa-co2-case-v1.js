/* NOAA global annual CO2 learning case v1
 * NOAA GML globally averaged marine-surface annual mean CO2.
 * Values are loaded from a fixed official CSV; no baked-in data fallback.
 */
(function (root) {
  'use strict';
  const ENDPOINT = '/api/noaa-global-co2';
  const SOURCE_URL = 'https://www.gml.noaa.gov/ccgg/trends/gl_data.html';
  const CSV_URL = 'https://www.gml.noaa.gov/webdata/ccgg/trends/co2/co2_annmean_gl.csv';
  const CACHE_KEY = 'penny-noaa-global-co2-cache-v1';
  const CACHE_TTL_MS = 30 * 60 * 1000;
  let cachedDataset = null;

  function parseCsv(csv) {
    if (typeof csv !== 'string' || csv.length < 80 || csv.length > 128 * 1024) {
      throw new RangeError('NOAA CO₂ CSV 为空或超过 128 KB。');
    }
    const lines = csv.replace(/^\uFEFF/, '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const headerIndex = lines.findIndex(line => /^year\s*,\s*mean\s*,\s*unc$/i.test(line));
    if (headerIndex < 0) throw new TypeError('NOAA CO₂ CSV 缺少 year,mean,unc 字段表头。');
    const rows = [];
    let previousYear = 1978;
    for (const line of lines.slice(headerIndex + 1)) {
      if (line.startsWith('#')) continue;
      const cells = line.split(',').map(value => value.trim());
      if (!/^\d{4}$/.test(cells[0] || '')) continue;
      if (cells.length !== 3 || !cells[1] || !cells[2]) throw new TypeError('NOAA CO₂ 数据行必须包含有效的 year、mean、unc 三列。');
      const year = Number(cells[0]);
      const meanPpm = Number(cells[1]);
      const uncertaintyPpm = Number(cells[2]);
      if (year <= previousYear || year > new Date().getUTCFullYear() + 1) {
        throw new TypeError('NOAA CO₂ 年份必须严格递增且不能重复。');
      }
      if (!Number.isFinite(meanPpm) || meanPpm < 200 || meanPpm > 600 ||
          !Number.isFinite(uncertaintyPpm) || uncertaintyPpm < 0 || uncertaintyPpm > 10) {
        throw new RangeError('NOAA CO₂ 均值或不确定度超出预期范围。');
      }
      rows.push({ year, meanPpm, uncertaintyPpm });
      previousYear = year;
    }
    if (rows.length < 10) throw new RangeError('NOAA CO₂ 有效年度记录不足 10 年。');
    return rows;
  }

  function format(value, digits) {
    return Number.isFinite(value) ? value.toFixed(digits === undefined ? 2 : digits) : '—';
  }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, character =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]
    );
  }
  function makePath(points) {
    const segments = [];
    let segment = [];
    let prevYear = null;
    for (const point of points) {
      if (prevYear !== null && point.year !== prevYear + 1) {
        if (segment.length) segments.push(segment);
        segment = [];
      }
      segment.push(point);
      prevYear = point.year;
    }
    if (segment.length) segments.push(segment);
    return segments.map(items => items.map((point, index) =>
      (index ? 'L' : 'M') + format(point.x, 2) + ' ' + format(point.y, 2)
    ).join(' ')).join(' ');
  }

  function renderChart(series, selectedIndex) {
    const W=680,H=280,L=62,R=22,T=28,B=45;
    const first=series[0].year,last=series[series.length-1].year;
    const min=Math.min(...series.map(row=>row.meanPpm-row.uncertaintyPpm));
    const max=Math.max(...series.map(row=>row.meanPpm+row.uncertaintyPpm));
    const pad=Math.max(1,(max-min)*0.1), lo=min-pad, hi=max+pad;
    const x=year=>L+(year-first)/Math.max(1,last-first)*(W-L-R);
    const y=value=>T+(hi-value)/(hi-lo)*(H-T-B);
    const points=series.map(row=>({year:row.year,x:x(row.year),y:y(row.meanPpm)}));
    const selected=series[selectedIndex];
    const yTicks=Array.from({length:5},(_,i)=>lo+(hi-lo)*i/4);
    const grid=yTicks.map(value=>'<line x1="'+L+'" y1="'+format(y(value),2)+'" x2="'+(W-R)+'" y2="'+format(y(value),2)+'" class="skp-noaa-co2-grid"/><text x="'+(L-9)+'" y="'+format(y(value)+4,2)+'" text-anchor="end">'+format(value,0)+'</text>').join('');
    const uncertainty=series.map(row=>{
      const cx=x(row.year), y1=y(row.meanPpm+row.uncertaintyPpm), y2=y(row.meanPpm-row.uncertaintyPpm);
      return '<line x1="'+format(cx,2)+'" y1="'+format(y1,2)+'" x2="'+format(cx,2)+'" y2="'+format(y2,2)+'" class="skp-noaa-co2-uncertainty"/><line x1="'+format(cx-2.5,2)+'" y1="'+format(y1,2)+'" x2="'+format(cx+2.5,2)+'" y2="'+format(y1,2)+'" class="skp-noaa-co2-uncertainty"/><line x1="'+format(cx-2.5,2)+'" y1="'+format(y2,2)+'" x2="'+format(cx+2.5,2)+'" y2="'+format(y2,2)+'" class="skp-noaa-co2-uncertainty"/>';
    }).join('');
    const selectedX=x(selected.year), selectedY=y(selected.meanPpm);
    const dots=series.map(row=>'<circle cx="'+format(x(row.year),2)+'" cy="'+format(y(row.meanPpm),2)+'" r="1.8" class="skp-noaa-co2-dot"><title>'+row.year+' 年：'+format(row.meanPpm,2)+' ppm，数据不确定度 '+format(row.uncertaintyPpm,2)+' ppm</title></circle>').join('');
    return '<svg class="skp-noaa-co2-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-labelledby="skp-noaa-co2-chart-title skp-noaa-co2-chart-desc">'+
      '<title id="skp-noaa-co2-chart-title">NOAA 全球年度平均大气二氧化碳浓度</title><desc id="skp-noaa-co2-chart-desc">年度全球海洋表层平均 CO₂ 干空气摩尔分数，单位 ppm。细竖线表示 NOAA 发布的不确定度列，年份范围 '+first+' 至 '+last+'。</desc>'+
      grid+'<path d="'+makePath(points)+'" class="skp-noaa-co2-line"/>'+uncertainty+dots+
      '<line x1="'+format(selectedX,2)+'" y1="'+T+'" x2="'+format(selectedX,2)+'" y2="'+(H-B)+'" class="skp-noaa-co2-selected-line"/>'+
      '<circle cx="'+format(selectedX,2)+'" cy="'+format(selectedY,2)+'" r="5.5" class="skp-noaa-co2-selected"><title>'+selected.year+' 年 '+format(selected.meanPpm,2)+' ppm</title></circle>'+
      '<line x1="'+L+'" y1="'+(H-B)+'" x2="'+(W-R)+'" y2="'+(H-B)+'" class="skp-noaa-co2-axis"/>'+
      '<text x="'+L+'" y="'+(H-16)+'">'+first+'</text><text x="'+(W-R)+'" y="'+(H-16)+'" text-anchor="end">'+last+'</text>'+
      '<text x="13" y="'+(T+4)+'">CO₂（ppm）</text><text x="'+(W/2)+'" y="'+(H-2)+'" text-anchor="middle">年份</text>'+
      '<g class="skp-noaa-co2-legend"><line x1="470" y1="15" x2="496" y2="15" class="skp-noaa-co2-line"/><text x="502" y="19">年度均值</text><line x1="573" y1="10" x2="573" y2="20" class="skp-noaa-co2-uncertainty"/><text x="581" y="19">unc</text></g></svg>'+
      '<div class="skp-noaa-co2-selection"><strong>'+selected.year+' 年</strong><span>全球年均浓度：'+format(selected.meanPpm,2)+' ppm</span><span>NOAA 不确定度：±'+format(selected.uncertaintyPpm,2)+' ppm</span></div>';
  }

  function renderResult(series,retrievedAt,selectedIndex) {
    const first=series[0],latest=series[series.length-1];
    const selected=series[selectedIndex];
    const delta=latest.meanPpm-first.meanPpm;
    return '<div class="skp-noaa-co2-metrics"><article><span>最新完整年度</span><strong>'+latest.year+'</strong><small>'+format(latest.meanPpm,2)+' ppm</small></article>'+
      '<article><span>相对首年浓度差</span><strong>+'+format(delta,2)+'</strong><small>ppm（浓度差，不是排放量）</small></article>'+
      '<article><span>最新年度不确定度</span><strong>±'+format(latest.uncertaintyPpm,2)+'</strong><small>ppm</small></article>'+
      '<article><span>年度记录数</span><strong>'+series.length+'</strong><small>'+first.year+'—'+latest.year+'</small></article></div>'+
      '<div class="skp-noaa-co2-chart-wrap">'+renderChart(series,selectedIndex)+'</div>'+
      '<div class="skp-noaa-co2-slider"><label for="skp-noaa-co2-year">选择年份</label><input id="skp-noaa-co2-year" type="range" min="0" max="'+(series.length-1)+'" step="1" value="'+selectedIndex+'" data-noaa-co2-index><strong data-noaa-co2-year>'+selected.year+'</strong></div>'+
      '<p class="skp-noaa-co2-readout" data-noaa-co2-readout aria-live="polite">'+selected.year+' 年全球年均 CO₂：<strong>'+format(selected.meanPpm,2)+' ppm</strong>；NOAA 不确定度：<strong>±'+format(selected.uncertaintyPpm,2)+' ppm</strong>。</p>'+
      '<p class="skp-noaa-co2-retrieved">读取时间：'+escapeHtml(retrievedAt)+'。数据是 NOAA 当前发布的年度记录；末年可能因校准和质量控制而修订。</p>';
  }

  function render() {
    return '<section class="skp-noaa-co2-case" data-noaa-co2-case aria-labelledby="skp-noaa-co2-title">'+
      '<header class="skp-noaa-co2-head"><div><span class="skp-eyebrow">REAL DATA CASE / NOAA GML</span><h5 id="skp-noaa-co2-title">全球大气 CO₂ 年均浓度</h5>'+
      '<p>读取 NOAA 全球海洋表层网络估算的年均 CO₂ 干空气摩尔分数，观察浓度随时间的变化，并理解不确定度字段。</p></div><span class="skp-noaa-co2-tag">官方数据 · ppm</span></header>'+
      '<div class="skp-noaa-co2-toolbar"><button type="button" data-noaa-co2-load>加载 NOAA 全球 CO₂ 数据</button><span data-noaa-co2-status role="status" aria-live="polite">尚未加载。无网络时不会用虚构浓度值替代。</span></div>'+
      '<div class="skp-noaa-co2-output" data-noaa-co2-output><div class="skp-noaa-co2-empty">加载后显示 NOAA 年均浓度、年度不确定度和年份选择器。</div></div>'+
      '<div class="skp-noaa-co2-method"><strong>如何正确理解这组数据</strong><p>mean 是全球海洋表层平均 CO₂ 干空气摩尔分数，单位 ppm（µmol/mol）；unc 是 NOAA 对年度均值发布的不确定度估计，单位同为 ppm。浓度是大气中 CO₂ 的存量指标，不等于某一年的 CO₂ 排放量，也不等于年度增长率。</p>'+
      '<p>与上方 NASA GISTEMP 温度异常图对照时，请注意两张图的纵轴、物理量与参考定义不同。年份变化同步本身不能单独证明因果关系；应结合辐射机理、碳循环与其他证据解释。</p></div>'+
      '<details class="skp-noaa-co2-exercise"><summary>数据解读练习</summary><ol><li>区分 ppm 浓度、ppm/yr 增长率和 °C 温度异常的物理含义与单位。</li><li>选择两个年份，计算年均浓度之差，并说明它不是当年排放量。</li><li>解释为什么年度末端数据可能随校准和质量控制而修订。</li><li>说明为什么不能把两张不同量纲的曲线直接共用一个纵轴，也不能仅凭同步变化推断因果。</li></ol></details>'+
      '<footer class="skp-noaa-co2-source">数据来源：<a href="'+SOURCE_URL+'" target="_blank" rel="noopener noreferrer">NOAA GML 全球 CO₂ 年均数据说明</a> · <a href="'+CSV_URL+'" target="_blank" rel="noopener noreferrer">官方 CSV</a> · Lan、Tans 与 Thoning，Version 2026-11，<a href="https://doi.org/10.15138/9N0H-ZH07" target="_blank" rel="noopener noreferrer">数据 DOI</a>。</footer>'+
      '</section>';
  }

  function persist(csv,dataset) {
    try {
      localStorage.setItem(CACHE_KEY,JSON.stringify({
        version:1,source:'NOAA GML global annual CO2',csv,
        retrievedAt:dataset.retrievedAt,retrievedAtMs:dataset.retrievedAtMs
      }));
    } catch (_) {}
  }
  function readCache() {
    try {
      const raw=localStorage.getItem(CACHE_KEY);
      if(!raw||raw.length>150*1024)return null;
      const item=JSON.parse(raw);
      if(!item||item.version!==1||item.source!=='NOAA GML global annual CO2'||
         typeof item.csv!=='string'||typeof item.retrievedAt!=='string'||item.retrievedAt.length>64||
         !Number.isFinite(item.retrievedAtMs))return null;
      return {series:parseCsv(item.csv),retrievedAt:item.retrievedAt,retrievedAtMs:item.retrievedAtMs};
    } catch (_) { return null; }
  }
  async function load(rootElement) {
    const status=rootElement.querySelector('[data-noaa-co2-status]');
    const output=rootElement.querySelector('[data-noaa-co2-output]');
    const button=rootElement.querySelector('[data-noaa-co2-load]');
    if(button)button.disabled=true;
    if(status)status.textContent='正在从 NOAA GML 读取并校验年均 CO₂ 数据…';
    try {
      let dataset;
      if(cachedDataset&&Date.now()-cachedDataset.retrievedAtMs<CACHE_TTL_MS){
        dataset=cachedDataset;
      }else{
        const response=await fetch(ENDPOINT,{method:'GET',headers:{Accept:'text/csv'},credentials:'omit',cache:'no-store'});
        if(!response.ok){
          let message='NOAA 数据暂时不可用（HTTP '+response.status+'）。';
          try{const body=await response.json();if(body&&typeof body.error==='string')message=body.error;}catch(_){}
          throw new Error(message);
        }
        const csv=await response.text();
        const series=parseCsv(csv);
        dataset={series,retrievedAt:new Date().toLocaleString(),retrievedAtMs:Date.now()};
        cachedDataset=dataset;
        persist(csv,dataset);
      }
      if(output)output.innerHTML=renderResult(dataset.series,dataset.retrievedAt,dataset.series.length-1);
      if(status)status.textContent='已验证 '+dataset.series.length+' 个年度，覆盖 '+dataset.series[0].year+'—'+dataset.series[dataset.series.length-1].year+'。';
    }catch(error){
      const offline=readCache();
      if(offline){
        cachedDataset=offline;
        if(output)output.innerHTML=renderResult(offline.series,offline.retrievedAt+'（本地缓存）',offline.series.length-1);
        if(status)status.textContent='网络不可用，已使用此前成功校验的本机缓存；数据读取时间：'+offline.retrievedAt+'。';
      }else{
        if(output)output.innerHTML='<div class="skp-noaa-co2-error" role="alert">'+escapeHtml(error&&error.message?error.message:'NOAA 数据读取失败。')+
          '<p>请检查网络或打开 NOAA 官方数据页。此案例不会使用虚构数据填充图表。</p></div>';
        if(status)status.textContent='未取得可验证的 NOAA 数据。';
      }
    }finally{if(button)button.disabled=false;}
  }

  function updateSelection(rootElement,series,index){
    const safe=Math.max(0,Math.min(series.length-1,Math.round(index)));
    const selected=series[safe];
    const output=rootElement.querySelector('[data-noaa-co2-output]');
    const chart=output&&output.querySelector('.skp-noaa-co2-chart-wrap');
    const year=rootElement.querySelector('[data-noaa-co2-year]');
    const readout=rootElement.querySelector('[data-noaa-co2-readout]');
    if(year)year.textContent=String(selected.year);
    if(readout)readout.innerHTML=selected.year+' 年全球年均 CO₂：<strong>'+format(selected.meanPpm,2)+' ppm</strong>；NOAA 不确定度：<strong>±'+format(selected.uncertaintyPpm,2)+' ppm</strong>。';
    if(chart)chart.innerHTML=renderChart(series,safe);
  }
  function mount(container){
    const rootElement=container&&container.querySelector?container.querySelector('[data-noaa-co2-case]'):null;
    if(!rootElement||rootElement.dataset.noaaCo2Mounted==='true')return false;
    rootElement.dataset.noaaCo2Mounted='true';
    rootElement.addEventListener('click',async event=>{
      const button=event.target.closest('[data-noaa-co2-load]');
      if(button)await load(rootElement);
    });
    rootElement.addEventListener('input',event=>{
      if(event.target.matches('[data-noaa-co2-index]')&&cachedDataset){
        updateSelection(rootElement,cachedDataset.series,Number(event.target.value));
      }
    });
    return true;
  }
  root.PennyScienceNoaaCo2Case=Object.freeze({version:'1.0.0',render,mount,parseCsv});
})(typeof window!=='undefined'?window:globalThis);
