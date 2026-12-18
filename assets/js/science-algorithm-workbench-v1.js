/* Penny Science algorithm workbench v1.
 * Deterministic local traces for linear search, binary search and bubble sort.
 * Operation counts describe this implementation, not measured wall-clock time.
 */
(function(root){
  'use strict';
  const MODES=Object.freeze([
    Object.freeze({id:'linear',name:'线性搜索',complexity:'O(n)',description:'逐个检查元素；不要求数组有序。'}),
    Object.freeze({id:'binary',name:'二分搜索',complexity:'O(log n)',description:'每次排除约一半候选区间；必须先有序。'}),
    Object.freeze({id:'bubble',name:'冒泡排序',complexity:'O(n²)',description:'比较相邻元素，必要时交换；本实验执行完整轮次。'})
  ]);
  const SIZES=Object.freeze([8,16,32,48]);
  const MOUNTED=new WeakSet();

  function number(value,fallback){
    const parsed=Number(value);
    return Number.isFinite(parsed)?parsed:fallback;
  }
  function clamp(value,min,max){return Math.min(max,Math.max(min,value));}
  function fmt(value){return Number(value).toLocaleString('zh-CN');}
  function normalizedSize(value){
    const raw=clamp(Math.round(number(value,24)),8,48);
    return Math.round(raw/8)*8;
  }
  function shuffledValues(size){
    const values=Array.from({length:size},(_,index)=>index+1);
    let seed=(7919+size*104729)>>>0;
    for(let i=values.length-1;i>0;i-=1){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const j=seed%(i+1);
      [values[i],values[j]]=[values[j],values[i]];
    }
    return values;
  }
  function linearTrace(values,target){
    const trace=[];
    let foundIndex=-1;
    for(let index=0;index<values.length;index+=1){
      const value=values[index],found=value===target;
      trace.push({
        index,value,found,low:0,high:values.length-1,
        nextLow:index+1,nextHigh:values.length-1,
        comparisons:trace.length+1,swaps:0,
        explanation:found?'当前元素等于目标值，搜索结束。':'当前元素不匹配，继续检查下一个位置。'
      });
      if(found){foundIndex=index;break;}
    }
    return {trace,foundIndex};
  }
  function binaryTrace(values,target){
    const trace=[];
    let low=0,high=values.length-1,foundIndex=-1;
    while(low<=high){
      const mid=low+Math.floor((high-low)/2);
      const value=values[mid];
      let nextLow=low,nextHigh=high,found=false,explanation='';
      if(value===target){
        found=true;
        foundIndex=mid;
        explanation='命中：中间元素等于目标值。';
      }else if(target<value){
        nextHigh=mid-1;
        explanation='目标更小：排除中间元素及其右侧区间。';
      }else{
        nextLow=mid+1;
        explanation='目标更大：排除中间元素及其左侧区间。';
      }
      trace.push({
        index:mid,value,found,low,high,nextLow,nextHigh,
        comparisons:trace.length+1,swaps:0,explanation
      });
      if(found)break;
      low=nextLow;
      high=nextHigh;
    }
    return {trace,foundIndex};
  }
  function bubbleTrace(values){
    const working=values.slice(),trace=[];
    let swaps=0;
    for(let pass=0;pass<working.length-1;pass+=1){
      for(let index=0;index<working.length-pass-1;index+=1){
        const left=working[index],right=working[index+1];
        const swapped=left>right;
        if(swapped){
          [working[index],working[index+1]]=[working[index+1],working[index]];
          swaps+=1;
        }
        trace.push({
          index,index2:index+1,pass:pass+1,left,right,swapped,
          values:working.slice(),comparisons:trace.length+1,swaps,
          explanation:swapped?'左侧元素更大，交换相邻元素。':'顺序正确，保留当前相邻元素。'
        });
      }
    }
    return {trace,values:working,swaps};
  }
  function worstCaseCounts(size){
    return {
      linear:size,
      binary:Math.ceil(Math.log2(size+1)),
      bubble:size*(size-1)/2
    };
  }
  function complexityRows(){
    return SIZES.map(size=>Object.assign({size},worstCaseCounts(size)));
  }
  function calculate(input,externalValues){
    const values=input==='algorithms'?(externalValues&&typeof externalValues==='object'?externalValues:{}):(input&&typeof input==='object'?input:{});
    const mode=Math.round(clamp(number(values.mode,1),0,2));
    const size=normalizedSize(values.size);
    const target=Math.round(clamp(number(values.target,Math.min(17,size)),0,size+1));
    const initial=mode===2?shuffledValues(size):Array.from({length:size},(_,index)=>index+1);
    let trace=[],foundIndex=-1,finalValues=initial.slice(),totalSwaps=0;
    if(mode===0){
      const result=linearTrace(initial,target);
      trace=result.trace;
      foundIndex=result.foundIndex;
    }else if(mode===1){
      const result=binaryTrace(initial,target);
      trace=result.trace;
      foundIndex=result.foundIndex;
    }else{
      const result=bubbleTrace(initial);
      trace=result.trace;
      finalValues=result.values;
      totalSwaps=result.swaps;
    }
    const step=Math.round(clamp(number(values.step,0),0,trace.length));
    const current=step?trace[step-1]:null;
    const visibleValues=mode===2?(current?current.values:initial):initial;
    const comparisons=current?current.comparisons:0;
    const swaps=current?current.swaps:0;
    const writes=swaps*2;
    let status;
    if(step===0){
      status=mode===2?'尚未比较。数组保持初始顺序，按“下一步”执行第一组相邻比较。':'尚未比较。选择目标值并逐步检查候选元素。';
    }else if(mode===2&&step===trace.length){
      status='排序完成：所有相邻比较已执行，数组现在按升序排列。';
    }else if(mode===2){
      status='第 '+current.pass+' 轮：比较索引 '+current.index+' 和 '+current.index2+'，'+current.explanation;
    }else if(current.found){
      status='已找到目标 '+target+'，数组索引为 '+foundIndex+'。';
    }else if(step===trace.length){
      status='已检查所有必要位置，数组中没有目标值 '+target+'。';
    }else if(mode===1){
      status=current.explanation+' 当前候选区间为 ['+current.nextLow+', '+current.nextHigh+']。';
    }else{
      status=current.explanation;
    }
    return Object.freeze({
      mode,size,target,initialValues:initial,values:visibleValues,trace,
      step,currentStep:step,maxSteps:trace.length,current,foundIndex,found:foundIndex>=0,
      comparisons,swaps,writes,totalSwaps,finalValues,
      complexity:MODES[mode].complexity,
      status,
      complexityRows:complexityRows(),
      worstCase:worstCaseCounts(size)
    });
  }
  function modeOptions(selected){
    return MODES.map((mode,index)=>'<option value="'+index+'"'+(selected===index?' selected':'')+'>'+mode.name+' · '+mode.complexity+'</option>').join('');
  }
  function metrics(result){
    const mode=result.mode;
    const primary=mode===2?'相邻比较次数':'元素比较次数';
    const secondary=mode===2?'交换次数':'目标命中';
    return '<div class="algowb-metrics">'+
      '<article><span>'+primary+'</span><strong data-algo-metric="comparisons">'+fmt(result.comparisons)+'</strong><small>当前已执行</small></article>'+
      '<article><span>'+secondary+'</span><strong data-algo-metric="secondary">'+(mode===2?fmt(result.swaps):(result.current&&result.current.found?'已命中':result.step===result.maxSteps?'未命中':result.step===0?'待执行':'搜索中'))+'</strong><small>'+(mode===2?'每次交换记 2 次数组写入':'未命中时检查全部候选位置')+'</small></article>'+
      '<article><span>额外数组写入</span><strong data-algo-metric="writes">'+fmt(result.writes)+'</strong><small>本实验一次交换按 2 次赋值计</small></article>'+
      '<article><span>理论复杂度</span><strong data-algo-metric="complexity">'+result.complexity+'</strong><small>最坏情况渐近增长阶</small></article>'+
      '</div>';
  }
  function arrayChart(result){
    const values=result.values,size=values.length;
    const left=30,right=20,top=26,base=222,innerWidth=710,slot=innerWidth/size;
    const maxValue=Math.max(1,size);
    const current=result.current;
    const bars=values.map((value,index)=>{
      let state='algowb-bar';
      if(result.mode===2){
        if(result.step===result.maxSteps)state+=' algowb-bar--sorted';
        else if(current&&index===current.index)state+=' algowb-bar--active';
        else if(current&&index===current.index2)state+=' algowb-bar--partner';
      }else if(result.mode===0){
        if(current&&current.found&&index===result.foundIndex)state+=' algowb-bar--found';
        else if(current&&index===current.index)state+=' algowb-bar--active';
        else if(index<result.step)state+=' algowb-bar--visited';
      }else{
        const low=current?(current.found?current.index:current.nextLow):0;
        const high=current?(current.found?current.index:current.nextHigh):size-1;
        if(result.found&&index===result.foundIndex)state+=' algowb-bar--found';
        else if(current&&index===current.index)state+=' algowb-bar--active';
        else if(index<low||index>high)state+=' algowb-bar--discarded';
        else state+=' algowb-bar--candidate';
      }
      const height=value/maxValue*164;
      const width=Math.max(3,slot*.72);
      const x=left+index*slot+(slot-width)/2;
      const label=size<=24?'<text class="algowb-index" x="'+(x+width/2).toFixed(1)+'" y="242" text-anchor="middle">'+(index+1)+'</text>':'';
      return '<rect class="'+state+'" x="'+x.toFixed(1)+'" y="'+(base-height).toFixed(1)+'" width="'+width.toFixed(1)+'" height="'+height.toFixed(1)+'" rx="2"><title>索引 '+index+'，值 '+value+'</title></rect>'+label;
    }).join('');
    const title=result.mode===2?'冒泡排序过程':result.mode===1?'二分搜索候选范围':'线性搜索检查顺序';
    const description=result.mode===2?'柱形代表当前数组；高亮柱是本步比较的相邻元素。':result.mode===1?'柱形代表升序数组；金色柱为当前中间值，灰色柱已排除。':'柱形代表数组；蓝色柱为当前正在检查的元素，已检查柱变浅。';
    return '<svg class="algowb-array-chart" data-algo-array-visual viewBox="0 0 760 258" role="img" aria-labelledby="algowb-array-title algowb-array-desc">'+
      '<title id="algowb-array-title">'+title+'</title><desc id="algowb-array-desc">'+description+'</desc>'+
      '<line x1="'+left+'" y1="'+base+'" x2="'+(760-right)+'" y2="'+base+'" class="algowb-axis"/>'+
      '<text x="'+left+'" y="16" class="algowb-chart-note">'+(result.mode===2?'相邻比较与交换轨迹':'当前比较位置 / 候选范围')+'</text>'+bars+
      '<text x="'+(760-right)+'" y="16" text-anchor="end" class="algowb-chart-note">N = '+size+'</text></svg>';
  }
  function growthChart(){
    const rows=complexityRows(),series=[
      {key:'linear',name:'线性搜索 O(n)',className:'algowb-growth-linear'},
      {key:'binary',name:'二分搜索 O(log n)',className:'algowb-growth-binary'},
      {key:'bubble',name:'冒泡排序 O(n²)',className:'algowb-growth-bubble'}
    ];
    const left=54,right=724,top=24,bottom=192,maxLog=Math.log10(1200);
    const x=index=>left+index*(right-left)/(rows.length-1);
    const y=value=>bottom-(Math.log10(value+1)/Math.log10(1201))*(bottom-top);
    const grid=[1,10,100,1000].map(value=>{
      const py=y(value);
      return '<line x1="'+left+'" y1="'+py.toFixed(1)+'" x2="'+right+'" y2="'+py.toFixed(1)+'" class="algowb-grid"/>'+
        '<text x="'+(left-9)+'" y="'+(py+3).toFixed(1)+'" text-anchor="end" class="algowb-axis-label">'+value+'</text>';
    }).join('');
    const lines=series.map(s=>{
      const points=rows.map((row,index)=>x(index).toFixed(1)+','+y(row[s.key]).toFixed(1)).join(' ');
      const dots=rows.map((row,index)=>'<circle cx="'+x(index).toFixed(1)+'" cy="'+y(row[s.key]).toFixed(1)+'" r="4" class="'+s.className+'"><title>N='+row.size+'，最坏比较 '+row[s.key]+'</title></circle>').join('');
      return '<polyline points="'+points+'" fill="none" class="'+s.className+'"/> '+dots;
    }).join('');
    const xLabels=rows.map((row,index)=>'<text x="'+x(index).toFixed(1)+'" y="213" text-anchor="middle" class="algowb-axis-label">'+row.size+'</text>').join('');
    return '<svg class="algowb-growth-chart" data-algo-growth-chart viewBox="0 0 760 245" role="img" aria-labelledby="algowb-growth-title algowb-growth-desc">'+
      '<title id="algowb-growth-title">三种算法的最坏比较次数随数据规模增长</title>'+
      '<desc id="algowb-growth-desc">横轴为数组长度 8、16、32、48；纵轴为对数刻度的最坏比较次数。线性搜索按 N 增长，二分搜索按 log N 增长，冒泡排序按 N 平方增长。</desc>'+
      grid+lines+xLabels+'<text x="389" y="238" text-anchor="middle" class="algowb-axis-label">数据规模 N（纵轴为对数刻度）</text></svg>';
  }
  function complexityTable(result){
    const rows=result.complexityRows.map(row=>'<tr'+(row.size===result.size?' class="is-current"':'')+'><th>'+row.size+'</th><td>'+fmt(row.linear)+'</td><td>'+fmt(row.binary)+'</td><td>'+fmt(row.bubble)+'</td></tr>').join('');
    return '<div class="algowb-table-wrap"><table class="algowb-complexity-table" data-algo-complexity-table>'+
      '<caption>最坏情况比较次数（理论计数，不是运行毫秒数）</caption>'+
      '<thead><tr><th scope="col">规模 N</th><th scope="col">线性 O(n)</th><th scope="col">二分 O(log n)</th><th scope="col">冒泡 O(n²)</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
  }
  function renderOutput(result){
    const mode=MODES[result.mode],current=result.current;
    const traceList=result.trace.slice(Math.max(0,result.step-5),result.step).map((item,index)=>{
      const absoluteIndex=Math.max(0,result.step-5)+index+1;
      const detail=result.mode===2
        ?'比较索引 '+item.index+' / '+item.index2+'（'+item.left+' 与 '+item.right+'）'
        :'比较索引 '+item.index+'，当前值 '+item.value+'，目标 '+result.target;
      return '<li class="'+(absoluteIndex===result.step?'is-current':'')+'"><b>STEP '+String(absoluteIndex).padStart(2,'0')+'</b><span>'+detail+'</span><em>'+(item.swapped?'已交换':item.found?'命中':item.explanation)+'</em></li>';
    }).join('');
    const verdict=result.mode===2
      ? (result.step===result.maxSteps?'已完成升序排列。':'继续比较相邻元素，观察较大值逐步向右移动。')
      : (current&&current.found?'目标位于索引 '+result.foundIndex+'。':result.step===result.maxSteps?'本次搜索未找到目标。':'逐步执行，观察候选区间或检查位置变化。');
    return metrics(result)+
      '<div class="algowb-live-grid"><section class="algowb-panel"><header><span>01 / ARRAY TRACE</span><strong>'+mode.name+' · '+result.step+' / '+result.maxSteps+' 步</strong></header>'+
      arrayChart(result)+'<p class="algowb-status" data-algo-status aria-live="polite">'+result.status+'</p>'+
      '<ol class="algowb-trace-list" data-algo-trace-list>'+(traceList||'<li><b>READY</b><span>等待第一步执行。</span><em>点击下一步开始</em></li>')+'</ol></section>'+
      '<aside class="algowb-panel algowb-side-panel"><header><span>02 / COMPLEXITY LAB</span><strong>增长趋势比较</strong></header>'+
      growthChart()+
      '<p class="algowb-verdict">'+verdict+'</p>'+
      '<p class="algowb-model-note">搜索实验使用升序数组 1…N；冒泡排序使用固定种子的可重复乱序数组。所有操作次数由实际执行步骤计数，不使用毫秒计时。</p></aside></div>'+
      '<section class="algowb-scale-panel"><header><span>03 / SCALE BENCHMARK</span><strong>输入规模对比</strong></header>'+complexityTable(result)+
      '<p>当前规模 N='+result.size+'：线性搜索最坏 '+fmt(result.worstCase.linear)+' 次，二分搜索最坏 '+fmt(result.worstCase.binary)+' 次，冒泡排序最坏 '+fmt(result.worstCase.bubble)+' 次比较。</p></section>';
  }
  function render(){
    const initial=calculate({mode:1,size:24,target:17,step:0});
    return '<section class="skp-algorithm-workbench" data-algorithm-workbench aria-labelledby="algowb-title">'+
      '<header class="algowb-head"><div><span>ALGORITHM STUDIO / STEP TRACE</span><h5 id="algowb-title">把算法运行过程看得见</h5>'+
      '<p>在同一组可重复的数据规模下，切换搜索与排序算法。逐步执行、回退并查看比较、交换和理论增长曲线。</p></div><span class="algowb-local-tag">DETERMINISTIC · LOCAL</span></header>'+
      '<div class="algowb-controls">'+
      '<label>算法<select data-algo-field="mode">'+modeOptions(initial.mode)+'</select></label>'+
      '<label>数据规模 N <output data-algo-value="size">24</output><input type="range" min="8" max="48" step="8" value="24" data-algo-field="size"></label>'+
      '<label data-algo-target-control>查找目标 <output data-algo-value="target">17</output><input type="range" min="0" max="25" step="1" value="17" data-algo-field="target"></label>'+
      '<label class="algowb-step-control">执行步骤 <output data-algo-value="step">0 / '+initial.maxSteps+'</output><input type="range" min="0" max="'+initial.maxSteps+'" step="1" value="0" data-algo-field="step"></label>'+
      '<div class="algowb-actions"><button type="button" data-algo-step="-1" disabled>上一步</button><button type="button" data-algo-step="1">下一步</button><button type="button" data-algo-jump="end">运行到完成</button><button type="button" data-algo-reset>重置</button></div>'+
      '</div><div data-algo-output aria-live="off">'+renderOutput(initial)+'</div>'+
      '<footer class="algowb-foot"><strong>数据与计数边界</strong><span>数据由固定规则在浏览器本地生成，重复相同输入会得到相同轨迹。比较/交换计数反映本实验实现；复杂度表列出最坏情况操作数量级，不等同于真实运行时间。</span></footer></section>';
  }
  function readValues(lab){
    const values={};
    lab.querySelectorAll('[data-algo-field]').forEach(field=>{
      values[field.dataset.algoField]=Number(field.value);
    });
    return values;
  }
  function update(lab,resetStep){
    const fields=readValues(lab);
    if(resetStep)fields.step=0;
    const result=calculate(fields);
    const stepField=lab.querySelector('[data-algo-field="step"]');
    if(stepField){
      stepField.max=String(result.maxSteps);
      stepField.value=String(result.step);
    }
    const targetField=lab.querySelector('[data-algo-field="target"]');
    const targetControl=lab.querySelector('[data-algo-target-control]');
    if(targetField){
      targetField.max=String(result.size+1);
      targetField.value=String(result.target);
      if(targetControl)targetControl.hidden=result.mode===2;
    }
    lab.querySelectorAll('[data-algo-value]').forEach(node=>{
      const key=node.dataset.algoValue;
      node.textContent=key==='step'?result.step+' / '+result.maxSteps:fmt(result[key]);
    });
    const output=lab.querySelector('[data-algo-output]');
    if(output)output.innerHTML=renderOutput(result);
    const previous=lab.querySelector('[data-algo-step="-1"]');
    const next=lab.querySelector('[data-algo-step="1"]');
    if(previous)previous.disabled=result.step<=0;
    if(next)next.disabled=result.step>=result.maxSteps;
    return result;
  }
  function mount(container){
    if(!container||typeof container.querySelectorAll!=='function')return 0;
    const labs=[];
    if(typeof container.matches==='function'&&container.matches('[data-algorithm-workbench]'))labs.push(container);
    container.querySelectorAll('[data-algorithm-workbench]').forEach(node=>labs.push(node));
    let count=0;
    labs.forEach(lab=>{
      if(MOUNTED.has(lab))return;
      MOUNTED.add(lab);count+=1;
      lab.addEventListener('input',event=>{
        if(event.target&&event.target.matches('[data-algo-field]')){
          const reset=['mode','size','target'].includes(event.target.dataset.algoField);
          update(lab,reset);
        }
      });
      lab.addEventListener('change',event=>{
        if(event.target&&event.target.matches('[data-algo-field]')){
          const reset=['mode','size','target'].includes(event.target.dataset.algoField);
          update(lab,reset);
        }
      });
      lab.addEventListener('click',event=>{
        const stepButton=event.target&&event.target.closest('[data-algo-step]');
        const jumpButton=event.target&&event.target.closest('[data-algo-jump]');
        const resetButton=event.target&&event.target.closest('[data-algo-reset]');
        const stepField=lab.querySelector('[data-algo-field="step"]');
        if(!stepField)return;
        if(stepButton){
          stepField.value=String(clamp(number(stepField.value,0)+Number(stepButton.dataset.algoStep),0,number(stepField.max,0)));
          update(lab,false);
        }else if(jumpButton){
          stepField.value=String(number(stepField.max,0));
          update(lab,false);
        }else if(resetButton){
          lab.querySelector('[data-algo-field="mode"]').value='1';
          lab.querySelector('[data-algo-field="size"]').value='24';
          lab.querySelector('[data-algo-field="target"]').value='17';
          stepField.value='0';
          update(lab,false);
        }
      });
      update(lab,true);
    });
    return count;
  }
  root.PennyScienceAlgorithmWorkbench=Object.freeze({
    version:'1.0.0',modes:MODES,calculate,worstCaseCounts,render,mount
  });
})(typeof window!=='undefined'?window:globalThis);
