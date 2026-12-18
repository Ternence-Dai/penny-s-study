/* Penny Science ML decision threshold lab v1.
 * Deterministic synthetic scores teach classification trade-offs.
 * No network, persistence, or real-world performance claims.
 */
(function(root){
  'use strict';
  const POSITIVE_SCORES=Object.freeze(Array.from({length:30},(_,i)=>Number((0.99-i*0.02).toFixed(2))));
  const HARD_NEGATIVE_SCORES=Object.freeze([0.95,0.92,0.89,0.86,0.83,0.80,0.77,0.74,0.71,0.68,0.65,0.62,0.59,0.56,0.53]);
  const EASY_NEGATIVE_SCORES=Object.freeze(Array.from({length:55},(_,i)=>Number((0.49-(i%20)*0.02).toFixed(2))));
  const DATA=Object.freeze(
    POSITIVE_SCORES.map(score=>Object.freeze({actual:1,score}))
      .concat(HARD_NEGATIVE_SCORES.concat(EASY_NEGATIVE_SCORES).map(score=>Object.freeze({actual:0,score})))
  );
  const MOUNTED=new WeakSet();

  function number(value,fallback){
    const parsed=Number(value);
    return Number.isFinite(parsed)?parsed:fallback;
  }
  function clamp(value,min,max){return Math.min(max,Math.max(min,value));}
  function percent(value){return Number.isFinite(value)?(value*100).toFixed(1)+'%':'—';}
  function integer(value){return String(Math.round(value));}

  function countsAt(threshold){
    const counts={tp:0,fn:0,fp:0,tn:0};
    DATA.forEach(row=>{
      const predicted=row.score>=threshold?1:0;
      if(row.actual===1&&predicted===1)counts.tp+=1;
      else if(row.actual===1)counts.fn+=1;
      else if(predicted===1)counts.fp+=1;
      else counts.tn+=1;
    });
    return counts;
  }
  function summarize(counts,fpCost,fnCost,threshold){
    const precision=counts.tp+counts.fp?counts.tp/(counts.tp+counts.fp):0;
    const recall=counts.tp+counts.fn?counts.tp/(counts.tp+counts.fn):0;
    const specificity=counts.tn+counts.fp?counts.tn/(counts.tn+counts.fp):0;
    const f1=precision+recall?2*precision*recall/(precision+recall):0;
    return Object.assign({},counts,{
      threshold,
      precision,recall,specificity,f1,
      accuracy:(counts.tp+counts.tn)/DATA.length,
      weightedCost:counts.fp*fpCost+counts.fn*fnCost
    });
  }
  function calculate(input){
    const values=input&&typeof input==='object'?input:{};
    const threshold=Math.round(clamp(number(values.threshold,0.5),0.05,0.95)*100)/100;
    const fpCost=Math.round(clamp(number(values.fpCost,1),1,10));
    const fnCost=Math.round(clamp(number(values.fnCost,5),1,10));
    const current=summarize(countsAt(threshold),fpCost,fnCost,threshold);
    let best=null;
    for(let step=5;step<=95;step+=1){
      const candidateThreshold=step/100;
      const candidate=summarize(countsAt(candidateThreshold),fpCost,fnCost,candidateThreshold);
      if(!best||candidate.weightedCost<best.weightedCost||
        (candidate.weightedCost===best.weightedCost&&candidate.threshold>best.threshold))best=candidate;
    }
    return Object.freeze({
      total:DATA.length,positive:POSITIVE_SCORES.length,negative:DATA.length-POSITIVE_SCORES.length,
      fpCost,fnCost,current,best
    });
  }

  function histogram(){
    const positives=Array(10).fill(0),negatives=Array(10).fill(0);
    DATA.forEach(row=>{
      const bin=Math.min(9,Math.floor(row.score*10));
      (row.actual?positives:negatives)[bin]+=1;
    });
    return {positives,negatives};
  }
  function chart(result){
    const bins=histogram(),max=Math.max(1,...bins.positives,...bins.negatives);
    const bars=[];
    for(let i=0;i<10;i+=1){
      const x=44+i*57,positiveHeight=bins.positives[i]/max*72,negativeHeight=bins.negatives[i]/max*72;
      bars.push('<rect class="skmld-positive" x="'+(x+5)+'" y="'+(108-positiveHeight)+'" width="18" height="'+positiveHeight+'" rx="3"><title>真实阳性 '+bins.positives[i]+' 条</title></rect>');
      bars.push('<rect class="skmld-negative" x="'+(x+27)+'" y="116" width="18" height="'+negativeHeight+'" rx="3"><title>真实阴性 '+bins.negatives[i]+' 条</title></rect>');
      bars.push('<text class="skmld-axis-label" x="'+(x+25)+'" y="211" text-anchor="middle">'+(i/10).toFixed(1)+'</text>');
    }
    const thresholdX=44+result.current.threshold*570;
    return '<svg class="skmld-chart" data-ml-score-chart viewBox="0 0 630 225" role="img" aria-labelledby="skmld-chart-title skmld-chart-desc">'+
      '<title id="skmld-chart-title">合成样例的模型评分分布</title><desc id="skmld-chart-desc">蓝色柱表示真实阳性记录在各评分区间的数量，紫色柱表示真实阴性记录。竖线是当前分类阈值，分数达到或超过阈值会预测为阳性。</desc>'+
      '<line class="skmld-zero" x1="38" y1="108" x2="615" y2="108"/>'+bars.join('')+
      '<line class="skmld-threshold" data-ml-threshold-line x1="'+thresholdX+'" y1="24" x2="'+thresholdX+'" y2="190"/>'+
      '<text class="skmld-threshold-label" x="'+Math.min(570,Math.max(80,thresholdX))+'" y="17" text-anchor="middle">阈值 '+result.current.threshold.toFixed(2)+'</text>'+
      '<text class="skmld-axis-title" x="327" y="224" text-anchor="middle">模型评分（0 = 低风险倾向，1 = 高风险倾向）</text>'+
      '<text class="skmld-axis-title" x="8" y="91">阳性</text><text class="skmld-axis-title" x="8" y="155">阴性</text></svg>';
  }
  function outputHtml(result){
    const c=result.current,b=result.best;
    return '<div class="skmld-metrics">'+
      '<article><span>精确率 Precision</span><strong data-ml-metric="precision">'+percent(c.precision)+'</strong><small>预测阳性中有多少是真的</small></article>'+
      '<article><span>召回率 Recall</span><strong data-ml-metric="recall">'+percent(c.recall)+'</strong><small>真实阳性中识别出多少</small></article>'+
      '<article><span>F1 分数</span><strong data-ml-metric="f1">'+percent(c.f1)+'</strong><small>精确率与召回率的调和平均</small></article>'+
      '<article><span>加权误判成本</span><strong data-ml-metric="cost">'+integer(c.weightedCost)+'</strong><small>FP × '+result.fpCost+' + FN × '+result.fnCost+'</small></article></div>'+
      '<div class="skmld-analysis-grid"><section class="skmld-panel"><div class="skmld-panel-heading"><span>01 / SCORE DISTRIBUTION</span><strong>评分分布与阈值</strong></div>'+
      '<div class="skmld-legend"><span><i class="skmld-legend-positive"></i>真实阳性</span><span><i class="skmld-legend-negative"></i>真实阴性</span><span><i class="skmld-legend-threshold"></i>当前阈值</span></div>'+chart(result)+
      '<p class="skmld-explain">竖线右侧会被模型判为阳性。两类分数分布重叠，因此任何单一阈值都会在误报与漏报之间取舍。</p></section>'+
      '<section class="skmld-panel"><div class="skmld-panel-heading"><span>02 / CONFUSION MATRIX</span><strong>混淆矩阵</strong></div>'+
      '<table class="skmld-matrix"><thead><tr><th>真实 / 预测</th><th>预测阳性</th><th>预测阴性</th></tr></thead><tbody>'+
      '<tr><th>真实阳性</th><td class="skmld-cell-positive"><strong data-ml-tp>'+c.tp+'</strong><small>TP · 真阳性</small></td><td class="skmld-cell-miss"><strong data-ml-fn>'+c.fn+'</strong><small>FN · 漏报</small></td></tr>'+
      '<tr><th>真实阴性</th><td class="skmld-cell-false"><strong data-ml-fp>'+c.fp+'</strong><small>FP · 误报</small></td><td class="skmld-cell-correct"><strong data-ml-tn>'+c.tn+'</strong><small>TN · 真阴性</small></td></tr>'+
      '</tbody></table>'+
      '<div class="skmld-best"><span>当前误判成本下的最低成本阈值</span><strong data-ml-best-threshold>'+b.threshold.toFixed(2)+'</strong><small>样例成本 '+b.weightedCost+' · 当前阈值成本 <b data-ml-current-cost>'+c.weightedCost+'</b></small></div>'+
      '<p class="skmld-explain">最低成本阈值仅在这组固定合成评分和你设定的误判成本下成立；不能直接作为真实设备或业务系统的部署阈值。</p></section></div>'+
      '<p class="skmld-current" data-ml-current-summary>当前阈值 '+c.threshold.toFixed(2)+'：识别出 '+c.tp+' 条真实阳性，漏报 '+c.fn+' 条；误报 '+c.fp+' 条。</p>';
  }
  function render(){
    const initial=calculate({threshold:0.5,fpCost:1,fnCost:5});
    return '<section class="skp-ml-decision-lab" data-ml-decision-lab aria-labelledby="skmld-title">'+
      '<header class="skmld-head"><div><span>MODEL DECISION / THRESHOLD LAB</span><h5 id="skmld-title">阈值不是越高越好：误报、漏报与代价实验</h5>'+
      '<p>移动阈值，观察模型如何在误报（FP）和漏报（FN）之间权衡。底层使用 100 条固定的合成评分样例，保证每次实验可复现。</p></div><span class="skmld-local-tag">LOCAL SIMULATION</span></header>'+
      '<div class="skmld-controls">'+
      '<label>分类阈值 <output data-ml-value="threshold">0.50</output><input type="range" min="0.05" max="0.95" step="0.01" value="0.50" data-ml-field="threshold"></label>'+
      '<label>误报成本 FP <output data-ml-value="fpCost">1</output><input type="range" min="1" max="10" step="1" value="1" data-ml-field="fpCost"></label>'+
      '<label>漏报成本 FN <output data-ml-value="fnCost">5</output><input type="range" min="1" max="10" step="1" value="5" data-ml-field="fnCost"></label>'+
      '<button type="button" data-ml-reset>重置实验</button></div>'+
      '<div class="skmld-output" data-ml-output aria-live="polite">'+outputHtml(initial)+'</div>'+
      '<footer class="skmld-foot"><strong>数据与模型边界</strong><span>合成教学数据：30 条阳性、70 条阴性；评分是固定演示值，不是医疗、金融或工业实测数据。加权成本用于展示决策逻辑，不构成真实场景的风险定价或阈值建议。</span></footer></section>';
  }
  function readValues(rootElement){
    const values={};
    rootElement.querySelectorAll('[data-ml-field]').forEach(field=>{values[field.dataset.mlField]=Number(field.value);});
    return values;
  }
  function refresh(rootElement){
    const result=calculate(readValues(rootElement));
    const output=rootElement.querySelector('[data-ml-output]');
    if(output)output.innerHTML=outputHtml(result);
    rootElement.querySelectorAll('[data-ml-value]').forEach(node=>{
      const key=node.dataset.mlValue,value=key==='threshold'?result.current.threshold.toFixed(2):String(result[key]);
      node.textContent=value;
    });
    return result;
  }
  function mount(container){
    if(!container||typeof container.querySelectorAll!=='function')return false;
    const roots=[];
    if(typeof container.matches==='function'&&container.matches('[data-ml-decision-lab]'))roots.push(container);
    container.querySelectorAll('[data-ml-decision-lab]').forEach(node=>roots.push(node));
    roots.forEach(node=>{
      if(MOUNTED.has(node))return;
      MOUNTED.add(node);
      node.addEventListener('input',event=>{
        if(event.target&&event.target.matches('[data-ml-field]'))refresh(node);
      });
      node.addEventListener('click',event=>{
        const reset=event.target&&event.target.closest('[data-ml-reset]');
        if(!reset)return;
        node.querySelectorAll('[data-ml-field]').forEach(field=>{
          field.value=field.dataset.mlField==='threshold'?'0.50':field.dataset.mlField==='fpCost'?'1':'5';
        });
        refresh(node);
      });
    });
    return true;
  }
  root.PennyScienceMlDecisionLab=Object.freeze({
    version:'1.0.0',totalSamples:DATA.length,positiveSamples:POSITIVE_SCORES.length,
    calculate,render,mount
  });
})(window);
