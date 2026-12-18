/* Penny Science Exoplanet Investigation v1
 * Live NASA Exoplanet Archive data -> inspectable parameter-space exploration.
 * No synthetic rows, learner data uploads, or claims of causal inference.
 */
(function (root) {
  'use strict';
  const ENDPOINT = 'https://exoplanetarchive.ipac.caltech.edu/TAP/sync';
  const ADQL = 'select top 100 pl_name,hostname,discoverymethod,disc_year,pl_rade,pl_bmasse,pl_orbper,sy_dist from pscomppars where pl_rade is not null and pl_orbper is not null order by disc_year desc';
  const url = new URL(ENDPOINT);
  url.searchParams.set('query', ADQL);
  url.searchParams.set('format', 'json');
  const METHODS = Object.freeze(['Transit','Radial Velocity','Imaging','Microlensing','Eclipse Timing Variations','Transit Timing Variations','Orbital Brightness Modulation','Pulsar Timing','Astrometry','Disk Kinematics']);
  const escapeHtml = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function rowsFrom(payload) {
    if (Array.isArray(payload)) return payload;
    if (payload && Array.isArray(payload.data)) return payload.data;
    if (payload && Array.isArray(payload.results)) return payload.results;
    throw new Error('NASA TAP 返回的数据结构无法识别。');
  }
  function normalizeRows(rows) {
    return rows.filter(row => row && typeof row.pl_name === 'string' &&
      Number.isFinite(Number(row.pl_rade)) && Number(row.pl_rade) > 0 &&
      Number.isFinite(Number(row.pl_orbper)) && Number(row.pl_orbper) > 0)
      .map(row => ({
        name: row.pl_name, host: row.hostname || '未发布',
        method: row.discoverymethod || '未发布',
        year: Number.isFinite(Number(row.disc_year)) ? Number(row.disc_year) : null,
        radius: Number(row.pl_rade), mass: Number.isFinite(Number(row.pl_bmasse)) ? Number(row.pl_bmasse) : null,
        period: Number(row.pl_orbper), distance: Number.isFinite(Number(row.sy_dist)) ? Number(row.sy_dist) : null
      }));
  }
  function filterRows(rows, method) {
    return method === 'all' ? rows.slice() : rows.filter(row => row.method === method);
  }
  function toCsv(rows) {
    const columns = ['planet','host','discovery_method','discovery_year','radius_earth','mass_earth','orbital_period_days','distance_parsec'];
    const cell = value => '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"';
    return [columns, ...rows.map(row => [row.name,row.host,row.method,row.year,row.radius,row.mass,row.period,row.distance])]
      .map(row => row.map(cell).join(',')).join('\r\n');
  }
  function median(values) {
    const sorted = values.filter(Number.isFinite).slice().sort((a,b)=>a-b);
    if (!sorted.length) return null;
    const mid = Math.floor(sorted.length/2);
    return sorted.length%2 ? sorted[mid] : (sorted[mid-1]+sorted[mid])/2;
  }
  function chartMarkup(rows, selected) {
    const width=760,height=340,left=72,right=24,top=24,bottom=62;
    const plotW=width-left-right,plotH=height-top-bottom;
    const xMin=Math.min(...rows.map(r=>Math.log10(r.period)));
    const xMax=Math.max(...rows.map(r=>Math.log10(r.period)));
    const yMin=Math.min(...rows.map(r=>Math.log10(r.radius)));
    const yMax=Math.max(...rows.map(r=>Math.log10(r.radius)));
    const spanX=Math.max(.25,xMax-xMin),spanY=Math.max(.25,yMax-yMin);
    const x=v=>left+(Math.log10(v)-xMin)/spanX*plotW;
    const y=v=>top+plotH-(Math.log10(v)-yMin)/spanY*plotH;
    const ticks=(min,max,fn,axis)=>[0,1,2,3,4].map(i=>{
      const value=min+(max-min)*i/4, pos=axis==='x'?left+plotW*i/4:top+plotH-plotH*i/4;
      return axis==='x'?'<path class="pex-grid" d="M'+pos.toFixed(1)+' '+top+'V'+(top+plotH)+'"/><text class="pex-tick" x="'+pos.toFixed(1)+'" y="'+(top+plotH+19)+'" text-anchor="middle">'+fn(Math.pow(10,value))+'</text>':
        '<path class="pex-grid" d="M'+left+' '+pos.toFixed(1)+'H'+(left+plotW)+'"/><text class="pex-tick" x="'+(left-12)+'" y="'+(pos+4).toFixed(1)+'" text-anchor="end">'+fn(Math.pow(10,value))+'</text>';
    }).join('');
    const dots=rows.map((r,i)=>{
      const active=selected.includes(r.name);
      const radius=Math.max(4,Math.min(10,4+Math.log10(Math.max(1,r.mass||1))*1.3));
      return '<circle class="pex-point'+(active?' is-selected':'')+'" cx="'+x(r.period).toFixed(1)+'" cy="'+y(r.radius).toFixed(1)+'" r="'+radius.toFixed(1)+'" tabindex="0" role="button" data-pex-point="'+i+'" aria-label="'+escapeHtml(r.name)+', 半径 '+r.radius+' 地球半径, 轨道周期 '+r.period+' 天" />'
    }).join('');
    return '<svg class="pex-chart" viewBox="0 0 '+width+' '+height+'" role="img" aria-labelledby="pex-chart-title pex-chart-desc"><title id="pex-chart-title">NASA 系外行星半径与轨道周期分布</title><desc id="pex-chart-desc">横轴为轨道周期天数，纵轴为行星半径地球半径，两轴均为对数尺度。每个圆点代表一条 NASA 档案记录，可选择最多两颗行星进行比较。</desc><rect x="'+left+'" y="'+top+'" width="'+plotW+'" height="'+plotH+'" rx="12" class="pex-plot-bg"/>'+ticks(xMin,xMax,v=>Number(v.toPrecision(2)),'x')+ticks(yMin,yMax,v=>Number(v.toPrecision(2)),'y')+dots+'<text class="pex-axis-label" x="'+(left+plotW/2)+'" y="'+(height-10)+'" text-anchor="middle">轨道周期（天，对数尺度）</text><text class="pex-axis-label" transform="translate(18 '+(top+plotH/2)+') rotate(-90)" text-anchor="middle">行星半径（地球半径，对数尺度）</text></svg>';
  }
  function render(panel, rows, method) {
    const filtered=filterRows(rows,method);
    const selected=(panel.dataset.selected||'').split('|').filter(Boolean).filter(name=>filtered.some(r=>r.name===name)).slice(0,2);
    panel.dataset.selected=selected.join('|');
    const chart=panel.querySelector('[data-pex-chart]');
    const details=panel.querySelector('[data-pex-selected]');
    const count=panel.querySelector('[data-pex-count]');
    const medianRadius=median(filtered.map(r=>r.radius));
    const medianPeriod=median(filtered.map(r=>r.period));
    count.textContent=filtered.length+' / '+rows.length+' 条可用记录 · 半径中位数 '+(medianRadius==null?'—':medianRadius.toFixed(2)+' R⊕')+' · 周期中位数 '+(medianPeriod==null?'—':medianPeriod.toFixed(2)+' 天');
    chart.innerHTML=filtered.length?chartMarkup(filtered,selected):'<div class="pex-empty">当前发现方法没有可绘制的记录。</div>';
    const cards=selected.map(name=>filtered.find(r=>r.name===name)).filter(Boolean);
    details.innerHTML=cards.length?cards.map(r=>'<article class="pex-compare-card"><div><b>'+escapeHtml(r.name)+'</b><span>'+escapeHtml(r.host)+'</span></div><dl><div><dt>半径</dt><dd>'+r.radius.toFixed(3)+' R⊕</dd></div><div><dt>轨道周期</dt><dd>'+r.period.toFixed(3)+' 天</dd></div><div><dt>质量</dt><dd>'+(r.mass==null?'未发布':r.mass.toFixed(3)+' M⊕')+'</dd></div><div><dt>距离</dt><dd>'+(r.distance==null?'未发布':r.distance.toFixed(2)+' pc')+'</dd></div><div><dt>发现年份</dt><dd>'+(r.year==null?'未发布':r.year)+'</dd></div><div><dt>方法</dt><dd>'+escapeHtml(r.method)+'</dd></div></dl></article>').join(''):'<div class="pex-empty">选择图中的圆点，加入最多两颗行星进行参数对照。</div>';
    const filter=panel.querySelector('[data-pex-method]');
    if(filter.value!==method)filter.value=method;
  }
  function mount(modal) {
    if(!modal || modal.querySelector('[data-pex-investigation]'))return;
    const panel=document.createElement('section');
    panel.className='pex-investigation';
    panel.dataset.pexInvestigation='';
    panel.innerHTML='<header class="pex-head"><div><span class="pex-kicker">NASA EXOPLANET ARCHIVE / DATA EXPLORER</span><h4>系外行星参数空间探索</h4><p>把真实档案记录放进同一张参数图：寻找短周期与长周期行星、比较半径尺度，并检查不同探测方法的样本分布。</p></div><span class="pex-source-mark">LIVE DATA</span></header><div class="pex-controls"><button type="button" data-pex-load>读取 NASA 最新档案</button><button type="button" data-pex-export disabled>导出当前筛选 CSV</button><label>发现方法<select data-pex-method disabled><option value="all">全部方法</option></select></label><span data-pex-count>尚未读取数据</span></div><p class="pex-status" data-pex-status role="status" aria-live="polite">点击读取后直接查询 NASA Exoplanet Archive；未成功获取时不会展示模拟数据。</p><div class="pex-chart-wrap"><div class="pex-chart-title"><b>行星半径 × 轨道周期</b><span>圆点大小仅用于辅助区分已发布质量，不代表误差范围</span></div><div data-pex-chart><div class="pex-empty">等待真实 NASA 数据载入</div></div></div><div class="pex-compare"><div class="pex-compare-title"><b>双行星对照</b><span>最多选择两颗 · 点击已选圆点可取消</span></div><div data-pex-selected><div class="pex-empty">读取数据后选择图中圆点</div></div></div><footer class="pex-foot"><b>科学阅读提示</b><p>两轴均为对数尺度；样本来自 NASA Exoplanet Archive 的 PSCompPars 综合参数表。该表适合总体统计，但同一行星的不同字段可能来自不同文献，单个对象的参数不一定构成内部自洽的一组测量。探测方法、观测窗口和发布选择也会影响样本分布；图形相关性不能直接解释为物理因果。</p><a href="https://exoplanetarchive.ipac.caltech.edu/" target="_blank" rel="noopener noreferrer">NASA Exoplanet Archive 官方数据与引用说明 ↗</a></footer>';
    const anchor=modal.querySelector('.skp-visual-lesson')||modal.querySelector('.skp-modal-body')||modal.firstElementChild;
    if(anchor && anchor.insertAdjacentElement)anchor.insertAdjacentElement('afterend',panel);else modal.appendChild(panel);
    let records=[];
    const load=panel.querySelector('[data-pex-load]');
    const method=panel.querySelector('[data-pex-method]');
    const exportButton=panel.querySelector('[data-pex-export]');
    exportButton.addEventListener('click',()=>{
      const filtered=filterRows(records,method.value);
      if(!filtered.length)return;
      const blob=new root.Blob(['\uFEFF',toCsv(filtered)],{type:'text/csv;charset=utf-8'});
      const objectUrl=root.URL.createObjectURL(blob);
      const link=root.document.createElement('a');
      link.href=objectUrl;
      link.download='nasa-exoplanet-archive-'+new Date().toISOString().slice(0,10)+'.csv';
      link.click();
      root.URL.revokeObjectURL(objectUrl);
      panel.querySelector('[data-pex-status]').textContent='已导出 '+filtered.length+' 条当前筛选记录。数据来源：NASA Exoplanet Archive PSCompPars / TAP。';
    });
    load.addEventListener('click',async()=>{
      if(load.disabled)return;
      load.disabled=true;load.textContent='正在查询…';
      panel.querySelector('[data-pex-status]').textContent='正在读取最多 100 条最新综合参数记录…';
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),25000);
      try{
        const response=await fetch(url.href,{method:'GET',headers:{Accept:'application/json'},mode:'cors',credentials:'omit',cache:'no-store',signal:controller.signal});
        if(!response.ok)throw new Error('NASA TAP HTTP '+response.status);
        records=normalizeRows(rowsFrom(await response.json()));
        if(!records.length)throw new Error('查询成功，但没有满足绘图条件的记录。');
        const methods=Array.from(new Set(records.map(r=>r.method))).sort();
        method.innerHTML='<option value="all">全部方法</option>'+methods.map(m=>'<option value="'+escapeHtml(m)+'">'+escapeHtml(m)+'</option>').join('');
        method.disabled=false;exportButton.disabled=false;panel.dataset.selected='';
        render(panel,records,'all');
        panel.querySelector('[data-pex-status]').textContent='读取成功 · '+records.length+' 条可绘制记录 · '+new Date().toLocaleString()+' · 来源 NASA TAP';
      }catch(error){
        const reason=error&&error.name==='AbortError'?'请求超过 25 秒，已停止等待。':(error&&error.message||'网络或跨域访问失败。');
        panel.querySelector('[data-pex-status]').textContent='NASA 数据读取失败：'+reason+' 当前没有用演示数据替代真实观测。';
      }finally{clearTimeout(timeout);load.disabled=false;load.textContent='重新读取 NASA 档案';}
    });
    method.addEventListener('change',()=>render(panel,records,method.value));
    panel.addEventListener('click',event=>{
      const point=event.target.closest('[data-pex-point]');
      if(!point)return;
      const filtered=filterRows(records,method.value),row=filtered[Number(point.dataset.pexPoint)];
      if(!row)return;
      const chosen=(panel.dataset.selected||'').split('|').filter(Boolean);
      const next=chosen.includes(row.name)?chosen.filter(name=>name!==row.name):(chosen.length>=2?chosen.slice(1).concat(row.name):chosen.concat(row.name));
      panel.dataset.selected=next.join('|');render(panel,records,method.value);
    });
    panel.addEventListener('keydown',event=>{
      const point=event.target.closest('[data-pex-point]');
      if(point&&(event.key==='Enter'||event.key===' ')){event.preventDefault();point.click();}
    });
  }
  root.PennyScienceExoplanetInvestigation=Object.freeze({endpoint:ENDPOINT,query:ADQL,rowsFrom,normalizeRows,filterRows,toCsv,median,chartMarkup,mount});
})(window);
