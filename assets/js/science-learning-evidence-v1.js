(function(root){
  'use strict';
  const RATINGS=Object.freeze({0:'忘记了',3:'很困难',4:'良好',5:'轻松'});
  const STATUSES=Object.freeze(['missing','draft','submitted','locked']);
  const safeCount=value=>Number.isSafeInteger(value)&&value>=0?value:0;
  const safeDate=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))?value:null;
  function normalize(input){
    const value=input&&typeof input==='object'?input:{};
    const sections=value.sections&&typeof value.sections==='object'?value.sections:{};
    const quiz=value.quiz&&typeof value.quiz==='object'?value.quiz:{};
    const recall=value.recall&&typeof value.recall==='object'?value.recall:{};
    const artifact=value.artifact&&typeof value.artifact==='object'?value.artifact:{};
    const experiments=value.experiments&&typeof value.experiments==='object'?value.experiments:{};
    const investigations=value.investigations&&typeof value.investigations==='object'?value.investigations:{};
    const review=value.review&&typeof value.review==='object'?value.review:{};

    const source=value.source&&typeof value.source==='object'?value.source:{};
    const totalSections=safeCount(sections.total);
    const completedSections=Math.min(totalSections,safeCount(sections.completed));
    const totalQuestions=safeCount(quiz.total);
    const answeredQuestions=Math.min(totalQuestions,safeCount(quiz.answered));
    const correctQuestions=Math.min(answeredQuestions,safeCount(quiz.correct));
    const quality=Number.isInteger(recall.quality)&&Object.prototype.hasOwnProperty.call(RATINGS,recall.quality)?recall.quality:null;
    const artifactStatus=STATUSES.includes(artifact.status)?artifact.status:'missing';
    return Object.freeze({
      topicId:typeof value.topicId==='string'?value.topicId:'',
      topicName:typeof value.topicName==='string'?value.topicName:'',
      subjectName:typeof value.subjectName==='string'?value.subjectName:'',
      sections:Object.freeze({total:totalSections,completed:completedSections,locked:sections.locked===true,updatedAt:safeDate(sections.updatedAt)}),
      quiz:Object.freeze({total:totalQuestions,answered:answeredQuestions,correct:correctQuestions,attempts:safeCount(quiz.attempts),locked:quiz.locked===true}),
      recall:Object.freeze({quality,at:safeDate(recall.at),locked:recall.locked===true}),
      artifact:Object.freeze({status:artifactStatus,updatedAt:safeDate(artifact.updatedAt),locked:artifact.locked===true}),
      experiments:Object.freeze({count:safeCount(experiments.count),locked:experiments.locked===true}),
      investigations:Object.freeze({count:safeCount(investigations.count),locked:investigations.locked===true}),
      review:Object.freeze({count:safeCount(review.count),dueAt:safeDate(review.dueAt),locked:review.locked===true}),
      source:Object.freeze({registered:source.registered===true,checkedAt:safeDate(source.checkedAt),pending:source.pending!==false})
    });
  }
  const pct=(n,d)=>d?Math.round(n/d*100):0;
  function labelArtifact(status){
    return status==='submitted'?'已提交':status==='draft'?'草稿已保存':status==='locked'?'记录受保护':'尚无成果记录';
  }
  function nextStep(item){
    if(item.sections.locked)return '章节进度暂不可读取。请先检查本机学习记录，系统不会覆盖异常数据。';
    if(item.sections.total===0)return '本主题暂无结构化章节记录；先检查课程内容是否已建立。';
    if(item.sections.completed<item.sections.total)return '继续完成第 '+(item.sections.completed+1)+' / '+item.sections.total+' 节，并在理解后标记章节完成。';
    if(item.quiz.locked)return '练习历史暂不可读取。请先检查本机学习记录，避免把缺失数据当成零分。';
    if(item.quiz.total>0&&item.quiz.answered<item.quiz.total)return '补完 '+(item.quiz.total-item.quiz.answered)+' 道尚未作答的不同题目，再查看每题最近一次作答表现。';
    if(item.recall.locked)return '主动回忆记录受保护；先修复或导出原始记录，再进行新的自评。';
    if(item.recall.quality===null)return '合上材料，先解释机制、变量和证据，再完成主动回忆自评。';
    if(item.review.locked)return '复习历史不可读取；请先检查本机记录，避免把缺失排期当成未安排。';
    if(item.review.dueAt&&Date.parse(item.review.dueAt)<=Date.now())return '本课已进入间隔复习时间，先回忆后再查看参考要点。';
    if(item.artifact.locked)return '学习成果记录暂不可读取；请先保护并恢复本机数据。';
    if(item.artifact.status==='missing')return '把本课知识用于一个可检查的实践任务，并保存学习成果。';
    if(item.artifact.status==='draft')return '完善实践成果中的证据、方法、不确定度与反思，再考虑提交。';
    if(item.investigations.locked)return '模型探究记录暂不可读取；请先检查本机存储，避免覆盖原始记录。';
    if(item.investigations.count===0)return '先写出可检验的假设，再改变一个模型参数；记录输出、判断和解释。';
    return '本课已有章节、练习、回忆、成果与模型探究记录。继续按计划复习，或把知识迁移到跨学科实验。';
  }
  function progressTile(title,value,detail,percent,tone){
    const width=Math.max(0,Math.min(100,Number.isFinite(percent)?percent:0));
    return '<article class="sle-tile sle-tile--'+tone+'"><div class="sle-tile-top"><span>'+title+'</span><strong>'+value+'</strong></div>'+
      '<div class="sle-mini-track" role="img" aria-label="'+title+'：'+detail+'"><i style="width:'+width+'%"></i></div><small>'+detail+'</small></article>';
  }
  function render(input){
    const item=normalize(input);
    const sectionValue=item.sections.locked?'—':item.sections.completed+'/'+item.sections.total;
    const sectionPct=item.sections.locked?0:pct(item.sections.completed,item.sections.total);
    const quizValue=item.quiz.locked?'—':item.quiz.answered+'/'+item.quiz.total;
    const quizPct=item.quiz.locked?0:pct(item.quiz.answered,item.quiz.total);
    const accuracy=item.quiz.answered?Math.round(item.quiz.correct/item.quiz.answered*100):null;
    const recallValue=item.recall.locked?'记录锁定':item.recall.quality===null?'未自评':RATINGS[item.recall.quality];
    const artifactValue=labelArtifact(item.artifact.status);
    const quizDetail=item.quiz.locked?'答题历史不可读取':item.quiz.total===0?'当前未配置可用练习题':
      '不同题目 '+item.quiz.answered+' / '+item.quiz.total+' · 最近一次正确 '+(accuracy===null?'—':accuracy+'%')+' · 作答 '+item.quiz.attempts+' 次';
    const recallDetail=item.recall.locked?'本机记录异常或不可读取':item.recall.at?
      '自评时间 '+new Date(item.recall.at).toLocaleString()+' · 主观反馈，不是客观掌握度':'尚无主动回忆记录';
    const artifactDetail=item.artifact.updatedAt?'最近更新 '+new Date(item.artifact.updatedAt).toLocaleString():
      item.artifact.status==='locked'?'学习成果记录不可读取':'尚未保存本课实践成果';
    const experimentDetail=item.experiments.locked?'本学科实验账本不可读取':
      '本学科已保存 '+item.experiments.count+' 条实验记录（不等同于本课提交）';
    const investigationDetail=item.investigations.locked?'本课模型探究记录不可读取':
      '本课已保存 '+item.investigations.count+' 条假设、参数快照与模型输出记录';
    const reviewDetail=item.review.locked?'复习历史不可读取':item.review.dueAt?
      (Date.parse(item.review.dueAt)<=Date.now()?'已到期 · ':'下次计划 · ')+new Date(item.review.dueAt).toLocaleString():
      '尚未建立本课的间隔复习排期';
    const sourceDetail=item.source.registered?
      (item.source.pending?'来源已登记，课程正文仍待人工审校':'来源与审校状态已登记')+
      (item.source.checkedAt?' · 链接检查 '+item.source.checkedAt:''):
      '本课暂缺来源登记；不要把内容视为已审校材料';
    return '<section class="sle-panel" data-learning-evidence="'+item.topicId+'" aria-label="本课学习证据链">'+
      '<header class="sle-header"><div><span class="sle-eyebrow">LEARNING TRACE / 本课学习证据</span><h4>你实际留下了哪些学习证据？</h4><p>呈现学习行为与成果记录，不把打卡或自评换算成“已掌握”。</p></div><span class="sle-signal">LOCAL EVIDENCE</span></header>'+
      '<div class="sle-overview">'+
      '<div><span>章节</span><b>'+sectionValue+'</b></div><div><span>练习</span><b>'+quizValue+'</b></div>'+
      '<div><span>主动回忆</span><b>'+recallValue+'</b></div><div><span>实践成果</span><b>'+artifactValue+'</b></div></div>'+
      '<div class="sle-grid">'+
      progressTile('章节学习',sectionValue,item.sections.locked?'进度不可读取':item.sections.completed===item.sections.total?'所有章节均已标记完成':'完成 '+sectionPct+'%',sectionPct,'chapters')+
      progressTile('知识检验',item.quiz.locked?'—':(accuracy===null?'—':accuracy+'%'),quizDetail,quizPct,'quiz')+
      '<article class="sle-tile sle-tile--recall"><div class="sle-tile-top"><span>主动回忆 · 主观自评</span><strong>'+recallValue+'</strong></div><div class="sle-state-line"><i></i><span>'+recallDetail+'</span></div></article>'+
      '<article class="sle-tile sle-tile--artifact"><div class="sle-tile-top"><span>实践成果</span><strong>'+artifactValue+'</strong></div><div class="sle-state-line"><i></i><span>'+artifactDetail+'</span></div></article>'+
      '<article class="sle-tile sle-tile--experiment"><div class="sle-tile-top"><span>本学科实验记录</span><strong>'+ (item.experiments.locked?'—':item.experiments.count)+'</strong></div><div class="sle-state-line"><i></i><span>'+experimentDetail+'</span></div></article>'+
      '<article class="sle-tile sle-tile--investigation"><div class="sle-tile-top"><span>模型探究记录</span><strong>'+(item.investigations.locked?'—':item.investigations.count)+'</strong></div><div class="sle-state-line"><i></i><span>'+investigationDetail+'</span></div></article>'+
      '<article class="sle-tile sle-tile--review"><div class="sle-tile-top"><span>间隔复习</span><strong>'+(item.review.locked?'—':item.review.count+' 次')+'</strong></div><div class="sle-state-line"><i></i><span>'+reviewDetail+'</span></div></article>'+
      '</div>'+
      '<footer class="sle-footer"><div><b>来源与审校边界</b><span>'+sourceDetail+'</span></div><div><b>建议下一步</b><span>'+nextStep(item)+'</span></div></footer>'+
      '</section>';
  }
  root.PennyScienceLearningEvidence=Object.freeze({version:'1.0.0',normalize,render,nextStep});
})(typeof window!=='undefined'?window:globalThis);
