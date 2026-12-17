/* Penny Science investigation notebook v1.
 * A topic-specific hypothesis -> parameter intervention -> model observation -> learner judgement loop.
 * Every result is a deterministic teaching-model output, never a measured experiment.
 */
(function(root){
  'use strict';
  const STORAGE_KEY='penny-science-investigation-notebook-v1';
  const MAX_RECORDS=400;
  const MAX_PER_TOPIC=24;
  const EXPECTATIONS=Object.freeze(['increase','decrease','nonlinear','stable','uncertain']);
  const JUDGEMENTS=Object.freeze(['supported','partial','refuted','inconclusive']);
  const TOPICS=Object.freeze({
    functions:{name:'函数与变化',question:'保持模型类型不变，改变自变量 x。输出 y 的变化是否始终保持同一比例？',focus:'斜率与函数值'},
    statistics:{name:'统计推断',question:'逐步增加样本量 n。标准误和区间宽度会怎样变化？样本代表性会因此自动提高吗？',focus:'标准误与区间宽度'},
    calculus:{name:'微积分',question:'沿曲线移动切点。割线斜率如何逼近切线斜率？哪些位置变化更快？',focus:'切线斜率'},
    mechanics:{name:'力学与运动',question:'固定初速度，只改变发射角。射程何时增大、何时减小？45° 是否总是最优？',focus:'射程与飞行时间'},
    energy:{name:'能量守恒',question:'固定系统做功 W，只增加传入热量 Q。内能变化 ΔU 会如何响应？',focus:'内能变化'},
    circuits:{name:'电路分析',question:'固定电源电压，逐步增加串联总电阻。电流与各元件电压降怎样变化？',focus:'电流与电压分配'},
    reactions:{name:'化学反应',question:'提高温度或改变初始浓度。反应速率曲线的初始斜率和衰减过程怎样改变？',focus:'反应速率'},
    electrochem:{name:'电化学',question:'改变反应商 Q。电池电势会怎样响应？温度变化是否改变响应幅度？',focus:'电池电势'},
    kinetics:{name:'化学动力学',question:'逐步提高活化能，同时保持温度不变。速率常数会怎样变化？',focus:'速率常数'},
    cell:{name:'细胞与遗传',question:'增加核糖体数量但保持转录效率不变。模型中的蛋白质产出怎样改变？',focus:'蛋白质产出'},
    ecosystem:{name:'生态系统',question:'降低营养级传递效率。更高营养级可获得的能量会怎样变化？',focus:'营养级能量'},
    evolution:{name:'生物进化',question:'改变初始等位基因频率或选择系数。经过多代后，频率变化方向是否一致？',focus:'等位基因频率'},
    algorithms:{name:'算法与计算',question:'把目标值从数组一端逐渐移向另一端。二分查找每一步如何缩小搜索区间？',focus:'比较次数与区间收缩'},
    ml:{name:'机器学习',question:'改变模型复杂度和训练数据比例。训练表现与泛化表现是否同步改善？',focus:'训练误差与泛化误差'},
    'data-structures':{name:'数据结构',question:'对相同操作序列分别使用栈和队列。元素输出顺序会有什么差异？',focus:'出队顺序'},
    climate:{name:'气候系统',question:'分别改变反照率与辐射强迫。地球系统吸收的净能量如何变化？',focus:'净辐射收支'},
    remote:{name:'遥感科学',question:'保持近红外反射率不变，增加红光反射率。NDVI 会怎样变化？',focus:'NDVI'},
    hydrology:{name:'水文地理',question:'固定蒸散和径流，只增加降水。流域水储量变化如何响应？',focus:'水量平衡'},
    materials:{name:'材料科学',question:'改变孔隙率与颗粒尺度。模型中的相对渗透趋势如何变化？',focus:'孔隙网络与渗透'},
    systems:{name:'系统工程',question:'提高比例增益 Kp。响应速度提升的同时，稳态误差和超调会怎样变化？',focus:'响应与稳态误差'},
    fuelcell:{name:'燃料电池',question:'固定工作温度，逐渐提高电流密度。单电池电压和功率密度如何变化？',focus:'极化与功率密度'},
    solar:{name:'天体轨道',question:'固定恒星质量，增加轨道半长轴。公转周期会按什么规律变化？',focus:'轨道周期'},
    stars:{name:'恒星物理',question:'提高恒星有效温度但保持半径不变。峰值波长与相对光度怎样变化？',focus:'峰值波长与光度'},
    exoplanets:{name:'系外行星',question:'固定恒星半径，增加行星半径。凌日深度和光变曲线幅度如何变化？',focus:'凌日深度'}
  });
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const esc=value=>String(value==null?'':value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function validText(value,min,max){return typeof value==='string'&&value.trim().length>=min&&value.length<=max;}
  function normalizeRecord(value){
    if(!value||typeof value!=='object'||!own(TOPICS,value.topicId))throw new TypeError('探究记录主题无效。');
    if(!validText(value.id,3,120)||!Number.isFinite(Date.parse(value.createdAt)))throw new TypeError('探究记录标识或时间无效。');
    if(!validText(value.hypothesis,8,280))throw new TypeError('假设至少需要 8 个字符，最多 280 个字符。');
    if(!EXPECTATIONS.includes(value.expectation))throw new TypeError('预测关系无效。');
    if(!JUDGEMENTS.includes(value.judgement))throw new TypeError('结论判断无效。');
    if(!validText(value.interpretation,12,600))throw new TypeError('观察解释至少需要 12 个字符，最多 600 个字符。');
    const sourceParameters=value.parameters&&typeof value.parameters==='object'?value.parameters:{};
    const parameterKeys=Object.keys(sourceParameters);
    if(parameterKeys.length<1||parameterKeys.length>8)throw new TypeError('模型参数快照数量无效。');
    const parameters={};
    parameterKeys.forEach(key=>{
      if(!/^[a-z][a-z0-9-]{0,30}$/i.test(key)||!Number.isFinite(sourceParameters[key]))throw new TypeError('模型参数快照包含无效值。');
      parameters[key]=Number(sourceParameters[key]);
    });
    if(!Array.isArray(value.metrics)||value.metrics.length<1||value.metrics.length>8)throw new TypeError('模型指标快照无效。');
    const metrics=value.metrics.map(row=>{
      if(!Array.isArray(row)||row.length!==2||!validText(String(row[0]),1,80)||!validText(String(row[1]),1,100))throw new TypeError('模型指标快照格式无效。');
      return [String(row[0]),String(row[1])];
    });
    if(!validText(value.insight,1,600))throw new TypeError('模型解释快照无效。');
    return Object.freeze({
      id:value.id,topicId:value.topicId,createdAt:new Date(value.createdAt).toISOString(),
      hypothesis:value.hypothesis.trim(),expectation:value.expectation,judgement:value.judgement,
      interpretation:value.interpretation.trim(),parameters:Object.freeze(parameters),
      metrics:Object.freeze(metrics.map(row=>Object.freeze(row))),insight:value.insight.trim()
    });
  }
  function storage(){
    try{return root.localStorage||null;}catch(_){return null;}
  }
  function readStrict(){
    const store=storage();
    if(!store)throw new Error('浏览器本地存储不可用，探究记录暂不可读取。');
    let raw;
    try{raw=store.getItem(STORAGE_KEY);}catch(_){throw new Error('浏览器拒绝读取探究记录；原始数据未更改。');}
    if(raw===null)return [];
    let parsed;
    try{parsed=JSON.parse(raw);}catch(_){throw new Error('探究记录 JSON 已损坏；为保护原始数据，系统已停止写入。');}
    if(!parsed||parsed.schemaVersion!==1||!Array.isArray(parsed.records)||parsed.records.length>MAX_RECORDS){
      throw new Error('探究记录结构或版本无效；为保护原始数据，系统已停止写入。');
    }
    return parsed.records.map(normalizeRecord);
  }
  function readTopic(topicId){
    if(!own(TOPICS,topicId))throw new RangeError('未知的探究主题。');
    return readStrict().filter(row=>row.topicId===topicId);
  }
  function save(input){
    const rows=readStrict();
    const createdAt=input&&input.createdAt?input.createdAt:new Date().toISOString();
    const record=normalizeRecord({
      id:'sin-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),
      topicId:input.topicId,createdAt,hypothesis:input.hypothesis,expectation:input.expectation,
      judgement:input.judgement,interpretation:input.interpretation,parameters:input.parameters,
      metrics:input.metrics,insight:input.insight
    });
    const next=rows.filter(row=>row.topicId!==record.topicId).concat(record);
    const trimmed=next.slice(-MAX_RECORDS);
    const perTopic=trimmed.filter(row=>row.topicId===record.topicId);
    const retainedIds=new Set(perTopic.slice(-MAX_PER_TOPIC).map(row=>row.id));
    const bounded=trimmed.filter(row=>row.topicId!==record.topicId||retainedIds.has(row.id));
    const store=storage();
    try{store.setItem(STORAGE_KEY,JSON.stringify({schemaVersion:1,updatedAt:new Date().toISOString(),records:bounded}));}
    catch(_){throw new Error('探究记录保存失败；请检查本机存储空间。');}
    return record;
  }
  function render(topicId){
    if(!own(TOPICS,topicId))return '';
    const topic=TOPICS[topicId];
    return '<section class="sin-panel" data-investigation-notebook data-investigation-topic="'+esc(topicId)+'" aria-label="本课探究实验记录本">'+
      '<header class="sin-header"><div><span class="sin-eyebrow">HYPOTHESIS → INTERVENTION → EVIDENCE</span><h5>科学探究记录本</h5><p>先写出假设，再操作模型；最后记录参数、模型输出和你的解释。</p></div><span class="sin-scope">LOCAL MODEL</span></header>'+
      '<div class="sin-question"><span>本课探究问题</span><strong>'+esc(topic.question)+'</strong><small>观察焦点：'+esc(topic.focus)+' · 不是实测实验数据</small></div>'+
      '<div class="sin-form-grid"><label class="sin-field sin-field--wide"><span>01 / 我的假设</span><textarea rows="2" maxlength="280" data-sin-hypothesis placeholder="例如：当……增加时，我预测……，因为……"></textarea></label>'+
      '<label class="sin-field"><span>02 / 预期关系</span><select data-sin-expectation><option value="increase">增加</option><option value="decrease">减少</option><option value="nonlinear">非线性 / 存在转折</option><option value="stable">基本不变</option><option value="uncertain">暂不确定</option></select></label>'+
      '<label class="sin-field"><span>03 / 运行后的判断</span><select data-sin-judgement><option value="supported">支持原假设</option><option value="partial">部分支持</option><option value="refuted">不支持 / 被反驳</option><option value="inconclusive">证据不足</option></select></label>'+
      '<label class="sin-field sin-field--wide"><span>04 / 观察与解释</span><textarea rows="3" maxlength="600" data-sin-interpretation placeholder="记录你改变了哪些参数、图像或数值怎样变化、是否存在模型假设限制……"></textarea></label></div>'+
      '<div class="sin-live"><div class="sin-live-heading"><b>当前模型快照</b><span>随上方滑块实时更新</span></div><div class="sin-metrics" data-sin-metrics></div><p data-sin-insight></p><div class="sin-parameters" data-sin-parameters></div></div>'+
      '<div class="sin-actions"><button type="button" data-sin-save>保存本次探究</button><button type="button" data-sin-compare disabled>对比最近两次</button><button type="button" data-sin-export>导出本课 JSON</button><span data-sin-status role="status" aria-live="polite">先填写假设，再调整上方动态模型。</span></div>'+
      '<div class="sin-compare" data-sin-compare-output hidden></div><div class="sin-history"><div class="sin-history-heading"><b>本课探究历史</b><span data-sin-count>0 条记录</span></div><ol data-sin-history></ol></div>'+
      '<p class="sin-integrity">数据边界：这里保存的是你对本地确定性教学模型的操作与解释，不是实验室测量值；模型的简化假设不会因保存记录而消失。</p></section>';
  }
  function parametersFor(panel){
    const lesson=panel.closest('.skp-full-lesson');
    const lab=lesson&&lesson.querySelector('[data-dynamic-topic="'+panel.dataset.investigationTopic+'"]');
    if(!lab)throw new Error('本课动态模型未加载，无法生成真实参数快照。');
    const parameters={};
    lab.querySelectorAll('[data-dv-field]').forEach(field=>{
      const value=Number(field.value);
      if(!Number.isFinite(value))throw new Error('模型参数包含无效数值。');
      parameters[field.dataset.dvField]=value;
    });
    return {lab,parameters};
  }
  function makeNode(tag,className,text){
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined)node.textContent=String(text);
    return node;
  }
  function updatePreview(panel){
    const metrics=panel.querySelector('[data-sin-metrics]');
    const insight=panel.querySelector('[data-sin-insight]');
    const parameterLine=panel.querySelector('[data-sin-parameters]');
    try{
      const snapshot=parametersFor(panel);
      const engine=root.PennyScienceDynamicVisuals;
      if(!engine||typeof engine.compute!=='function')throw new Error('动态模型计算引擎不可用。');
      const result=engine.compute(panel.dataset.investigationTopic,snapshot.parameters);
      if(!result||!Array.isArray(result.metrics))throw new Error('模型未返回可用指标。');
      metrics.replaceChildren();
      result.metrics.forEach(row=>{
        const metric=makeNode('div','sin-metric');
        metric.append(makeNode('span','',row[0]),makeNode('b','',row[1]));
        metrics.append(metric);
      });
      insight.textContent=result.insight;
      parameterLine.textContent='本次参数：'+Object.entries(snapshot.parameters).map(pair=>pair[0]+' = '+pair[1]).join(' · ');
      panel.dataset.sinReady='true';
      panel.__sinSnapshot={parameters:snapshot.parameters,metrics:result.metrics,insight:result.insight};
    }catch(error){
      metrics.replaceChildren();
      insight.textContent=String(error&&error.message||error);
      parameterLine.textContent='参数快照不可用';
      panel.dataset.sinReady='false';
      panel.__sinSnapshot=null;
    }
  }
  function renderHistory(panel){
    const list=panel.querySelector('[data-sin-history]');
    const count=panel.querySelector('[data-sin-count]');
    const compareButton=panel.querySelector('[data-sin-compare]');
    const rows=readTopic(panel.dataset.investigationTopic).slice().reverse();
    list.replaceChildren();
    count.textContent=rows.length+' 条记录';
    compareButton.disabled=rows.length<2;
    rows.slice(0,4).forEach(row=>{
      const item=makeNode('li','sin-history-item');
      item.append(
        makeNode('time','',new Date(row.createdAt).toLocaleString()),
        makeNode('strong','',row.hypothesis),
        makeNode('span','', '预测：'+row.expectation+' · 判断：'+row.judgement),
        makeNode('small','',row.interpretation)
      );
      list.append(item);
    });
    if(!rows.length)list.append(makeNode('li','sin-history-empty','尚无记录。完成一次参数干预后，把你的解释保存下来。'));
  }
  function compareLatest(panel){
    const rows=readTopic(panel.dataset.investigationTopic);
    const target=panel.querySelector('[data-sin-compare-output]');
    target.replaceChildren();
    if(rows.length<2){target.hidden=false;target.textContent='至少保存两次实验记录后才能比较。';return;}
    const before=rows[rows.length-2],after=rows[rows.length-1];
    target.hidden=false;
    target.append(makeNode('b','sin-compare-title','最近两次模型输出对比'));
    target.append(makeNode('p','',new Date(before.createdAt).toLocaleString()+' → '+new Date(after.createdAt).toLocaleString()));
    const table=makeNode('div','sin-compare-grid');
    before.metrics.forEach((metric,index)=>{
      const next=after.metrics.find(row=>row[0]===metric[0])||after.metrics[index];
      if(!next)return;
      const row=makeNode('div','sin-compare-row');
      row.append(makeNode('span','',metric[0]),makeNode('b','',metric[1]+' → '+next[1]));
      const a=Number.parseFloat(metric[1]),b=Number.parseFloat(next[1]);
      if(Number.isFinite(a)&&Number.isFinite(b))row.append(makeNode('small','', '变化量 Δ '+(b-a>=0?'+':'')+(b-a).toFixed(3)));
      table.append(row);
    });
    target.append(table,makeNode('small','sin-compare-note','仅比较同名模型输出；单位应保持一致。参数改变不证明因果关系，仍需检查模型假设。'));
  }
  function exportTopic(panel){
    const rows=readTopic(panel.dataset.investigationTopic);
    if(!rows.length)throw new Error('本课尚无可导出的探究记录。');
    const payload={format:'penny-science-investigation-notebook',schemaVersion:1,exportedAt:new Date().toISOString(),scope:'current-browser-device',topicId:panel.dataset.investigationTopic,topicName:TOPICS[panel.dataset.investigationTopic].name,recordCount:rows.length,records:rows};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const link=makeNode('a');
    link.href=url;
    link.download='penny-investigation-'+panel.dataset.investigationTopic+'.json';
    link.hidden=true;
    document.body.append(link);
    link.click();
    link.remove();
    root.setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function mount(container){
    if(!container||!container.querySelectorAll)return 0;
    const panels=container.matches&&container.matches('[data-investigation-notebook]')?[container]:Array.from(container.querySelectorAll('[data-investigation-notebook]'));
    let mounted=0;
    panels.forEach(panel=>{
      if(panel.dataset.sinMounted==='true')return;
      panel.dataset.sinMounted='true';mounted++;
      const status=panel.querySelector('[data-sin-status]');
      const saveButton=panel.querySelector('[data-sin-save]');
      const eventRoot=panel.closest('.skp-full-lesson')||panel;
      eventRoot.addEventListener('input',event=>{
        if(event.target.matches('[data-dv-field]'))updatePreview(panel);
      });
      eventRoot.addEventListener('change',event=>{
        if(event.target.matches('[data-dv-field]'))updatePreview(panel);
      });
      saveButton.addEventListener('click',()=>{
        try{
          if(panel.dataset.sinReady!=='true'||!panel.__sinSnapshot)throw new Error('模型快照不可用，请先检查上方模型。');
          const hypothesis=panel.querySelector('[data-sin-hypothesis]').value;
          const interpretation=panel.querySelector('[data-sin-interpretation]').value;
          const record=save({
            topicId:panel.dataset.investigationTopic,hypothesis,
            expectation:panel.querySelector('[data-sin-expectation]').value,
            judgement:panel.querySelector('[data-sin-judgement]').value,
            interpretation,parameters:panel.__sinSnapshot.parameters,
            metrics:panel.__sinSnapshot.metrics,insight:panel.__sinSnapshot.insight
          });
          status.textContent='已保存 '+new Date(record.createdAt).toLocaleString()+'；参数与模型输出已一并记录。';
          renderHistory(panel);
        }catch(error){status.textContent=String(error&&error.message||error);}
      });
      panel.querySelector('[data-sin-compare]').addEventListener('click',()=>compareLatest(panel));
      panel.querySelector('[data-sin-export]').addEventListener('click',()=>{
        try{exportTopic(panel);status.textContent='本课探究记录 JSON 已生成。';}
        catch(error){status.textContent=String(error&&error.message||error);}
      });
      updatePreview(panel);
      try{renderHistory(panel);}catch(error){status.textContent=String(error&&error.message||error);panel.dataset.sinStorageLocked='true';}
    });
    return mounted;
  }
  root.PennyScienceInvestigationNotebook=Object.freeze({
    version:'1.0.0',topicIds:Object.freeze(Object.keys(TOPICS)),topics:TOPICS,
    readStrict,readTopic,save,render,mount,normalizeRecord
  });
})(typeof window!=='undefined'?window:globalThis);
