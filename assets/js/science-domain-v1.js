/* Penny Science Domain v1 — deterministic graph and experiment records.
 * No DOM, network, or storage dependency: consumers supply validated nodes.
 */
(function (root) {
  'use strict';

  const RELATIONSHIPS = Object.freeze([
    {from:'functions',to:'mechanics',type:'prerequisite',label:'函数与变化率支撑运动学建模'},
    {from:'statistics',to:'ml',type:'prerequisite',label:'统计推断支撑机器学习评价'},
    {from:'functions',to:'remote',type:'prerequisite',label:'函数与坐标变换支撑遥感数据处理'},
    {from:'mechanics',to:'solar',type:'prerequisite',label:'轨道运动建立在力学模型之上'},
    {from:'energy',to:'electrochem',type:'prerequisite',label:'能量与热力学支撑电化学分析'},
    {from:'reactions',to:'electrochem',type:'prerequisite',label:'氧化还原反应是电化学基础'},
    {from:'algorithms',to:'ml',type:'prerequisite',label:'算法与复杂度支撑模型实现'},
    {from:'mechanics',to:'systems',type:'prerequisite',label:'动力学模型连接系统控制'},
    {from:'reactions',to:'materials',type:'prerequisite',label:'反应机理影响材料制备'},
    {from:'cell',to:'ecosystem',type:'prerequisite',label:'细胞与个体知识连接生态层级'},
    {from:'energy',to:'climate',type:'connection',label:'能量守恒连接地球气候系统'},
    {from:'statistics',to:'climate',type:'connection',label:'统计方法用于识别气候趋势'},
    {from:'electrochem',to:'materials',type:'application',label:'电化学过程用于功能材料设计'},
    {from:'remote',to:'ecosystem',type:'application',label:'遥感数据用于生态系统监测'},
    {from:'statistics',to:'ecosystem',type:'connection',label:'抽样与统计推断解释生物多样性数据'},
    {from:'ml',to:'remote',type:'application',label:'机器学习用于遥感影像分类'},
    {from:'solar',to:'stars',type:'connection',label:'太阳是理解恒星演化的近距离样本'},
    {from:'functions',to:'calculus',type:'prerequisite',label:'函数与变化是理解导数和瞬时变化率的基础'},
    {from:'energy',to:'circuits',type:'prerequisite',label:'能量与电势差支撑电路分析'},
    {from:'reactions',to:'kinetics',type:'prerequisite',label:'化学计量关系支撑反应速率表达'},
    {from:'cell',to:'evolution',type:'prerequisite',label:'遗传信息与变异是群体演化的基础'},
    {from:'algorithms',to:'data-structures',type:'prerequisite',label:'算法分析帮助比较数据结构操作成本'},
    {from:'climate',to:'hydrology',type:'connection',label:'气候驱动影响降水与流域水量过程'},
    {from:'electrochem',to:'fuelcell',type:'application',label:'燃料电池把氧化还原反应转化为电能'},
    {from:'solar',to:'exoplanets',type:'connection',label:'太阳系提供行星系统与轨道观测的参照'}

  ]);

  const EXPERIMENT_FIELDS = Object.freeze([
    'title','subjectId','question','hypothesis','independentVariable',
    'dependentVariable','controlVariables','method','observation',
    'conclusion','uncertainty','sourceUrl'
  ]);
  const MAX_EXPERIMENTS = 50;
  const FIELD_LIMITS = Object.freeze({
    title:120, subjectId:40, question:1000, hypothesis:1600,
    independentVariable:500, dependentVariable:500, controlVariables:1200,
    method:3000, observation:3000, conclusion:2000, uncertainty:1200,
    sourceUrl:1000
  });

  function normalizeText(value, limit) {
    return String(value == null ? '' : value).replace(/\u0000/g,'').trim().slice(0,limit);
  }

  function validateGraph(nodes, edges) {
    const nodeList = Array.isArray(nodes) ? nodes : [];
    const edgeList = Array.isArray(edges) ? edges : RELATIONSHIPS;
    const ids = new Set();
    const errors = [];
    nodeList.forEach(node => {
      if (!node || typeof node.id !== 'string' || !node.id.trim()) {
        errors.push('node-id-invalid');
      } else if (ids.has(node.id)) {
        errors.push('node-id-duplicate:' + node.id);
      } else {
        ids.add(node.id);
      }
    });
    edgeList.forEach((edge,index) => {
      if (!edge || !ids.has(edge.from) || !ids.has(edge.to)) errors.push('edge-endpoint-invalid:' + index);
      if (edge && edge.from === edge.to) errors.push('edge-self-reference:' + index);
      if (edge && !['prerequisite','connection','application'].includes(edge.type)) errors.push('edge-type-invalid:' + index);
    });
    const visiting = new Set();
    const visited = new Set();
    function visit(id) {
      if (visiting.has(id)) return false;
      if (visited.has(id)) return true;
      visiting.add(id);
      for (const edge of edgeList) {
        if (edge.type === 'prerequisite' && edge.to === id && ids.has(edge.from)) {
          if (!visit(edge.from)) return false;
        }
      }
      visiting.delete(id);
      visited.add(id);
      return true;
    }
    for (const id of ids) {
      if (!visit(id)) { errors.push('prerequisite-cycle'); break; }
    }
    return {valid:errors.length===0,errors,nodeCount:ids.size,edgeCount:edgeList.length};
  }

  function buildPath(targetId, nodes, edges) {
    const nodeList = Array.isArray(nodes) ? nodes : [];
    const edgeList = Array.isArray(edges) ? edges : RELATIONSHIPS;
    const byId = new Map(nodeList.map(node => [node.id,node]));
    if (!byId.has(targetId)) return {valid:false,error:'target-not-found',steps:[]};
    const validation = validateGraph(nodeList,edgeList);
    if (!validation.valid) return {valid:false,error:'graph-invalid',details:validation.errors,steps:[]};
    const order = [];
    const visited = new Set();
    function visit(id) {
      if (visited.has(id)) return;
      visited.add(id);
      edgeList.filter(edge=>edge.type==='prerequisite'&&edge.to===id)
        .forEach(edge=>visit(edge.from));
      order.push(id);
    }
    visit(targetId);
    return {
      valid:true,
      targetId,
      steps:order.map((id,index)=>({
        id,
        order:index+1,
        target:id===targetId,
        node:byId.get(id)
      }))
    };
  }

  function connectionsFor(topicId, nodes, edges) {
    const nodeList = Array.isArray(nodes) ? nodes : [];
    const edgeList = Array.isArray(edges) ? edges : RELATIONSHIPS;
    const byId = new Map(nodeList.map(node=>[node.id,node]));
    if (!byId.has(topicId)) return [];
    return edgeList.filter(edge=>edge.from===topicId||edge.to===topicId)
      .filter(edge=>byId.has(edge.from)&&byId.has(edge.to))
      .map(edge=>({
        from:byId.get(edge.from),
        to:byId.get(edge.to),
        type:edge.type,
        label:edge.label
      }));
  }

  function normalizeExperiment(input, allowedSubjects, now) {
    const source = input && typeof input === 'object' ? input : {};
    const record = {};
    EXPERIMENT_FIELDS.forEach(field => {
      record[field] = normalizeText(source[field],FIELD_LIMITS[field]);
    });
    const required = ['title','subjectId','question','hypothesis','independentVariable',
      'dependentVariable','controlVariables','method','observation','conclusion'];
    const missing = required.filter(field=>!record[field]);
    if (missing.length) return {valid:false,error:'required-fields-missing',fields:missing};
    const allowed = new Set(Array.isArray(allowedSubjects)?allowedSubjects:[]);
    if (!allowed.has(record.subjectId)) return {valid:false,error:'subject-invalid'};
    if (record.sourceUrl) {
      try {
        const url = new URL(record.sourceUrl);
        if (url.protocol !== 'https:') return {valid:false,error:'source-url-must-be-https'};
        record.sourceUrl = url.href;
      } catch (_) { return {valid:false,error:'source-url-invalid'}; }
    }
    const timestamp = Number.isFinite(Date.parse(now || '')) ? new Date(now).toISOString() : new Date().toISOString();
    record.id = normalizeText(source.id,80) || ('exp-' + timestamp.replace(/[-:.TZ]/g,'').slice(0,14) + '-' +
      Math.random().toString(36).slice(2,8));
    record.createdAt = Number.isFinite(Date.parse(source.createdAt)) ?
      new Date(source.createdAt).toISOString() : timestamp;
    record.updatedAt = timestamp;
    record.schemaVersion = 1;
    return {valid:true,record};
  }

  function normalizeExperimentList(value, allowedSubjects) {
    if (!Array.isArray(value)) return [];
    const allowed = new Set(Array.isArray(allowedSubjects)?allowedSubjects:[]);
    return value.slice(-MAX_EXPERIMENTS).filter(item=>item&&typeof item==='object')
      .map(item=>{
        const clean={};
        EXPERIMENT_FIELDS.forEach(field=>clean[field]=normalizeText(item[field],FIELD_LIMITS[field]));
        const required=['title','subjectId','question','hypothesis','independentVariable',
          'dependentVariable','controlVariables','method','observation','conclusion'];
        if(required.some(field=>!clean[field])||!allowed.has(clean.subjectId))return null;
        if(clean.sourceUrl){
          try{const url=new URL(clean.sourceUrl);if(url.protocol!=='https:')return null;clean.sourceUrl=url.href;}
          catch(_){return null;}
        }
        const createdAt=Number.isFinite(Date.parse(item.createdAt))?new Date(item.createdAt).toISOString():null;
        const updatedAt=Number.isFinite(Date.parse(item.updatedAt))?new Date(item.updatedAt).toISOString():createdAt;
        return Object.assign(clean,{
          id:normalizeText(item.id,80)||('exp-imported-'+Math.random().toString(36).slice(2,10)),
          createdAt,updatedAt,schemaVersion:1
        });
      }).filter(Boolean);
  }


  function buildDailyPlan(options) {
    const config = options && typeof options === 'object' ? options : {};
    const topics = config.topics;
    const completed = config.completed;
    const reviewQueue = config.reviewQueue;
    if (!Array.isArray(topics) || !Array.isArray(completed) || !Array.isArray(reviewQueue)) {
      throw new TypeError('topics、completed 和 reviewQueue 必须是数组。');
    }
    const minutesAvailable = config.minutesAvailable === undefined ? 30 : config.minutesAvailable;
    if (!Number.isSafeInteger(minutesAvailable) || minutesAvailable < 5 || minutesAvailable > 240) {
      throw new RangeError('minutesAvailable 必须是 5 到 240 之间的整数。');
    }
    const maxItems = config.maxItems === undefined ? 8 : config.maxItems;
    if (!Number.isSafeInteger(maxItems) || maxItems < 1 || maxItems > 12) {
      throw new RangeError('maxItems 必须是 1 到 12 之间的整数。');
    }
    const edges = config.edges === undefined ? RELATIONSHIPS : config.edges;
    if (!Array.isArray(edges)) throw new TypeError('edges 必须是数组。');
    const graph = validateGraph(topics, edges);
    if (!graph.valid) throw new TypeError('知识图谱无效：' + graph.errors.join(', '));
    const now = config.now === undefined ? Date.now()
      : Number.isSafeInteger(config.now) ? config.now
      : typeof config.now === 'string' && Number.isFinite(Date.parse(config.now)) ? Date.parse(config.now)
      : NaN;
    if (!Number.isSafeInteger(now) || now < 0) throw new TypeError('now 必须是有效的毫秒时间戳或带时区日期。');
    const byId = new Map(topics.map(topic => [topic.id, topic]));
    const completedIds = new Set(completed.filter(id => typeof id === 'string' && byId.has(id)));
    const dueByTopic = new Map();
    reviewQueue.forEach(entry => {
      const topicId = entry && entry.topic && entry.topic.id;
      const dueAt = entry && entry.last && Date.parse(entry.last.dueAt);
      if (typeof topicId !== 'string' || !byId.has(topicId) || !Number.isFinite(dueAt) || dueAt > now || dueByTopic.has(topicId)) return;
      dueByTopic.set(topicId, { topicId, dueAt });
    });
    const dueReviews = Array.from(dueByTopic.values()).sort((left, right) =>
      left.dueAt - right.dueAt || left.topicId.localeCompare(right.topicId));
    const tasks = [];
    const scheduledIds = new Set();
    let remainingMinutes = minutesAvailable;
    dueReviews.forEach(review => {
      if (tasks.length >= maxItems || remainingMinutes < 5) return;
      const topic = byId.get(review.topicId);
      tasks.push({
        type: 'review',
        topicId: review.topicId,
        title: String(topic.name || topic.id),
        subjectName: String(topic.subjectName || ''),
        minutes: 5,
        dueAt: new Date(review.dueAt).toISOString(),
        reason: '该主题的主动回忆复习已到期，优先处理遗忘风险。'
      });
      scheduledIds.add(review.topicId);
      remainingMinutes -= 5;
    });
    const incomplete = topics.filter(topic => !completedIds.has(topic.id));
    const prerequisitesFor = topicId => edges
      .filter(edge => edge.type === 'prerequisite' && edge.to === topicId)
      .map(edge => edge.from);
    const unlocked = incomplete.filter(topic =>
      prerequisitesFor(topic.id).every(prerequisiteId => completedIds.has(prerequisiteId)));
    const parseTopicMinutes = topic => {
      const match = /^(\d{1,3})\s*min$/i.exec(String(topic.time || '').trim());
      return match ? Math.max(5, Math.min(120, Number(match[1]))) : 20;
    };
    unlocked.forEach(topic => {
      if (tasks.length >= maxItems || scheduledIds.has(topic.id)) return;
      const minutes = parseTopicMinutes(topic);
      if (minutes > remainingMinutes) return;
      tasks.push({
        type: 'learn',
        topicId: topic.id,
        title: String(topic.name || topic.id),
        subjectName: String(topic.subjectName || ''),
        minutes,
        dueAt: null,
        reason: '该主题尚未标记完成，且所有明确的先修知识均已记录完成。'
      });
      scheduledIds.add(topic.id);
      remainingMinutes -= minutes;
    });
    return {
      minutesAvailable,
      plannedMinutes: minutesAvailable - remainingMinutes,
      remainingMinutes,
      dueReviewCount: dueReviews.length,
      scheduledReviewCount: tasks.filter(task => task.type === 'review').length,
      blockedTopicCount: incomplete.length - unlocked.length,
      remainingLearningCount: incomplete.length - tasks.filter(task => task.type === 'learn').length,
      tasks
    };
  }

  root.PennyScienceDomain = Object.freeze({
    RELATIONSHIPS,EXPERIMENT_FIELDS,MAX_EXPERIMENTS,FIELD_LIMITS,
    validateGraph,buildPath,connectionsFor,buildDailyPlan,normalizeExperiment,normalizeExperimentList
  });
})(typeof window !== 'undefined' ? window : globalThis);
