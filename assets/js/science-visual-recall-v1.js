(function(w){
  'use strict';
  const KEY='penny-science-recall-v1';
  const QUALITY=Object.freeze([0,3,4,5]);
  const LABELS=Object.freeze({0:'忘记了',3:'很困难',4:'良好',5:'轻松'});
  function ratingForQuality(value){const n=Number(value);return QUALITY.includes(n)?n:null;}
  function normalizeRecord(value){
    if(!value||typeof value!=='object'||Array.isArray(value))return null;
    const topicId=value.topicId;
    const answer=typeof value.answer==='string'?value.answer:(typeof value.response==='string'?value.response:'');
    let quality=ratingForQuality(value.quality);
    if(quality===null&&value.rating==='mastered')quality=5;
    if(quality===null&&value.rating==='review')quality=3;
    const at=value.at||value.updatedAt;
    if(typeof topicId!=='string'||!/^[a-z0-9-]{2,40}$/i.test(topicId)||
      typeof answer!=='string'||answer.trim().length<1||answer.length>5000||
      quality===null||typeof at!=='string'||!Number.isFinite(Date.parse(at)))return null;
    return {topicId,answer,quality,at};
  }
  function read(){
    try{
      const rows=JSON.parse(w.localStorage.getItem(KEY)||'[]');
      return Array.isArray(rows)?rows.map(normalizeRecord).filter(Boolean).slice(-200):[];
    }catch(_){return [];}
  }
  function summarize(rows){
    const records=Array.isArray(rows)?rows.map(normalizeRecord).filter(Boolean):[];
    return {topics:records.length,forgot:records.filter(x=>x.quality===0).length,
      hard:records.filter(x=>x.quality===3).length,good:records.filter(x=>x.quality===4).length,
      easy:records.filter(x=>x.quality===5).length};
  }
  function summarizeRatings(rows){
    const counts={0:0,3:0,4:0,5:0};
    (Array.isArray(rows)?rows:[]).forEach(row=>{
      const quality=ratingForQuality(row&&row.quality);
      if(quality!==null)counts[quality]+=1;
    });
    return {total:Object.values(counts).reduce((sum,value)=>sum+value,0),counts};
  }
  function save(value){
    const record=normalizeRecord(value);
    if(!record)return {ok:false,error:'答案或自评数据不符合记录要求。'};
    try{
      const rows=read().filter(row=>row.topicId!==record.topicId);
      rows.push(record);
      w.localStorage.setItem(KEY,JSON.stringify(rows.slice(-200)));
      return {ok:true,summary:summarize(rows)};
    }catch(_){
      return {ok:false,error:'本地存储不可用或空间不足。答案仍保留在输入框中，请先复制后重试。'};
    }
  }
  function makeElement(tag,className,text){
    const element=document.createElement(tag);
    if(className)element.className=className;
    if(text!==undefined)element.textContent=text;
    return element;
  }
  function mount(root,context){
    if(!root||!context||!context.topicId||root.querySelector('[data-recall-panel]'))return null;
    const previous=read().find(row=>row.topicId===context.topicId);
    const panel=makeElement('section','pvr-panel');
    panel.dataset.recallPanel='true';
    panel.setAttribute('aria-labelledby','pvr-title-'+context.topicId);
    const header=makeElement('header','pvr-head');
    const title=makeElement('h4','','主动回忆 · 先解释，再看答案');
    title.id='pvr-title-'+context.topicId;
    header.append(title,makeElement('span','pvr-index','RECALL / 01'));
    const prompt=makeElement('p','pvr-prompt',context.prompt||'用自己的话解释本课最重要的原理。');
    const guidance=makeElement('ol','pvr-steps');
    [['01','机制','发生了什么？'],['02','变量','哪些量在变化？'],['03','证据','如何验证？']].forEach(([number,label,description])=>{
      const item=makeElement('li','');
      item.append(makeElement('span','pvr-step-number',number),
        makeElement('b','',label),makeElement('small','',description));
      guidance.append(item);
    });
    const answer=makeElement('textarea','pvr-answer');
    answer.maxLength=5000;
    answer.rows=4;
    answer.placeholder='先凭记忆写下机制、变量关系和证据边界……';
    answer.setAttribute('aria-label','本课程主动回忆答案');
    if(previous)answer.value=previous.answer;
    const reference=makeElement('details','pvr-reference');
    reference.append(makeElement('summary','','展开课程参考要点'),
      makeElement('p','',context.reference||'请回到课程正文核对关键概念。'));
    const actions=makeElement('div','pvr-actions');
    const status=makeElement('p','pvr-status',previous?
      '已恢复上次回答。完成新的自评后，将更新下一次复习排期。':
      '写下自己的解释，再选择真实的回忆难度。自评将进入今日复习系统。');
    status.setAttribute('role','status');
    QUALITY.forEach(quality=>{
      const button=makeElement('button','pvr-rating',LABELS[quality]);
      button.type='button';
      button.dataset.skpReview=String(quality);
      button.setAttribute('aria-label','回忆难度：'+LABELS[quality]);
      actions.append(button);
    });
    panel.append(header,prompt,guidance,answer,reference,actions,status);
    const legacyButtons=root.querySelector('.skp-review-buttons');
    if(legacyButtons)legacyButtons.remove();
    const anchor=root.querySelector('.dv-dynamic-lab')||
      root.querySelector('.skp-visual-lesson')||
      root.querySelector('.skp-topic-brief')||
      root.querySelector('.skp-modal-question');
    if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(panel,anchor.nextSibling);
    else root.append(panel);
    actions.addEventListener('click',event=>{
      const button=event.target.closest('[data-skp-review]');
      if(!button||!actions.contains(button))return;
      const value=answer.value.trim();
      if(value.length<12){
        event.preventDefault();
        event.stopPropagation();
        status.textContent='请先写至少 12 个字符，说明机制、变量或证据，再进行自评。';
        answer.focus();
        return;
      }
      const quality=ratingForQuality(button.dataset.skpReview);
      const result=save({topicId:context.topicId,answer:value,quality,at:new Date().toISOString()});
      if(!result.ok){
        event.preventDefault();
        event.stopPropagation();
        status.textContent=result.error;
        answer.focus();
        return;
      }
      status.textContent='回答已保存到本机；正在把 '+LABELS[quality]+' 的自评写入复习排期……';
    });
    return panel;
  }
  w.PennyScienceRecallPractice=Object.freeze({
    version:'2.1.0',key:KEY,qualityValues:QUALITY,ratingForQuality,summarizeRatings,
    normalizeRecord,read,summarize,save,mount
  });
})(window);
