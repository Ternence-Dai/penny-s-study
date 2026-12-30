/* Penny Science industrial telemetry learning lab v1.
 * Deterministic synthetic records only. No network, storage, or device connection.
 */
(function(root){
  'use strict';

  const VERSION = '1.1.0';
  const MODEL_START_UTC = '2026-12-29T12:00:00.000Z';
  const MODEL_START_MS = Date.parse(MODEL_START_UTC);
  const AS_OF_UTC = '2026-12-29T12:05:00.000Z';
  const DEFAULT_OPTIONS = Object.freeze({
    asOfUtc: AS_OF_UTC,
    maxAgeSeconds: 600,
    maxFutureSkewSeconds: 5,
    initialTemperatureC: 25,
    steadyTemperatureC: 70,
    timeConstantSeconds: 120
  });

  const SAMPLE_ROWS = Object.freeze([
    {id:'T-001',assetId:'TRAINER-01',sensorId:'TEMP-OUT',sourceTimestamp:'2026-12-29T12:00:00.000Z',receivedAt:'2026-12-29T12:00:01.000Z',value:25.2,unit:'degC',qualityCode:'GOOD'},
    {id:'T-002',assetId:'TRAINER-01',sensorId:'TEMP-OUT',sourceTimestamp:'2026-12-29T12:01:00.000Z',receivedAt:'2026-12-29T12:01:01.000Z',value:42.3,unit:'degC',qualityCode:'GOOD'},
    {id:'T-004',assetId:'TRAINER-01',sensorId:'TEMP-OUT',sourceTimestamp:'2026-12-29T12:03:00.000Z',receivedAt:'2026-12-29T12:03:01.000Z',value:60.4,unit:'degC',qualityCode:'GOOD'},
    {id:'T-003',assetId:'TRAINER-01',sensorId:'TEMP-OUT',sourceTimestamp:'2026-12-29T12:02:00.000Z',receivedAt:'2026-12-29T12:03:03.000Z',value:53.1,unit:'degC',qualityCode:'GOOD'},
    {id:'T-005',assetId:'TRAINER-01',sensorId:'TEMP-OUT',sourceTimestamp:'2026-12-29T12:04:00.000Z',receivedAt:'2026-12-29T12:04:01.000Z',value:64.2,unit:'degC',qualityCode:'GOOD'},
    {id:'T-006',assetId:'TRAINER-01',sensorId:'TEMP-OUT',sourceTimestamp:'2026-12-29T12:05:00.000Z',receivedAt:'2026-12-29T12:05:01.000Z',value:66.1,unit:'degC',qualityCode:'GOOD'},
    {id:'T-003-DUP',assetId:'TRAINER-01',sensorId:'TEMP-OUT',sourceTimestamp:'2026-12-29T12:02:00.000Z',receivedAt:'2026-12-29T12:03:04.000Z',value:53.1,unit:'degC',qualityCode:'GOOD'},
    {id:'T-STALE',assetId:'TRAINER-01',sensorId:'TEMP-OUT',sourceTimestamp:'2026-12-29T11:35:00.000Z',receivedAt:'2026-12-29T11:35:01.000Z',value:68.0,unit:'degC',qualityCode:'GOOD'},
    {id:'T-BAD',assetId:'TRAINER-01',sensorId:'TEMP-OUT',sourceTimestamp:'2026-12-29T12:02:30.000Z',receivedAt:'2026-12-29T12:02:31.000Z',value:55.0,unit:'degC',qualityCode:'BAD'},
    {id:'T-NAN',assetId:'TRAINER-01',sensorId:'TEMP-OUT',sourceTimestamp:'2026-12-29T12:02:40.000Z',receivedAt:'2026-12-29T12:02:41.000Z',value:'NaN',unit:'degC',qualityCode:'GOOD'},
    {id:'T-UNIT',assetId:'TRAINER-01',sensorId:'TEMP-OUT',sourceTimestamp:'2026-12-29T12:03:30.000Z',receivedAt:'2026-12-29T12:03:31.000Z',value:149,unit:'degF',qualityCode:'GOOD'},
    {id:'T-FUTURE',assetId:'TRAINER-01',sensorId:'TEMP-OUT',sourceTimestamp:'2026-12-29T12:06:00.000Z',receivedAt:'2026-12-29T12:06:01.000Z',value:67.0,unit:'degC',qualityCode:'GOOD'}
  ].map(row => Object.freeze(row)));

  const REASON_LABELS = Object.freeze({
    'invalid-source-time':'事件时间无效或不是 UTC',
    'invalid-receive-time':'接收时间无效或不是 UTC',
    'missing-identity':'设备或测点身份缺失',
    'invalid-value':'测量值不是有限数值',
    'unsupported-unit':'工程单位不匹配（仅接受 degC）',
    'bad-quality':'质量码不是 GOOD',
    'future-event':'事件时间超出允许的未来偏差',
    'future-receive':'接收时间超出允许的未来偏差',
    'stale-event':'事件数据已过期',
    'receive-before-source':'接收时间早于事件时间',
    'duplicate-event':'重复事件（已保留首条）',
    'timestamp-conflict':'同一设备/测点/事件时间存在冲突值'
  });

  function utcEpoch(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return null;
    const epoch = Date.parse(value);
    if (!Number.isFinite(epoch)) return null;
    return new Date(epoch).toISOString() === value ? epoch : null;
  }
  function eventKey(row) {
    return JSON.stringify([row.assetId,row.sensorId,row.sourceTimestamp]);
  }
  function finiteValue(value) {
    if ((typeof value !== 'number' && typeof value !== 'string') || (typeof value === 'string' && value.trim() === '')) return null;
    const number = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(number) ? number : null;
  }
  function nearestRank(values, fraction) {
    if (!values.length) return null;
    return values[Math.max(0, Math.ceil(fraction * values.length) - 1)];
  }
  function summarizeReceiveLatency(accepted) {
    const all = accepted.map(row => row.latencyMs).filter(Number.isFinite);
    const nonNegative = all.filter(value => value >= 0).sort((a,b)=>a-b);
    return Object.freeze({
      count: nonNegative.length,
      clockSkewCount: all.length - nonNegative.length,
      p50Ms: nearestRank(nonNegative, 0.50),
      p95Ms: nearestRank(nonNegative, 0.95),
      maxMs: nonNegative.length ? nonNegative[nonNegative.length - 1] : null,
      percentileMethod: 'nearest-rank'
    });
  }
  function analyseTelemetry(records, options) {
    const config = Object.assign({}, DEFAULT_OPTIONS, options || {});
    const asOf = utcEpoch(config.asOfUtc);
    if (!Number.isFinite(asOf)) throw new Error('asOfUtc 必须是带 Z 的有效 UTC 时间。');
    if (!Number.isFinite(config.maxAgeSeconds) || config.maxAgeSeconds < 0 ||
        !Number.isFinite(config.maxFutureSkewSeconds) || config.maxFutureSkewSeconds < 0) {
      throw new Error('数据新鲜度和未来时间容差必须是有限非负数值。');
    }
    if (!Array.isArray(records)) throw new Error('遥测记录必须是数组。');

    const staged = records.map((source,index) => {
      const row = source && typeof source === 'object' ? source : {};
      const sourceMs = utcEpoch(row.sourceTimestamp);
      const receiveMs = utcEpoch(row.receivedAt);
      const value = finiteValue(row.value);
      let reason = null;
      if (sourceMs === null) reason = 'invalid-source-time';
      else if (receiveMs === null) reason = 'invalid-receive-time';
      else if (typeof row.assetId !== 'string' || !row.assetId.trim() ||
               typeof row.sensorId !== 'string' || !row.sensorId.trim()) reason = 'missing-identity';
      else if (value === null) reason = 'invalid-value';
      else if (row.unit !== 'degC') reason = 'unsupported-unit';
      else if (row.qualityCode !== 'GOOD') reason = 'bad-quality';
      else if (sourceMs - asOf > config.maxFutureSkewSeconds * 1000) reason = 'future-event';
      else if (receiveMs - asOf > config.maxFutureSkewSeconds * 1000) reason = 'future-receive';
      else if (asOf - sourceMs > config.maxAgeSeconds * 1000) reason = 'stale-event';
      else if (receiveMs < sourceMs - config.maxFutureSkewSeconds * 1000) reason = 'receive-before-source';
      return {
        source:row,
        id:typeof row.id === 'string' && row.id ? row.id : 'ROW-'+(index+1),
        index,
        sourceMs,
        receiveMs,
        value,
        status:reason ? 'rejected' : 'candidate',
        reason,
        outOfOrder:false
      };
    });

    const groups = new Map();
    staged.filter(item=>!item.reason).forEach(item=>{
      const key=eventKey(item.source);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(item);
    });
    groups.forEach(group=>{
      const signatures=new Set(group.map(item=>String(item.value)+'|'+item.source.unit+'|'+item.source.qualityCode));
      if(signatures.size>1){
        group.forEach(item=>{item.status='rejected';item.reason='timestamp-conflict';});
      }else{
        group.forEach((item,index)=>{
          if(index===0)item.status='accepted';
          else{item.status='rejected';item.reason='duplicate-event';}
        });
      }
    });

    let greatestSourceMs=-Infinity;
    staged.filter(item=>item.status==='accepted').sort((a,b)=>a.index-b.index).forEach(item=>{
      item.outOfOrder=item.sourceMs<greatestSourceMs;
      greatestSourceMs=Math.max(greatestSourceMs,item.sourceMs);
    });
    const accepted=staged.filter(item=>item.status==='accepted').map(item=>Object.freeze({
      id:item.id,index:item.index,assetId:item.source.assetId,sensorId:item.source.sensorId,
      sourceTimestamp:item.source.sourceTimestamp,receivedAt:item.source.receivedAt,
      sourceEpochMs:item.sourceMs,receiveEpochMs:item.receiveMs,
      latencyMs:item.receiveMs-item.sourceMs,
      value:item.value,unit:item.source.unit,
      qualityCode:item.source.qualityCode,outOfOrder:item.outOfOrder
    }));
    const latency=summarizeReceiveLatency(accepted);
    const rejected=staged.filter(item=>item.status==='rejected').map(item=>Object.freeze({
      id:item.id,reason:item.reason,reasonLabel:REASON_LABELS[item.reason]||'记录未通过质量门',
      sourceTimestamp:item.source.sourceTimestamp||'—'
    }));
    const counts={received:staged.length,accepted:accepted.length,rejected:rejected.length,outOfOrder:accepted.filter(item=>item.outOfOrder).length,clockSkew:latency.clockSkewCount};
    rejected.forEach(item=>{counts[item.reason]=(counts[item.reason]||0)+1;});
    return Object.freeze({
      asOfUtc:config.asOfUtc,
      maxAgeSeconds:config.maxAgeSeconds,
      counts:Object.freeze(counts),
      latency,
      accepted:Object.freeze(accepted),
      rejected:Object.freeze(rejected),
      eventTimeOrdered:Object.freeze(accepted.slice().sort((a,b)=>a.sourceEpochMs-b.sourceEpochMs))
    });
  }

  function buildThermalMetrics(accepted, options) {
    const config=Object.assign({},DEFAULT_OPTIONS,options||{});
    if(!Array.isArray(accepted))throw new Error('已接受数据必须是数组。');
    if(!Number.isFinite(config.initialTemperatureC)||!Number.isFinite(config.steadyTemperatureC)||
       !Number.isFinite(config.timeConstantSeconds)||config.timeConstantSeconds<=0){
      throw new Error('热模型参数无效；时间常数必须大于零。');
    }
    const samples=accepted.map(row=>{
      const seconds=(row.sourceEpochMs-MODEL_START_MS)/1000;
      if(!Number.isFinite(seconds)||seconds<0)return null;
      const prediction=config.steadyTemperatureC+
        (config.initialTemperatureC-config.steadyTemperatureC)*Math.exp(-seconds/config.timeConstantSeconds);
      const residual=row.value-prediction;
      return Object.freeze({
        id:row.id,timeSeconds:seconds,measuredC:row.value,
        predictedC:prediction,residualC:residual,
        outOfOrder:row.outOfOrder===true
      });
    }).filter(Boolean);
    const count=samples.length;
    const sum=samples.reduce((value,row)=>value+row.residualC,0);
    const absolute=samples.reduce((value,row)=>value+Math.abs(row.residualC),0);
    const square=samples.reduce((value,row)=>value+row.residualC*row.residualC,0);
    const maxAbs=samples.reduce((value,row)=>Math.max(value,Math.abs(row.residualC)),0);
    return Object.freeze({
      count,
      samples:Object.freeze(samples),
      biasC:count?sum/count:null,
      maeC:count?absolute/count:null,
      rmseC:count?Math.sqrt(square/count):null,
      maxAbsoluteErrorC:count?maxAbs:null
    });
  }

  function escapeHtml(value) {
    return String(value==null?'':value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  function fmt(value,digits) {
    return Number.isFinite(value)?value.toFixed(digits===undefined?2:digits):'—';
  }
  function renderResultsHtml(config) {
    const quality=analyseTelemetry(SAMPLE_ROWS,{maxAgeSeconds:config.maxAgeSeconds});
    const metrics=buildThermalMetrics(quality.eventTimeOrdered,config);
    const acceptedRows=quality.eventTimeOrdered.map(row=>
      '<tr><td>'+escapeHtml(row.id)+'</td><td>'+escapeHtml(row.sourceTimestamp.slice(11,19))+'</td><td>'+fmt(row.latencyMs,0)+' ms</td><td>'+fmt(row.value,2)+' °C</td><td>'+fmt(metrics.samples.find(sample=>sample.id===row.id)?.predictedC,2)+' °C</td><td>'+fmt(metrics.samples.find(sample=>sample.id===row.id)?.residualC,2)+' °C</td><td>'+(row.outOfOrder?'<span class="skit-tag skit-tag--warning">迟到/乱序</span>':'<span class="skit-tag skit-tag--good">通过</span>')+'</td></tr>'
    ).join('');
    const rejectedRows=quality.rejected.map(row=>
      '<tr><td>'+escapeHtml(row.id)+'</td><td>'+escapeHtml(row.sourceTimestamp)+'</td><td>'+escapeHtml(row.reasonLabel)+'</td></tr>'
    ).join('');
    return '<div class="skit-summary-grid">'+
        '<div><span>接收记录</span><strong>'+quality.counts.received+'</strong></div>'+
        '<div><span>进入模型</span><strong>'+quality.counts.accepted+'</strong></div>'+
        '<div><span>隔离记录</span><strong>'+quality.counts.rejected+'</strong></div>'+
        '<div><span>乱序记录</span><strong>'+quality.counts.outOfOrder+'</strong></div>'+
      '</div>'+
      '<div class="skit-metrics-grid" aria-label="遥测接收延迟统计">'+
        '<div><span>接收延迟 P50</span><strong>'+fmt(quality.latency.p50Ms,0)+' ms</strong></div>'+
        '<div><span>接收延迟 P95</span><strong>'+fmt(quality.latency.p95Ms,0)+' ms</strong></div>'+
        '<div><span>最大接收延迟</span><strong>'+fmt(quality.latency.maxMs,0)+' ms</strong></div>'+
        '<div><span>时钟偏差记录</span><strong>'+quality.latency.clockSkewCount+'</strong></div>'+
      '</div>'+
      '<div class="skit-metrics-grid">'+
        '<div><span>Bias</span><strong>'+fmt(metrics.biasC)+' °C</strong></div>'+
        '<div><span>MAE</span><strong>'+fmt(metrics.maeC)+' °C</strong></div>'+
        '<div><span>RMSE</span><strong>'+fmt(metrics.rmseC)+' °C</strong></div>'+
        '<div><span>最大绝对残差</span><strong>'+fmt(metrics.maxAbsoluteErrorC)+' °C</strong></div>'+
      '</div>'+
      '<div class="skit-table-wrap"><table><thead><tr><th>记录</th><th>事件时间 UTC</th><th>接收延迟</th><th>观测值</th><th>模型预测</th><th>残差</th><th>处理</th></tr></thead><tbody>'+acceptedRows+'</tbody></table></div>'+
      '<div class="skit-reject-list"><h5>质量门隔离明细</h5><div class="skit-table-wrap"><table><thead><tr><th>记录</th><th>事件时间</th><th>原因</th></tr></thead><tbody>'+rejectedRows+'</tbody></table></div></div>'+
      '<p class="skit-footnote">模型方程：T(t) = T∞ + (T₀ − T∞)e^(−t/τ)。接收延迟 = 接收时间 − 事件时间；P50/P95 使用最近秩法，仅对非负延迟计算。容差内的负延迟不参与分位数，而单独计为时钟偏差。所有记录均为确定性合成教学样本。乱序记录保留原始到达顺序标记，但在模型评估前按事件时间排序；重复、过期、未来、坏质量、非有限数值及单位不匹配记录不会进入模型。指标仅描述本组教学样本，不代表真实设备精度或校准结果。</p>';
  }
  function renderResults(container, config) {
    container.innerHTML=renderResultsHtml(config);
  }

  function render() {
    return '<section class="skit-lab" data-skit-telemetry-lab aria-labelledby="skit-title">'+
      '<header class="skit-lab__header"><div><span>INDUSTRIAL DIGITAL TWIN / DATA QUALITY GATE</span><h3 id="skit-title">工业时序数据质量与模型验证实验台</h3><p>用同一批确定性合成记录，观察事件时间、接收时间、质量码、单位与新鲜度如何决定数据能否进入模型。</p></div><b>LOCAL ONLY · SYNTHETIC</b></header>'+
      '<div class="skit-controls">'+
        '<label>热模型时间常数 τ <output data-skit-tau-output>120</output> s<input type="range" min="30" max="360" step="10" value="120" data-skit-tau></label>'+
        '<label>稳态温度 T∞ <output data-skit-steady-output>70</output> °C<input type="number" min="40" max="100" step="1" value="70" data-skit-steady></label>'+
        '<label>最大数据年龄 <output data-skit-age-output>600</output> s<input type="range" min="120" max="3600" step="60" value="600" data-skit-age></label>'+
        '<button type="button" data-skit-reset>恢复教学默认值</button>'+
      '</div>'+
      '<div data-skit-results aria-live="polite">'+renderResultsHtml(DEFAULT_OPTIONS)+'</div>'+
    '</section>';
  }
  function mount(container) {
    if(!container||container.dataset.skitTelemetryMounted==='true')return;
    const rootNode=container.querySelector('[data-skit-telemetry-lab]');
    if(!rootNode)return;
    rootNode.dataset.skitTelemetryMounted='true';
    const tau=rootNode.querySelector('[data-skit-tau]');
    const steady=rootNode.querySelector('[data-skit-steady]');
    const age=rootNode.querySelector('[data-skit-age]');
    const tauOut=rootNode.querySelector('[data-skit-tau-output]');
    const steadyOut=rootNode.querySelector('[data-skit-steady-output]');
    const ageOut=rootNode.querySelector('[data-skit-age-output]');
    const results=rootNode.querySelector('[data-skit-results]');
    const reset=rootNode.querySelector('[data-skit-reset]');
    const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
    const update=()=>{
      const tauValue=clamp(Number(tau.value)||120,30,360);
      const steadyValue=clamp(Number(steady.value)||70,40,100);
      const ageValue=clamp(Number(age.value)||600,120,3600);
      tauOut.textContent=String(tauValue);
      steadyOut.textContent=String(steadyValue);
      ageOut.textContent=String(ageValue);
      renderResults(results,{timeConstantSeconds:tauValue,steadyTemperatureC:steadyValue,maxAgeSeconds:ageValue});
    };
    [tau,steady,age].forEach(input=>input.addEventListener('input',update));
    reset.addEventListener('click',()=>{
      tau.value=String(DEFAULT_OPTIONS.timeConstantSeconds);
      steady.value=String(DEFAULT_OPTIONS.steadyTemperatureC);
      age.value=String(DEFAULT_OPTIONS.maxAgeSeconds);
      update();
    });
    update();
  }

  root.PennyScienceIndustrialTelemetryLab=Object.freeze({
    version:VERSION,
    syntheticRecords:SAMPLE_ROWS,
    analyseTelemetry,
    buildThermalMetrics,
    render,
    mount
  });
})(typeof window!=='undefined'?window:globalThis);
