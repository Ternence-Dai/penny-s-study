/* Penny Science Project Studio v1.
 * Project briefs connect existing lessons, labs, evidence registries and learner artifacts.
 * Progress is a local checklist only; it is not a score, certification or claim of completed work.
 */
(function (root) {
  'use strict';

  const STORAGE_KEY = 'penny-science-project-progress-v1';
  const VERSION = 2;
  const PROJECTS = [
    {
      id:'pem-fuel-cell-diagnostics',
      topicId:'fuelcell',
      title:'PEM 燃料电池：从极化曲线到性能诊断',
      eyebrow:'ENGINEERING / ELECTROCHEMISTRY / DATA',
      question:'在给定测试数据与边界条件下，电流密度、温度及测试批次如何影响单电池极化表现？哪些结论有数据支持，哪些仍只是机理假设？',
      goal:'完成一份可复查的极化性能分析：原始数据可追溯、单位一致、曲线可复现、结论区分观测与推断。',
      level:'进阶工程项目',
      duration:'4–6 小时',
      disciplines:['电化学','反应动力学','传热与传质','统计分析','工程测试'],
      relatedTopics:['fuelcell','electrochem','kinetics','systems','statistics','materials'],
      tools:[
        '课程内「燃料电池数据实验台」：导入已获授权的 CSV，检查列映射并生成极化与功率密度分析。',
        '课程内动态模型：用于理解电流密度、温度等变量的教学性影响；不能替代真实电堆模型或测试。',
        '实验记录本：记录数据批次、测试条件、假设、处理步骤和不确定度。'
      ],
      phases:[
        {id:'scope',title:'定义问题与测试边界',task:'明确分析对象是单电池还是电堆、数据属于哪个测试批次、观测变量和单位是什么。写出要比较的条件，区分固定条件与变化条件。',deliverable:'一页分析计划：研究问题、数据范围、变量表、单位、纳入/排除规则。',check:'分析对象和测试边界明确；没有把不同对象或不同单位的数据直接混合。'},
        {id:'audit',title:'审计原始数据',task:'导入你有权使用的原始 CSV。保留原文件副本，检查表头、单位、缺失值、重复点、异常值、采样顺序、测试温度和批次标识。记录所有字段映射与处理规则。',deliverable:'数据字典、原始文件名/来源、字段映射和数据质量问题清单。',check:'任何筛选、删除、单位换算都能追溯；未把缺失值静默补成观测值。'},
        {id:'curves',title:'重建极化与功率曲线',task:'使用课程数据实验台绘制电压—电流密度和功率密度—电流密度关系。检查坐标轴、单位、数据点顺序和重复测量；按测试批次或条件分组比较，不把不同条件的点连成一条曲线。',deliverable:'带单位的曲线图、峰值功率密度读数、分组比较表及绘图口径。',check:'图表能由原始数据重建；峰值来自当前数据而不是预设数值。'},
        {id:'diagnose',title:'建立有边界的性能解释',task:'结合电化学与传输课程，讨论低电流区活化损失、中电流区欧姆损失和高电流区传质限制等可能机制。逐条标记为“数据直接显示”“与机制一致”或“当前数据无法区分”，避免仅凭曲线形状定量拆分损失。',deliverable:'诊断矩阵：观测证据、候选机制、替代解释、缺少的测量和置信程度。',check:'没有把相关性写成因果，也没有把定性机理判断伪装成参数辨识结果。'},
        {id:'report',title:'形成可复现的工程报告',task:'整理研究问题、数据出处、测试条件、方法、图表、结果、误差来源、结论边界和后续验证计划。附上可复查的原始文件或受控存放位置；对外分享前移除个人或商业敏感信息。',deliverable:'PDF/Markdown 技术报告、曲线图、数据字典、处理步骤和后续验证清单。',check:'第三方能按报告中的数据版本、字段映射和步骤复算主要图表。'}
      ],
      boundaries:[
        '只分析已获授权且经过脱敏的数据；不要上传客户、公司或设备敏感数据。',
        '教学模型不是安全操作规程。不要依据本项目建议改变真实设备的压力、温度、电流或联锁设定。',
        '若只有极化曲线，没有阻抗、气体流量、压力降或其他独立测量，就不能声称已唯一识别各类损失。'
      ],
      sourceTopics:['fuelcell','electrochem','kinetics','statistics']
    },
    {
      id:'climate-evidence-investigation',
      topicId:'climate',
      title:'气候证据调查：把趋势、基线与不确定性分开',
      eyebrow:'EARTH SYSTEM / OPEN DATA / STATISTICS',
      question:'观测序列支持怎样的长期变化结论？基线、时间范围、数据版本和短期波动会如何影响解读？',
      goal:'完成一份带来源、时间范围、单位、基线和不确定性说明的气候数据调查。',
      level:'跨学科研究项目',
      duration:'3–5 小时',
      disciplines:['地球系统科学','统计推断','时间序列','数据治理'],
      relatedTopics:['climate','statistics','functions','hydrology','remote'],
      tools:[
        '课程内 NOAA CO₂ / 全球温度案例：使用当前已接入的来源与图表，不把不同指标视为同一变量。',
        '开放数据实验台：记录查询条件、数据时间范围、单位和下载日期。',
        '统计与时间序列课程：比较长期趋势与短期变异。'
      ],
      phases:[
        {id:'question',title:'限定研究问题',task:'选择一个明确指标（例如大气 CO₂ 浓度或全球温度异常），写明地理范围、时间尺度、统计口径和要回答的问题。不要把浓度、排放量和温度异常混为一谈。',deliverable:'研究问题卡：指标定义、单位、空间范围、时间范围和比较对象。',check:'研究对象与指标定义唯一且可解释。'},
        {id:'source',title:'验证数据来源与版本',task:'从课程已接入的官方数据案例或原始机构页面获取数据。记录机构、数据集名称、下载/查询日期、时间覆盖、基线期、修订版本和缺测标记。',deliverable:'来源登记表与可追溯数据文件。',check:'数据来源和时间口径可复查；未把图表截图当作原始数据。'},
        {id:'analyze',title:'分析趋势与波动',task:'先画原始时间序列，再按明确方法估计长期趋势；检查基线选择、时间窗口和极端年份对结果的影响。必要时比较平滑序列与原始序列，避免把平滑曲线当成新观测。',deliverable:'原始序列图、趋势说明、敏感性比较和异常点记录。',check:'方法可重复，且没有因选择起止年份而隐藏相反证据。'},
        {id:'interpret',title:'解释证据与局限',task:'区分描述性趋势、机制解释和因果归因。讨论测量误差、数据修订、空间覆盖和内部变率；结论只覆盖当前数据和方法支持的范围。',deliverable:'证据链报告：主张、支持证据、替代解释、局限和下一步数据需求。',check:'每条关键主张都能追溯到具体变量、时间范围和来源。'}
      ],
      boundaries:[
        '不同数据产品的指标、基线期、空间覆盖和处理方法可能不同；比较前必须对齐。',
        '温度异常不是绝对温度，CO₂ 浓度也不是 CO₂ 排放量。',
        '观测趋势本身不能单独完成所有因果归因。'
      ],
      sourceTopics:['climate','statistics','hydrology','remote']
    },
    {
      id:'ml-threshold-cost-study',
      topicId:'ml',
      title:'机器学习决策：阈值、误判成本与模型边界',
      eyebrow:'COMPUTING / MACHINE LEARNING / DECISION SCIENCE',
      question:'当误报与漏报的代价不相等时，分类阈值如何改变决策结果？为什么最低样本成本不等于真实部署最优？',
      goal:'通过可复现的教学样例构建混淆矩阵，解释阈值变化、指标变化和成本假设的关系。',
      level:'基础 → 进阶',
      duration:'2–3 小时',
      disciplines:['机器学习','统计评价','决策理论','数据伦理'],
      relatedTopics:['ml','statistics','algorithms'],
      tools:[
        '课程内阈值与误判成本实验：当前使用固定、明确标记的合成评分数据。',
        '统计推断课程：解释样本不确定性、类别比例和评估集限制。',
        '算法工作台：分析阈值搜索与指标计算的实现复杂度。'
      ],
      phases:[
        {id:'assumptions',title:'定义任务与代价假设',task:'写明正类/负类含义、预测对象、误报和漏报的业务含义，以及两类错误的相对代价。明确本项目数据是合成教学样例，不是真实业务或医疗数据。',deliverable:'决策定义表：类别含义、阈值含义、成本假设和禁止外推范围。',check:'正类、负类、误报、漏报和成本方向定义一致。'},
        {id:'experiment',title:'运行阈值实验',task:'在课程实验台调整决策阈值与误判成本，记录混淆矩阵、Precision、Recall、F1 和加权成本。比较多个阈值，观察一个指标改善时其他指标如何变化。',deliverable:'至少三个阈值情景的结果表和指标截图/记录。',check:'每个情景使用同一组样例；指标来自实验台实时计算。'},
        {id:'robustness',title:'检验样本与阈值局限',task:'讨论类别比例变化、样本量、评分分布变化、成本估计误差和校准问题。解释为什么在同一批合成数据上找到的最低成本阈值不一定能泛化。',deliverable:'误差分析：数据边界、阈值敏感性、未覆盖的真实部署条件。',check:'没有把样本内最小成本称为通用最优阈值或模型能力证明。'},
        {id:'communicate',title:'写成可审查的决策说明',task:'向非算法读者解释阈值选择意味着什么、牺牲了什么、依赖哪些成本假设，以及部署前还需要哪些独立验证。',deliverable:'一页决策备忘录，附混淆矩阵、阈值比较和模型限制。',check:'结论明确披露合成数据、成本假设与外部有效性限制。'}
      ],
      boundaries:[
        '当前实验使用合成教学数据，不能用于真实患者、客户、员工或设备的分类决策。',
        'Precision、Recall 和 F1 受类别分布与评估样本影响；不能只报一个指标。',
        '阈值优化不等于模型训练、概率校准、公平性审查或上线安全评估。'
      ],
      sourceTopics:['ml','statistics','algorithms']
    },
    {
      id:'gbif-biodiversity-sampling',
      topicId:'ecosystem',
      title:'生物多样性调查：从 GBIF 记录识别采样偏差',
      eyebrow:'LIFE SCIENCE / OPEN DATA / FIELD METHODS',
      question:'公开物种出现记录在多大程度上反映真实空间分布，又在多大程度上反映观测者、道路、研究机构和采样努力？',
      goal:'完成一份带数据来源、空间与时间过滤、去重规则和采样偏差讨论的物种记录分析。',
      level:'跨学科数据项目',
      duration:'3–4 小时',
      disciplines:['生态学','空间数据','统计抽样','数据伦理'],
      relatedTopics:['ecosystem','statistics','remote'],
      tools:[
        '科学数据实验台：查询 GBIF occurrence 公开记录，保留记录标识、来源和许可字段。',
        '统计推断课程：比较便利样本与目标总体，识别覆盖和选择偏差。',
        '实验记录本：记录检索词、区域、时间过滤与去重方法。'
      ],
      phases:[
        {id:'design',title:'定义物种与研究区域',task:'选择一个具有清晰分类名称的物种或较窄分类群，定义研究区域、时间范围和研究目的。明确要分析的是“数据库出现记录”，不是直接测量生态丰度。',deliverable:'采样设计说明：分类群、空间边界、时间范围和目标问题。',check:'研究对象和区域可复现，避免使用含糊的俗名检索。'},
        {id:'retrieve',title:'获取并保留记录来源',task:'使用科学数据实验台查询 GBIF 出现记录。保留 occurrence ID、机构/数据集信息、记录日期、坐标、许可和检索日期；检查无坐标、重复或不合理记录。',deliverable:'带来源字段的 CSV、查询条件和清洗日志。',check:'不丢弃来源与许可字段；清洗规则可复查。'},
        {id:'bias',title:'诊断空间与时间采样偏差',task:'绘制记录空间分布，比较不同地区、年份和数据提供者的记录密度。讨论道路可达性、保护区研究强度、平台覆盖和观测者努力如何影响记录数。',deliverable:'空间/时间分布图、偏差假设清单和需要补充的采样信息。',check:'没有把记录点密度直接解释成物种个体密度或真实种群规模。'},
        {id:'conclude',title:'形成可复查的生态数据报告',task:'说明数据许可、过滤条件、重复记录处理、空间偏差、未知因素和适用边界。提出若要估计丰度或趋势，需要何种标准化调查设计。',deliverable:'方法与局限报告、清洗后数据、来源清单和后续调查设计。',check:'区分数据库记录数量、观测努力和生态学总体参数。'}
      ],
      boundaries:[
        'GBIF 出现记录不是均匀随机样本，记录数量不等于个体数量或种群丰度。',
        '坐标精度、记录日期、分类学同物异名和数据提供者差异可能影响分析。',
        '分享或再分发记录时必须保留逐条许可与归属要求。'
      ],
      sourceTopics:['ecosystem','statistics','remote']
    }
  ];

  function deepFreeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.keys(value).forEach(key => deepFreeze(value[key]));
      Object.freeze(value);
    }
    return value;
  }
  deepFreeze(PROJECTS);

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    })[character]);
  }
  function getStorage(override) {
    if (override) return override;
    try { return root.localStorage; } catch (_) { return null; }
  }
  function validateProjects(values) {
    if (!Array.isArray(values)) return {valid:false,errors:['projects-not-array']};
    const errors = [];
    const projectIds = new Set();
    values.forEach((project,index) => {
      const prefix = 'project-' + index + ':';
      if (!project || typeof project !== 'object') { errors.push(prefix+'not-object'); return; }
      if (typeof project.id !== 'string' || !/^[a-z0-9-]{3,60}$/.test(project.id)) errors.push(prefix+'id-invalid');
      else if (projectIds.has(project.id)) errors.push(prefix+'id-duplicate');
      else projectIds.add(project.id);
      if (typeof project.topicId !== 'string' || !/^[a-z0-9-]{2,40}$/.test(project.topicId)) errors.push(prefix+'topic-id-invalid');
      if (typeof project.title !== 'string' || project.title.trim().length < 8) errors.push(prefix+'title-invalid');
      if (!Array.isArray(project.phases) || project.phases.length < 3) errors.push(prefix+'phases-insufficient');
      else {
        const stageIds = new Set();
        project.phases.forEach(phase => {
          if (!phase || typeof phase.id !== 'string' || !/^[a-z0-9-]{2,40}$/.test(phase.id)) errors.push(prefix+'phase-id-invalid');
          else if (stageIds.has(phase.id)) errors.push(prefix+'phase-id-duplicate');
          else stageIds.add(phase.id);
          ['title','task','deliverable','check'].forEach(field => {
            if (typeof phase[field] !== 'string' || !phase[field].trim()) errors.push(prefix+'phase-'+field+'-missing');
          });
        });
      }
      if (!Array.isArray(project.relatedTopics) || !project.relatedTopics.includes(project.topicId)) errors.push(prefix+'related-topics-invalid');
      if (!Array.isArray(project.boundaries) || project.boundaries.length < 2) errors.push(prefix+'boundaries-insufficient');
    });
    return {valid:errors.length===0,errors,count:values.length};
  }

  function emptyState() { return {version:VERSION,projects:{}}; }

  function normalizeEvidenceFields(input, options = {}) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new Error('阶段证据记录格式异常。');
    }
    const clean = (value, field, max) => {
      if (value == null) return '';
      if (typeof value !== 'string') throw new Error('阶段证据字段格式异常：' + field + '。');
      const text = value.replace(/\\r\\n?/g,'\\n').trim();
      if (text.length > max) throw new Error('阶段证据字段过长：' + field + '。');
      return text;
    };
    const summary = clean(input.summary,'摘要',1200);
    const method = clean(input.method,'方法',1200);
    const limitations = clean(input.limitations,'局限',1600);
    const evidenceUrl = clean(input.evidenceUrl,'证据链接',500);
    if (summary.length < 12) throw new Error('阶段证据摘要至少需要 12 个字符，请记录实际观察或结果。');
    if (method.length < 8) throw new Error('阶段证据方法至少需要 8 个字符，请记录数据处理或实验步骤。');
    if (evidenceUrl) {
      let parsed;
      try {
        const Url = root.URL;
        if (typeof Url !== 'function') throw new Error('URL parser unavailable');
        parsed = new Url(evidenceUrl);
      } catch (_) {
        throw new Error('阶段证据链接必须为有效的 HTTPS 地址。');
      }
      if (parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password) {
        throw new Error('阶段证据链接必须为不含账号密码的 HTTPS 地址。');
      }
    }
    const suppliedAt = input.updatedAt;
    if (options.requireTimestamp === true &&
        (typeof suppliedAt !== 'string' || !Number.isFinite(Date.parse(suppliedAt)))) {
      throw new Error('阶段证据更新时间格式异常。');
    }
    return {
      summary,
      method,
      limitations,
      evidenceUrl,
      updatedAt:options.requireTimestamp === true
        ? new Date(suppliedAt).toISOString()
        : new Date().toISOString()
    };
  }

  function normalizeState(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        (value.version !== 1 && value.version !== VERSION) ||
        !value.projects || typeof value.projects !== 'object' || Array.isArray(value.projects)) {
      throw new Error('project-progress-shape-invalid');
    }
    const sourceVersion = value.version;
    const normalized = emptyState();
    Object.keys(value.projects).forEach(projectId => {
      const project = PROJECTS.find(item => item.id === projectId);
      const record = value.projects[projectId];
      if (!project || !record || typeof record !== 'object' || Array.isArray(record) ||
          !Array.isArray(record.completedStages) || typeof record.updatedAt !== 'string' ||
          !Number.isFinite(Date.parse(record.updatedAt))) throw new Error('project-progress-record-invalid:' + projectId);
      const allowed = new Set(project.phases.map(phase => phase.id));
      const seen = new Set();
      record.completedStages.forEach(stageId => {
        if (typeof stageId !== 'string' || !allowed.has(stageId) || seen.has(stageId)) {
          throw new Error('project-progress-stage-invalid:' + projectId);
        }
        seen.add(stageId);
      });
      let evidenceByStage = {};
      if (sourceVersion === VERSION) {
        if (!record.evidenceByStage || typeof record.evidenceByStage !== 'object' || Array.isArray(record.evidenceByStage)) {
          throw new Error('project-progress-evidence-records-invalid:' + projectId + '：证据记录格式异常。');
        }
        Object.keys(record.evidenceByStage).forEach(stageId => {
          if (!allowed.has(stageId)) {
            throw new Error('project-progress-evidence-phase-invalid:' + projectId + '：证据记录引用了未知阶段。');
          }
          try {
            evidenceByStage[stageId] = normalizeEvidenceFields(record.evidenceByStage[stageId],{requireTimestamp:true});
          } catch (error) {
            throw new Error('project-progress-evidence-record-invalid:' + projectId + '：证据记录格式异常：' +
              String(error && error.message || error));
          }
        });
      }
      normalized.projects[projectId] = {
        completedStages:Array.from(seen),
        evidenceByStage,
        updatedAt:new Date(record.updatedAt).toISOString()
      };
    });
    return normalized;
  }

  function readProgress(storageOverride) {
    const storage = getStorage(storageOverride);
    if (!storage || typeof storage.getItem !== 'function') {
      return {ok:false,locked:true,records:{},raw:null,error:'本机项目进度存储不可读取；为避免覆盖原始记录，已暂停写入。'};
    }
    let raw;
    try { raw = storage.getItem(STORAGE_KEY); }
    catch (_) { return {ok:false,locked:true,records:{},raw:null,error:'读取项目进度失败；已暂停写入。'}; }
    if (raw === null) return {ok:true,locked:false,records:{},raw:null,error:null};
    try {
      const parsed = normalizeState(JSON.parse(raw));
      return {ok:true,locked:false,records:parsed.projects,raw:raw,error:null,version:parsed.version};
    } catch (error) {
      return {ok:false,locked:true,records:{},raw:raw,error:'项目进度格式异常：' + String(error && error.message || error) + '。请先导出或保留原始记录，不会自动重置。'};
    }
  }

  function cloneRecords(records) {
    const next = {};
    Object.keys(records).forEach(id => {
      const record = records[id];
      const evidenceByStage = {};
      Object.keys(record.evidenceByStage || {}).forEach(stageId => {
        evidenceByStage[stageId] = Object.assign({},record.evidenceByStage[stageId]);
      });
      next[id] = {
        completedStages:record.completedStages.slice(),
        evidenceByStage,
        updatedAt:record.updatedAt
      };
    });
    return next;
  }

  function commitProgress(storage,current,next) {
    const serialized = JSON.stringify(next);
    try {
      if (storage.getItem(STORAGE_KEY) !== current.raw) throw new Error('项目进度发生并发变化，本次写入已取消。');
      if (storage.getItem(STORAGE_KEY) !== current.raw) throw new Error('项目进度发生并发变化：刚被另一个页面更新，本次写入已取消。');
      storage.setItem(STORAGE_KEY,serialized);
      if (storage.getItem(STORAGE_KEY) !== serialized) throw new Error('项目进度写入后校验失败。');
    } catch (error) {
      throw new Error('项目进度未保存：' + String(error && error.message || error));
    }
    return readProgress(storage);
  }

  function saveEvidence(projectId,stageId,fields,storageOverride) {
    const project = PROJECTS.find(item => item.id === projectId);
    if (!project) throw new Error('未知项目，无法保存阶段证据。');
    if (!project.phases.some(phase => phase.id === stageId)) throw new Error('未知项目阶段，无法保存证据记录。');
    const storage = getStorage(storageOverride);
    const current = readProgress(storage);
    if (!current.ok) throw new Error(current.error);
    const evidence = normalizeEvidenceFields(fields);
    const next = {version:VERSION,projects:cloneRecords(current.records)};
    const prior = next.projects[projectId] || {
      completedStages:[],evidenceByStage:{},updatedAt:new Date().toISOString()
    };
    const completedBeforeEvidenceUpdate = prior.completedStages.includes(stageId);
    prior.evidenceByStage[stageId] = evidence;
    if (completedBeforeEvidenceUpdate) {
      prior.completedStages = prior.completedStages.filter(id => id !== stageId);
    }
    prior.updatedAt = evidence.updatedAt;
    next.projects[projectId] = prior;
    return commitProgress(storage,current,next);
  }

  function saveStage(projectId,stageId,completed,storageOverride) {
    const project = PROJECTS.find(item => item.id === projectId);
    if (!project) throw new Error('未知项目，无法保存阶段进度。');
    if (!project.phases.some(phase => phase.id === stageId)) throw new Error('未知项目阶段，无法保存进度。');
    const storage = getStorage(storageOverride);
    const current = readProgress(storage);
    if (!current.ok) throw new Error(current.error);
    const next = {version:VERSION,projects:cloneRecords(current.records)};
    const prior = next.projects[projectId] || {
      completedStages:[],evidenceByStage:{},updatedAt:new Date().toISOString()
    };
    if (completed === true && !prior.evidenceByStage[stageId]) {
      throw new Error('请先保存该阶段的阶段证据，再执行阶段自检。');
    }
    const set = new Set(prior.completedStages);
    if (completed === true) set.add(stageId); else set.delete(stageId);
    prior.completedStages = Array.from(set);
    prior.updatedAt = new Date().toISOString();
    next.projects[projectId] = prior;
    return commitProgress(storage,current,next);
  }

  function sourceHtml(project) {
    const registry = root.PennyScienceEvidence;
    if (!registry || typeof registry.get !== 'function') {
      return '<p class="skp-project-muted">课程来源登记模块尚未加载；不要把未核验的链接当作证据。</p>';
    }
    const links = project.sourceTopics.map(topicId => {
      const source = registry.get(topicId);
      if (!source || !/^https:\/\//i.test(source.sourceUrl || '')) return '';
      return '<li><a href="' + escapeHtml(source.sourceUrl) + '" target="_blank" rel="noopener noreferrer">' +
        escapeHtml(source.publisher + ' · ' + source.sourceTitle) + ' ↗</a><small>' +
        escapeHtml(topicId) + ' · ' + escapeHtml(source.sourceCheckedAt || '未记录检查日期') +
        ' · ' + escapeHtml(source.reviewStatus || '待学科审校') + '</small></li>';
    }).filter(Boolean).join('');
    return links ? '<details class="skp-project-sources"><summary>课程来源入口（' + project.sourceTopics.length + ' 个主题）</summary><ul>' + links +
      '</ul><p>来源链接用于追溯与进一步学习，不代表本项目结论、数据处理或答案已经通过专家审核。</p></details>'
      : '<p class="skp-project-muted">本项目关联主题尚无可用的 HTTPS 来源登记。</p>';
  }

  function relatedCoursesHtml(project) {
    const lessons = root.PennyScienceLessons;
    const buttons = project.relatedTopics.map(topicId => {
      const lesson = lessons && typeof lessons.get === 'function' ? lessons.get(topicId) : null;
      const label = lesson && lesson.title ? lesson.title : topicId;
      return '<button type="button" data-skp-topic="' + escapeHtml(topicId) + '">' + escapeHtml(label) + ' ↗</button>';
    }).join('');
    return '<section class="skp-project-related"><strong>跨学科知识路径</strong><div>' + buttons + '</div></section>';
  }

  function renderProject(project,progress) {
    const record = progress.records[project.id];
    const done = record ? record.completedStages : [];
    const evidenceByStage = record ? (record.evidenceByStage || {}) : {};
    const completedCount = done.length;
    const evidenceCount = Object.keys(evidenceByStage).length;
    const percent = Math.round(completedCount / project.phases.length * 100);
    const phases = project.phases.map((phase,index) => {
      const checked = done.includes(phase.id);
      const evidence = evidenceByStage[phase.id] || null;
      const hasEvidence = !!evidence;
      const legacyChecked = checked && !hasEvidence;
      const savedEvidenceLink = hasEvidence && evidence.evidenceUrl
        ? '<a href="' + escapeHtml(evidence.evidenceUrl) + '" target="_blank" rel="noopener noreferrer">打开阶段证据来源 ↗</a>'
        : '';
      const evidenceStatus = hasEvidence
        ? '已保存阶段证据 · ' + new Date(evidence.updatedAt).toLocaleString()
        : (legacyChecked
          ? '旧版自检记录已保留，但没有阶段证据；补充证据后可重新完成自检。'
          : '尚未保存阶段证据；请先记录真实观察、方法和局限。');
      return '<li class="skp-project-phase' + (checked ? ' is-complete' : '') + (hasEvidence ? ' has-evidence' : '') + '">' +
        '<div class="skp-project-phase__main"><label class="skp-project-phase__check">' +
        '<input type="checkbox" data-skp-project-stage="' + escapeHtml(phase.id) + '" data-skp-project-id="' + escapeHtml(project.id) + '"' +
        (checked ? ' checked' : '') + ((progress.locked || (!hasEvidence && !checked)) ? ' disabled' : '') + '>' +
        '<span class="skp-project-phase__body"><span class="skp-project-phase__number">' + String(index+1).padStart(2,'0') +
        '</span><strong>' + escapeHtml(phase.title) + '</strong><small>' + escapeHtml(phase.task) +
        '</small><em><b>预期交付</b> ' + escapeHtml(phase.deliverable) + '</em><em><b>自检标准</b> ' + escapeHtml(phase.check) +
        '</em></span></label><span class="skp-project-phase__state">' + (checked ? '已自检' : (hasEvidence ? '证据已保存 · 待自检' : '待记录证据')) + '</span></div>' +
        '<details class="skp-project-evidence"' + (hasEvidence ? ' open' : '') + '><summary>' +
        (hasEvidence ? '查看 / 更新阶段证据' : '记录本阶段证据') +
        '</summary><div class="skp-project-evidence__fields">' +
        '<label><span>实际观察与结果 <b>必填 · 12–1200 字</b></span><textarea data-skp-project-evidence-summary data-skp-project-id="' + escapeHtml(project.id) +
        '" data-skp-project-stage-id="' + escapeHtml(phase.id) + '" maxlength="1200"' + (progress.locked ? ' disabled' : '') +
        ' placeholder="记录本阶段真实完成了什么、看到什么、得到什么结果。不要填写计划中的结果。">' + escapeHtml(evidence ? evidence.summary : '') + '</textarea></label>' +
        '<label><span>方法、数据处理或实验步骤 <b>必填 · 8–1200 字</b></span><textarea data-skp-project-evidence-method data-skp-project-id="' + escapeHtml(project.id) +
        '" data-skp-project-stage-id="' + escapeHtml(phase.id) + '" maxlength="1200"' + (progress.locked ? ' disabled' : '') +
        ' placeholder="记录数据版本、筛选规则、计算步骤、实验条件或软件设置。">' + escapeHtml(evidence ? evidence.method : '') + '</textarea></label>' +
        '<label><span>局限、误差或尚未解决的问题 <small>选填 · 最多 1600 字</small></span><textarea data-skp-project-evidence-limitations data-skp-project-id="' + escapeHtml(project.id) +
        '" data-skp-project-stage-id="' + escapeHtml(phase.id) + '" maxlength="1600"' + (progress.locked ? ' disabled' : '') +
        ' placeholder="说明不确定性、数据缺口、替代解释或下一步验证。">' + escapeHtml(evidence ? evidence.limitations : '') + '</textarea></label>' +
        '<label><span>可复查的 HTTPS 证据链接 <small>选填 · 最多 500 字</small></span><input type="url" data-skp-project-evidence-url data-skp-project-id="' + escapeHtml(project.id) +
        '" data-skp-project-stage-id="' + escapeHtml(phase.id) + '" maxlength="500"' + (progress.locked ? ' disabled' : '') +
        ' value="' + escapeHtml(evidence ? evidence.evidenceUrl : '') + '" placeholder="https://…"></label>' +
        '<div class="skp-project-evidence__actions"><button type="button" data-skp-project-save-evidence data-skp-project-id="' + escapeHtml(project.id) +
        '" data-skp-project-stage-id="' + escapeHtml(phase.id) + '"' + (progress.locked ? ' disabled' : '') + '>保存阶段证据</button>' +
        '<small data-skp-project-evidence-status role="status" aria-live="polite">' + escapeHtml(evidenceStatus) + '</small></div>' +
        '<div class="skp-project-evidence__link" data-skp-project-evidence-link>' + savedEvidenceLink + '</div>' +
        '</div></details></li>';
    }).join('');
    const tools = project.tools.map(item => '<li>' + escapeHtml(item) + '</li>').join('');
    const boundaries = project.boundaries.map(item => '<li>' + escapeHtml(item) + '</li>').join('');
    return '<section class="skp-project-panel" data-skp-project-panel="' + escapeHtml(project.id) + '" aria-label="' + escapeHtml(project.title) + '">' +
      '<header class="skp-project-panel__head"><div><span class="skp-project-eyebrow">' + escapeHtml(project.eyebrow) + '</span><h5>' + escapeHtml(project.title) +
      '</h5><p>' + escapeHtml(project.question) + '</p><div class="skp-project-tags">' + project.disciplines.map(item => '<span>' + escapeHtml(item) + '</span>').join('') +
      '</div></div><div class="skp-project-progress"><strong data-skp-project-count>' + (progress.locked ? '—' : completedCount + ' / ' + project.phases.length) +
      '</strong><span>阶段自检 · 留证 <b data-skp-project-evidence-count>' + (progress.locked ? '—' : evidenceCount) + '</b></span><i><b data-skp-project-bar style="width:' +
      (progress.locked ? '0' : percent) + '%"></b></i></div></header>' +
      '<p class="skp-project-goal"><b>项目目标</b> ' + escapeHtml(project.goal) + '<span>' + escapeHtml(project.level) + ' · ' + escapeHtml(project.duration) + '</span></p>' +
      relatedCoursesHtml(project) +
      '<p class="skp-project-handoff">每个阶段先保存实际观察、方法和局限，再执行个人自检。最终报告仍需在课程下方「实践成果」中提交；这些记录不会自动成为专家审核或认证。</p>' +
      '<div class="skp-project-workflow"><div class="skp-project-workflow__heading"><strong>项目工作流</strong><small>阶段完成必须有对应证据记录；旧版勾选会被保留并标记为“未附证据”。所有记录只保存在当前设备。</small></div><ol>' + phases + '</ol></div>' +
      '<div class="skp-project-resources"><section><strong>可用工具</strong><ul>' + tools + '</ul></section>' +
      '<section><strong>方法与安全边界</strong><ul>' + boundaries + '</ul></section></div>' +
      sourceHtml(project) +
      '<footer class="skp-project-actions"><button type="button" data-skp-project-artifact="' + escapeHtml(project.id) + '">记录项目成果 →</button>' +
      '<button type="button" data-skp-project-export="' + escapeHtml(project.id) + '">导出项目报告</button>' +
      '<span data-skp-project-status role="status" aria-live="polite">' + (progress.locked ? escapeHtml(progress.error) : (record ? '最近更新：' + escapeHtml(new Date(record.updatedAt).toLocaleString()) : '尚无阶段记录；完成一步后会保存在当前设备。')) +
      '</span>' + (progress.locked && progress.raw !== null ? '<button type="button" data-skp-project-export-recovery>导出原始进度</button>' : '') +
      '</footer><small class="skp-project-privacy">项目进度与阶段证据仅保存在当前浏览器设备，不会上传或跨设备同步；请勿粘贴客户或公司敏感数据。</small></section>';
  }

  function renderForTopic(topicId) {
    const selected = PROJECTS.filter(project => project.topicId === topicId);
    if (!selected.length) return '';
    const progress = readProgress();
    return '<section class="skp-project-studio" aria-label="项目式学习">' +
      '<div class="skp-project-studio__heading"><span>PROJECT-BASED LEARNING / FIELD WORK</span><strong>把课程知识变成可复查的工程与研究项目</strong>' +
      '<p>每个项目都提供问题、阶段任务、预期交付和自检标准。按实际完成情况记录进度，作品仍需由学习者提交并自行核验。</p></div>' +
      selected.map(project => renderProject(project,progress)).join('') + '</section>';
  }

  function renderCards() {
    const progress = readProgress();
    return '<section class="skp-section skp-project-discovery" id="skp-project-discovery"><div class="skp-section-heading"><div>' +
      '<span class="skp-eyebrow">02 / PROJECT-BASED LEARNING</span><h3>从课程走向真实问题</h3>' +
      '<p>跨学科项目把知识、数据、模型、实验记录和成果交付连接起来；不提供虚构的完成状态。</p></div><span class="skp-section-index">4 PROJECT BRIEFS</span></div>' +
      '<div class="skp-project-card-grid">' + PROJECTS.map(project => {
        const record = progress.records[project.id];
        const done = record ? record.completedStages.length : 0;
        const evidenceCount = record ? Object.keys(record.evidenceByStage || {}).length : 0;
        const percent = Math.round(done / project.phases.length * 100);
        return '<article class="skp-project-card"><span>' + escapeHtml(project.eyebrow) + '</span><h4>' + escapeHtml(project.title) +
          '</h4><p>' + escapeHtml(project.goal) + '</p><div><small>' + escapeHtml(project.level) + ' · ' + escapeHtml(project.duration) +
          '</small><b>' + (progress.locked ? '进度不可读取' : done + ' / ' + project.phases.length + ' 自检 · ' + evidenceCount + ' 份证据') + '</b></div>' +
          '<i><b style="width:' + (progress.locked ? '0' : percent) + '%"></b></i>' +
          '<button type="button" data-skp-topic="' + escapeHtml(project.topicId) + '">进入项目课程 ↗</button></article>';
      }).join('') + '</div><p class="skp-project-discovery__note">' +
      (progress.locked ? escapeHtml(progress.error) : '项目卡片只显示本机阶段自检进度，不代表课程掌握度或第三方验收。') +
      '</p></section>';
  }

  function toMarkdown(projectId) {
    const project = PROJECTS.find(item => item.id === projectId);
    if (!project) throw new Error('未知项目，无法导出任务书。');
    const registry = root.PennyScienceEvidence;
    const progress = readProgress();
    const record = progress.records[project.id];
    const lines = [
      '# ' + project.title,
      '',
      '> Penny Science Lab 项目任务书。勾选记录为学习者自检，不等同于成果提交、专家审核或认证。',
      '',
      '## 研究问题',
      project.question,
      '',
      '## 项目目标',
      project.goal,
      '',
      '## 跨学科关联',
      project.relatedTopics.join('、'),
      '',
      '## 阶段工作流'
    ];
    project.phases.forEach((phase,index) => {
      const evidence = record && record.evidenceByStage ? record.evidenceByStage[phase.id] : null;
      const checked = !!(record && record.completedStages.includes(phase.id));
      lines.push('', '### ' + (index+1) + '. ' + phase.title,
        '- 任务：' + phase.task,
        '- 预期交付：' + phase.deliverable,
        '- 自检标准：' + phase.check,
        '- 当前本机记录：' + (checked ? (evidence ? '已勾选（附阶段证据）' : '已勾选（旧版进度迁移，未附阶段证据）') : '未勾选'),
        '- 阶段证据记录：');
      if (evidence) {
        lines.push(
          '  - 观察与结果：' + evidence.summary,
          '  - 方法与步骤：' + evidence.method,
          '  - 局限与未解决问题：' + (evidence.limitations || '未填写'),
          '  - 可复查链接：' + (evidence.evidenceUrl || '未提供'),
          '  - 保存时间：' + evidence.updatedAt
        );
      } else {
        lines.push('  - 尚未记录阶段证据。');
      }
    });
    lines.push('', '## 可用工具');
    project.tools.forEach(item => lines.push('- ' + item));
    lines.push('', '## 方法与安全边界');
    project.boundaries.forEach(item => lines.push('- ' + item));
    lines.push('', '## 来源入口');
    project.sourceTopics.forEach(topicId => {
      const source = registry && registry.get ? registry.get(topicId) : null;
      if (source) lines.push('- ' + source.publisher + ' — ' + source.sourceTitle + ': ' + source.sourceUrl +
        '（来源入口，不代表平台内容已经通过人工审核）');
    });
    lines.push('', '## 交付清单',
      '- [ ] 研究问题与分析边界',
      '- [ ] 原始数据与来源登记',
      '- [ ] 可复现的计算、图表或实验记录',
      '- [ ] 结果、不确定度与局限',
      '- [ ] 技术报告与后续验证建议',
      '',
      '项目进度记录：' + (record ? record.updatedAt : '无本机阶段记录'),
      '项目版本：' + VERSION,
      '');
    return lines.join('\n');
  }

  function downloadBrief(projectId) {
    const markdown = toMarkdown(projectId);
    if (!root.Blob || !root.URL || typeof root.URL.createObjectURL !== 'function') {
      throw new Error('当前浏览器不支持任务书下载。');
    }
    const project = PROJECTS.find(item => item.id === projectId);
    const blob = new root.Blob([markdown],{type:'text/markdown;charset=utf-8'});
    const url = root.URL.createObjectURL(blob);
    try {
      const anchor = root.document.createElement('a');
      anchor.href = url;
      anchor.download = project.id + '-project-brief.md';
      anchor.hidden = true;
      root.document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } finally {
      root.URL.revokeObjectURL(url);
    }
    return markdown.length;
  }

  function downloadRecovery() {
    const progress = readProgress();
    if (!progress.locked || progress.raw === null) throw new Error('当前没有可导出的异常原始项目记录。');
    if (!root.Blob || !root.URL || typeof root.URL.createObjectURL !== 'function') throw new Error('当前浏览器不支持原始进度导出。');
    const blob = new root.Blob([progress.raw],{type:'application/json;charset=utf-8'});
    const url = root.URL.createObjectURL(blob);
    try {
      const anchor = root.document.createElement('a');
      anchor.href = url;
      anchor.download = 'penny-science-project-progress-recovery.json';
      anchor.hidden = true;
      root.document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } finally { root.URL.revokeObjectURL(url); }
    return progress.raw.length;
  }

  function mount(host) {
    if (!host || host.dataset.skpProjectStudioMounted === 'true') return false;
    host.dataset.skpProjectStudioMounted = 'true';
    host.addEventListener('change',event => {
      const input = event.target && event.target.closest
        ? event.target.closest('[data-skp-project-stage]') : null;
      if (!input || !host.contains(input)) return;
      const panel = input.closest('[data-skp-project-panel]');
      const projectId = input.dataset.skpProjectId;
      try {
        const progress = saveStage(projectId,input.dataset.skpProjectStage,input.checked);
        const project = PROJECTS.find(item => item.id === projectId);
        const record = progress.records[projectId];
        const count = panel && panel.querySelector('[data-skp-project-count]');
        const bar = panel && panel.querySelector('[data-skp-project-bar]');
        const status = panel && panel.querySelector('[data-skp-project-status]');
        const done = record ? record.completedStages.length : 0;
        if (count) count.textContent = done + ' / ' + project.phases.length;
        if (bar) bar.style.width = Math.round(done / project.phases.length * 100) + '%';
        if (status) status.textContent = '已保存本机自检进度：' + done + ' / ' + project.phases.length + ' 阶段。';
        input.closest('.skp-project-phase')?.classList.toggle('is-complete',input.checked);
      } catch(error) {
        input.checked = !input.checked;
        input.disabled = true;
        if (panel) {
          panel.querySelectorAll('[data-skp-project-stage]').forEach(item => { item.disabled = true; });
          const status = panel.querySelector('[data-skp-project-status]');
          if (status) status.textContent = String(error && error.message || error);
        }
      }
    });
    host.addEventListener('click',event => {
      const evidenceButton = event.target && event.target.closest
        ? event.target.closest('[data-skp-project-save-evidence]') : null;
      if (evidenceButton && host.contains(evidenceButton)) {
        event.preventDefault();
        const projectId = evidenceButton.dataset.skpProjectId;
        const stageId = evidenceButton.dataset.skpProjectStageId;
        const phase = evidenceButton.closest('.skp-project-phase');
        const panel = evidenceButton.closest('[data-skp-project-panel]');
        const projectStatus = panel && panel.querySelector('[data-skp-project-status]');
        const field = selector => phase && phase.querySelector(selector);
        const status = field('[data-skp-project-evidence-status]');
        const checkbox = field('[data-skp-project-stage]');
        const wasCheckedBeforeEvidenceUpdate = !!(checkbox && checkbox.checked);
        try {
          const progress = saveEvidence(projectId,stageId,{
            summary:field('[data-skp-project-evidence-summary]')?.value || '',
            method:field('[data-skp-project-evidence-method]')?.value || '',
            limitations:field('[data-skp-project-evidence-limitations]')?.value || '',
            evidenceUrl:field('[data-skp-project-evidence-url]')?.value || ''
          });
          const evidence = progress.records[projectId].evidenceByStage[stageId];
          const wasSelfCheckReset = wasCheckedBeforeEvidenceUpdate &&
            !progress.records[projectId].completedStages.includes(stageId);
          if (status) status.textContent = '已保存阶段证据 · ' + new Date(evidence.updatedAt).toLocaleString() +
            (wasSelfCheckReset ? ' · 证据更新后已重置自检' : '');
          evidenceButton.textContent = '更新阶段证据';
          phase?.classList.add('has-evidence');
          if (wasSelfCheckReset && checkbox) {
            checkbox.checked = false;
            phase?.classList.remove('is-complete');
          }
          if (checkbox) checkbox.disabled = false;
          const project = PROJECTS.find(item => item.id === projectId);
          const completedCount = progress.records[projectId].completedStages.length;
          const completedCounter = panel && panel.querySelector('[data-skp-project-count]');
          const progressBar = panel && panel.querySelector('[data-skp-project-bar]');
          if (completedCounter && project) completedCounter.textContent = completedCount + ' / ' + project.phases.length;
          if (progressBar && project) progressBar.style.width =
            Math.round(completedCount / project.phases.length * 100) + '%';
          const phaseState = field('.skp-project-phase__state');
          if (phaseState) phaseState.textContent = wasSelfCheckReset
            ? '证据已更新 · 请重新自检'
            : (checkbox && checkbox.checked ? '已自检' : '证据已保存 · 待自检');
          const linkWrap = field('[data-skp-project-evidence-link]');
          if (linkWrap) linkWrap.innerHTML = evidence.evidenceUrl
            ? '<a href="' + escapeHtml(evidence.evidenceUrl) + '" target="_blank" rel="noopener noreferrer">打开阶段证据来源 ↗</a>'
            : '';
          const count = panel && panel.querySelector('[data-skp-project-evidence-count]');
          if (count) count.textContent = Object.keys(progress.records[projectId].evidenceByStage).length;
          if (projectStatus) projectStatus.textContent = wasSelfCheckReset
            ? '阶段证据已更新并保存到当前设备；旧自检已撤销，请重新核对内容并执行个人自检。'
            : '阶段证据已保存到当前设备；请核对内容后再执行个人自检。';
        } catch(error) {
          if (status) status.textContent = String(error && error.message || error);
          else if (projectStatus) projectStatus.textContent = String(error && error.message || error);
        }
        return;
      }
      const artifactButton = event.target && event.target.closest
        ? event.target.closest('[data-skp-project-artifact]') : null;
      if (artifactButton && host.contains(artifactButton)) {
        event.preventDefault();
        const project = PROJECTS.find(item => item.id === artifactButton.dataset.skpProjectArtifact);
        const panel = artifactButton.closest('[data-skp-project-panel]');
        const status = panel && panel.querySelector('[data-skp-project-status]');
        const form = project && host.querySelector('form[data-skp-artifact-topic="' + project.topicId + '"]');
        const section = form && form.closest('[data-skp-artifact-section]');
        if (!section || !form) {
          if (status) status.textContent = '当前课程的实践成果表单尚不可用；请先检查课程是否完整加载。';
          return;
        }
        section.scrollIntoView({behavior:'auto',block:'start'});
        const summary = form.querySelector('[name="workSummary"]');
        if (summary) summary.focus({preventScroll:true});
        if (status) status.textContent = '已定位到课程成果表单。请填写真实工作、证据与反思，再由你主动保存或提交。';
        return;
      }
      const recoveryButton = event.target && event.target.closest
        ? event.target.closest('[data-skp-project-export-recovery]') : null;
      if (recoveryButton && host.contains(recoveryButton)) {
        event.preventDefault();
        const panel = recoveryButton.closest('[data-skp-project-panel]');
        const status = panel && panel.querySelector('[data-skp-project-status]');
        try {
          const length = downloadRecovery();
          if (status) status.textContent = '原始项目进度已导出（' + length + ' 字符）；未改写异常记录。';
        } catch(error) {
          if (status) status.textContent = String(error && error.message || error);
        }
        return;
      }
      const button = event.target && event.target.closest
        ? event.target.closest('[data-skp-project-export]') : null;
      if (!button || !host.contains(button)) return;
      event.preventDefault();
      const panel = button.closest('[data-skp-project-panel]');
      const status = panel && panel.querySelector('[data-skp-project-status]');
      try {
        const length = downloadBrief(button.dataset.skpProjectExport);
        if (status) status.textContent = '项目任务书已生成（' + length + ' 字符），下载保存在当前设备。';
      } catch(error) {
        if (status) status.textContent = String(error && error.message || error);
      }
    });
    return true;
  }

  const validation = validateProjects(PROJECTS);
  root.PennyScienceProjects = Object.freeze({
    version:'2.0.0',
    storageKey:STORAGE_KEY,
    projects:PROJECTS,
    validate:() => validation,
    get:id => PROJECTS.find(project => project.id === id) || null,
    forTopic:topicId => PROJECTS.filter(project => project.topicId === topicId),
    readProgress:readProgress,
    saveStage:saveStage,
    saveEvidence:saveEvidence,
    renderForTopic:renderForTopic,
    renderCards:renderCards,
    toMarkdown:toMarkdown,
    downloadBrief:downloadBrief,
    getRecoveryRaw:storage => { const snapshot = readProgress(storage); return snapshot.locked ? snapshot.raw : null; },
    mount:mount
  });
})(typeof window !== 'undefined' ? window : globalThis);
