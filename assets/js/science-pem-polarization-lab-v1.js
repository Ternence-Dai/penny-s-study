/* Penny Science · PEM fuel-cell polarization laboratory v1
 * Reversible-voltage + activation / ohmic / concentration-loss teaching model.
 * All parameter values are illustrative; this is not a stack performance prediction.
 */
(function(root){
  'use strict';
  const R=8.314462618,F=96485.33212;
  const DEFAULTS=Object.freeze({
    temperature:80,pH2:1.5,pO2:0.21,currentDensity:0.8,
    exchangeCurrent:0.001,asr:0.12,limitingCurrent:1.8,
    cells:100,area:150
  });
  const RANGES=Object.freeze({
    temperature:[40,90],pH2:[0.5,3],pO2:[0.1,1.5],
    currentDensity:[0.05,1.5],exchangeCurrent:[0.0002,0.005],
    asr:[0.05,0.25],limitingCurrent:[1.7,3],
    cells:[10,400],area:[50,500]
  });
  const ACT_COEFFICIENT=0.025;
  const CONC_COEFFICIENT=0.03;
  const finite=(v,name)=>{
    const n=Number(v);
    if(!Number.isFinite(n))throw new TypeError(name+' must be finite');
    return n;
  };
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
  const fmt=(n,d=3)=>Number.isFinite(n)?n.toFixed(d):'—';
  function normalize(input={}){
    const p={...DEFAULTS};
    for(const key of Object.keys(RANGES)){
      if(input[key]!==undefined){
        const n=finite(input[key],key);
        p[key]=clamp(n,RANGES[key][0],RANGES[key][1]);
      }
    }
    if(p.currentDensity>=p.limitingCurrent)throw new RangeError('current density must remain below limiting current density');
    return p;
  }
  function calculate(input={}){
    const p=normalize(input),tempK=p.temperature+273.15;
    // Approximate reversible potential for liquid-water product; gas pressures
    // are dimensionless ratios to 1 bar and water activity is taken as 1.
    const standardVoltage=1.229-0.00085*(tempK-298.15);
    const nernstTerm=(R*tempK/(2*F))*Math.log(p.pH2*Math.sqrt(p.pO2));
    const reversibleVoltage=standardVoltage+nernstTerm;
    const activationLoss=ACT_COEFFICIENT*Math.log(1+p.currentDensity/p.exchangeCurrent);
    const ohmicLoss=p.currentDensity*p.asr;
    const concentrationLoss=-CONC_COEFFICIENT*Math.log(1-p.currentDensity/p.limitingCurrent);
    const cellVoltage=reversibleVoltage-activationLoss-ohmicLoss-concentrationLoss;
    const powerDensity=cellVoltage*p.currentDensity;
    const voltageFraction=cellVoltage/1.48*100;
    const stackVoltage=cellVoltage*p.cells;
    const stackCurrent=p.currentDensity*p.area;
    const grossStackPowerW=stackVoltage*stackCurrent;
    const heatReleaseEstimate=(1.48-cellVoltage)*p.currentDensity;
    return Object.freeze({
      parameters:Object.freeze(p),temperatureK:tempK,standardVoltage,
      nernstTerm,reversibleVoltage,activationLoss,ohmicLoss,concentrationLoss,
      totalLoss:activationLoss+ohmicLoss+concentrationLoss,
      cellVoltage,powerDensity,voltageFraction,
      stackVoltage,stackCurrent,grossStackPowerW,grossStackPowerKW:grossStackPowerW/1000,
      heatReleaseEstimate
    });
  }
  function curve(input={}){
    const p=normalize(input),points=[];
    const maxCurrent=Math.min(1.5,p.limitingCurrent*0.94);
    for(let i=0;i<=90;i++){
      const currentDensity=maxCurrent*i/90;
      const c=calculate({...p,currentDensity:Math.max(0.000001,currentDensity)});
      points.push(Object.freeze({
        currentDensity,cellVoltage:c.cellVoltage,powerDensity:c.powerDensity
      }));
    }
    return Object.freeze(points);
  }
  function render(){
    return '<section class="penny-pem-lab" data-penny-pem-lab aria-labelledby="pemp-title">'+
      '<header class="pemp-header"><div><span class="pemp-eyebrow">ELECTROCHEMISTRY / PEM FUEL CELL</span><h4 id="pemp-title">PEM 燃料电池 · 极化与功率实验台</h4><p>改变温度、反应气体分压、交换电流密度与欧姆阻抗，观察单电池电压损失、极化曲线和电堆直流功率的联动。</p></div><div class="pemp-header-mark"><span>H₂ + ½O₂ → H₂O</span><b>POLARIZATION<br>ANALYSIS</b><small>MODEL / NOT MEASURED</small></div></header>'+
      '<div class="pemp-status-strip"><span><i></i>本地可重复模型</span><span>水产物假设 <b>液态水</b></span><span>气体标准态 <b>1 bar</b></span><span>参数性质 <b>示意输入</b></span></div>'+
      '<div class="pemp-layout"><section class="pemp-control-panel"><div class="pemp-panel-heading"><span>01 / OPERATING CONDITIONS</span><b>运行与材料参数</b></div>'+
        '<div class="pemp-group"><b>热力学与气体条件 <small>THERMODYNAMIC INPUTS</small></b>'+
          '<label>电池温度 <output data-pemp-value="temperature">80 °C</output><input type="range" min="40" max="90" step="1" value="80" data-pemp-field="temperature"/></label>'+
          '<label>氢气分压 <output data-pemp-value="pH2">1.50 bar</output><input type="range" min="0.5" max="3" step="0.05" value="1.5" data-pemp-field="pH2"/></label>'+
          '<label>氧气分压 <output data-pemp-value="pO2">0.21 bar</output><input type="range" min="0.1" max="1.5" step="0.01" value="0.21" data-pemp-field="pO2"/></label>'+
        '</div><div class="pemp-group"><b>电化学与传质参数 <small>ELECTROCHEMISTRY</small></b>'+
          '<label>电流密度 <output data-pemp-value="currentDensity">0.800 A/cm²</output><input type="range" min="0.05" max="1.5" step="0.01" value="0.8" data-pemp-field="currentDensity"/></label>'+
          '<label>交换电流密度 i₀ <output data-pemp-value="exchangeCurrent">0.0010 A/cm²</output><input type="range" min="0.0002" max="0.005" step="0.0001" value="0.001" data-pemp-field="exchangeCurrent"/></label>'+
          '<label>面积比电阻 ASR <output data-pemp-value="asr">0.120 Ω·cm²</output><input type="range" min="0.05" max="0.25" step="0.005" value="0.12" data-pemp-field="asr"/></label>'+
          '<label>极限电流密度 <output data-pemp-value="limitingCurrent">1.80 A/cm²</output><input type="range" min="1.7" max="3" step="0.05" value="1.8" data-pemp-field="limitingCurrent"/></label>'+
        '</div><div class="pemp-group"><b>电堆规模 <small>STACK SCALING</small></b>'+
          '<label>串联单电池数量 <output data-pemp-value="cells">100 cells</output><input type="range" min="10" max="400" step="10" value="100" data-pemp-field="cells"/></label>'+
          '<label>单片有效面积 <output data-pemp-value="area">150 cm²</output><input type="range" min="50" max="500" step="10" value="150" data-pemp-field="area"/></label>'+
        '</div><div class="pemp-model-boundary"><b>模型边界</b><p>采用简化能斯特关系与三类极化损失：Tafel 型活化项、线性欧姆项和对数传质项。忽略气体交叉渗透、液态水分布、膜含水动态、双电层、接触电阻分布、温度梯度、流道压降和辅助系统功耗。</p></div>'+
      '</section><section class="pemp-analysis-panel"><div class="pemp-panel-heading"><span>02 / CELL POLARIZATION</span><b>单电池性能曲线</b></div>'+
        '<div class="pemp-chart-card"><div class="pemp-chart-title"><div><b>电压—电流密度曲线</b><small>POLARIZATION CURVE</small></div><span>V / A·cm⁻²</span></div>'+
          '<svg viewBox="0 0 520 220" role="img" aria-label="燃料电池单电池电压随电流密度变化曲线" class="pemp-chart"><path d="M44 18 V177 H494" class="pemp-axis"/><path d="M44 57 H494 M44 97 H494 M44 137 H494" class="pemp-grid"/><path d="" data-pemp-voltage-curve class="pemp-voltage-curve"/><path d="" data-pemp-voltage-point class="pemp-operating-point"/><text x="44" y="199">0</text><text x="494" y="199" text-anchor="end">1.5 A/cm²</text><text x="51" y="13">1.3 V</text><text x="51" y="173">0.3 V</text><text x="492" y="13" text-anchor="end">CELL VOLTAGE</text></svg>'+
          '<div class="pemp-chart-legend"><span><i class="pemp-line-voltage"></i>模型极化曲线</span><span><i class="pemp-point"></i>当前工作点</span></div></div>'+
        '<div class="pemp-chart-card"><div class="pemp-chart-title"><div><b>功率密度—电流密度曲线</b><small>POWER DENSITY CURVE</small></div><span>W / cm²</span></div>'+
          '<svg viewBox="0 0 520 190" role="img" aria-label="燃料电池功率密度随电流密度变化曲线" class="pemp-chart"><path d="M44 18 V148 H494" class="pemp-axis"/><path d="M44 61 H494 M44 104 H494" class="pemp-grid"/><path d="" data-pemp-power-curve class="pemp-power-curve"/><path d="" data-pemp-power-point class="pemp-operating-point"/><text x="44" y="169">0</text><text x="494" y="169" text-anchor="end">1.5 A/cm²</text><text x="51" y="13">0.9 W/cm²</text><text x="492" y="13" text-anchor="end">POWER DENSITY</text></svg>'+
          '<div class="pemp-chart-legend"><span><i class="pemp-line-power"></i>模型功率曲线</span><span><i class="pemp-point"></i>当前工作点</span></div></div>'+
        '<div class="pemp-loss-panel"><div class="pemp-panel-heading"><span>03 / VOLTAGE LOSS BUDGET</span><b>电压损失拆分</b></div><div class="pemp-loss-bars">'+
          '<div><span>活化损失</span><b data-pemp-loss="activation">—</b><i><em data-pemp-loss-bar="activation"></em></i></div>'+
          '<div><span>欧姆损失</span><b data-pemp-loss="ohmic">—</b><i><em data-pemp-loss-bar="ohmic"></em></i></div>'+
          '<div><span>传质损失</span><b data-pemp-loss="concentration">—</b><i><em data-pemp-loss-bar="concentration"></em></i></div>'+
        '</div><div class="pemp-equation" data-pemp-equation>Vcell = Erev − ηact − ηohmic − ηconc</div></div>'+
      '</section></div>'+
      '<section class="pemp-output-panel"><div class="pemp-panel-heading"><span>04 / STACK-LEVEL ESTIMATE</span><b>工作点与电堆尺度</b></div><div class="pemp-metric-grid">'+
        '<article><span>可逆电压 Erev</span><b data-pemp-metric="reversible">—</b><small>V / 单电池</small></article>'+
        '<article><span>单电池端电压</span><b data-pemp-metric="voltage">—</b><small>V / 当前工作点</small></article>'+
        '<article><span>单片功率密度</span><b data-pemp-metric="density">—</b><small>W/cm²</small></article>'+
        '<article><span>电堆估算电压</span><b data-pemp-metric="stackVoltage">—</b><small>V / 串联近似</small></article>'+
        '<article><span>电堆估算直流功率</span><b data-pemp-metric="stackPower">—</b><small>kW / 未扣辅助功耗</small></article>'+
        '<article><span>热中性电压比值</span><b data-pemp-metric="voltageFraction">—</b><small>Vcell / 1.48 V，仅为电压比</small></article>'+
      '</div><p class="pemp-explanation" data-pemp-explanation role="status" aria-live="polite">调节输入，观察可逆电压、三类损失和工作点输出的变化。</p></section>'+
      '<footer class="pemp-footer"><b>工程解释 / PERFORMANCE INTERPRETATION</b><p>低电流区常受电极动力学影响，中电流区欧姆阻抗逐渐显著，高电流区传质损失快速增加。极化曲线是多种机制耦合后的系统响应；仅凭一条曲线不能单独定位膜、电极、流场或气体供给部件的故障。</p><small>所有数值均为可调的合成教学模型输出，参数不是某一品牌或真实电堆的测试数据。电堆功率为单片有效面积、串联数量和当前电流密度的理想直流估算；未扣除空压机、泵、加湿、冷却、功率电子和其他辅助功耗，不可作为额定功率或系统净效率。</small></footer>'+
    '</section>';
  }
  function pathFor(points,key,xMax,yMin,yMax,left=44,top=18,width=450,height=159){
    return points.map((point,index)=>{
      const x=left+point.currentDensity/xMax*width;
      const y=top+height-(clamp((point[key]-yMin)/(yMax-yMin),0,1)*height);
      return (index?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);
    }).join(' ');
  }
  function mount(container){
    const labs=container.matches?.('[data-penny-pem-lab]')?[container]:Array.from(container.querySelectorAll('[data-penny-pem-lab]'));
    labs.forEach(lab=>{
      if(lab.dataset.pempMounted==='true')return;
      const inputs=Array.from(lab.querySelectorAll('[data-pemp-field]'));
      if(inputs.length!==9)return;
      lab.dataset.pempMounted='true';
      const read=()=>Object.fromEntries(inputs.map(input=>[input.dataset.pempField,Number(input.value)]));
      const setText=(selector,value)=>{const node=lab.querySelector(selector);if(node)node.textContent=value;};
      const setPath=(selector,value)=>{const node=lab.querySelector(selector);if(node)node.setAttribute('d',value);};
      const renderCharts=(p,current)=>{
        const points=curve(p);
        const xMax=1.5;
        const voltagePath=pathFor(points,'cellVoltage',xMax,0.3,1.3,44,18,450,159);
        const powerPath=pathFor(points,'powerDensity',xMax,0,0.9,44,18,450,130);
        setPath('[data-pemp-voltage-curve]',voltagePath);
        setPath('[data-pemp-power-curve]',powerPath);
        const c=calculate({...p,currentDensity:current});
        const vx=44+current/xMax*450,vy=177-clamp((c.cellVoltage-0.3)/(1.3-0.3),0,1)*159;
        const py=148-clamp(c.powerDensity/0.9,0,1)*130;
        setPath('[data-pemp-voltage-point]','M'+vx.toFixed(1)+' '+vy.toFixed(1)+' m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0');
        setPath('[data-pemp-power-point]','M'+vx.toFixed(1)+' '+py.toFixed(1)+' m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0');
      };
      const update=()=>{
        const p=read(),result=calculate(p);
        const formats={
          temperature:v=>fmt(v,0)+' °C',pH2:v=>fmt(v,2)+' bar',pO2:v=>fmt(v,2)+' bar',
          currentDensity:v=>fmt(v,2)+' A/cm²',exchangeCurrent:v=>fmt(v,4)+' A/cm²',
          asr:v=>fmt(v,3)+' Ω·cm²',limitingCurrent:v=>fmt(v,2)+' A/cm²',
          cells:v=>fmt(v,0)+' cells',area:v=>fmt(v,0)+' cm²'
        };
        inputs.forEach(input=>{
          const node=lab.querySelector('[data-pemp-value="'+input.dataset.pempField+'"]');
          if(node)node.textContent=formats[input.dataset.pempField](Number(input.value));
        });
        const m=(key,value)=>setText('[data-pemp-metric="'+key+'"]',value);
        m('reversible',fmt(result.reversibleVoltage,3));
        m('voltage',fmt(result.cellVoltage,3));
        m('density',fmt(result.powerDensity,3));
        m('stackVoltage',fmt(result.stackVoltage,1));
        m('stackPower',fmt(result.grossStackPowerKW,2));
        m('voltageFraction',fmt(result.voltageFraction,1)+'%');
        const lossKeys={activation:'activationLoss',ohmic:'ohmicLoss',concentration:'concentrationLoss'};
        const losses=Object.values(lossKeys).map(key=>result[key]);
        const maxLoss=Math.max(...losses,0.001);
        for(const [key,source] of Object.entries(lossKeys)){
          setText('[data-pemp-loss="'+key+'"]',fmt(result[source]*1000,0)+' mV');
          const bar=lab.querySelector('[data-pemp-loss-bar="'+key+'"]');
          if(bar)bar.style.width=(result[source]/maxLoss*100).toFixed(1)+'%';
        }
        setText('[data-pemp-equation]','Vcell = '+fmt(result.reversibleVoltage,3)+' − '+fmt(result.activationLoss,3)+' − '+fmt(result.ohmicLoss,3)+' − '+fmt(result.concentrationLoss,3)+' = '+fmt(result.cellVoltage,3)+' V');
        const nearLimit=p.currentDensity/p.limitingCurrent;
        let insight='当前电流密度为极限电流密度的 '+fmt(nearLimit*100,1)+'%。';
        if(nearLimit>0.75)insight+=' 已接近模型的传质受限区域，浓差损失会更快上升。';
        else if(result.ohmicLoss>result.activationLoss)insight+=' 当前欧姆损失高于活化损失，可观察 ASR 对中段极化斜率的影响。';
        else insight+=' 当前活化项贡献较明显，可改变交换电流密度观察低电流区电压变化。';
        insight+=' 电堆估算为 '+fmt(result.grossStackPowerKW,2)+' kW 毛直流功率，不含辅助系统。';
        setText('[data-pemp-explanation]',insight);
        renderCharts(p,p.currentDensity);
      };
      inputs.forEach(input=>input.addEventListener('input',update));
      lab.querySelectorAll('[data-pemp-reset]').forEach(button=>button.addEventListener('click',()=>{
        for(const [key,value] of Object.entries(DEFAULTS)){
          const input=lab.querySelector('[data-pemp-field="'+key+'"]');
          if(input)input.value=String(value);
        }
        update();
      }));
      update();
    });
  }
  root.PennyPemPolarizationLab=Object.freeze({version:'1.0.0',defaults:DEFAULTS,calculate,curve,render,mount});
})(window);