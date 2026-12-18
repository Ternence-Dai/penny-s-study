/* Penny Science Inquiry Studio v1.
 * Four linked quantitative investigations: energy -> reaction stoichiometry ->
 * electrochemical charge transfer -> PEM stack sizing.
 * All values are local teaching-model inputs; no learner data leaves the browser.
 */
(function (root) {
  'use strict';

  const FARADAY = 96485.33212;
  const SILVER_MOLAR_MASS = 107.8682;
  const TOPICS = Object.freeze(['energy', 'reactions', 'electrochem', 'fuelcell']);
  const DEFINITIONS = Object.freeze({
    energy: {
      title: '能量收支：系统究竟储存了多少能量？',
      family: 'PHYSICS / FIRST-LAW INVESTIGATION',
      question: '先判断：吸收热量 Q=600 kJ、系统对外做功 W=350 kJ 时，系统内能如何变化？',
      prediction: [{id:'increase',label:'内能增加'},{id:'steady',label:'内能不变'},{id:'decrease',label:'内能减少'}],
      initial: {heat:600, work:350},
      fields: [
        ['heat','传入系统的热量 Q',0,1200,10,600,'kJ'],
        ['work','系统对外做功 W',0,1000,10,350,'kJ']
      ],
      expected: values => values.heat-values.work>1e-9?'increase':values.heat-values.work< -1e-9?'decrease':'steady',
      compute: values => {
        const deltaU=values.heat-values.work;
        return {
          values, metrics:[
            ['传入热量 Q',fmt(values.heat,0)+' kJ'],
            ['系统做功 W',fmt(values.work,0)+' kJ'],
            ['内能变化 ΔU',(deltaU>0?'+':'')+fmt(deltaU,0)+' kJ']
          ],
          formula:'ΔU = Q − W = '+fmt(values.heat,0)+' − '+fmt(values.work,0)+' = '+fmt(deltaU,0)+' kJ',
          insight:deltaU>0?'输入系统的热量大于系统对外做功，差额留在系统内能中。':deltaU<0?'系统对外做功大于吸收热量，系统内能减少。':'热量输入与系统对外做功相等，按当前边界与符号约定，内能净变化为零。',
          outcome:deltaU>0?'内能增加':deltaU<0?'内能减少':'内能不变',
          chart:{kind:'balance',left:values.heat,right:values.work,net:deltaU}
        };
      },
      explain:'说明 Q、W 的方向约定，再解释为什么 ΔU 的正负取决于两者差值。',
      boundary:'采用 Q>0 表示热量进入系统、W>0 表示系统对外做功的约定。该模型只演示第一定律的能量收支，不代表真实设备的实测热效率。'
    },
    reactions: {
      title: '反应计量：谁先耗尽，谁决定产量？',
      family: 'CHEMISTRY / LIMITING-REAGENT INVESTIGATION',
      question: '先判断：反应 2H₂ + O₂ → 2H₂O，若有 4.0 mol H₂ 和 1.5 mol O₂，哪一种反应物是限量试剂？',
      prediction: [{id:'hydrogen',label:'氢气 H₂'},{id:'oxygen',label:'氧气 O₂'},{id:'balanced',label:'恰好按比例完全反应'}],
      initial: {hydrogen:4, oxygen:1.5},
      fields: [
        ['hydrogen','氢气 H₂',0.1,8,0.1,4,'mol'],
        ['oxygen','氧气 O₂',0.1,8,0.1,1.5,'mol']
      ],
      expected: values => {
        const h=values.hydrogen/2, o=values.oxygen;
        return Math.abs(h-o)<1e-9?'balanced':h<o?'hydrogen':'oxygen';
      },
      compute: values => {
        const extent=Math.min(values.hydrogen/2,values.oxygen);
        const hLeft=values.hydrogen-2*extent;
        const oLeft=values.oxygen-extent;
        const limiting=Math.abs(hLeft)<1e-9&&Math.abs(oLeft)<1e-9?'balanced':hLeft>1e-9?'oxygen':'hydrogen';
        return {
          values,limitingReagent:limiting,extentMol:extent,waterMol:2*extent,
          hydrogenLeftMol:Math.max(0,hLeft),oxygenLeftMol:Math.max(0,oLeft),
          metrics:[
            ['限量试剂',limiting==='balanced'?'按比例恰好':limiting==='oxygen'?'氧气 O₂':'氢气 H₂'],
            ['理论生成水',fmt(2*extent,2)+' mol'],
            ['剩余氢气',fmt(Math.max(0,hLeft),2)+' mol'],
            ['剩余氧气',fmt(Math.max(0,oLeft),2)+' mol']
          ],
          formula:'反应进度 ξ = min(n(H₂)/2, n(O₂)) = '+fmt(extent,2)+' mol；n(H₂O)=2ξ = '+fmt(2*extent,2)+' mol',
          insight:limiting==='balanced'?'两种反应物刚好满足 2:1 的计量比例，没有理论剩余反应物。':limiting==='oxygen'?'氧气先耗尽。氢气消耗量是氧气的两倍，因此仍会剩余一部分氢气。':'氢气先耗尽。按 2:1 的计量比例，部分氧气不会参与反应。',
          outcome:limiting==='balanced'?'恰好按比例':limiting==='oxygen'?'氧气是限量试剂':'氢气是限量试剂',
          chart:{kind:'stoichiometry',h:values.hydrogen,o:values.oxygen,hLeft:Math.max(0,hLeft),oLeft:Math.max(0,oLeft),water:2*extent}
        };
      },
      explain:'指出反应计量系数 2:1，并用 n(H₂)/2 与 n(O₂) 的比较说明限量试剂如何决定理论产量。',
      boundary:'假设反应按给定方程式完全进行，不考虑副反应、纯度、传质、转化不完全与分离损失。理论产量不是实验实得产量。'
    },
    electrochem: {
      title: '法拉第定律：电流如何转化为物质量？',
      family: 'ELECTROCHEMISTRY / FARADAY-LAW INVESTIGATION',
      question: '先判断：在电流效率不变、沉积反应不变且时间不变时，把电流从 0.50 A 增加到 1.00 A，银沉积质量会怎样变化？',
      prediction: [{id:'double',label:'约增加到 2 倍'},{id:'same',label:'基本不变'},{id:'half',label:'约减少到一半'}],
      initial: {current:0.5, time:1930, efficiency:100},
      fields: [
        ['current','电流 I',0.1,2,0.05,0.5,'A'],
        ['time','通电时间 t',100,3600,10,1930,'s'],
        ['efficiency','电流效率 η',50,100,1,100,'%']
      ],
      expected: () => 'double',
      compute: values => {
        const charge=values.current*values.time;
        const electronMol=charge/FARADAY;
        const silverMass=electronMol* SILVER_MOLAR_MASS * values.efficiency/100;
        return {
          values,chargeC:charge,electronMol,silverMassG:silverMass,
          metrics:[
            ['电量 Q',fmt(charge,1)+' C'],
            ['电子物质的量',fmt(electronMol,5)+' mol'],
            ['理论银沉积量',fmt(silverMass,3)+' g'],
            ['电流效率',fmt(values.efficiency,0)+' %']
          ],
          formula:'m(Ag) = I·t·M(Ag)·η/F = '+fmt(silverMass,3)+' g',
          insight:'电量 Q=I·t。Ag⁺ + e⁻ → Ag，每 1 mol 电子对应 1 mol 银；效率 η 用于修正副反应等造成的电流损失。',
          outcome:'当前参数下理论银沉积量为 '+fmt(silverMass,3)+' g',
          chart:{kind:'electrons',charge:charge,efficiency:values.efficiency,mass:silverMass}
        };
      },
      explain:'从 Q=It 出发，说明电子物质的量、银离子电子计量比和电流效率如何共同决定沉积质量。',
      boundary:'假设阴极反应为 Ag⁺+e⁻→Ag，法拉第常数 F=96485.33212 C/mol，银摩尔质量 107.8682 g/mol。计算值是给定效率下的理论沉积量，不是实测称量结果。'
    },
    fuelcell: {
      title: 'PEM 电堆：从单电池工作点到系统输出',
      family: 'ENGINEERING / PEM STACK SIZING',
      question: '先判断：单电池工作电压不变时，为达到更高的目标堆电压，串联单电池数量应如何变化？',
      prediction: [{id:'increase',label:'串联单电池数量增加'},{id:'same',label:'数量不变'},{id:'decrease',label:'数量减少'}],
      initial: {cellVoltage:0.65, targetVoltage:48, current:20},
      fields: [
        ['cellVoltage','单电池工作电压',0.3,0.9,0.01,0.65,'V'],
        ['targetVoltage','目标堆电压',24,120,1,48,'V'],
        ['current','堆电流',1,50,1,20,'A']
      ],
      expected: () => 'increase',
      compute: values => {
        const cells=Math.ceil(values.targetVoltage/values.cellVoltage);
        const stackVoltage=cells*values.cellVoltage;
        const power=stackVoltage*values.current;
        return {
          values,seriesCells:cells,idealStackVoltageV:stackVoltage,idealPowerW:power,
          metrics:[
            ['最少串联单电池数',String(cells)+' 节'],
            ['理想堆电压',fmt(stackVoltage,2)+' V'],
            ['设定堆电流',fmt(values.current,1)+' A'],
            ['理想电功率',fmt(power,1)+' W']
          ],
          formula:'N = ceil(V目标/V单电池) = '+cells+'；P理想 = N·V单电池·I = '+fmt(power,1)+' W',
          insight:'串联电压近似相加，串联电流相同。按输入的单电池工作电压计算最少节数，再估算理想电压与功率。',
          outcome:'当前练习假设下需要 '+cells+' 节串联单电池',
          chart:{kind:'stack',cells:cells,cellVoltage:values.cellVoltage,targetVoltage:values.targetVoltage,power:power}
        };
      },
      explain:'说明串联单电池数、单电池工作电压和堆电流分别影响什么，并指出真实堆功率还受到损失与工况限制。',
      boundary:'单电池工作电压由学习者输入，可替换为指定工况下的实测值。该计算假设串联单电池电压相同，未计入歧管、接触、电流分布、辅机、热管理和老化损失；不是电堆性能预测或测试报告。'
    }
  });

  function clamp(value,min,max){
    const number=Number(value);
    return Math.min(max,Math.max(min,Number.isFinite(number)?number:min));
  }
  function fmt(value,digits){return Number(value).toFixed(digits===undefined?2:digits);}
  function esc(value){
    return String(value==null?'':value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  function normalizeValues(topic, input){
    const definition=DEFINITIONS[topic];
    if(!definition)throw new RangeError('未知探究主题。');
    const source=input&&typeof input==='object'?input:{};
    const values={};
    definition.fields.forEach(field=>values[field[0]]=clamp(source[field[0]]===undefined?field[5]:source[field[0]],field[2],field[3]));
    return values;
  }
  function compute(topic,input){
    const definition=DEFINITIONS[topic];
    if(!definition)return null;
    return definition.compute(normalizeValues(topic,input));
  }
  function renderGraphic(topic,result){
    const chart=result.chart;
    if(chart.kind==='balance'){
      const width=Math.max(6,Math.min(260,chart.left/1200*260));
      const work=Math.max(6,Math.min(260,chart.right/1200*260));
      const sign=chart.net>=0?'+':'−';
      return '<svg viewBox="0 0 640 210" role="img" aria-label="热量输入与系统做功的能量收支图"><rect x="24" y="24" width="592" height="162" rx="20" fill="#f2f8ff"/><text x="48" y="57">进入系统 Q</text><rect x="48" y="76" width="'+width+'" height="24" rx="12" fill="#3d9cdb"/><text x="48" y="133">系统对外做功 W</text><rect x="48" y="148" width="'+work+'" height="24" rx="12" fill="#e5a34f"/><text x="380" y="100">ΔU '+sign+fmt(Math.abs(chart.net),0)+' kJ</text></svg>';
    }
    if(chart.kind==='stoichiometry'){
      const max=Math.max(chart.h,chart.o*2,0.1);
      const h=chart.h/max*260,o=chart.o*2/max*260,left=chart.hLeft/max*260;
      return '<svg viewBox="0 0 640 210" role="img" aria-label="氢氧反应的物质的量与剩余反应物"><rect x="24" y="24" width="592" height="162" rx="20" fill="#f2f8ff"/><text x="48" y="58">氢气 H₂（按计量系数 2）</text><rect x="48" y="74" width="'+h+'" height="22" rx="11" fill="#3d9cdb"/><rect x="'+(48+h-left)+'" y="74" width="'+left+'" height="22" rx="11" fill="#e6a44f"/><text x="48" y="135">氧气 O₂（换算为 2 倍计量尺度）</text><rect x="48" y="151" width="'+o+'" height="22" rx="11" fill="#36a98c"/></svg>';
    }
    if(chart.kind==='electrons'){
      return '<svg viewBox="0 0 640 210" role="img" aria-label="法拉第定律：电流和时间形成电量，电子对应银沉积"><rect x="24" y="24" width="592" height="162" rx="20" fill="#f2f8ff"/><circle cx="104" cy="105" r="42" fill="#d9ecfb" stroke="#3d9cdb" stroke-width="3"/><text x="104" y="101" text-anchor="middle">I × t</text><text x="104" y="122" text-anchor="middle" font-size="13">电量 Q</text><path d="M154 105H260" stroke="#3d9cdb" stroke-width="4" stroke-linecap="round"/><path d="M249 96L262 105L249 114" fill="none" stroke="#3d9cdb" stroke-width="4"/><circle cx="330" cy="105" r="42" fill="#e0f4ed" stroke="#36a98c" stroke-width="3"/><text x="330" y="110" text-anchor="middle">e⁻</text><path d="M380 105H486" stroke="#36a98c" stroke-width="4" stroke-linecap="round"/><path d="M475 96L488 105L475 114" fill="none" stroke="#36a98c" stroke-width="4"/><rect x="500" y="70" width="82" height="70" rx="14" fill="#fff0d8" stroke="#e5a34f" stroke-width="3"/><text x="541" y="101" text-anchor="middle">Ag</text><text x="541" y="121" text-anchor="middle" font-size="12">沉积</text><text x="320" y="174" text-anchor="middle" font-size="13">电量 → 电子物质的量 → 反应产物</text></svg>';
    }
    const shown=Math.min(20,chart.cells);
    const cells=Array.from({length:shown},(_,i)=>'<rect x="'+(38+(i%10)*57)+'" y="'+(46+Math.floor(i/10)*46)+'" width="46" height="28" rx="7" fill="#e0f4ed" stroke="#36a98c" stroke-width="2"/><text x="'+(61+(i%10)*57)+'" y="'+(64+Math.floor(i/10)*46)+'" font-size="11" text-anchor="middle">'+(i+1)+'</text>').join('');
    return '<svg viewBox="0 0 640 210" role="img" aria-label="质子交换膜燃料电池串联电堆示意图"><rect x="24" y="24" width="592" height="162" rx="20" fill="#f2f8ff"/>'+cells+'<text x="38" y="158">图中最多显示 20 节；实际计算节数：'+chart.cells+' 节</text><text x="38" y="178">单节 '+fmt(chart.cellVoltage,2)+' V · 目标 '+fmt(chart.targetVoltage,1)+' V</text></svg>';
  }
  function render(topicId){
    const definition=DEFINITIONS[topicId];
    if(!definition)return '';
    const result=compute(topicId,definition.initial);
    const predictionName='pi-prediction-'+topicId;
    const controls=definition.fields.map(field=>
      '<label class="pi-control" for="pi-'+topicId+'-'+field[0]+'">'+
        '<span><b>'+esc(field[1])+'</b><output data-inquiry-value="'+field[0]+'">'+fmt(field[5],field[4]<1?2:0)+' '+esc(field[6])+'</output></span>'+
        '<input id="pi-'+topicId+'-'+field[0]+'" type="range" data-inquiry-field="'+field[0]+'" min="'+field[2]+'" max="'+field[3]+'" step="'+field[4]+'" value="'+field[5]+'" disabled>'+
        '<small><i>'+field[2]+'</i><i>'+field[3]+' '+esc(field[6])+'</i></small></label>'
    ).join('');
    const predictions=definition.prediction.map(option=>
      '<label class="pi-prediction-option"><input type="radio" name="'+predictionName+'" value="'+option.id+'"><span>'+esc(option.label)+'</span></label>'
    ).join('');
    const metrics=result.metrics.map(metric=>
      '<article class="pi-metric"><span>'+esc(metric[0])+'</span><strong data-inquiry-metric="'+esc(metric[0])+'">'+esc(metric[1])+'</strong></article>'
    ).join('');
    return '<section class="penny-inquiry" data-inquiry-lab data-inquiry-topic="'+topicId+'" aria-label="'+esc(definition.title)+'">'+
      '<header class="pi-header"><div><span class="pi-eyebrow">'+esc(definition.family)+'</span><h5>'+esc(definition.title)+'</h5><p>先作出判断，再改变参数；模型会同步更新图形、计算结果与物理解释。</p></div><span class="pi-status" data-inquiry-status>WAITING / 待预测</span></header>'+
      '<div class="pi-flow" aria-label="探究流程"><span class="is-current">01 预测</span><i></i><span>02 操作</span><i></i><span>03 解释</span></div>'+
      '<section class="pi-prediction" aria-labelledby="pi-question-'+topicId+'"><div class="pi-section-head"><span>01 / BEFORE THE MODEL</span><b>先预测</b></div><h6 id="pi-question-'+topicId+'">'+esc(definition.question)+'</h6><fieldset><legend>选择你的判断</legend>'+predictions+'</fieldset><div class="pi-actions"><button type="button" data-inquiry-predict>提交预测并解锁实验</button><p data-inquiry-prediction-feedback role="status" aria-live="polite">先独立思考，再提交预测。模型参数暂时锁定。</p></div></section>'+
      '<section class="pi-experiment" data-inquiry-experiment aria-label="实时参数实验"><div class="pi-section-head"><span>02 / LIVE EXPERIMENT</span><b>现场计算</b></div><div class="pi-experiment-grid"><div class="pi-controls">'+controls+'</div><div class="pi-visual"><div class="pi-visual-heading"><span>MODEL OUTPUT / 本地计算模型</span><b data-inquiry-outcome>'+esc(result.outcome)+'</b></div><div data-inquiry-graphic>'+renderGraphic(topicId,result)+'</div><div class="pi-metrics" data-inquiry-metrics>'+metrics+'</div><div class="pi-equation"><span>计算关系 / FORMULA TRACE</span><strong data-inquiry-formula>'+esc(result.formula)+'</strong><p data-inquiry-insight>'+esc(result.insight)+'</p></div></div></div><p class="pi-lock-note" data-inquiry-lock-note>完成预测后，才能操作参数。每次调整都会重新计算。</p></section>'+
      '<section class="pi-explain" aria-label="解释与反思"><div class="pi-section-head"><span>03 / EXPLAIN THE MECHANISM</span><b>解释你的发现</b></div><p>'+esc(definition.explain)+'</p><label for="pi-note-'+topicId+'">我的因果解释 <small>临时草稿，仅保留在当前页面；不会自动评分或上传</small></label><textarea id="pi-note-'+topicId+'" data-inquiry-explanation rows="3" maxlength="1200" placeholder="用自己的话说明：改变哪个变量、结果如何变化、背后的关系是什么？"></textarea><div class="pi-actions"><button type="button" data-inquiry-explain-check>检查解释完整性</button><p data-inquiry-explain-feedback role="status" aria-live="polite">请在操作模型后，用自己的话解释变化原因。</p></div></section>'+
      '<footer class="pi-boundary"><b>模型边界 / MODEL BOUNDARY</b><p>'+esc(definition.boundary)+'</p></footer>'+
      '<nav class="pi-bridge" aria-label="跨课程探究路径"><span>KNOWLEDGE BRIDGE / 四步知识链</span><ol>'+[
        ['energy','能量收支','热力学第一定律'],['reactions','反应计量','守恒与限量试剂'],['electrochem','电化学','电量与电子转移'],['fuelcell','PEM 电堆','单电池与系统集成']
      ].map((item,index)=>'<li class="'+(item[0]===topicId?'is-current':'')+'"><b>0'+(index+1)+'</b><strong>'+item[1]+'</strong><small>'+item[2]+'</small></li>').join('')+'</ol></nav>'+
      '</section>';
  }
  function readValues(lab){
    const values={};
    lab.querySelectorAll('[data-inquiry-field]').forEach(field=>values[field.dataset.inquiryField]=Number(field.value));
    return values;
  }
  function updateLab(lab){
    const topic=lab.dataset.inquiryTopic;
    const definition=DEFINITIONS[topic];
    if(!definition)return;
    const values=normalizeValues(topic,readValues(lab));
    const result=definition.compute(values);
    const graphic=lab.querySelector('[data-inquiry-graphic]');
    const metrics=lab.querySelector('[data-inquiry-metrics]');
    if(graphic)graphic.innerHTML=renderGraphic(topic,result);
    if(metrics)metrics.innerHTML=result.metrics.map(metric=>
      '<article class="pi-metric"><span>'+esc(metric[0])+'</span><strong data-inquiry-metric="'+esc(metric[0])+'">'+esc(metric[1])+'</strong></article>'
    ).join('');
    const formula=lab.querySelector('[data-inquiry-formula]');
    const insight=lab.querySelector('[data-inquiry-insight]');
    const outcome=lab.querySelector('[data-inquiry-outcome]');
    if(formula)formula.textContent=result.formula;
    if(insight)insight.textContent=result.insight;
    if(outcome)outcome.textContent=result.outcome;
    definition.fields.forEach(field=>{
      const input=lab.querySelector('[data-inquiry-field="'+field[0]+'"]');
      const output=lab.querySelector('[data-inquiry-value="'+field[0]+'"]');
      if(input&&output)output.textContent=fmt(Number(input.value),field[4]<1?2:0)+' '+field[6];
    });
  }
  function mount(container){
    if(!container||!container.querySelectorAll)return 0;
    const labs=container.matches&&container.matches('[data-inquiry-lab]')?[container]:Array.from(container.querySelectorAll('[data-inquiry-lab]'));
    let mounted=0;
    labs.forEach(lab=>{
      if(lab.dataset.inquiryMounted==='true')return;
      lab.dataset.inquiryMounted='true';mounted++;
      lab.addEventListener('input',event=>{
        if(event.target.matches('[data-inquiry-field]')&&lab.dataset.inquiryPredicted==='true')updateLab(lab);
      });
      lab.addEventListener('click',event=>{
        const predict=event.target.closest('[data-inquiry-predict]');
        if(predict&&lab.contains(predict)){
          const chosen=lab.querySelector('input[name="pi-prediction-'+lab.dataset.inquiryTopic+'"]:checked');
          const definition=DEFINITIONS[lab.dataset.inquiryTopic];
          const feedback=lab.querySelector('[data-inquiry-prediction-feedback]');
          if(!chosen){if(feedback)feedback.textContent='请先选择一个预测，再解锁实验。';return;}
          const correct=chosen.value===definition.expected(normalizeValues(lab.dataset.inquiryTopic,definition.initial));
          lab.dataset.inquiryPredicted='true';
          lab.querySelectorAll('[data-inquiry-field]').forEach(field=>field.disabled=false);
          lab.querySelectorAll('.pi-prediction-option input').forEach(input=>input.disabled=true);
          predict.disabled=true;
          predict.textContent='预测已提交';
          const status=lab.querySelector('[data-inquiry-status]');
          if(status)status.textContent='PREDICTED / 已提交预测';
          if(feedback)feedback.textContent=(correct?'预测正确。':'预测与模型初始条件不一致。')+' '+definition.compute(normalizeValues(lab.dataset.inquiryTopic,definition.initial)).insight;
          const note=lab.querySelector('[data-inquiry-lock-note]');
          if(note)note.textContent='实验已解锁。拖动左侧参数，观察图形、数值和解释如何联动。';
          const flow=lab.querySelector('.pi-flow');
          if(flow)flow.querySelectorAll('span')[1].classList.add('is-current');
          updateLab(lab);
          return;
        }
        const check=event.target.closest('[data-inquiry-explain-check]');
        if(check&&lab.contains(check)){
          const note=lab.querySelector('[data-inquiry-explanation]');
          const feedback=lab.querySelector('[data-inquiry-explain-feedback]');
          const value=note?note.value.trim():'';
          if(value.length<20){
            if(feedback)feedback.textContent='解释还太短。请至少写 20 个字符，描述变量、结果和因果关系。';
            return;
          }
          const topic=lab.dataset.inquiryTopic;
          const explanation=DEFINITIONS[topic].explain;
          if(feedback)feedback.textContent='解释草稿已达到完整性门槛。请对照上方要求，检查是否写清变量、定量结果和适用边界。系统不自动判定科学解释是否正确。';
          const flow=lab.querySelector('.pi-flow');
          if(flow)flow.querySelectorAll('span')[2].classList.add('is-current');
          lab.dataset.inquiryExplained='true';
          return;
        }
      });
    });
    return mounted;
  }

  root.PennyScienceInquiryStudio=Object.freeze({
    version:'1.0.0',topicIds:TOPICS,has:topic=>TOPICS.includes(topic),compute,render,mount,
    constants:Object.freeze({faraday:FARADAY,silverMolarMass:SILVER_MOLAR_MASS})
  });
})(typeof window!=='undefined'?window:globalThis);
