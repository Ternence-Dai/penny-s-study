/* Penny Science · Engineering PID control laboratory v1
 * A deterministic, discrete-time first-order thermal process simulation.
 * No network, storage, device access or real equipment control.
 */
(function(root){
  'use strict';
  const DEFAULTS=Object.freeze({
    setpoint:55, ambient:25, tau:120, gain:0.5,
    kp:5,ki:0.05,kd:10,disturbance:5,
    disturbanceAt:240,horizon:600,dt:1
  });
  const RANGES=Object.freeze({
    setpoint:[40,70],tau:[45,240],gain:[0.3,0.8],
    kp:[0.5,8],ki:[0,0.15],kd:[0,40],disturbance:[0,10]
  });
  const finite=(value,name)=>{
    const number=Number(value);
    if(!Number.isFinite(number))throw new TypeError(name+' must be finite');
    return number;
  };
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  const fmt=(value,digits=1)=>Number.isFinite(value)?value.toFixed(digits):'—';

  function normalize(input={}){
    const result={...DEFAULTS};
    for(const key of Object.keys(RANGES)){
      if(input[key]!==undefined){
        const value=finite(input[key],key);
        result[key]=clamp(value,RANGES[key][0],RANGES[key][1]);
      }
    }
    return result;
  }

  function findSettlingTime(samples,start,end,setpoint,band){
    for(let i=0;i<samples.length;i++){
      const t=samples[i].time;
      if(t<start||t>end)continue;
      let stable=true;
      for(let j=i;j<samples.length&&samples[j].time<=end;j++){
        if(Math.abs(samples[j].temperature-setpoint)>band){stable=false;break;}
      }
      if(stable)return t;
    }
    return null;
  }

  function simulate(input={}){
    const p=normalize(input);
    const samples=[];
    let temperature=p.ambient;
    let previousTemperature=temperature;
    let integral=0;
    let integralAbsError=0;
    let saturated=0;
    let peakBeforeDisturbance=temperature;
    let minimumAfterDisturbance=Infinity;
    for(let time=0;time<=p.horizon;time+=p.dt){
      const error=p.setpoint-temperature;
      const measuredRate=(temperature-previousTemperature)/p.dt;
      // Derivative acts on the process measurement to avoid setpoint kick.
      let rawOutput=p.kp*error+integral-p.kd*measuredRate;
      let output=clamp(rawOutput,0,100);
      // Conditional integration: stop accumulating when error would push an
      // already saturated actuator farther into saturation.
      const windsFurther=(rawOutput>100&&error>0)||(rawOutput<0&&error<0);
      if(!windsFurther){
        integral=clamp(integral+p.ki*error*p.dt,-150,150);
        rawOutput=p.kp*error+integral-p.kd*measuredRate;
        output=clamp(rawOutput,0,100);
      }
      const load=time>=p.disturbanceAt?p.disturbance:0;
      samples.push(Object.freeze({
        time,temperature,output,error,load,integral,rawOutput,
        saturated:output<=1e-9||output>=100-1e-9
      }));
      if(time<p.disturbanceAt)peakBeforeDisturbance=Math.max(peakBeforeDisturbance,temperature);
      if(time>=p.disturbanceAt)minimumAfterDisturbance=Math.min(minimumAfterDisturbance,temperature);
      integralAbsError+=Math.abs(error)*p.dt;
      if(output<=1e-9||output>=100-1e-9)saturated++;
      previousTemperature=temperature;
      const equilibriumTemperature=p.ambient+p.gain*output-load;
      temperature+=p.dt*(equilibriumTemperature-temperature)/p.tau;
    }
    const band=Math.max(0.3,Math.abs(p.setpoint-p.ambient)*0.02);
    const preDisturbance=samples.filter(row=>row.time<p.disturbanceAt);
    const hasDisturbance=p.disturbance>0&&p.disturbanceAt<=p.horizon;
    const first90=samples.find(row=>row.temperature>=p.ambient+0.9*(p.setpoint-p.ambient));
    const settleTime=findSettlingTime(samples,0,p.disturbanceAt-1,p.setpoint,band);
    const recoveryAt=hasDisturbance
      ?findSettlingTime(samples,p.disturbanceAt,p.horizon,p.setpoint,band)
      :null;
    const last=samples[samples.length-1];
    const metrics=Object.freeze({
      riseTime:first90?first90.time:null,
      overshoot:Math.max(0,peakBeforeDisturbance-p.setpoint),
      settlingTime:settleTime,
      recoveryTime:recoveryAt===null?null:recoveryAt-p.disturbanceAt,
      finalError:p.setpoint-last.temperature,
      finalTemperature:last.temperature,
      finalOutput:last.output,
      integralAbsoluteError:integralAbsError,
      saturationPercent:saturated/samples.length*100,
      peakTemperature:Math.max(...preDisturbance.map(row=>row.temperature)),
      minimumAfterDisturbance:hasDisturbance?minimumAfterDisturbance:null,
      disturbanceAt:p.disturbanceAt,
      disturbanceBand:band
    });
    return Object.freeze({parameters:Object.freeze(p),samples:Object.freeze(samples),metrics});
  }

  function chartPath(samples,key,options={}){
    const left=44,top=18,width=532,height=146;
    const yMin=options.min??0,yMax=options.max??100;
    const step=Math.max(1,Math.floor(samples.length/220));
    const points=[];
    for(let i=0;i<samples.length;i+=step){
      const row=samples[i];
      const x=left+(row.time/options.horizon)*width;
      const value=row[key];
      const y=top+height-(clamp((value-yMin)/(yMax-yMin),0,1)*height);
      points.push((points.length?'L':'M')+x.toFixed(1)+' '+y.toFixed(1));
    }
    const row=samples[samples.length-1];
    if(row&&samples.length>1){
      const x=left+(row.time/options.horizon)*width;
      const y=top+height-clamp((row[key]-yMin)/(yMax-yMin),0,1)*height;
      points.push('L'+x.toFixed(1)+' '+y.toFixed(1));
    }
    return points.join(' ');
  }

  function render(){
    return '<section class="penny-pid-lab" data-penny-pid-lab aria-labelledby="cpid-title">'+
      '<header class="cpid-header"><div><span class="cpid-eyebrow">ENGINEERING CONTROL / DIGITAL TWIN 01</span><h4 id="cpid-title">一阶热过程 · PID 控制实验台</h4><p>搭建一个可解释的热惯性对象，调整 PID 参数，观察闭环温度、执行器输出和扰动恢复。实验完全在本地运行，不连接真实设备。</p></div><div class="cpid-header-mark"><span>PROCESS MODEL</span><b>G(s) = K / (τs + 1)</b><small>FIRST-ORDER / CLOSED LOOP</small></div></header>'+
      '<div class="cpid-model-strip"><span><i class="cpid-live-dot"></i>离散仿真 · 1 s 采样</span><span>环境温度 <b>25°C</b></span><span>执行器边界 <b>0–100%</b></span><span>冷却扰动 <b>240 s 施加</b></span></div>'+
      '<div class="cpid-presets"><div><span class="cpid-eyebrow">CONTROLLER TUNING</span><b>选择一组控制策略作为起点</b></div><div class="cpid-preset-actions"><button type="button" data-cpid-preset="p">P · 仅比例</button><button type="button" data-cpid-preset="pi">PI · 消除偏差</button><button type="button" data-cpid-preset="pid" aria-pressed="true">PID · 快速并抑制波动</button></div></div>'+
      '<div class="cpid-main-grid"><section class="cpid-control-panel"><div class="cpid-panel-title"><span>01 / PLANT & CONTROLLER</span><b>对象与控制器参数</b></div>'+
        '<div class="cpid-control-group"><div class="cpid-group-label">目标与热过程 <small>SETPOINT / PLANT</small></div>'+
          '<label>目标温度 <output data-cpid-value="setpoint">55.0 °C</output><input type="range" min="40" max="70" step="1" value="55" data-cpid-field="setpoint"/></label>'+
          '<label>过程时间常数 τ <output data-cpid-value="tau">120 s</output><input type="range" min="45" max="240" step="5" value="120" data-cpid-field="tau"/></label>'+
          '<label>过程增益 K <output data-cpid-value="gain">0.50 °C/%</output><input type="range" min="0.3" max="0.8" step="0.05" value="0.5" data-cpid-field="gain"/></label>'+
        '</div><div class="cpid-control-group"><div class="cpid-group-label">PID 参数 <small>CONTROLLER GAINS</small></div>'+
          '<label>比例增益 Kp <output data-cpid-value="kp">5.0 %/°C</output><input type="range" min="0.5" max="8" step="0.1" value="5" data-cpid-field="kp"/></label>'+
          '<label>积分增益 Ki <output data-cpid-value="ki">0.050 %/(°C·s)</output><input type="range" min="0" max="0.15" step="0.005" value="0.05" data-cpid-field="ki"/></label>'+
          '<label>微分增益 Kd <output data-cpid-value="kd">10.0 %·s/°C</output><input type="range" min="0" max="40" step="1" value="10" data-cpid-field="kd"/></label>'+
        '</div><div class="cpid-control-group cpid-disturbance"><div class="cpid-group-label">外部热负荷扰动 <small>DISTURBANCE</small></div>'+
          '<label>等效冷却负荷 <output data-cpid-value="disturbance">5.0 °C</output><input type="range" min="0" max="10" step="0.5" value="5" data-cpid-field="disturbance"/></label>'+
          '<small>在第 240 s 突加，模拟散热条件突然变差；以等效稳态温降表示，不是设备功率实测值。</small></div>'+
        '<div class="cpid-assumption"><b>模型边界</b><p>单热容、一阶线性对象；环境 25°C；固定参数；执行器 0–100% 饱和。PID 使用测量微分和条件积分抗饱和。忽略纯滞后、多热容、传感器噪声、量化和非线性。</p></div>'+
      '</section><section class="cpid-response-panel"><div class="cpid-panel-title"><span>02 / CLOSED-LOOP RESPONSE</span><b>动态响应 · 实时重算</b></div>'+
        '<div class="cpid-chart-card"><div class="cpid-chart-heading"><div><b>过程温度响应</b><small>PROCESS VALUE / SETPOINT</small></div><span class="cpid-chart-unit">°C</span></div>'+
          '<svg viewBox="0 0 600 210" role="img" aria-label="闭环温度响应、目标温度和扰动时刻曲线" class="cpid-chart">'+
            '<defs><linearGradient id="cpid-temp-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26a8b0" stop-opacity=".23"/><stop offset="1" stop-color="#26a8b0" stop-opacity="0"/></linearGradient></defs>'+
            '<path d="M44 18 V164 H576" class="cpid-axis"/><path d="M44 54 H576 M44 91 H576 M44 127 H576" class="cpid-grid"/>'+
            '<path d="" data-cpid-setpoint-line class="cpid-setpoint-line"/><path d="" data-cpid-temperature-fill class="cpid-temperature-fill"/><path d="" data-cpid-temperature-line class="cpid-temperature-line"/><path d="" data-cpid-disturbance-line class="cpid-disturbance-line"/>'+
            '<text x="44" y="188">0 s</text><text x="310" y="188" text-anchor="middle">300 s</text><text x="576" y="188" text-anchor="end">600 s</text><text x="52" y="13">85</text><text x="52" y="160">15</text><text x="576" y="13" text-anchor="end">温度</text></svg>'+
          '<div class="cpid-legend"><span><i class="cpid-legend-temp"></i>过程温度</span><span><i class="cpid-legend-set"></i>目标温度</span><span><i class="cpid-legend-dist"></i>扰动施加点</span></div></div>'+
        '<div class="cpid-chart-card"><div class="cpid-chart-heading"><div><b>执行器输出</b><small>CONTROL OUTPUT / SATURATION</small></div><span class="cpid-chart-unit">%</span></div>'+
          '<svg viewBox="0 0 600 174" role="img" aria-label="加热执行器输出及饱和限制曲线" class="cpid-chart cpid-output-chart"><path d="M44 18 V128 H576" class="cpid-axis"/><path d="M44 73 H576" class="cpid-grid"/><path d="" data-cpid-output-line class="cpid-output-line"/><path d="M44 18 H576 M44 128 H576" class="cpid-limit-line"/><path d="" data-cpid-output-disturbance class="cpid-disturbance-line"/><text x="44" y="147">0 s</text><text x="310" y="147" text-anchor="middle">300 s</text><text x="576" y="147" text-anchor="end">600 s</text><text x="51" y="13">100</text><text x="51" y="124">0</text></svg>'+
          '<div class="cpid-legend"><span><i class="cpid-legend-output"></i>控制输出</span><span><i class="cpid-legend-limit"></i>执行器上下限</span></div></div>'+
      '</section></div>'+
      '<section class="cpid-metrics-panel"><div class="cpid-panel-title"><span>03 / PERFORMANCE INDICATORS</span><b>控制性能评估</b></div><div class="cpid-metrics-grid">'+
        '<article><span>90% 上升时间</span><b data-cpid-metric="rise">—</b><small>达到总温差 90%</small></article>'+
        '<article><span>扰动后恢复时间</span><b data-cpid-metric="recovery">—</b><small>回到目标 ±2% 带内</small></article>'+
        '<article><span>扰动前超调量</span><b data-cpid-metric="overshoot">—</b><small>高于目标温度的峰值</small></article>'+
        '<article><span>最终稳态偏差</span><b data-cpid-metric="error">—</b><small>目标温度 − 最终温度</small></article>'+
        '<article><span>绝对误差积分 IAE</span><b data-cpid-metric="iae">—</b><small>°C·s / 越低越好</small></article>'+
        '<article><span>输出饱和占比</span><b data-cpid-metric="saturation">—</b><small>处于 0% 或 100% 的采样比例</small></article>'+
      '</div><p class="cpid-insight" data-cpid-insight role="status" aria-live="polite">调节参数，比较速度、超调、稳态偏差与扰动恢复之间的权衡。</p></section>'+
      '<footer class="cpid-footer"><b>实验结论 / CONTROL ENGINEERING NOTE</b><p>比例项提升误差响应；积分项可消除持续负荷下的稳态偏差，但过强会积累并增加超调；微分项对测量变化提供阻尼，但真实系统中容易放大噪声。抗饱和策略只能缓解积分累积，不能替代执行器选型和安全联锁。</p><small>全部曲线和指标由上述理想教学模型计算，非真实设备性能、调试建议或安全控制参数。真实设备必须先完成风险评估、独立保护和经验证的控制方案。</small></footer>'+
    '</section>';
  }

  function mount(container){
    const labs=container.matches?.('[data-penny-pid-lab]')?[container]:Array.from(container.querySelectorAll('[data-penny-pid-lab]'));
    labs.forEach(lab=>{
      if(lab.dataset.cpidMounted==='true')return;
      const fields=Array.from(lab.querySelectorAll('[data-cpid-field]'));
      if(fields.length!==7)return;
      lab.dataset.cpidMounted='true';
      const read=()=>Object.fromEntries(fields.map(input=>[input.dataset.cpidField,Number(input.value)]));
      const setText=(selector,value)=>{const node=lab.querySelector(selector);if(node)node.textContent=value;};
      const setPath=(selector,value)=>{const node=lab.querySelector(selector);if(node)node.setAttribute('d',value);};
      const yTemp=value=>164-clamp((value-15)/70,0,1)*146;
      const xTime=time=>44+(time/600)*532;
      const renderCurves=result=>{
        const rows=result.samples;
        const step=Math.max(1,Math.floor(rows.length/220));
        const temp=[],fill=[],output=[];
        for(let i=0;i<rows.length;i+=step){
          const row=rows[i],x=xTime(row.time),y=yTemp(row.temperature);
          temp.push((temp.length?'L':'M')+x.toFixed(1)+' '+y.toFixed(1));
          fill.push((fill.length?'L':'M')+x.toFixed(1)+' '+y.toFixed(1));
          const oy=128-row.output/100*110;
          output.push((output.length?'L':'M')+x.toFixed(1)+' '+oy.toFixed(1));
        }
        const last=rows[rows.length-1];
        temp.push('L'+xTime(last.time).toFixed(1)+' '+yTemp(last.temperature).toFixed(1));
        fill.push('L'+xTime(last.time).toFixed(1)+' '+yTemp(last.temperature).toFixed(1));
        output.push('L'+xTime(last.time).toFixed(1)+' '+(128-last.output/100*110).toFixed(1));
        const setY=yTemp(result.parameters.setpoint);
        setPath('[data-cpid-temperature-line]',temp.join(' '));
        setPath('[data-cpid-temperature-fill]','M44 164 '+fill.join(' ')+' L576 164 Z');
        setPath('[data-cpid-setpoint-line]','M44 '+setY.toFixed(1)+' H576');
        setPath('[data-cpid-output-line]',output.join(' '));
        const marker=xTime(result.parameters.disturbanceAt);
        const markerPath='M'+marker.toFixed(1)+' 18 V164';
        const outputMarker='M'+marker.toFixed(1)+' 18 V128';
        setPath('[data-cpid-disturbance-line]',result.parameters.disturbance>0?markerPath:'');
        setPath('[data-cpid-output-disturbance]',result.parameters.disturbance>0?outputMarker:'');
      };
      const update=()=>{
        const result=simulate(read()),p=result.parameters,m=result.metrics;
        const formats={
          setpoint:v=>fmt(v,0)+' °C',tau:v=>fmt(v,0)+' s',gain:v=>fmt(v,2)+' °C/%',
          kp:v=>fmt(v,1)+' %/°C',ki:v=>fmt(v,3)+' %/(°C·s)',
          kd:v=>fmt(v,1)+' %·s/°C',disturbance:v=>fmt(v,1)+' °C'
        };
        for(const input of fields){
          const output=lab.querySelector('[data-cpid-value="'+input.dataset.cpidField+'"]');
          if(output)output.textContent=formats[input.dataset.cpidField](Number(input.value));
        }
        const metric=(key,value)=>setText('[data-cpid-metric="'+key+'"]',value);
        metric('rise',m.riseTime===null?'未达到':Math.round(m.riseTime)+' s');
        metric('recovery',p.disturbance<=0?'未施加扰动':(m.recoveryTime===null?'未恢复':Math.round(m.recoveryTime)+' s'));
        metric('overshoot',fmt(m.overshoot,2)+' °C');
        metric('error',(m.finalError>=0?'+':'')+fmt(m.finalError,2)+' °C');
        metric('iae',fmt(m.integralAbsoluteError,0));
        metric('saturation',fmt(m.saturationPercent,1)+'%');
        renderCurves(result);
        let insight='当前设置下，最终温度为 '+fmt(m.finalTemperature,2)+' °C，执行器最终输出 '+fmt(m.finalOutput,1)+'%。';
        if(m.recoveryTime===null&&p.disturbance>0)insight+=' 观察窗口内未回到目标温度 ±2% 带内；检查积分作用、输出饱和与对象增益。';
        else if(m.overshoot>1)insight+=' 扰动前存在明显超调，可降低积分作用或重新平衡 Kp、Kd。';
        else if(Math.abs(m.finalError)>1)insight+=' 最终偏差仍较大，检查积分增益、负荷余量和执行器限制。';
        else insight+=' 当前模型已在扰动后恢复至目标温度附近。';
        setText('[data-cpid-insight]',insight);
      };
      fields.forEach(input=>input.addEventListener('input',update));
      lab.querySelectorAll('[data-cpid-preset]').forEach(button=>button.addEventListener('click',()=>{
        const presets={
          p:{kp:3,ki:0,kd:0},
          pi:{kp:3,ki:0.03,kd:0},
          pid:{kp:5,ki:0.05,kd:10}
        };
        const selected=presets[button.dataset.cpidPreset];
        if(!selected)return;
        for(const [key,value] of Object.entries(selected)){
          const input=lab.querySelector('[data-cpid-field="'+key+'"]');
          if(input)input.value=String(value);
        }
        lab.querySelectorAll('[data-cpid-preset]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
        update();
      }));
      update();
    });
  }

  root.PennyPIDControlLab=Object.freeze({version:'1.0.0',defaults:DEFAULTS,simulate,render,mount});
})(window);