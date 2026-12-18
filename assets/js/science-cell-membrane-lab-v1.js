/* Penny Science · Cell membrane transport lab v1
 * Deterministic teaching models for solute diffusion and osmosis.
 * Values are simulations, not biological measurements or patient data.
 */
(function(root){
  'use strict';
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  const finite=(value,name)=>{const n=Number(value);if(!Number.isFinite(n))throw new TypeError(name+' must be finite');return n;};

  function diffusion({inside=500,outside=100,insideVolume=1,outsideVolume=1.5,permeability=1,time=20}={}){
    const ci=finite(inside,'inside concentration'),co=finite(outside,'outside concentration');
    const vi=finite(insideVolume,'inside volume'),vo=finite(outsideVolume,'outside volume');
    const p=finite(permeability,'permeability'),t=finite(time,'time');
    if(ci<0||co<0||vi<=0||vo<=0||p<0||t<0)throw new RangeError('concentrations, permeability and time must be non-negative; volumes must be positive');
    const volume=vi+vo,totalMoles=ci*vi+co*vo,equilibrium=totalMoles/volume;
    const rate=.06*p*((1/vi+1/vo)/2);
    const delta=(ci-co)*Math.exp(-rate*t);
    const insideNow=equilibrium+(vo/volume)*delta;
    const outsideNow=equilibrium-(vi/volume)*delta;
    const massNow=insideNow*vi+outsideNow*vo;
    return Object.freeze({
      insideNow,outsideNow,equilibrium,totalMoles,massNow,
      massError:massNow-totalMoles,rate,
      fluxDirection:Math.abs(delta)<1e-9?'balanced':(delta>0?'inside-to-outside':'outside-to-inside'),
      fractionEquilibrated:Math.abs(ci-co)<1e-12?1:1-Math.abs(delta/(ci-co))
    });
  }

  function osmosis({insideOsm=300,outsideOsm=150,permeability=1,time=15,temperatureC=25}={}){
    const ci=finite(insideOsm,'inside osmolarity'),co=finite(outsideOsm,'outside osmolarity');
    const p=finite(permeability,'water permeability'),t=finite(time,'time'),temp=finite(temperatureC,'temperature');
    if(ci<=0||co<=0||p<0||t<0||temp<=-273.15)throw new RangeError('osmolarity and temperature must be positive; permeability and time must be non-negative');
    const equilibriumVolumeRatio=ci/co;
    const rate=.08*p;
    const volumeRatio=1+(equilibriumVolumeRatio-1)*(1-Math.exp(-rate*t));
    const insideNow=ci/volumeRatio;
    const delta=insideNow-co;
    const pressureKPa=Math.abs(delta)*8.314462618*(273.15+temp)/1000;
    const tonicity=co<ci-1e-9?'hypotonic':(co>ci+1e-9?'hypertonic':'isotonic');
    const waterDirection=Math.abs(delta)<1e-8?'balanced':(delta>0?'into-cell':'out-of-cell');
    let warning='理想模型中细胞体积趋向平衡；真实细胞还会受到膜张力、离子调节和主动运输影响。';
    if(volumeRatio>=1.6)warning='体积膨胀较明显：真实细胞可能出现膜张力升高甚至裂解；本模型不模拟裂解过程。';
    else if(volumeRatio<=.65)warning='体积收缩较明显：真实细胞可能发生皱缩；本模型不模拟细胞骨架和膜褶皱。';
    return Object.freeze({
      volumeRatio,equilibriumVolumeRatio,insideNow,outsideNow:co,
      osmoticPressureDifferenceKPa:pressureKPa,tonicity,waterDirection,rate,warning
    });
  }

  function render(){
    return '<section class="penny-cell-lab" data-penny-cell-lab aria-labelledby="pcl-title">'+
      '<header class="pcl-header"><div><span class="pcl-eyebrow">BIOLOGY LAB / CELL TRANSPORT 01</span><h4 id="pcl-title">细胞膜运输实验台</h4><p>切换溶质扩散与渗透作用，调整浓度、膜通透性和时间，观察两侧变化、守恒关系与水流方向。</p></div><div class="pcl-header-mark"><span>MEMBRANE</span><b>SELECTIVE<br>TRANSPORT</b><i>● ● ●</i></div></header>'+
      '<div class="pcl-toolbar"><label>实验机制<select data-pcl-mode><option value="diffusion">被动扩散 · 溶质跨膜</option><option value="osmosis">渗透作用 · 水跨膜</option></select></label><div class="pcl-model-state"><span class="pcl-live-dot"></span><b data-pcl-state>模型运行中</b><small>LOCAL MODEL / SIMULATED</small></div></div>'+
      '<div class="pcl-stage"><div class="pcl-stage-heading"><div><span class="pcl-eyebrow">LIVE MEMBRANE VIEW</span><b data-pcl-diagram-title>溶质沿浓度梯度扩散</b></div><small>细胞内 ← 脂质双层 → 细胞外</small></div>'+
        '<svg class="pcl-membrane-svg" viewBox="0 0 760 300" role="img" aria-label="细胞膜两侧溶质和水分子迁移的教学示意图">'+
          '<defs><linearGradient id="pcl-inside-bg" x1="0" x2="1"><stop offset="0" stop-color="#e6f5fb"/><stop offset="1" stop-color="#f2f9fc"/></linearGradient><linearGradient id="pcl-outside-bg" x1="0" x2="1"><stop offset="0" stop-color="#f1f8f7"/><stop offset="1" stop-color="#e4f4ef"/></linearGradient><marker id="pcl-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="none" stroke="#188da1" stroke-width="1.4"/></marker><marker id="pcl-water-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="none" stroke="#4089cf" stroke-width="1.5"/></marker></defs>'+
          '<rect x="12" y="20" width="350" height="258" rx="18" fill="url(#pcl-inside-bg)" stroke="#c5dfe9"/><rect x="398" y="20" width="350" height="258" rx="18" fill="url(#pcl-outside-bg)" stroke="#cce4dc"/>'+
          '<text x="30" y="48" class="pcl-svg-label">细胞内 / CYTOSOL</text><text x="730" y="48" text-anchor="end" class="pcl-svg-label">细胞外 / EXTRACELLULAR</text>'+
          '<g class="pcl-bilayer"><path d="M370 22V278 M390 22V278" stroke="#72aeb8" stroke-width="2" stroke-dasharray="3 5"/><g fill="#65a8b4" stroke="#fff" stroke-width="1"><circle cx="370" cy="38" r="7"/><circle cx="390" cy="38" r="7"/><circle cx="370" cy="66" r="7"/><circle cx="390" cy="66" r="7"/><circle cx="370" cy="94" r="7"/><circle cx="390" cy="94" r="7"/><circle cx="370" cy="122" r="7"/><circle cx="390" cy="122" r="7"/><circle cx="370" cy="150" r="7"/><circle cx="390" cy="150" r="7"/><circle cx="370" cy="178" r="7"/><circle cx="390" cy="178" r="7"/><circle cx="370" cy="206" r="7"/><circle cx="390" cy="206" r="7"/><circle cx="370" cy="234" r="7"/><circle cx="390" cy="234" r="7"/><circle cx="370" cy="262" r="7"/><circle cx="390" cy="262" r="7"/></g><path d="M370 42 L390 42 M370 70 L390 70 M370 98 L390 98 M370 126 L390 126 M370 154 L390 154 M370 182 L390 182 M370 210 L390 210 M370 238 L390 238 M370 266 L390 266" stroke="#9cc8cc" stroke-width="5" stroke-linecap="round"/></g>'+
          '<path class="pcl-transport-arrow" data-pcl-solute-arrow d="M305 150 H452" marker-end="url(#pcl-arrow)"/><text class="pcl-arrow-label" data-pcl-arrow-label x="380" y="137" text-anchor="middle">净扩散方向</text>'+
          '<path class="pcl-water-flow" data-pcl-water-arrow d="" marker-end="url(#pcl-water-arrow)"/>'+
          '<g data-pcl-particles aria-hidden="true"></g><g data-pcl-water-particles aria-hidden="true"></g>'+
          '<g class="pcl-channel"><rect x="362" y="105" width="36" height="86" rx="15" fill="#c6e6ec" stroke="#4a98a8" stroke-width="2"/><rect x="373" y="115" width="14" height="66" rx="7" fill="#fff" stroke="#78bac6"/><text x="380" y="202" text-anchor="middle" class="pcl-channel-label">通道蛋白</text></g>'+
          '<text x="30" y="262" class="pcl-svg-foot" data-pcl-inside-readout>细胞内：500 μmol/L</text><text x="730" y="262" text-anchor="end" class="pcl-svg-foot" data-pcl-outside-readout>细胞外：100 μmol/L</text>'+
        '</svg><div class="pcl-legend"><span><i class="pcl-dot pcl-dot-solute"></i>溶质粒子</span><span><i class="pcl-legend-line"></i><span data-pcl-transport-legend>净溶质扩散方向</span></span><small>粒子点为按模型比例抽样的示意，不代表真实分子数量或随机碰撞轨迹。</small></div>'+
      '</div>'+
      '<div class="pcl-lower-grid"><div class="pcl-controls"><div class="pcl-panel-heading"><span>01 / PARAMETER CONTROL</span><b>实验条件</b></div>'+
        '<div data-pcl-diff-controls><div class="pcl-control-row"><label>细胞内初始浓度 <output data-pcl-di-label>500 μmol/L</output><input data-pcl-di type="range" min="50" max="900" step="10" value="500"/></label><label>细胞外初始浓度 <output data-pcl-do-label>100 μmol/L</output><input data-pcl-do type="range" min="50" max="900" step="10" value="100"/></label></div>'+
          '<div class="pcl-control-row"><label>细胞内体积 <output data-pcl-vi-label>1.0 L</output><input data-pcl-vi type="range" min="0.5" max="2" step="0.1" value="1"/></label><label>细胞外体积 <output data-pcl-vo-label>1.5 L</output><input data-pcl-vo type="range" min="0.5" max="3" step="0.1" value="1.5"/></label></div>'+
          '<div class="pcl-presets"><button type="button" data-pcl-diff-preset="inside">细胞内高浓度</button><button type="button" data-pcl-diff-preset="outside">细胞外高浓度</button><button type="button" data-pcl-diff-preset="equal">初始平衡</button></div></div>'+
        '<div data-pcl-osm-controls hidden><div class="pcl-control-row"><label>细胞内渗透浓度 <output data-pcl-oi-label>300 mOsm/L</output><input data-pcl-oi type="range" min="100" max="600" step="10" value="300"/></label><label>细胞外渗透浓度 <output data-pcl-oo-label>150 mOsm/L</output><input data-pcl-oo type="range" min="100" max="600" step="10" value="150"/></label></div><div class="pcl-presets"><button type="button" data-pcl-osm-preset="hypo">低渗环境</button><button type="button" data-pcl-osm-preset="iso">等渗环境</button><button type="button" data-pcl-osm-preset="hyper">高渗环境</button></div></div>'+
        '<label class="pcl-wide-control"><span data-pcl-perm-label>溶质膜通透性（相对值）</span><output data-pcl-p-label>1.0 ×</output><input data-pcl-p type="range" min="0" max="2" step="0.1" value="1"/></label>'+
        '<label class="pcl-wide-control">观察时间 <output data-pcl-time-label>20 min</output><input data-pcl-time type="range" min="0" max="40" step="1" value="20"/></label>'+
        '<div class="pcl-assumption">模型边界：理想稀溶液；扩散模式将两侧视为有限且充分混合的区室，渗透模式将外液视为浓度恒定的充分混合储库。忽略主动运输、离子调节、膜弹性和细胞器效应。</div>'+
      '</div>'+
      '<div class="pcl-results"><div class="pcl-panel-heading"><span>02 / LIVE RESPONSE</span><b data-pcl-results-title>扩散响应</b></div>'+
        '<div data-pcl-diff-results class="pcl-metrics"><article><span>细胞内当前浓度</span><b data-pcl-ci-now>—</b><small>μmol/L</small></article><article><span>细胞外当前浓度</span><b data-pcl-co-now>—</b><small>μmol/L</small></article><article><span>平衡浓度</span><b data-pcl-equilibrium>—</b><small>μmol/L</small></article><article><span>物质的量守恒误差</span><b data-pcl-mass-error>—</b><small>相对误差</small></article></div>'+
        '<div data-pcl-osm-results class="pcl-metrics" hidden><article><span>当前细胞体积比</span><b data-pcl-volume>—</b><small>相对初始体积</small></article><article><span>最终平衡体积比</span><b data-pcl-volume-eq>—</b><small>理想平衡预测</small></article><article><span>水流方向</span><b data-pcl-water-direction>—</b><small data-pcl-tonicity>—</small></article><article><span>渗透压差估算</span><b data-pcl-pressure>—</b><small>kPa / 25°C 理想范特霍夫关系</small></article></div>'+
        '<div class="pcl-chart-wrap"><div class="pcl-chart-title"><b data-pcl-chart-title>浓度趋近平衡</b><small>模型时间响应 / SIMULATED</small></div><svg viewBox="0 0 520 220" role="img" aria-label="细胞膜运输的模型时间曲线"><path d="M42 16 V184 H505" class="pcl-chart-axis"/><path d="M42 58 H505 M42 102 H505 M42 146 H505" class="pcl-chart-grid"/><path d="" data-pcl-curve-in class="pcl-curve-in"/><path d="" data-pcl-curve-out class="pcl-curve-out"/><path d="" data-pcl-curve-volume class="pcl-curve-volume" hidden/><text x="43" y="205">0</text><text x="505" y="205" text-anchor="end" data-pcl-chart-end>20 min</text></svg><div class="pcl-chart-legend" data-pcl-chart-legend><span><i class="pcl-legend-in"></i>细胞内</span><span><i class="pcl-legend-out"></i>细胞外</span></div></div>'+
        '<p class="pcl-result-note" data-pcl-note role="status" aria-live="polite">改变参数，观察系统向动态平衡靠近的过程。</p>'+
      '</div></div>'+
      '<footer class="pcl-footer"><b>科学解释 / MODEL CHECK</b><p data-pcl-explanation>扩散的净迁移方向由浓度梯度决定；在封闭区室中，溶质总量保持不变，最终两侧浓度相同。实际膜运输还取决于溶质大小、电荷、膜蛋白和电化学梯度。</p><small>本实验全部为可重复的教学模拟，不含真实细胞测量数据。示意图不按真实细胞尺寸绘制。</small></footer>'+
    '</section>';
  }

  function mount(root){
    const labs=root.matches?.('[data-penny-cell-lab]')?[root]:Array.from(root.querySelectorAll('[data-penny-cell-lab]'));
    labs.forEach(lab=>{
      if(lab.dataset.pclMounted==='true')return;
      const q=selector=>lab.querySelector(selector);
      const mode=q('[data-pcl-mode]'),di=q('[data-pcl-di]'),dout=q('[data-pcl-do]'),vi=q('[data-pcl-vi]'),vo=q('[data-pcl-vo]'),oi=q('[data-pcl-oi]'),oo=q('[data-pcl-oo]'),perm=q('[data-pcl-p]'),time=q('[data-pcl-time]');
      if(!mode||!di||!dout||!vi||!vo||!oi||!oo||!perm||!time)return;
      lab.dataset.pclMounted='true';
      const fmt=(value,digits=1)=>Number.isFinite(value)?value.toFixed(digits):'—';
      const setText=(selector,value)=>{const node=q(selector);if(node)node.textContent=value;};
      const setPath=(selector,value)=>{const node=q(selector);if(node)node.setAttribute('d',value);};
      const chartPath=(fn,max,min=0)=>{const points=[];for(let i=0;i<=64;i++){const t=Number(time.value)*i/64;const v=fn(t);const x=42+i*(463/64);const y=184-clamp((v-min)/(max-min||1),0,1)*150;points.push((i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1));}return points.join(' ');};
      const particleGroup=q('[data-pcl-particles]');
      const waterGroup=q('[data-pcl-water-particles]');
      const drawParticles=(insideAmount,outsideAmount,water=false)=>{
        if(!particleGroup||!waterGroup)return;
        const total=Math.max(1e-9,insideAmount+outsideAmount);
        const count=32,leftCount=clamp(Math.round(count*insideAmount/total),0,count);
        const dots=[];
        for(let i=0;i<count;i++){
          const left=i<leftCount,index=left?i:i-leftCount;
          const x=left?48+(index%5)*54:438+(index%5)*54;
          const y=left?78+Math.floor(index/5)*34:78+Math.floor(index/5)*34;
          const color='#18a2a2';
          dots.push('<circle class="pcl-particle '+(water?'is-water':'')+'" cx="'+x+'" cy="'+y+'" r="'+(water?4.2:6.1)+'" fill="'+color+'" style="--pcl-delay:'+(i%7)*.08+'s"/>');
        }
        particleGroup.innerHTML=dots.join('');
        waterGroup.innerHTML='';
      };
      const setMode=()=>{
        const isOsm=mode.value==='osmosis';
        const dc=q('[data-pcl-diff-controls]'),oc=q('[data-pcl-osm-controls]'),dr=q('[data-pcl-diff-results]'),orr=q('[data-pcl-osm-results]');
        if(dc)dc.hidden=isOsm;if(oc)oc.hidden=!isOsm;if(dr)dr.hidden=isOsm;if(orr)orr.hidden=!isOsm;
        const permLabel=q('[data-pcl-perm-label]');if(permLabel)permLabel.textContent=isOsm?'水通透性（相对值）':'溶质膜通透性（相对值）';
        setText('[data-pcl-transport-legend]',isOsm?'水跨膜净流方向':'净溶质扩散方向');
        setText('[data-pcl-diagram-title]',isOsm?'水分子沿渗透梯度迁移':'溶质沿浓度梯度扩散');
        setText('[data-pcl-results-title]',isOsm?'渗透响应':'扩散响应');
        setText('[data-pcl-chart-title]',isOsm?'细胞体积趋近平衡':'浓度趋近平衡');
        const legend=q('[data-pcl-chart-legend]');
        if(legend)legend.innerHTML=isOsm?'<span><i class="pcl-legend-volume"></i>细胞体积比</span>':'<span><i class="pcl-legend-in"></i>细胞内</span><span><i class="pcl-legend-out"></i>细胞外</span>';
        const waterArrow=q('[data-pcl-water-arrow]'),soluteArrow=q('[data-pcl-solute-arrow]');
        if(soluteArrow)soluteArrow.style.display=isOsm?'none':'';
        if(waterArrow)waterArrow.style.display=isOsm?'':'none';
        update();
      };
      const update=()=>{
        const p=Number(perm.value),t=Number(time.value);
        setText('[data-pcl-p-label]',p.toFixed(1)+' ×');setText('[data-pcl-time-label]',t.toFixed(0)+' min');
        const isOsm=mode.value==='osmosis';
        if(!isOsm){
          const ci=Number(di.value),co=Number(dout.value),vIn=Number(vi.value),vOut=Number(vo.value);
          const state=diffusion({inside:ci,outside:co,insideVolume:vIn,outsideVolume:vOut,permeability:p,time:t});
          const max=Math.max(ci,co,state.equilibrium,1)*1.08;
          setText('[data-pcl-di-label]',ci.toFixed(0)+' μmol/L');setText('[data-pcl-do-label]',co.toFixed(0)+' μmol/L');
          setText('[data-pcl-vi-label]',vIn.toFixed(1)+' L');setText('[data-pcl-vo-label]',vOut.toFixed(1)+' L');
          setText('[data-pcl-ci-now]',fmt(state.insideNow,1));setText('[data-pcl-co-now]',fmt(state.outsideNow,1));
          setText('[data-pcl-equilibrium]',fmt(state.equilibrium,1));
          setText('[data-pcl-mass-error]',fmt(Math.abs(state.massError)/(state.totalMoles||1)*100,5)+'%');
          setText('[data-pcl-inside-readout]','细胞内：'+fmt(state.insideNow,0)+' μmol/L');
          setText('[data-pcl-outside-readout]','细胞外：'+fmt(state.outsideNow,0)+' μmol/L');
          const direction=state.fluxDirection==='inside-to-outside'?'细胞内 → 细胞外':(state.fluxDirection==='outside-to-inside'?'细胞外 → 细胞内':'净迁移为零');
          setText('[data-pcl-arrow-label]',direction);
          const arrow=q('[data-pcl-solute-arrow]');
          if(arrow)arrow.setAttribute('d',state.fluxDirection==='outside-to-inside'?'M455 150 H308': 'M305 150 H452');
          drawParticles(state.insideNow*vIn,state.outsideNow*vOut,false);
          setPath('[data-pcl-curve-in]',chartPath(x=>diffusion({inside:ci,outside:co,insideVolume:vIn,outsideVolume:vOut,permeability:p,time:x}).insideNow,max));
          setPath('[data-pcl-curve-out]',chartPath(x=>diffusion({inside:ci,outside:co,insideVolume:vIn,outsideVolume:vOut,permeability:p,time:x}).outsideNow,max));
          const inPath=q('[data-pcl-curve-in]'),outPath=q('[data-pcl-curve-out]'),volPath=q('[data-pcl-curve-volume]');
          if(inPath)inPath.hidden=false;if(outPath)outPath.hidden=false;if(volPath)volPath.hidden=true;
          setText('[data-pcl-chart-end]',t.toFixed(0)+' min');
          const note=state.fluxDirection==='balanced'?'初始浓度已相同，模型没有净扩散。':('当前净扩散：'+direction+'；在无外部源汇的两区室模型中，总物质的量保持不变。');
          setText('[data-pcl-note]',note);
          setText('[data-pcl-explanation]','扩散的净迁移方向由浓度梯度决定；在封闭区室中，溶质总量保持不变，最终两侧浓度相同。改变膜通透性会改变接近平衡的速度，不改变平衡浓度。');
        }else{
          const ci=Number(oi.value),co=Number(oo.value);
          const state=osmosis({insideOsm:ci,outsideOsm:co,permeability:p,time:t});
          setText('[data-pcl-oi-label]',ci.toFixed(0)+' mOsm/L');setText('[data-pcl-oo-label]',co.toFixed(0)+' mOsm/L');
          setText('[data-pcl-volume]',fmt(state.volumeRatio,2)+' ×');setText('[data-pcl-volume-eq]',fmt(state.equilibriumVolumeRatio,2)+' ×');
          setText('[data-pcl-water-direction]',state.waterDirection==='into-cell'?'水进入细胞':(state.waterDirection==='out-of-cell'?'水离开细胞':'净水流为零'));
          setText('[data-pcl-arrow-label]',state.waterDirection==='into-cell'?'水进入细胞':(state.waterDirection==='out-of-cell'?'水离开细胞':'净水流为零'));
          setText('[data-pcl-tonicity]',state.tonicity==='hypotonic'?'外液低渗':(state.tonicity==='hypertonic'?'外液高渗':'等渗'));
          setText('[data-pcl-pressure]',fmt(state.osmoticPressureDifferenceKPa,1));
          setText('[data-pcl-inside-readout]','细胞内：'+fmt(state.insideNow,0)+' mOsm/L');
          setText('[data-pcl-outside-readout]','细胞外：'+fmt(state.outsideNow,0)+' mOsm/L');
          const arrow=q('[data-pcl-water-arrow]');
          if(arrow){const d=state.waterDirection==='into-cell'?'M455 178 H307':(state.waterDirection==='out-of-cell'?'M305 178 H452':'M330 178 H430');arrow.setAttribute('d',d);}
          drawParticles(ci,co*1.5,false);
          const max=Math.max(2.2,state.equilibriumVolumeRatio,1.2)+.1;
          setPath('[data-pcl-curve-volume]',chartPath(x=>osmosis({insideOsm:ci,outsideOsm:co,permeability:p,time:x}).volumeRatio,max,.35));
          const inPath=q('[data-pcl-curve-in]'),outPath=q('[data-pcl-curve-out]'),volPath=q('[data-pcl-curve-volume]');
          if(inPath)inPath.hidden=true;if(outPath)outPath.hidden=true;if(volPath)volPath.hidden=false;
          setText('[data-pcl-chart-end]',t.toFixed(0)+' min');
          setText('[data-pcl-note]',state.warning);
          setText('[data-pcl-explanation]','渗透作用中，水通过选择透过性膜从有效溶质浓度较低的一侧净迁移到较高的一侧。当前体积比由细胞内不透膜溶质总量守恒和恒定外液浓度的理想平衡模型估算。');
        }
      };
      [di,dout,vi,vo,oi,oo,perm,time].forEach(input=>input.addEventListener('input',update));
      mode.addEventListener('change',setMode);
      lab.querySelectorAll('[data-pcl-diff-preset]').forEach(button=>button.addEventListener('click',()=>{
        if(button.dataset.pclDiffPreset==='inside'){di.value='700';dout.value='120';}
        if(button.dataset.pclDiffPreset==='outside'){di.value='120';dout.value='700';}
        if(button.dataset.pclDiffPreset==='equal'){di.value='300';dout.value='300';}
        update();
      }));
      lab.querySelectorAll('[data-pcl-osm-preset]').forEach(button=>button.addEventListener('click',()=>{
        oi.value='300';
        oo.value=button.dataset.pclOsmPreset==='hypo'?'150':(button.dataset.pclOsmPreset==='hyper'?'450':'300');
        update();
      }));
      setMode();
    });
  }

  root.PennyCellMembraneLab=Object.freeze({version:'1.0.0',diffusion,osmosis,render,mount});
})(window);