/* Penny Science Knowledge Platform v1
 * A cross-disciplinary learning layer: concept pathways, evidence discovery,
 * local mastery tracking and open-data labs. Astronomy practice remains intact.
 */
(function () {
  'use strict';

  const STORE_KEY = 'penny-science-hub-v1';
  const EXPERIMENT_KEY = 'penny-science-experiments-v1';
  const SEARCH_CACHE_KEY = 'penny-science-federated-research-cache-v1';
  const DATA_CACHE_KEY = 'penny-science-open-data-cache-v2';
  const DATA_CACHE_TTL = 6 * 60 * 60 * 1000;
  let lastOpenDataResult = null;
  let lastResearchResult = null;
  let openDataRequestId = 0;
  let openDataFetchQueue = Promise.resolve();
  let lastOpenDataRequestAt = 0;
  const DOMAIN = window.PennyScienceDomain;
  const EVIDENCE = window.PennyScienceEvidence;
  const PRACTICE = window.PennySciencePractice;
  const LESSONS = window.PennyScienceLessons;
  const VISUAL_LESSONS = window.PennyScienceVisualLessons;
  const LESSON_PROGRESS = window.PennyScienceLessonProgress;
  const ARTIFACTS = window.PennyScienceArtifacts;
  const EVIDENCE_FILES = window.PennyScienceEvidenceFiles;
  const ZIP_ARCHIVE = window.PennyScienceZipArchive;
  const MOTION_LAB = window.PennyMotionLab;
  const STATISTICS_LAB = window.PennyScienceSamplingLab;
  const STOICH_LAB = window.PennyStoichiometryLab;
  const KINETICS_LAB = window.PennyKineticsLab;
  const CELL_MEMBRANE_LAB = window.PennyCellMembraneLab;
  const EVOLUTION_LAB = window.PennyScienceEvolutionLab;
  const PID_CONTROL_LAB = window.PennyPIDControlLab;
  const INDUSTRIAL_TELEMETRY_LAB = window.PennyScienceIndustrialTelemetryLab;
  const FUNCTION_LAB = window.PennyScienceFunctionLab;
  const CALCULUS_LAB = window.PennyScienceCalculusLab;
  const CONCEPT_LABS = window.PennyScienceConceptLabs;
  const ML_DECISION_LAB = window.PennyScienceMlDecisionLab;
  const ALGORITHM_WORKBENCH = window.PennyScienceAlgorithmWorkbench;
  const EXPLORATION_QUESTS = window.PennyScienceExplorationQuests;
  const CLIMATE_CASE = window.PennyClimateCase;
  const NOAA_CO2_CASE = window.PennyScienceNoaaCo2Case;
  const USGS_WATER = window.PennyScienceUsgsWaterData;
  const PROJECT_STUDIO = window.PennyScienceProjects;
  const MAX_TOPIC_QUIZ_ATTEMPTS = 500;
  const REVIEW_DOMAIN_URL = '../../src/domain/index.js?v=20261215-science-review-v1';
  let reviewDomainPromise = null;
  let scienceViewActive = false;
  let stateStorageLocked = false;
  let stateRecoveryRaw = null;
  let stateRecoveryReason = null;
  const subjects = [
    {id:'math',icon:'∑',name:'数学与统计',group:'形式科学',color:'violet',summary:'从数与结构到概率、统计推断和数学建模。',topics:[
      {id:'functions',name:'函数与变化',level:'基础 → 进阶',time:'25 min',question:'如何用一个函数描述现实世界中的变化？',body:'函数把输入与输出之间的确定关系形式化。学习时先识别变量、定义域和值域，再观察图像、斜率与变化率。线性模型适合恒定变化率；指数模型适合比例增长；真实数据需要检验模型假设。',practice:'选取一天的气温记录，分别尝试线性拟合与分段拟合，比较残差。'},
      {id:'statistics',name:'统计推断',level:'进阶',time:'35 min',question:'样本结果能在多大程度上代表总体？',body:'统计推断用样本信息估计总体参数或检验假设。必须区分描述统计与推断统计，并报告样本量、抽样方式、效应量和不确定性。p 值不是“假设为真的概率”。',practice:'对一组公开数据计算均值、中位数、标准差和置信区间，并解释各指标的局限。',},
      {id:'calculus',name:'微积分与瞬时变化率',level:'基础 → 进阶',time:'55 min',question:'如何从平均变化率走向某一瞬间的变化率？',body:'导数把曲线在一点附近的瞬时变化率形式化为切线斜率。理解时要连接割线、极限、切线和单位；导数模型必须说明函数连续性、可导条件和测量尺度。',practice:'用抛物线位置模型计算不同时间的瞬时速度，并比较相邻时间间隔下的割线斜率。'}
    ]},
    {id:'physics',icon:'⚛',name:'物理学',group:'自然科学',color:'cyan',summary:'用实验、模型和守恒定律理解自然现象。',topics:[
      {id:'mechanics',name:'力学与运动',level:'基础 → 进阶',time:'30 min',question:'如何从位置数据推导速度、加速度与受力？',body:'运动学描述位置、速度和加速度随时间的变化；动力学进一步用牛顿定律把合力与加速度联系起来。建立模型时明确参考系、正方向、初始条件和忽略的作用。',practice:'用视频逐帧记录小球位置，绘制 x-t、v-t 图，并估算加速度。'},
      {id:'energy',name:'能量与热力学',level:'基础 → 进阶',time:'30 min',question:'能量如何在系统边界内外传递与转化？',body:'能量守恒是分析系统的核心。热力学需要明确系统、环境、状态量与过程量；温度、热量和内能不是同一个概念。实验测量必须说明热损失与不确定度。',practice:'设计简易量热实验，记录质量、温度变化并估算能量收支。',},
      {id:'circuits',name:'电路与电能传输',level:'基础 → 进阶',time:'55 min',question:'电压、电流、电阻和电功率如何共同描述一个直流电路？',body:'电路模型需要明确电源、负载、回路和参考方向。欧姆定律与基尔霍夫定律帮助分析串并联网络；真实电源存在内阻，仪表接入也会改变被测电路。',practice:'用低压教学电路或仿真比较串并联电阻的等效电阻、电流分配和功率。'}
    ]},
    {id:'chemistry',icon:'⚗',name:'化学',group:'自然科学',color:'amber',summary:'从原子、分子到反应动力学与材料性质。',topics:[
      {id:'reactions',name:'化学反应与计量',level:'基础 → 进阶',time:'30 min',question:'如何用守恒关系预测反应物与产物的量？',body:'化学方程式表达反应物与产物的化学计量关系。配平遵循元素原子守恒和电荷守恒；摩尔、摩尔质量与限量试剂把微观粒子数连接到可测量的宏观质量。',practice:'用给定反应式计算理论产量，再用实验产量计算百分产率。'},
      {id:'electrochem',name:'电化学基础',level:'进阶',time:'35 min',question:'电子流动与离子迁移如何共同构成电化学回路？',body:'氧化还原反应涉及电子转移。原电池把自发化学反应转化为电能；电解池由外部电源驱动非自发反应。分析时标出阳极、阴极、电子方向和离子迁移方向。',practice:'比较不同电极材料与电解质条件下的电压变化，并记录温度与负载。',},
      {id:'kinetics',name:'化学动力学与反应速率',level:'进阶',time:'55 min',question:'如何用浓度—时间数据判断反应进行得有多快？',body:'反应速率表示反应物消耗或产物生成随时间的变化。化学计量系数约束不同组分的速率关系；速率方程和反应级数必须由实验数据确定，不能直接从总反应式猜出。',practice:'分析公开或合成教学浓度—时间数据，估算区间速率并比较温度、浓度与催化条件。'}
    ]},
    {id:'biology',icon:'🧬',name:'生命科学',group:'自然科学',color:'green',summary:'从分子、细胞到生态系统与演化。',topics:[
      {id:'cell',name:'细胞与遗传',level:'基础 → 进阶',time:'30 min',question:'遗传信息如何从 DNA 传递并影响性状？',body:'中心法则概括 DNA 复制、转录与翻译的信息流。基因表达受调控网络和环境影响；基因型与表型并非简单的一对一决定关系。',practice:'绘制 DNA → RNA → 蛋白质流程图，并标出转录与翻译发生的位置。'},
      {id:'ecosystem',name:'生态系统',level:'基础 → 进阶',time:'25 min',question:'能量流动和物质循环为何具有不同规律？',body:'能量沿食物网传递并逐级耗散，物质则通过生物地球化学循环在环境与生物之间迁移。分析生态数据时要考虑尺度、季节性和采样偏差。',practice:'选取一个地区的公开物种观测记录，比较季节变化与栖息地差异。',},
      {id:'evolution',name:'演化与自然选择',level:'基础 → 进阶',time:'55 min',question:'群体中的遗传变异如何在世代间改变性状频率？',body:'演化描述种群遗传特征随世代发生变化。自然选择依赖可遗传变异与繁殖成功差异；遗传漂变、基因流和突变也会改变等位基因频率，个体不会因为“需要”而定向进化。',practice:'使用小型种群模拟不同选择压力和群体规模，记录等位基因频率随世代变化。'}
    ]},
    {id:'computer',icon:'⌘',name:'计算机与人工智能',group:'形式科学 / 工程',color:'blue',summary:'算法、软件、数据、机器学习与可信 AI。',topics:[
      {id:'algorithms',name:'算法与复杂度',level:'基础 → 进阶',time:'30 min',question:'输入规模增长时，算法的计算成本如何变化？',body:'算法分析关注时间与空间复杂度。大 O 表示渐近增长上界，不等于实际运行时间。比较算法还要考虑常数因子、内存、数据分布和实现细节。',practice:'实现线性搜索与二分搜索，记录不同规模输入下的比较次数。'},
      {id:'ml',name:'机器学习基础',level:'进阶',time:'40 min',question:'模型如何从训练数据中学习可泛化的规律？',body:'机器学习通过目标函数、模型参数和训练数据建立预测关系。训练集、验证集和测试集必须隔离；检查数据泄漏、偏差、方差、校准与分布漂移。',practice:'在 UCI 数据集上建立基线模型，报告划分策略、指标和错误案例。',},
      {id:'data-structures',name:'数据结构与抽象数据类型',level:'基础 → 进阶',time:'55 min',question:'同一组数据为什么需要不同的组织方式？',body:'数据结构定义数据元素及其关系，并为操作提供成本模型。数组、链表、栈、队列、哈希表和树在访问、插入、删除与内存开销上各有权衡；选择要从操作模式和约束出发。',practice:'用同一份任务队列实现数组队列和链表队列，比较操作次数、边界情况和内存结构。'}
    ]},
    {id:'earth',icon:'🌍',name:'地球与环境科学',group:'自然科学',color:'teal',summary:'气候、海洋、地质、遥感与可持续发展。',topics:[
      {id:'climate',name:'气候系统',level:'基础 → 进阶',time:'35 min',question:'天气变化与长期气候趋势如何区分？',body:'天气描述短时间大气状态，气候描述长期统计特征。气候分析需要明确基准期、时间尺度、观测不确定性和自然变率，不能把单次天气事件等同于气候趋势。',practice:'下载公开温度时间序列，比较年际波动与长期趋势，并标注数据来源。'},
      {id:'remote',name:'遥感与地理数据',level:'进阶',time:'35 min',question:'卫星传感器如何把地表信息转换为可分析的数据？',body:'遥感测量电磁辐射并形成不同波段影像。空间分辨率、光谱分辨率、时间分辨率和辐射分辨率共同决定数据适用范围；云、几何畸变和大气影响需要处理。',practice:'比较同一地点不同日期的卫星影像，记录云量和地表变化。',},
      {id:'hydrology',name:'水文循环与流域系统',level:'基础 → 进阶',time:'55 min',question:'降水如何在蒸散、径流、入渗和地下水之间分配？',body:'水文循环连接大气、地表水、土壤、冰雪和地下水储库。太阳能驱动蒸发与蒸散，重力驱动降水和径流；流域水量平衡还受土地利用、取水和水库调度影响。',practice:'选择公开流域资料，绘制降水—径流过程并区分观测、估算和缺测值。'}
    ]},
    {id:'engineering',icon:'⚙',name:'工程与材料',group:'应用科学',color:'orange',summary:'把科学原理转化为可验证的工程系统。',topics:[
      {id:'materials',name:'材料结构与性能',level:'基础 → 进阶',time:'35 min',question:'微观结构如何影响宏观材料性能？',body:'材料性能由成分、晶体结构、缺陷、微观组织和加工历史共同决定。强度、韧性、导电性和耐腐蚀性之间常存在权衡，必须在工况下测试。',practice:'制作材料性能对比矩阵，记录测试条件、数据来源和不确定度。'},
      {id:'systems',name:'系统建模与数字孪生',level:'进阶',time:'75 min',question:'如何把机理模型、现场数据和模型验证连接成可追溯的数字孪生？',body:'数字孪生围绕明确的物理对象，把系统边界、机理或经验模型、带时间语义的现场数据、状态同步和模型验证连接起来。必须保留设备身份、测点单位、时间戳、数据质量和模型版本，并用独立数据检查预测偏差；可视化不等于闭环控制。',practice:'用明确标记为合成教学数据的热过程 CSV，建立只读模型，处理重复/乱序/过期数据，计算 Bias、MAE 和 RMSE，并写出模型适用边界与禁止执行的动作。',},
      {id:'fuelcell',name:'质子交换膜燃料电池',level:'进阶',time:'60–75 min',question:'氢气中的电子和质子如何通过不同路径协同产生电能？',body:'PEM 燃料电池在阳极将氢分解为质子和电子；质子穿过质子交换膜，电子经外部电路输出电流，并在阴极与氧反应生成水和热。单电池电压、极化损失、气体供给和水热管理共同影响堆性能。',practice:'用示意模型标注阳极、阴极、膜、电堆连接、电子流、质子迁移和水热输出，再分析极化曲线的三个区域。'}
    ]},
    {id:'space',icon:'🪐',name:'天文学与空间科学',group:'自然科学',color:'purple',summary:'延续原有天文竞赛题库、星图与系外行星探索。',topics:[
      {id:'solar',name:'太阳系与行星科学',level:'基础 → 进阶',time:'30 min',question:'行星轨道、尺度与观测证据如何联系？',body:'太阳系研究结合轨道力学、光谱、成像与航天器测量。轨道参数必须注明历元和参考系；天体数量、任务状态等动态事实必须标注数据日期。',practice:'在 NASA Exoplanet Archive 查询一颗系外行星，记录参数、单位、来源和更新时间。'},
      {id:'stars',name:'恒星演化',level:'进阶',time:'35 min',question:'恒星质量如何影响其演化路径？',body:'恒星演化由引力、压力平衡、核聚变和质量损失共同决定。赫罗图把光度与表面温度联系起来；恒星年龄和距离估计依赖模型与观测误差。',practice:'使用公开星表绘制简化赫罗图，观察主序带与巨星分支。',},
      {id:'exoplanets',name:'系外行星探测与证据',level:'进阶',time:'55 min',question:'如何从恒星光变或视向速度信号推断看不见的行星？',body:'凌日法通过恒星亮度周期性变暗推断行星遮挡，视向速度法通过恒星光谱多普勒位移测量反射运动。两类观测提供不同参数，也受到轨道倾角、噪声、观测窗口和样本选择效应限制。',practice:'比较 NASA 系外行星档案中的凌日和视向速度案例，区分直接观测量、拟合参数和派生量。'}
    ]}
  ];

  const sources = [
    {name:'OpenStax',kind:'开放教材',desc:'同行评审的大学与基础科学开放教材',url:'https://openstax.org/',license:'按各教材许可条款使用'},
    {name:'Jupyter Book',kind:'可计算知识',desc:'把 Markdown、公式、引用与 Notebook 组织成可复现的数字教材',url:'https://jupyterbook.org/',license:'BSD-3-Clause'},
    {name:'PhET Interactive Simulations',kind:'交互实验',desc:'物理、化学、数学与生物交互模拟',url:'https://phet.colorado.edu/',license:'按各模拟项目许可使用'},
    {name:'OpenAlex',kind:'科研文献图谱',desc:'开放学术作品、作者、机构与主题元数据',url:'https://openalex.org/',license:'CC0 元数据'},
    {name:'NASA Exoplanet Archive',kind:'天文数据',desc:'系外行星与恒星参数，可通过 TAP 查询',url:'https://exoplanetarchive.ipac.caltech.edu/',license:'遵循 NASA/IPAC 使用与引用要求'},
    {name:'PubChem',kind:'化学数据库',desc:'化合物、性质、文献与生物活性数据',url:'https://pubchem.ncbi.nlm.nih.gov/',license:'数据记录需核对来源与使用条款'},
    {name:'GBIF',kind:'生物多样性',desc:'全球物种分布与观测记录',url:'https://www.gbif.org/',license:'逐条遵循记录的 CC 许可'},
    {name:'Our World in Data',kind:'全球数据',desc:'健康、能源、环境、人口与经济可视化数据',url:'https://ourworldindata.org/',license:'多数内容 CC BY，逐项核对'},
    {name:'UCI Machine Learning Repository',kind:'机器学习数据',desc:'提供可引用的数据集与元数据，适合基线模型、分类和回归实验',url:'https://archive.ics.uci.edu/',license:'逐个数据集核对许可、引用和使用条件'},
    {name:'NASA Earthdata Search',kind:'地球观测',desc:'按主题、时间与空间范围发现 NASA 地球科学观测数据',url:'https://search.earthdata.nasa.gov/',license:'按具体数据产品的许可与归属要求使用'},
    {name:'NOAA Climate Data Online',kind:'气候观测',desc:'历史全球天气、气温、降水与气候常年值数据',url:'https://www.ncei.noaa.gov/cdo-web/',license:'遵循 NOAA 数据集说明、引用和使用条款'},
    {name:'Materials Project',kind:'材料数据库',desc:'计算材料性质、晶体结构与材料发现数据',url:'https://materialsproject.org/',license:'API 需账户密钥；遵循 Materials Project Terms of Use'},
    {name:'JupyterLite',kind:'浏览器 Notebook',desc:'基于 WebAssembly 的浏览器端 JupyterLab 与 Python 内核',url:'https://jupyterlite.readthedocs.io/en/stable/',license:'BSD-3-Clause 软件许可；部分功能不等同于完整 JupyterLab'}  ];

  function readState() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORE_KEY);
      if (raw === null) return {};
      stateRecoveryRaw = raw;
      const value = JSON.parse(raw);
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('科学学习记录必须是对象');
      return value;
    } catch (_) {
      stateStorageLocked = true;
      stateRecoveryRaw = raw;
      stateRecoveryReason = raw === null ? 'storage-unavailable' : 'json-invalid';
      return {};
    }
  }
  function writeState(state) {
    if (stateStorageLocked) return false;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); return true; }
    catch (_) {
      stateStorageLocked = true;
      stateRecoveryReason = 'storage-write-failed';
      try { stateRecoveryRaw = localStorage.getItem(STORE_KEY); } catch (_) { stateRecoveryRaw = null; }
      return false;
    }
  }
  function loadReviewDomain() {
    if (!reviewDomainPromise) {
      reviewDomainPromise = import(REVIEW_DOMAIN_URL).catch(error => {
        reviewDomainPromise = null;
        throw error;
      });
    }
    return reviewDomainPromise;
  }
  function readTopicReviews(topicId, state = readState()) {
    if (state.topicReviews !== undefined && (!state.topicReviews || typeof state.topicReviews !== 'object' || Array.isArray(state.topicReviews))) {
      stateStorageLocked = true;
      stateRecoveryReason = 'review-ledger-invalid';
      return [];
    }
    const store = state.topicReviews || {};
    if (store[topicId] === undefined) return [];
    const rows = store[topicId];
    const valid = Array.isArray(rows) && rows.every(row => row &&
      Number.isSafeInteger(row.quality) && row.quality >= 0 && row.quality <= 5 &&
      typeof row.at === 'string' && Number.isFinite(Date.parse(row.at)) &&
      Number.isSafeInteger(row.intervalDays) && row.intervalDays >= 1 && row.intervalDays <= 3650 &&
      typeof row.dueAt === 'string' && Number.isFinite(Date.parse(row.dueAt)) &&
      (row.fsrsShadowIntervalDays === undefined || (Number.isSafeInteger(row.fsrsShadowIntervalDays) && row.fsrsShadowIntervalDays >= 1 && row.fsrsShadowIntervalDays <= 36500)) &&
      (row.fsrsShadowStability === undefined || (Number.isFinite(row.fsrsShadowStability) && row.fsrsShadowStability > 0)));
    if (!valid) {
      stateStorageLocked = true;
      stateRecoveryReason = 'review-entry-invalid';
      return [];
    }
    return rows;
  }
  function reviewSummary(state = readState()) {
    const now = Date.now();
    const due = [];
    let reviewedTopics = 0;
    let totalReviews = 0;
    let nextDueAt = null;
    const latestRatings = [];
    allTopics().forEach(topic => {
      const rows = readTopicReviews(topic.id, state);
      totalReviews += rows.length;
      if (!rows.length) return;
      reviewedTopics += 1;
      const last = rows[rows.length - 1];
      latestRatings.push(last);
      const dueTime = Date.parse(last.dueAt);
      if (dueTime <= now) due.push({topic,last});
      else if (nextDueAt === null || dueTime < Date.parse(nextDueAt)) nextDueAt = last.dueAt;
    });
    const ratingDistribution = window.PennyScienceRecallPractice &&
      typeof window.PennyScienceRecallPractice.summarizeRatings === 'function'
      ? window.PennyScienceRecallPractice.summarizeRatings(latestRatings)
      : {total:0,counts:{0:0,3:0,4:0,5:0}};
    return {due,reviewedTopics,totalReviews,nextDueAt,ratingDistribution};
  }
  async function recordTopicReview(topicId, quality) {
    if (stateStorageLocked) throw new Error('科学学习记录已进入保护模式，请先导出原始记录。');
    if (!allTopics().some(topic => topic.id === topicId)) throw new Error('知识主题不存在。');
    if (![0,3,4,5].includes(quality)) throw new Error('复习评价无效。');
    const scheduler = await loadReviewDomain();
    const state = readState();
    if (stateStorageLocked) throw new Error('科学学习记录已进入保护模式，请先导出原始记录。');
    const rows = readTopicReviews(topicId, state);
    const reviewedAt = new Date().toISOString();
    const previousIntervalDays = rows.length ? rows[rows.length - 1].intervalDays : 0;
    const live = scheduler.nextReviewDate({reviewedAt,quality,previousIntervalDays});
    const history = rows.concat([{
      quality,at:reviewedAt,intervalDays:live.intervalDays,dueAt:live.dueAt
    }]).slice(-100);
    // FSRS-6 is replayed as a shadow estimate only. The live due date above
    // remains the existing scheduler's output; the estimate never controls
    // the learner's review queue.
    const fsrsHistory = history.map(row => ({
      at:Date.parse(row.at),
      rating:scheduler.fsrsRatingFromQuality(row.quality)
    }));
    const shadow = scheduler.replayFsrsShadow(fsrsHistory);
    history[history.length - 1].fsrsShadowIntervalDays = shadow ? shadow.intervalDays : null;
    history[history.length - 1].fsrsShadowStability = shadow ? shadow.state.stability : null;
    state.topicReviews = state.topicReviews && typeof state.topicReviews === 'object' && !Array.isArray(state.topicReviews)
      ? state.topicReviews : {};
    state.topicReviews[topicId] = history;
    state.reviewed = Array.isArray(state.reviewed) ? Array.from(new Set(state.reviewed)) : [];
    if (!state.reviewed.includes(topicId)) state.reviewed.push(topicId);
    state.updatedAt = reviewedAt;
    if (!writeState(state)) throw new Error('保存复习记录失败：浏览器存储不可用或空间不足。');
    return {live,shadow,reviewCount:history.length,reviewedAt};
  }
  function readTopicQuizAttempts(state=readState()) {
    if(state.topicQuizAttempts===undefined)return [];
    const rows=state.topicQuizAttempts;
    const valid=Array.isArray(rows)&&rows.length<=MAX_TOPIC_QUIZ_ATTEMPTS&&rows.every(row=>
      row&&typeof row==='object'&&
      PRACTICE.getQuestion(row.topicId,row.questionId)&&
      ['a','b','c','d'].includes(row.selectedOptionId)&&
      typeof row.correct==='boolean'&&
      typeof row.at==='string'&&Number.isFinite(Date.parse(row.at))
    );
    if(!valid){
      stateStorageLocked=true;
      stateRecoveryReason='topic-quiz-ledger-invalid';
      return [];
    }
    return rows;
  }
  function recordTopicQuizAttempt(topicId,questionIdOrOptionId,selectedOptionMaybe) {
    if(stateStorageLocked)throw new Error('科学学习记录已进入保护模式，答题记录未保存。');
    const legacyCall=selectedOptionMaybe===undefined;
    const selectedOptionId=legacyCall?questionIdOrOptionId:selectedOptionMaybe;
    const question=legacyCall?PRACTICE.get(topicId):PRACTICE.getQuestion(topicId,questionIdOrOptionId);
    if(!question||!question.options.some(option=>option.id===selectedOptionId))throw new Error('题目或选项无效。');
    const state=readState();
    if(stateStorageLocked)throw new Error('科学学习记录已进入保护模式，答题记录未保存。');
    const attempts=readTopicQuizAttempts(state);
    if(stateStorageLocked)throw new Error('检测到答题历史结构异常，已停止写入以保护原始记录。');
    if(attempts.length>=MAX_TOPIC_QUIZ_ATTEMPTS)throw new Error('答题记录已达到本机 500 条上限。请先导出学习档案，再清理记录后继续。');
    const attempt={
      topicId,
      questionId:question.questionId,
      selectedOptionId,
      correct:selectedOptionId===question.answerId,
      at:new Date().toISOString()
    };
    state.topicQuizAttempts=attempts.concat(attempt);
    state.updatedAt=attempt.at;
    if(!writeState(state))throw new Error('本次答题未能保存到本机。');
    return attempt;
  }
  function renderTopicQuiz(topicId) {
    const topic=PRACTICE&&PRACTICE.get(topicId);
    const questions=topic&&Array.isArray(topic.questions)?topic.questions:[];
    if(!topic||!questions.length)return '<section class="skp-topic-quiz skp-topic-quiz--missing"><b>知识检验尚未配置</b><p>当前主题没有可验证的练习题，不会用空白练习冒充完成。</p></section>';
    const history=readTopicQuizAttempts().filter(row=>row.topicId===topicId);
    const correct=history.filter(row=>row.correct).length;
    const answeredIds=new Set(history.map(row=>row.questionId));
    const wrongQuestionIds=new Set(history.filter(row=>!row.correct).map(row=>row.questionId));
    const labels={recall:'基础回忆',understand:'概念理解',apply:'应用计算',analyze:'分析诊断'};
    const cards=questions.map((question,index)=>{
      const ordinal=String(index+1).padStart(2,'0');
      const inputPrefix=index===0?'skp-quiz-'+topicId:'skp-quiz-'+topicId+'-'+ordinal;
      const attemptHistory=history.filter(row=>row.questionId===question.questionId);
      const attemptCorrect=attemptHistory.filter(row=>row.correct).length;
      return '<article class="skp-quiz-question-card" data-skp-question-id="'+escapeHtml(question.questionId)+'" data-question-level="'+escapeHtml(question.level)+'" data-skp-question-wrong="'+(wrongQuestionIds.has(question.questionId)?'true':'false')+'">'+
        '<div class="skp-quiz-question-heading"><span>第 '+(index+1)+' / '+questions.length+' 题</span><b>'+escapeHtml(labels[question.level]||question.level)+'</b></div>'+
        '<p class="skp-quiz-prompt">'+escapeHtml(question.prompt)+'</p>'+
        '<fieldset><legend>选择一个答案</legend>'+
        question.options.map(option=>'<label class="skp-quiz-option" for="'+inputPrefix+'-'+option.id+'"><input id="'+inputPrefix+'-'+option.id+'" type="radio" name="skp-quiz-answer-'+escapeHtml(question.questionId)+'" value="'+option.id+'"><span>'+escapeHtml(option.label)+'</span></label>').join('')+
        '</fieldset><div class="skp-quiz-actions"><button type="button" class="skp-primary" data-skp-quiz-submit>检查答案</button><button type="button" class="skp-secondary" data-skp-quiz-retry hidden>重新作答</button><span>'+attemptHistory.length+' 次尝试 · '+attemptCorrect+' 次答对</span></div>'+
        '<p class="skp-quiz-feedback" data-skp-quiz-feedback role="status" aria-live="polite">提交后显示正确答案与逐题解析。</p></article>';
    }).join('');
    return '<section class="skp-topic-quiz" data-skp-topic-quiz data-skp-topic-id="'+escapeHtml(topicId)+'" aria-labelledby="skp-quiz-title-'+escapeHtml(topicId)+'">'+
      '<div class="skp-quiz-heading"><div><span class="skp-eyebrow">FORMATIVE CHECK / '+escapeHtml(topic.questionVersion)+'</span><h4 id="skp-quiz-title-'+escapeHtml(topicId)+'">分层知识检验 · '+questions.length+' 题</h4></div><span class="skp-quiz-review-state">题目待学科审校</span></div>'+
      '<p class="skp-quiz-guide">按照基础回忆 → 概念理解 → 应用计算 → 分析诊断完成练习。每道题独立反馈并保存记录；练习正确率不等于正式考试成绩或课程掌握认证。</p>'+
      '<div class="skp-quiz-progress"><span>已完成 '+answeredIds.size+' / '+questions.length+' 个不同题目</span><strong data-skp-quiz-summary>'+history.length+' 次答题 · '+correct+' 次答对</strong></div>'+
      '<div class="skp-quiz-filter"><button type="button" class="skp-secondary" data-skp-quiz-wrong-filter aria-pressed="false" '+(wrongQuestionIds.size?'':'disabled')+'>仅看错题（'+wrongQuestionIds.size+'）</button><span data-skp-quiz-filter-status aria-live="polite">错题筛选依据本机已保存的答题记录。</span></div>'+
      '<div class="skp-quiz-question-list">'+cards+'</div>'+
      '<p class="skp-quiz-disclaimer">题库版本 '+escapeHtml(topic.questionVersion)+' · 所有题目当前均待人工审核。该练习不替代正式考试或专业判断。</p></section>';
  }

  function downloadRawText(filename, raw) {
    try {
      const blob = new Blob([String(raw == null ? '' : raw)],{type:'application/json;charset=utf-8'});
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = filename; link.hidden = true;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),0);
      return true;
    } catch (_) { return false; }
  }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, c =>
      ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function allTopics() { return subjects.flatMap(subject => subject.topics.map(topic => Object.assign({subjectId:subject.id,subjectName:subject.name}, topic))); }
  function progress() {
    const state = readState();
    const validIds = new Set(subjects.flatMap(subject => subject.topics.map(topic => topic.id)));
    const completed = Array.isArray(state.completed) ? Array.from(new Set(state.completed.filter(id => validIds.has(id)))) : [];
    const reviewed = Array.isArray(state.reviewed) ? Array.from(new Set(state.reviewed.filter(id => validIds.has(id)))) : [];
    const reviews = reviewSummary(state);
    const quizAttempts = readTopicQuizAttempts(state);
    return {completed,reviewed,quizAttempts,streak:Number.isFinite(state.streak) ? Math.max(0, state.streak) : 0,reviewSummary:reviews};
  }
  function readExperimentStore() {
    let raw=null;
    try {
      raw=localStorage.getItem(EXPERIMENT_KEY);
      if(raw===null)return {items:[],locked:false,raw:null};
      const parsed=JSON.parse(raw);
      if(!Array.isArray(parsed))return {items:[],locked:true,raw,reason:'记录格式不是数组'};
      const items=DOMAIN.normalizeExperimentList(parsed,subjects.map(subject=>subject.id));
      if(items.length!==parsed.length)return {items,locked:true,raw,reason:'部分记录字段不完整或来源链接不安全'};
      return {items,locked:false,raw};
    } catch (_) { return {items:[],locked:true,raw,reason:'本地实验记录无法解析'}; }
  }
  function writeExperiments(items) {
    try { localStorage.setItem(EXPERIMENT_KEY,JSON.stringify(items.slice(-DOMAIN.MAX_EXPERIMENTS))); return true; }
    catch (_) { return false; }
  }
  function downloadJson(filename,payload) {
    try {
      const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'});
      const url=URL.createObjectURL(blob);
      const link=document.createElement('a');
      link.href=url;link.download=filename;link.hidden=true;
      document.body.appendChild(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),0);
      return true;
    } catch (_) { return false; }
  }
  function renderKnowledgeGraph(root) {
    const nodes=allTopics();
    const validation=DOMAIN.validateGraph(nodes);
    const section=document.createElement('section');
    section.className='skp-section skp-graph-section';
    section.id='skp-knowledge-graph';
    const options=nodes.map(node=>'<option value="'+escapeHtml(node.id)+'">'+escapeHtml(node.subjectName+' · '+node.name)+'</option>').join('');
    const filters=[
      ['all','全部关系'],['prerequisite','学习先修'],
      ['connection','跨学科'],['application','工程应用']
    ].map(([id,label])=>'<button type="button" data-skn-filter="'+id+'" aria-pressed="'+(id==='all'?'true':'false')+'" class="'+(id==='all'?'is-active':'')+'">'+label+'</button>').join('');
    const networkAvailable=window.PennyScienceKnowledgeNetwork&&typeof window.PennyScienceKnowledgeNetwork.mount==='function';
    section.innerHTML='<div class="skp-section-heading"><div><span class="skp-eyebrow">02 / INTERACTIVE KNOWLEDGE NETWORK</span><h3>把知识连成一张可探索的地图</h3><p>选中节点查看课程与进度；筛选关系、搜索概念，再沿先修链路规划下一步。</p></div><span class="skp-open-label">'+(validation.valid?validation.nodeCount+' NODES · '+validation.edgeCount+' EDGES':'GRAPH NEEDS REVIEW')+'</span></div>'+
      '<div class="skn-summary-strip"><div><span class="skn-summary-dot"></span><strong>'+validation.nodeCount+'</strong> 知识节点</div><div><strong>'+validation.edgeCount+'</strong> 条关系边</div><div><strong>8</strong> 大学科 · 3 类关系</div><div data-skn-status aria-live="polite">准备知识网络…</div></div>'+
      '<div class="skn-toolbar"><div class="skn-filter-set" role="group" aria-label="筛选知识关系">'+filters+'</div><label class="skn-search"><span>搜索节点</span><input type="search" data-skn-search maxlength="80" placeholder="课程名、学科或概念…"></label></div>'+
      '<div class="skn-workspace"><div class="skn-network-pane"><div class="skn-network-stage" data-skn-stage aria-label="可交互知识网络图">'+
        (networkAvailable?'<div class="skn-network-loading">正在组织 24 个知识节点与关系…</div>':'<div class="skn-network-loading">知识网络交互模块未加载；课程目录仍可正常使用。</div>')+
      '</div><div class="skn-legend"><span><i></i>有向先修关系</span><span><i class="is-connection"></i>跨学科关联</span><span><i class="is-application"></i>工程应用</span><span>节点标记显示章节进度</span></div></div>'+
      '<aside class="skn-inspector" data-skn-inspector aria-live="polite"><div class="skn-inspector-top"><span>KNOWLEDGE NODE / 当前知识点</span></div><p class="skn-empty-path">选择网络中的节点，查看课程、实验与学习进度。</p></aside></div>'+
      '<div class="skn-path-builder"><label for="skp-path-target">规划目标：按先修关系生成学习路线</label><div><select id="skp-path-target">'+options+'</select><button type="button" class="skp-primary" data-skp-build-path>规划先修路径 ↗</button></div><small>仅沿明确登记的 prerequisite 先修边计算；跨学科关联与工程应用不会被误判为强制前置条件。</small></div>'+
      '<div id="skp-path-output" class="skp-path-output" aria-live="polite"><p class="skn-empty-path">选择一个目标知识点，查看建议学习顺序。路径高亮会同步显示在上方网络图中。</p></div>';
    const anchor=root.querySelector('#skp-research');
    if(anchor)anchor.before(section);else root.querySelector('.science-knowledge-platform').appendChild(section);
    if(networkAvailable)window.PennyScienceKnowledgeNetwork.mount(section,nodes,DOMAIN.RELATIONSHIPS);
  }
  function renderOpenDataLab(root) {
    const section=document.createElement('section');
    section.className='skp-section skp-open-data-lab';
    section.id='skp-open-data-lab';
    section.innerHTML='<div class="skp-section-heading"><div><span class="skp-eyebrow">04 / LIVE OPEN DATA</span><h3>全球科学数据实验台</h3><p>直接查询权威公共数据接口，把真实记录带入学习和实验；每次查询保留来源、口径和时间。</p></div><span class="skp-open-label">5 LIVE DATA SOURCES</span></div>'+
      '<form id="skp-data-query-form" class="skp-data-query-form"><label for="skp-data-source">选择数据集</label><select id="skp-data-source" name="source"><option value="exoplanet">NASA Exoplanet Archive · 行星参数检索</option><option value="pubchem">PubChem · 化合物性质</option><option value="gbif">GBIF · 物种观测记录</option><option value="usgs">USGS Water Data API v1 · 水文观测</option></select>'+
      '<label for="skp-data-term">查询关键词 / USGS 站点编号</label><div><input id="skp-data-term" name="term" maxlength="100" required placeholder="例如：Kepler-22 b / aspirin / Panthera leo"><button type="submit" class="skp-primary">查询真实数据 ↗</button></div>'+
      '<div id="skp-usgs-controls" class="skp-usgs-controls" hidden><label>观测频率<select id="skp-usgs-collection"><option value="daily">日统计值</option><option value="continuous">连续传感器观测</option></select></label><label>观测变量<select id="skp-usgs-parameter"><option value="00060">河流流量 · 00060</option><option value="00065">水位 / 水位高程 · 00065</option><option value="00010">水温 · 00010</option></select></label><label>时间范围<select id="skp-usgs-period"><option value="P90D">最近 90 天</option><option value="P30D">最近 30 天</option><option value="P1D">最近 24 小时</option></select></label><small class="skp-usgs-note">输入 USGS 监测站编号，例如 01491000。连续观测默认限制为最近 24 小时，数据量更易在单次请求中完整处理。</small></div>'+
      '<small>OpenAlex、PubChem、GBIF、NASA Exoplanet Archive 和 USGS 均可查询并导入本地工作台。USGS 使用现代 OGC API v1，保留单位、UTC 时间及审核状态；不调用旧 WaterServices API。</small></form>'+
      '<div id="skp-data-results" class="skp-data-results" aria-live="polite"><div class="skp-empty">选择数据集并输入关键词，直接从公共科学数据库查询。</div></div>'+
      '<div class="skp-data-policy"><span>数据使用边界</span><p>NASA Exoplanet Archive 使用时应按研究数据集要求引用；PubChem 建议不超过每秒 5 次请求；GBIF 搜索可能按服务器负载限流。导出不意味着可忽略各记录原始许可。</p></div>';
    const anchor=root.querySelector('#skp-research');
    if(anchor)anchor.before(section);else root.querySelector('.science-knowledge-platform').appendChild(section);
  }
  function normalizeOpenDataRows(source, payload, requestedLimit, usgsRequest) {
    if(source==='exoplanet'){
      const rawRows=Array.isArray(payload)?payload:
        (payload&&Array.isArray(payload.data)?payload.data:(payload&&Array.isArray(payload.results)?payload.results:[]));
      const metadata=payload&&Array.isArray(payload.metadata)
        ?payload.metadata.map(column=>column&&column.name):[];
      const rows=rawRows.map(row=>{
        if(!Array.isArray(row))return row;
        if(!metadata.length||metadata.some(name=>typeof name!=='string'))return null;
        return Object.fromEntries(metadata.map((name,index)=>[name,row[index]]));
      }).filter(Boolean);
      return rows.slice(0,Math.max(1,Math.min(100,Number(requestedLimit)||50))).map(row=>({
        'Planet name':row.pl_name,
        'Host star':row.hostname,
        'Radius (Earth radii)':row.pl_rade,
        'Mass (Earth masses)':row.pl_masse,
        'Right ascension (deg)':row.ra,
        'Declination (deg)':row.dec
      }));
    }
    if(source==='pubchem'){
      const rows=payload&&payload.PropertyTable&&Array.isArray(payload.PropertyTable.Properties)
        ?payload.PropertyTable.Properties:[];
      return rows.slice(0,12).map(row=>({
        'PubChem CID':row.CID,
        'Molecular formula':row.MolecularFormula,
        'Molecular weight (g/mol)':row.MolecularWeight,
        'IUPAC name':row.IUPACName
      }));
    }
    if(source==='gbif'){
      const rows=payload&&Array.isArray(payload.results)?payload.results:[];
      return rows.slice(0,Math.max(1,Math.min(300,Number(requestedLimit)||100))).map(row=>({
        'Scientific name':row.scientificName,
        'Event date':row.eventDate,
        'Country':row.country,
        'Latitude':row.decimalLatitude,
        'Longitude':row.decimalLongitude,
        'Basis of record':row.basisOfRecord,
        'Record licence':row.license,
        'GBIF record key':row.key
      }));
    }
    if(source==='usgs'){
      if(!USGS_WATER||!usgsRequest)throw new Error('USGS 水文数据适配器或查询配置不可用。');
      return USGS_WATER.normalize(payload,usgsRequest).rows.slice(0,Math.max(1,Math.min(300,Number(requestedLimit)||300)));
    }
    return [];
  }
  function getOpenDataCache(key) {
    try {
      const cache=JSON.parse(localStorage.getItem(DATA_CACHE_KEY)||'{}');
      const entry=cache&&cache[key];
      if(entry&&Number.isFinite(entry.fetchedAt)&&Date.now()-entry.fetchedAt<DATA_CACHE_TTL&&Array.isArray(entry.rows))return entry;
    } catch (_) {}
    return null;
  }
  function saveOpenDataCache(key, entry) {
    try {
      const cache=JSON.parse(localStorage.getItem(DATA_CACHE_KEY)||'{}');
      cache[key]=entry;
      const keep=Object.entries(cache).sort((a,b)=>b[1].fetchedAt-a[1].fetchedAt).slice(0,12);
      localStorage.setItem(DATA_CACHE_KEY,JSON.stringify(Object.fromEntries(keep)));
    } catch (_) {}
  }
  function requestOpenDataJson(endpoint, source) {
    const run=openDataFetchQueue.then(async()=>{
      // PubChem's official usage policy asks clients to stay at or below
      // five requests per second. A one-second client-side spacing is safer.
      const spacing=source==='pubchem'?1000:500;
      const wait=Math.max(0,spacing-(Date.now()-lastOpenDataRequestAt));
      if(wait)await new Promise(resolve=>setTimeout(resolve,wait));
      lastOpenDataRequestAt=Date.now();
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),20000);
      try {
        return await fetch(endpoint,{headers:{Accept:'application/json'},credentials:'omit',cache:'no-store',signal:controller.signal});
      } finally {
        clearTimeout(timeout);
      }
    });
    openDataFetchQueue=run.then(()=>undefined,()=>undefined);
    return run;
  }
  async function fetchOpenData(source, rawTerm, paging, sourceOptions) {
    const term=String(rawTerm||'').trim();
    const usgsRequest=source==='usgs'
      ?USGS_WATER.buildRequest(Object.assign({siteId:term,collection:'daily',parameterCode:'00060',period:'P90D'},sourceOptions||{}))
      :null;
    const requestedOffset=source==='gbif'&&paging?Number(paging.offset)||0:0;
    const requestedLimit=source==='gbif'&&paging?Number(paging.limit)||100:100;
    const offset=Math.max(0,Math.min(99999,Math.floor(requestedOffset)));
    const limit=source==='gbif'?Math.max(1,Math.min(300,100000-offset,Math.floor(requestedLimit))):source==='usgs'?300:source==='exoplanet'?50:12;
    const definitions={
      exoplanet:{
        name:'NASA Exoplanet Archive TAP',
        docs:'https://exoplanetarchive.ipac.caltech.edu/docs/TAP/usingTAP.html',
        validate:value=>/^[A-Za-z0-9][A-Za-z0-9 .+-]{1,79}$/.test(value),
        endpoint:value=>'/api/exoplanet?name='+encodeURIComponent(value)+'&limit=50',
        officialEndpoint:value=>{
          const escaped=value.replace(/'/g,"''");
          const nameFilter=/^[A-Za-z][A-Za-z0-9. -]*\d+$/.test(value)
            ?"(upper(hostname)=upper('"+escaped+"') or upper(pl_name)=upper('"+escaped+"') or upper(pl_name) like upper('"+escaped+" %'))"
            :/\s+[A-Za-z]$/i.test(value)
              ?"upper(pl_name)=upper('"+escaped+"')"
              :"upper(pl_name) like upper('%"+escaped+"%')";
          const sql="select top 50 pl_name,hostname,pl_rade,pl_masse,ra,dec from ps where default_flag=1 and "+nameFilter+" order by pl_name";
          const url=new URL('https://exoplanetarchive.ipac.caltech.edu/TAP/sync');
          url.searchParams.set('query',sql);url.searchParams.set('format','json');
          return url.href;
        }
      },
      pubchem:{
        name:'PubChem PUG REST',
        docs:'https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest',
        validate:value=>/^[A-Za-z0-9 .,+()_-]{1,80}$/.test(value),
        endpoint:value=>'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/'+encodeURIComponent(value)+'/property/MolecularFormula,MolecularWeight,IUPACName/JSON'
      },
      gbif:{
        name:'GBIF Occurrence API',
        docs:'https://techdocs.gbif.org/en/openapi/v1/occurrence',
        validate:value=>/^[A-Za-z .'-]{2,80}$/.test(value),
        endpoint:value=>{
          const url=new URL('https://api.gbif.org/v1/occurrence/search');
          url.searchParams.set('scientificName',value);
          url.searchParams.set('hasCoordinate','true');
          url.searchParams.set('limit',String(limit));
          url.searchParams.set('offset',String(offset));
          return url.href;
        }
      },
      usgs:{
        name:'USGS Water Data API v1',
        docs:'https://api.waterdata.usgs.gov/docs/ogcapi/',
        validate:value=>/^(?:USGS-)?\d{1,15}$/i.test(value),
        endpoint:()=>usgsRequest.endpoint
      }
    };
    const definition=definitions[source];
    if(!definition)throw new Error('未支持的数据源。');
    if(!definition.validate(term))throw new Error('查询关键词格式不符合该数据源要求；请使用英文名称、字母、数字和常见标点。');
    const cacheKey=source==='gbif'?source+':'+term.toLowerCase()+':offset-'+offset+':limit-'+limit:
      source==='usgs'?source+':'+usgsRequest.cacheKey:source+':'+term.toLowerCase();
    const cached=getOpenDataCache(cacheKey);
    if(cached)return Object.assign({},cached,{cached:true});
    const requestEndpoint=definition.endpoint(term);
    const endpoint=typeof definition.officialEndpoint==='function'
      ?definition.officialEndpoint(term):requestEndpoint;
    const response=await requestOpenDataJson(requestEndpoint,source);
    if(!response.ok)throw new Error(definition.name+' 返回 HTTP '+response.status+'；请降低查询频率后重试。');
    const payload=await response.json();
    const usgsNormalized=source==='usgs'?USGS_WATER.normalize(payload,usgsRequest):null;
    const rows=source==='usgs'?usgsNormalized.rows:normalizeOpenDataRows(source,payload,limit,usgsRequest);
    const result={
      source,
      sourceName:definition.name,
      docs:definition.docs,
      endpoint,
      term:source==='usgs'?usgsRequest.displayTerm:term,
      rows,
      recordCount:source==='gbif'&&Number.isFinite(payload.count)?payload.count:
        source==='usgs'?usgsNormalized.recordCount:rows.length,
      fetchedAt:Date.now(),
      cached:false,
      offset:source==='gbif'&&Number.isFinite(payload.offset)?payload.offset:offset,
      pageLimit:source==='gbif'&&Number.isFinite(payload.limit)?payload.limit:limit,
      endOfRecords:source==='gbif'?payload.endOfRecords===true||offset+rows.length>=(Number(payload.count)||0):true,
      nextOffset:source==='gbif'?offset+rows.length:null,
      hasMore:source==='usgs'?usgsNormalized.hasMore:false,
      timeSemantics:source==='usgs'?usgsNormalized.timeSemantics:null
    };
    if(!rows.length){
      if(source==='pubchem'&&payload&&payload.Fault)throw new Error(payload.Fault.Message||'PubChem 没有找到该化合物。');
      result.emptyMessage='接口已响应，但没有找到匹配记录。请检查名称或尝试更精确的学名/化合物名。';
    }
    saveOpenDataCache(cacheKey,result);
    return result;
  }
  function syncUsgsControls(){
    const source=document.getElementById('skp-data-source');
    const controls=document.getElementById('skp-usgs-controls');
    const collection=document.getElementById('skp-usgs-collection');
    const period=document.getElementById('skp-usgs-period');
    const term=document.getElementById('skp-data-term');
    if(!source||!controls)return;
    const active=source.value==='usgs';
    controls.hidden=!active;
    controls.classList.toggle('is-visible',active);
    if(term)term.placeholder=active?'例如：01491000（USGS 监测站编号）':'例如：Kepler-22 b / aspirin / Panthera leo';
    if(!active||!collection||!period)return;
    const allowed=collection.value==='continuous'?['P1D']:['P30D','P90D'];
    Array.from(period.options).forEach(option=>{option.hidden=!allowed.includes(option.value);});
    if(!allowed.includes(period.value))period.value=allowed[0];
  }

  function safeOpenDataHref(value, allowedHosts) {
    try {
      const url=new URL(String(value||''));
      return url.protocol==='https:' && allowedHosts.includes(url.hostname) ? url.href : null;
    } catch (_) { return null; }
  }
  function openDataHostPolicy(source) {
    if(source==='exoplanet')return {api:['exoplanetarchive.ipac.caltech.edu'],docs:['exoplanetarchive.ipac.caltech.edu']};
    if(source==='pubchem')return {api:['pubchem.ncbi.nlm.nih.gov'],docs:['pubchem.ncbi.nlm.nih.gov']};
    if(source==='gbif')return {api:['api.gbif.org'],docs:['techdocs.gbif.org']};
    if(source==='usgs')return {api:['api.waterdata.usgs.gov'],docs:['api.waterdata.usgs.gov','usgs.gov']};
    return {api:[],docs:[]};
  }
  function renderOpenDataResult(result) {
    lastOpenDataResult=result;
    const target=document.getElementById('skp-data-results');
    if(!target)return;
    target.replaceChildren();
    const header=document.createElement('div');
    header.className='skp-data-result-head';
    const summary=document.createElement('p');
    summary.textContent=result.sourceName+' · 查询词：'+result.term+' · '+(result.cached?'使用本地缓存':'实时查询')+' · '+new Date(result.fetchedAt).toLocaleString();
    const count=document.createElement('strong');
    count.id='skp-data-result-count';
    count.textContent=result.externalOnly?'官方 TAP 查询':result.source==='gbif'||result.source==='usgs'?'已加载 '+result.rows.length+' / '+result.recordCount+' 条':' '+result.rows.length+' 条记录';
    header.append(summary,count);target.appendChild(header);
    if(result.externalOnly){
      const note=document.createElement('div');note.className='skp-empty';note.textContent=result.emptyMessage;
      const policy=openDataHostPolicy(result.source);
      const endpointHref=safeOpenDataHref(result.endpoint,policy.api);
      const docsHref=safeOpenDataHref(result.docs,policy.docs);
      const links=document.createElement('div');links.className='skp-data-external-links';
      if(endpointHref){
        const open=document.createElement('a');open.className='skp-data-official-link';open.href=endpointHref;
        open.target='_blank';open.rel='noopener noreferrer';open.textContent='在 NASA Exoplanet Archive 打开 TAP 查询 ↗';
        links.appendChild(open);
      }
      if(docsHref){
        const docs=document.createElement('a');docs.href=docsHref;docs.target='_blank';docs.rel='noopener noreferrer';
        docs.textContent='查看 TAP 查询文档 ↗';links.appendChild(docs);
      }
      target.append(note,links);
      const provenance=document.createElement('p');provenance.className='skp-data-provenance';
      provenance.textContent='查询词：'+result.term+' · ADQL 查询由平台生成，官方 API 负责返回当前数据。';
      target.appendChild(provenance);
      return;
    }
    if(!result.rows.length){
      const empty=document.createElement('div');empty.className='skp-empty';
      empty.textContent=result.emptyMessage||'暂无匹配记录。';
      target.appendChild(empty);
    }else{
      const columns=Object.keys(result.rows[0]);
      const wrap=document.createElement('div');wrap.className='skp-data-table-wrap';
      const table=document.createElement('table');table.className='skp-data-table';
      const thead=document.createElement('thead');const headRow=document.createElement('tr');
      columns.forEach(column=>{const th=document.createElement('th');th.textContent=column;headRow.appendChild(th);});
      thead.appendChild(headRow);table.appendChild(thead);
      const tbody=document.createElement('tbody');
      const previewRows=result.source==='gbif'||result.source==='usgs'?result.rows.slice(0,12):result.rows;
      previewRows.forEach(row=>{
        const tr=document.createElement('tr');
        columns.forEach(column=>{const td=document.createElement('td');const value=row[column];td.textContent=value===null||value===undefined||value===''?'—':String(value);tr.appendChild(td);});
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);wrap.appendChild(table);target.appendChild(wrap);
      if((result.source==='gbif'||result.source==='usgs')&&result.rows.length>12){const previewNote=document.createElement('small');previewNote.className='skp-data-provenance';previewNote.textContent='为保持页面流畅，表格仅预览前 12 条；CSV 导出和工作台导入包含本次已取得的 '+result.rows.length+' 条记录。';target.appendChild(previewNote);}
      const exportButton=document.createElement('button');
      exportButton.type='button';exportButton.className='skp-secondary';exportButton.dataset.skpExportOpenData='true';
      exportButton.textContent='导出当前结果 CSV';
      target.appendChild(exportButton);
      const importButton=document.createElement('button');
      importButton.type='button';importButton.className='skp-secondary';importButton.dataset.skpImportOpenData='true';
      importButton.textContent=result.source==='gbif'||result.source==='usgs'?'导入已采集数据工作台（'+result.rows.length+' 条） ↗':'导入数据工作台 ↗';
      target.appendChild(importButton);
      if(result.source==='gbif'){
        const controls=document.createElement('div');controls.className='skp-data-pagination';
        const next=document.createElement('button');next.type='button';next.className='skp-secondary';
        next.dataset.skpGbifNext='true';next.textContent='加载下一页（'+result.pageLimit+' 条）';
        next.disabled=!!result.endOfRecords||result.rows.length>=5000||result.offset+result.rows.length>=100000;
        const batch=document.createElement('button');batch.type='button';batch.className='skp-secondary';
        batch.dataset.skpGbifBatch='true';batch.textContent='批量采集至 1,000 条';
        batch.disabled=!!result.endOfRecords||result.rows.length>=1000||result.rows.length>=5000||result.offset+result.rows.length>=100000;
        controls.append(next,batch);target.appendChild(controls);
        const policyNote=document.createElement('small');policyNote.className='skp-data-provenance';
        policyNote.textContent='每页最多 300 条；本工作台批量采集上限为 1,000 条。GBIF 搜索接口总偏移上限为 100,000；更大规模或耗时采集应使用官方异步下载服务。';
        target.appendChild(policyNote);
      }
    }
    const provenance=document.createElement('p');provenance.className='skp-data-provenance';
    provenance.textContent='来源：'+result.sourceName+' · 查询时间：'+new Date(result.fetchedAt).toISOString()+' · 端点：';
    const policy=openDataHostPolicy(result.source);
    const endpointHref=safeOpenDataHref(result.endpoint,policy.api);
    const docsHref=safeOpenDataHref(result.docs,policy.docs);
    if(endpointHref){
      const link=document.createElement('a');link.href=endpointHref;link.target='_blank';link.rel='noopener noreferrer';link.textContent='查看原始 API 响应 ↗';
      provenance.append(link);
    }
    if(docsHref){
      if(provenance.childNodes.length)provenance.append(document.createTextNode(' · '));
      const docs=document.createElement('a');docs.href=docsHref;docs.target='_blank';docs.rel='noopener noreferrer';docs.textContent='接口文档 ↗';
      provenance.append(docs);
    }
    target.appendChild(provenance);
    if(result.source==='gbif'){
      const note=document.createElement('small');note.className='skp-data-provenance';
      note.textContent='GBIF 每条观测记录可能有不同许可；导出前保留 Record licence、GBIF record key 和数据集归属。';
      target.appendChild(note);
    }
    if(result.source==='usgs'){
      const note=document.createElement('small');note.className='skp-data-provenance';
      note.textContent=(result.timeSemantics||'时间字段按 API 原值保存')+'；请检查单位、参数代码与 Approval status。Provisional 表示临时数据，不等于最终审核值。'+(result.hasMore?' 本次已达到 300 条上限，仅导入首批记录。':'');
      target.appendChild(note);
    }
  }
  function emitWorkbenchImport(detail) {
    if (!detail || !Array.isArray(detail.rows) || !detail.rows.length) return false;
    window.dispatchEvent(new CustomEvent('penny-science:import-dataset', { detail }));
    return true;
  }

  async function loadMoreGbifResults(batchMode) {
    const current=lastOpenDataResult;
    const target=document.getElementById('skp-data-results');
    if(!current||current.source!=='gbif'||!target)return;
    const batchTarget=batchMode?Math.min(1000,5000,current.recordCount||1000):Math.min(5000,current.rows.length+current.pageLimit);
    if(current.endOfRecords||current.rows.length>=batchTarget)return;
    const requestId=++openDataRequestId;
    const count=document.getElementById('skp-data-result-count');
    const previous=target.querySelector('[data-skp-gbif-next]');
    const batch=target.querySelector('[data-skp-gbif-batch]');
    if(previous)previous.disabled=true;
    if(batch)batch.disabled=true;
    let result=current;
    try{
      while(result.rows.length<batchTarget&&!result.endOfRecords&&result.rows.length<5000){
        const page=await fetchOpenData('gbif',result.term,{offset:result.rows.length,limit:result.pageLimit||100});
        if(requestId!==openDataRequestId)return;
        if(!page.rows.length){result=Object.assign({},result,{endOfRecords:true});break;}
        result=Object.assign({},result,{
          rows:result.rows.concat(page.rows),
          recordCount:page.recordCount,
          fetchedAt:page.fetchedAt,
          cached:result.cached&&page.cached,
          endOfRecords:page.endOfRecords,
          nextOffset:page.nextOffset
        });
        lastOpenDataResult=result;
        const progress=document.getElementById('skp-data-result-count');
        if(progress)progress.textContent='正在采集 '+result.rows.length+' / '+result.recordCount+' 条…';
        if(page.endOfRecords)break;
      }
      if(requestId===openDataRequestId){
        renderOpenDataResult(result);
        const message=document.createElement('small');
        message.className='skp-data-provenance';
        message.textContent=batchMode
          ?'批量采集完成：已取得 '+result.rows.length+' 条记录；可将已采集数据整体导入工作台。'
          :'分页采集完成：累计已取得 '+result.rows.length+' 条记录。';
        target.appendChild(message);
      }
    }catch(error){
      if(requestId!==openDataRequestId)return;
      renderOpenDataResult(result);
      const warning=document.createElement('small');
      warning.className='skp-data-provenance';
      warning.textContent='分页采集中断：'+error.message+'。已取得的 '+result.rows.length+' 条记录仍可导出或导入；可稍后继续。';
      target.appendChild(warning);
    }
  }

  function exportOpenDataCsv() {
    if(!lastOpenDataResult||!lastOpenDataResult.rows.length)return false;
    const columns=Object.keys(lastOpenDataResult.rows[0]);
    const quote=value=>'"'+String(value==null?'':value).replace(/"/g,'""')+'"';
    const lines=[columns.map(quote).join(',')].concat(lastOpenDataResult.rows.map(row=>columns.map(column=>quote(row[column])).join(',')));
    const blob=new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');link.href=url;
    link.download='penny-science-'+lastOpenDataResult.source+'-'+new Date(lastOpenDataResult.fetchedAt).toISOString().slice(0,10)+'.csv';
    link.hidden=true;document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),0);
    return true;
  }

  function renderDailyPlan(root) {
    const previous = root.querySelector('#skp-daily-plan');
    if (previous) previous.remove();
    const state = readState();
    const supportedGoals = [15,30,45,60];
    const goal = supportedGoals.includes(state.dailyPlanMinutes) ? state.dailyPlanMinutes : 30;
    const p = progress();
    const plan = DOMAIN.buildDailyPlan({
      topics: allTopics(),
      completed: p.completed,
      reviewQueue: reviewSummary(state).due,
      minutesAvailable: goal,
      now: Date.now()
    });
    const tasks = plan.tasks.map((task,index) =>
      '<article class="skp-daily-task skp-daily-task--'+task.type+'">'+
        '<span class="skp-daily-task-number">'+String(index+1).padStart(2,'0')+'</span>'+
        '<div class="skp-daily-task-copy"><div><span class="skp-daily-task-type">'+(task.type==='review'?'到期复习':'新主题')+'</span><span class="skp-daily-task-time">'+task.minutes+' 分钟</span></div>'+
        '<strong>'+escapeHtml(task.subjectName+' · '+task.title)+'</strong><small>'+escapeHtml(task.reason)+'</small></div>'+
        '<button type="button" data-skp-topic="'+escapeHtml(task.topicId)+'">'+(task.type==='review'?'开始复习':'开始学习')+' ↗</button>'+
      '</article>'
    ).join('');
    const emptyText = plan.dueReviewCount === 0 && plan.remainingLearningCount === 0
      ? '当前 16 个入门主题均已标记完成，也没有到期复习。可以从知识图谱选择进阶主题，或开展一个科研数据实验。'
      : plan.tasks.length === 0
        ? '当前时间预算不足以容纳下一项主题。请增加今日学习时间，或先完成已解锁主题的先修知识。'
        : '本次时间预算内没有可安排的任务。请检查知识图谱中的先修关系。';
    const section = document.createElement('section');
    section.className = 'skp-section skp-daily-plan';
    section.id = 'skp-daily-plan';
    section.innerHTML =
      '<div class="skp-section-heading"><div><span class="skp-eyebrow">TODAY / PERSONAL STUDY QUEUE</span><h3>今日学习任务</h3><p>先处理已到期的主动回忆，再安排先修条件满足的新知识。任务由本机进度和知识图谱确定，不依赖黑箱推荐。</p></div>'+
      '<label class="skp-daily-goal" for="skp-plan-minutes"><span>今日可用时间</span><select id="skp-plan-minutes" '+(stateStorageLocked?'disabled':'')+'>'+supportedGoals.map(value=>'<option value="'+value+'" '+(goal===value?'selected':'')+'>'+value+' 分钟</option>').join('')+'</select></label></div>'+
      '<div class="skp-daily-summary"><article><span>计划安排</span><strong>'+plan.plannedMinutes+' / '+plan.minutesAvailable+' 分钟</strong></article><article><span>到期复习</span><strong>'+plan.dueReviewCount+'</strong></article><article><span>等待先修</span><strong>'+plan.blockedTopicCount+'</strong></article></div>'+
      '<div class="skp-daily-task-list">'+(tasks||'<p class="skp-empty">'+emptyText+'</p>')+'</div>'+
      '<p class="skp-daily-note">安排依据：到期记录按最早到期时间优先；新主题必须满足图谱中全部先修条件。复习任务按 5 分钟估算，主题学习时长沿用课程建议值。完成或复习后，计划会根据实际记录重新计算。</p>'+
      '<span id="skp-daily-plan-status" class="skp-daily-status" role="status" aria-live="polite"></span>';
    const anchor = root.querySelector('#skp-subjects');
    if (anchor) anchor.before(section);
    else root.querySelector('.science-knowledge-platform').appendChild(section);
  }

  function collectWrongAnswerReviewItems(state=readState()) {
    const review=window.PennyScienceWrongAnswerReview;
    if(!review||typeof review.collect!=='function')throw new Error('错题复盘模块未能加载，已停止生成复习列表。');
    return review.collect(
      readTopicQuizAttempts(state),
      allTopics(),
      (topicId,questionId)=>PRACTICE&&PRACTICE.getQuestion(topicId,questionId)
    );
  }

  function renderWrongAnswerReview(root) {
    if(!root||!root.querySelector('.science-knowledge-platform'))return;
    const previous=root.querySelector('#skp-wrong-answer-review');
    if(previous)previous.remove();
    const summary=collectWrongAnswerReviewItems();
    // 严格孩子模式：已答对卡片题干/答案/解析直接不渲染（非 hidden）。
    const visibleItems=isChildMode()?summary.items.filter(item=>!item.resolved):summary.items;
    const cards=visibleItems.map(item=>
      '<article class="skp-wrong-review-card" data-skp-wrong-state="'+(item.resolved?'corrected':'pending')+'" '+(item.resolved?'hidden':'')+'>'+
      '<div class="skp-wrong-review-card-top"><span>'+escapeHtml(item.topic.subjectName)+' · '+escapeHtml(item.topic.name)+'</span>'+
      '<b class="'+(item.resolved?'is-corrected':'is-pending')+'">'+(item.resolved?'最近一次已答对':'待再次练习')+'</b></div>'+
      '<h4>'+escapeHtml(item.question.prompt)+'</h4>'+
      '<p class="skp-wrong-review-meta">错误作答 '+item.wrongCount+' 次 · 最近一次错误 '+escapeHtml(new Date(item.lastWrongAt).toLocaleString())+'</p>'+
      '<details class="skp-wrong-review-explanation"><summary>查看错因线索与正确答案</summary>'+
      '<p><strong>最近一次错误选择：</strong>'+escapeHtml(item.lastWrongOptionLabel)+'</p>'+
      '<p><strong>正确答案：</strong>'+escapeHtml(item.correctOptionLabel)+'</p>'+
      '<p><strong>题目解析：</strong>'+escapeHtml(item.question.explanation)+'</p></details>'+
      '<div class="skp-wrong-review-actions"><button type="button" data-skp-wrong-review-topic="'+escapeHtml(item.topic.id)+'" data-skp-wrong-review-question="'+escapeHtml(item.question.questionId)+'">回到这道题练习 ↗</button>'+
      '<span>最近作答 '+escapeHtml(new Date(item.lastAttemptAt).toLocaleString())+'</span></div></article>'
    ).join('');
    const section=document.createElement('section');
    section.className='skp-section skp-wrong-review';
    section.id='skp-wrong-answer-review';
    section.innerHTML=
      '<div class="skp-section-heading"><div><span class="skp-eyebrow">04 / ERROR-DRIVEN RETRIEVAL</span><h3>错题复盘中心</h3><p>跨学科汇总本机已保存的题目作答历史。最近一次仍答错的题目优先显示；后续答对只标记为“最近一次已答对”，不代表永久掌握。</p></div>'+
      '<span class="skp-open-label">'+summary.unresolvedCount+' TO REVIEW</span></div>'+
      '<div class="skp-wrong-review-summary"><article><span>待再次练习</span><strong>'+summary.unresolvedCount+'</strong></article>'+
      '<article><span>最近一次已答对</span><strong>'+summary.correctedCount+'</strong></article>'+
      '<article><span>历史错误作答</span><strong>'+summary.wrongAttemptCount+'</strong></article></div>'+
      (!isChildMode()&&summary.correctedCount?'<div class="skp-wrong-review-toolbar"><button type="button" data-skp-wrong-review-toggle aria-expanded="false">显示最近一次已答对的题目（'+summary.correctedCount+'）</button><span data-skp-wrong-review-status role="status" aria-live="polite">默认只显示最近一次仍答错的题目。</span></div>':'')+
      '<div class="skp-wrong-review-grid">'+(cards||'<div class="skp-empty">当前设备尚无已保存的错题记录。完成任意学科练习后，错误作答会自动出现在这里；不会展示虚构样例。</div>')+'</div>'+
      '<small class="skp-wrong-review-note">数据范围：当前浏览器设备的本机答题历史。清除浏览器数据或更换设备后，记录可能不可用；请定期导出学习档案。</small>';
    const anchor=root.querySelector('#skp-daily-plan');
    if(anchor)anchor.after(section);
    else root.querySelector('.science-knowledge-platform').appendChild(section);
  }


  function renderReviewQueue(root) {
    const summary=reviewSummary();
    const section=document.createElement('section');
    section.className='skp-section skp-review-queue';
    section.id='skp-review-queue';
    const dueRows=summary.due.map(({topic,last})=>
      '<article class="skp-due-topic"><div><small>'+escapeHtml(topic.subjectName)+'</small><strong>'+escapeHtml(topic.name)+'</strong><span>上次自评 '+escapeHtml(last.at.slice(0,10))+' · 已到期</span></div><button type="button" data-skp-topic="'+escapeHtml(topic.id)+'">开始主动回忆 ↗</button></article>'
    ).join('');
    const next=summary.due.length
      ? '当前有 '+summary.due.length+' 个主题已经到期，请先处理上方复习队列。'
      : summary.nextDueAt
        ? '下一次计划复习：'+escapeHtml(new Date(summary.nextDueAt).toLocaleString())
        : '还没有复习记录；打开任意主题，完成主动回忆自评后会生成复习计划。';
    const ratingDistribution=summary.ratingDistribution||{total:0,counts:{0:0,3:0,4:0,5:0}};
    const ratingRows=[{quality:0,label:'忘记了',tone:'forgot'},{quality:3,label:'很困难',tone:'hard'},{quality:4,label:'良好',tone:'good'},{quality:5,label:'轻松',tone:'easy'}];
    const ratingBar=ratingRows.map(row=>{
      const count=ratingDistribution.counts[row.quality]||0;
      const width=ratingDistribution.total?count/ratingDistribution.total*100:0;
      return '<span class="skp-recall-segment skp-recall-segment--'+row.tone+'" style="width:'+width.toFixed(2)+'%" aria-hidden="true"></span>';
    }).join('');
    const ratingCards=ratingRows.map(row=>{
      const count=ratingDistribution.counts[row.quality]||0;
      const width=ratingDistribution.total?count/ratingDistribution.total*100:0;
      return '<article class="skp-recall-rating skp-recall-rating--'+row.tone+'"><div><span>'+row.label+'</span><strong>'+count+'</strong></div><i><b style="width:'+width.toFixed(2)+'%"></b></i></article>';
    }).join('');
    const ratingVisual='<section class="skp-recall-visual" aria-label="各主题最近一次主动回忆自评分布"><div class="skp-recall-visual-head"><b>各主题最近一次自评</b><span>'+ratingDistribution.total+' 个主题 · 主观反馈</span></div>'+
      (ratingDistribution.total?'<div class="skp-recall-stack" role="img" aria-label="忘记了 '+(ratingDistribution.counts[0]||0)+'，很困难 '+(ratingDistribution.counts[3]||0)+'，良好 '+(ratingDistribution.counts[4]||0)+'，轻松 '+(ratingDistribution.counts[5]||0)+'">'+ratingBar+'</div>':'<div class="skp-recall-empty">完成课程主动回忆后，这里会生成真实的自评分布。</div>')+
      '<div class="skp-recall-rating-grid">'+ratingCards+'</div></section>';
    section.innerHTML='<div class="skp-section-heading"><div><span class="skp-eyebrow">03 / SPACED RETRIEVAL</span><h3>主动回忆与间隔复习</h3><p>自评结果用于安排下次复习；FSRS-6 同时计算影子估算，但不会取代现行排期规则。</p></div><span class="skp-open-label">'+summary.due.length+' DUE · '+summary.totalReviews+' REVIEWS</span></div>'+
      '<div class="skp-review-summary"><article><span>已建立复习计划</span><strong>'+summary.reviewedTopics+'</strong></article><article><span>累计自评次数</span><strong>'+summary.totalReviews+'</strong></article><article><span>到期主题</span><strong>'+summary.due.length+'</strong></article></div>'+
      ratingVisual+
      '<div class="skp-due-list">'+(dueRows||'<div class="skp-empty">当前没有到期主题。继续学习新主题或按上次计划复习。</div>')+'</div>'+
      '<p class="skp-review-next">'+next+'</p><small class="skp-review-disclaimer">复习间隔沿用项目现行 nextReviewDate 排期函数。FSRS-6 影子值使用公开默认参数，不是根据个人数据拟合的模型；只用于对比研究。</small>';
    const anchor=root.querySelector('#skp-knowledge-graph');
    if(anchor)anchor.before(section);else root.querySelector('.science-knowledge-platform').appendChild(section);
  }
  function renderExperimentLab(root) {
    const store=readExperimentStore();
    const section=document.createElement('section');
    section.className='skp-section skp-lab-section';
    section.id='skp-experiment-lab';
    const subjectOptions=subjects.map(subject=>'<option value="'+escapeHtml(subject.id)+'">'+escapeHtml(subject.name)+'</option>').join('');
    const fields=[
      ['question','研究问题','例如：改变温度会如何影响反应速率？','textarea',1000,true],
      ['hypothesis','研究假设','写出可被实验或数据检验的预测。','textarea',1600,true],
      ['independentVariable','自变量（含单位）','例如：温度（°C）','input',500,true],
      ['dependentVariable','因变量（含单位）','例如：反应时间（s）','input',500,true],
      ['controlVariables','控制变量','列出需要保持不变的条件。','textarea',1200,true],
      ['method','实验方法与步骤','记录设备、材料、步骤、采样频率和安全条件。','textarea',3000,true],
      ['observation','观测结果与原始数据摘要','记录实际观测，不要把预期结果写成实测结果。','textarea',3000,true],
      ['conclusion','结论与证据','结论应明确回答研究问题，并说明证据支持程度。','textarea',2000,true],
      ['uncertainty','误差与不确定度','记录仪器精度、重复次数、误差来源和局限。','textarea',1200,false]
    ];
    const fieldHtml=fields.map(field=>{
      const control=field[3]==='textarea'
        ?'<textarea id="skp-exp-'+field[0]+'" name="'+field[0]+'" rows="'+(field[0]==='method'||field[0]==='observation'?3:2)+'" maxlength="'+field[4]+'" '+(field[5]?'required':'')+' placeholder="'+field[2]+'"></textarea>'
        :'<input id="skp-exp-'+field[0]+'" name="'+field[0]+'" maxlength="'+field[4]+'" '+(field[5]?'required':'')+' placeholder="'+field[2]+'">';
      return '<label class="skp-field skp-field--'+field[3]+'" for="skp-exp-'+field[0]+'"><span>'+field[1]+'</span>'+control+'</label>';
    }).join('');
    const records=store.items.slice().reverse().map(item=>{
      const subject=subjects.find(entry=>entry.id===item.subjectId);
      const date=item.createdAt?new Date(item.createdAt).toLocaleString():'日期未知';
      return '<details class="skp-experiment-record"><summary><span>'+escapeHtml(subject?subject.name:'未知学科')+'</span><strong>'+escapeHtml(item.title)+'</strong><small>'+escapeHtml(date)+'</small></summary>'+
        '<div class="skp-record-body">'+
        [['研究问题',item.question],['研究假设',item.hypothesis],['自变量',item.independentVariable],['因变量',item.dependentVariable],['控制变量',item.controlVariables],['方法',item.method],['观测',item.observation],['结论',item.conclusion],['不确定度',item.uncertainty]].map(entry=>'<p><b>'+entry[0]+'</b>'+escapeHtml(entry[1])+'</p>').join('')+
        (item.sourceUrl?'<p><b>来源</b><a href="'+escapeHtml(item.sourceUrl)+'" target="_blank" rel="noopener noreferrer">打开参考来源 ↗</a></p>':'')+
        '<button type="button" data-skp-delete-experiment="'+escapeHtml(item.id)+'">删除这条记录</button></div></details>';
    }).join('');
    const warning=store.locked?'<p class="skp-storage-warning" role="alert">检测到实验记录格式异常：'+escapeHtml(store.reason||'未知原因')+'。为防止覆盖原始数据，当前已暂停新增和删除；请先导出原始记录进行恢复。</p>':'';
    section.innerHTML='<div class="skp-section-heading"><div><span class="skp-eyebrow">04 / REPRODUCIBLE SCIENCE</span><h3>科学实验记录本</h3><p>把研究问题、假设、变量、方法、观测、结论和不确定度放在同一份可追溯记录中。</p></div><span class="skp-section-index">LOCAL · '+store.items.length+'/'+DOMAIN.MAX_EXPERIMENTS+'</span></div>'+
      warning+'<form id="skp-experiment-form" class="skp-experiment-form">'+
      '<div class="skp-field-grid"><label class="skp-field" for="skp-exp-title"><span>实验 / 项目名称</span><input id="skp-exp-title" name="title" maxlength="120" required placeholder="例如：温度对电解液电导率的影响"></label>'+
      '<label class="skp-field" for="skp-exp-subject"><span>所属学科</span><select id="skp-exp-subject" name="subjectId" required>'+subjectOptions+'</select></label>'+fieldHtml+
      '<label class="skp-field" for="skp-exp-sourceUrl"><span>参考数据或文献 URL（可选，仅 HTTPS）</span><input id="skp-exp-sourceUrl" name="sourceUrl" type="url" maxlength="1000" placeholder="https://..."></label></div>'+
      '<div class="skp-lab-actions"><button type="submit" class="skp-primary" '+(store.locked?'disabled':'')+'>保存实验记录</button><button type="button" class="skp-secondary" data-skp-export-experiments>导出 JSON 记录</button><span id="skp-experiment-status" role="status" aria-live="polite">'+(store.locked?'记录已锁定，先导出恢复。':'数据仅保存在当前浏览器设备。')+'</span></div></form>'+
      '<div class="skp-record-heading"><strong>我的实验档案</strong><span>最近记录优先显示 · 最多保留 '+DOMAIN.MAX_EXPERIMENTS+' 条</span></div>'+
      '<div id="skp-experiment-list" class="skp-experiment-list">'+(records||'<div class="skp-empty">还没有实验记录。完成第一次实验后，在这里沉淀你的方法和证据。</div>')+'</div>';
    const integrity=root.querySelector('.skp-integrity');
    if(integrity)integrity.before(section);else root.querySelector('.science-knowledge-platform').appendChild(section);
  }
  function topicCard(subject, topic, order) {
    const done = progress().completed.includes(topic.id);
    const lesson = LESSONS && LESSONS.get(topic.id);
    const duration = lesson ? lesson.duration : topic.time;
    const objective = lesson && lesson.objectives && lesson.objectives[0] ? lesson.objectives[0] : topic.question;
    const firstSection = lesson && Array.isArray(lesson.sections) ? lesson.sections[0] : null;
    const openingParagraph = firstSection && Array.isArray(firstSection.paragraphs) ? String(firstSection.paragraphs[0] || '') : '';
    const openingCharacters = Array.from(openingParagraph);
    const readingPreview = openingCharacters.length > 118 ? openingCharacters.slice(0,118).join('') + '…' : openingParagraph;
    const contentRevision = lesson && LESSONS && typeof LESSONS.revisionFor === 'function'
      ? LESSONS.revisionFor(lesson) : (LESSONS ? LESSONS.version : undefined);
    const lessonProgress = lesson && LESSON_PROGRESS
      ? LESSON_PROGRESS.get(topic.id, lesson.sections.length, undefined, contentRevision) : null;
    const completedSections = lessonProgress && !lessonProgress.locked ? lessonProgress.completedSections.length : 0;
    const progressLabel = !lesson ? '课程待建设' : !lessonProgress ? '进度不可用' : lessonProgress.locked
      ? '进度已保护' : lessonProgress.revisionChanged ? '课程内容已更新 · 需重新学习' : completedSections+' / '+lesson.sections.length+' 节已学习';
    const progressPercent = lesson && lesson.sections.length ? Math.round(completedSections / lesson.sections.length * 100) : 0;
    const visualAvailable = !!(VISUAL_LESSONS && VISUAL_LESSONS.has(topic.id));
    const visual = visualAvailable && typeof VISUAL_LESSONS.render === 'function'
      ? VISUAL_LESSONS.render(topic.id, undefined, {interactive:true}) : '';
    const dynamicAvailable = !!(window.PennyScienceDynamicVisuals && typeof window.PennyScienceDynamicVisuals.has === 'function' && window.PennyScienceDynamicVisuals.has(topic.id));
    const practiceEntry = PRACTICE && typeof PRACTICE.get === 'function' ? PRACTICE.get(topic.id) : null;
    const practiceCount = practiceEntry && Array.isArray(practiceEntry.questions) ? practiceEntry.questions.length : 0;
    const sectionCount = lesson && Array.isArray(lesson.sections) ? lesson.sections.length : 0;
    const objectiveCount = lesson && Array.isArray(lesson.objectives) ? lesson.objectives.length : 0;
    const sequence = String((Number.isInteger(order) ? order : 0) + 1).padStart(2,'0');
    return '<article class="skp-topic-card skp-topic-card--mission" data-course-unit="'+escapeHtml(topic.id)+'" data-course-order="'+sequence+'">'+
      '<div class="skp-topic-card__visual-column">'+
        '<div class="skp-topic-card__visual-heading"><span>COURSE NODE / '+sequence+'</span><b>'+(dynamicAvailable?'MODEL AVAILABLE':'VISUAL EXPLAINER')+'</b></div>'+
        '<div class="studio-topic-visual" aria-label="'+escapeHtml(topic.name)+'知识图解">'+
          (visual || '<div class="skp-topic-visual-fallback">SCIENCE / '+escapeHtml(subject.name)+'</div>')+
        '</div>'+
        '<div class="skp-topic-card__visual-foot"><span>'+(visualAvailable?'交互式概念图':'课程图解')+'</span><span>'+(dynamicAvailable?'可调参数模型':'模型说明')+'</span></div>'+
        (dynamicAvailable ? '<button type="button" class="skp-topic-card__model-toggle" data-skp-card-model="'+escapeHtml(topic.id)+'" aria-controls="skp-topic-card-model-'+escapeHtml(topic.id)+'" aria-expanded="false">展开动态模型 ↘</button><div class="skp-topic-card__model-host" data-skp-card-model-host="'+escapeHtml(topic.id)+'" id="skp-topic-card-model-'+escapeHtml(topic.id)+'" hidden></div>' : '')+
      '</div>'+
      '<div class="skp-topic-card__content">'+
        '<div class="skp-topic-meta"><span>'+escapeHtml(subject.name)+'</span><span>'+escapeHtml(duration)+'</span></div>'+
        '<h4>'+escapeHtml(topic.name)+'</h4>'+
        '<p class="skp-topic-card__question">'+escapeHtml(topic.question)+'</p>'+
        '<div class="skp-topic-card__objective"><span>本课学习任务</span><p>'+escapeHtml(objective)+'</p></div>'+
        (firstSection && readingPreview ? '<div class="skp-topic-card__objective skp-topic-card__reading-preview"><span>正文预览 · '+escapeHtml(firstSection.heading)+'</span><p>'+escapeHtml(readingPreview)+'</p></div>' : '<div class="skp-topic-card__objective skp-topic-card__reading-preview"><span>课程内容状态</span><p>本主题的完整课程正文尚未配置。</p></div>')+
        '<div class="skp-topic-card__metrics" aria-label="课程内容统计">'+
          '<div><strong>'+sectionCount+'</strong><span>学习单元</span></div>'+
          '<div><strong>'+objectiveCount+'</strong><span>学习目标</span></div>'+
          '<div><strong>'+practiceCount+'</strong><span>练习题</span></div>'+
          '<div><strong>'+(dynamicAvailable?'01':'—')+'</strong><span>动态模型</span></div>'+
        '</div>'+
        '<div class="studio-topic-progress"><div class="studio-topic-progress__meta"><span data-skp-course-progress>'+escapeHtml(progressLabel)+'</span><span>'+escapeHtml(topic.level)+'</span></div>'+
          '<div class="studio-topic-progress__track" role="progressbar" aria-label="'+escapeHtml(topic.name)+'课程章节进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+progressPercent+'"><span style="width:'+progressPercent+'%"></span></div></div>'+
        '<div class="skp-topic-foot"><span>'+(done?'主题已标记完成':'真实课程 · 本机进度')+'</span><button type="button" data-skp-topic="'+escapeHtml(topic.id)+'">'+(done?'继续复习':'进入学习工作台')+' ↗</button></div>'+
      '</div></article>';
  }
  function render() {
    const root = document.getElementById('view');
    if (!root) return;
    const p = progress();
    const total = allTopics().length;
    const percent = total ? Math.round(p.completed.length / total * 100) : 0;
    const visualHighlights = subjects.map(subject => {
      const topic = subject.id === 'physics' ? subject.topics[1] : subject.topics[0];
      const figure = topic && VISUAL_LESSONS && typeof VISUAL_LESSONS.get === 'function'
        ? VISUAL_LESSONS.get(topic.id) : null;
      const visual = figure && typeof VISUAL_LESSONS.render === 'function'
        ? VISUAL_LESSONS.render(topic.id) : '';
      if (!topic || !figure || !visual) return '';
      return '<article class="studio-visual-card"><header><span>' + escapeHtml(subject.name) + '</span><strong>' +
        escapeHtml(topic.name) + '</strong></header>' + visual +
        '<button type="button" data-skp-topic="' + escapeHtml(topic.id) + '">打开视觉课程 ↗</button></article>';
    }).join('');
    const heroVisual = window.PennyScienceDynamicVisuals && typeof window.PennyScienceDynamicVisuals.render === 'function'
      ? window.PennyScienceDynamicVisuals.render('mechanics', {compact:true})
      : (VISUAL_LESSONS && typeof VISUAL_LESSONS.render === 'function'
        ? VISUAL_LESSONS.render('mechanics', undefined, {interactive:true}) : '');
    root.innerHTML = '<div class="science-knowledge-platform">'+
      '<header class="skp-hero"><div class="skp-hero-copy"><span class="skp-eyebrow">PENNY SCIENCE STUDIO / LEARN BY EXPLORING</span>'+
      '<h2>科学，<br><em>亲手探索。</em></h2>'+
      '<p>看见原理，动手验证，把好奇心变成自己的发现。</p>'+
      '<div class="skp-hero-actions"><button type="button" class="skp-primary" data-skp-scroll="visual-atlas">开始探索八大学科 ↗</button><button type="button" class="skp-secondary" data-skp-open-portfolio>我的探索档案</button></div></div>'+
      '<div class="studio-hero-exhibit"><div class="studio-hero-exhibit__top"><span>FEATURED EXPERIMENT / PHYSICS</span><strong>抛体运动</strong></div>'+heroVisual+'</div></header>'+
      '<section class="skp-section studio-visual-atlas" id="skp-visual-atlas"><div class="skp-section-heading"><div><span class="skp-eyebrow">01 / VISUAL SCIENCE WORLDS</span><h3>先探索图像，再进入课程</h3><p>八大学科的原创互动图解直接呈现在首页。选择一幅图，进入对应课程、实验与练习。</p></div><span class="skp-section-index">8 VISUAL LESSONS</span></div><div class="studio-visual-grid">'+visualHighlights+'</div></section>'+
      '<section class="skp-section" id="skp-subjects"><div class="skp-section-heading"><div><span class="skp-eyebrow">01 / KNOWLEDGE ATLAS</span><h3>跨学科知识地图</h3><p>从基础概念出发，连接数学方法、自然规律、工程应用和前沿研究。</p></div><span class="skp-section-index">8 DOMAINS</span></div>'+
      '<div class="skp-subject-grid">'+subjects.map(subject=>'<article class="skp-subject skp-'+subject.color+'"><div class="skp-subject-top"><span class="skp-subject-icon">'+subject.icon+'</span><span>'+escapeHtml(subject.group)+'</span></div><h4>'+escapeHtml(subject.name)+'</h4><p>'+escapeHtml(subject.summary)+'</p><div class="skp-subject-bottom"><span>'+subject.topics.length+' 个入门主题</span><button type="button" data-skp-subject="'+subject.id+'">打开知识路径 →</button></div></article>').join('')+'</div></section>'+
      (PROJECT_STUDIO && typeof PROJECT_STUDIO.renderCards === 'function' ? PROJECT_STUDIO.renderCards() : '')+
      '<section class="skp-section" id="skp-research"><div class="skp-section-heading"><div><span class="skp-eyebrow">04 / RESEARCH DISCOVERY</span><h3>连接全球科研知识</h3><p>一次检索 OpenAlex、Crossref、Europe PMC；自动合并重复 DOI，保留来源和原始记录链接。</p></div><span class="skp-open-label">3 SCHOLARLY SOURCES · METADATA ONLY</span></div>'+
      '<form class="skp-research-form" id="skp-research-form"><label for="skp-research-query">搜索研究主题、论文关键词或科学问题</label><div><input id="skp-research-query" type="search" maxlength="160" placeholder="例如：solid state batteries / climate change / cell biology" required><button type="submit">三库联合检索 ↗</button></div><fieldset class="skp-research-sources"><legend>参与检索的数据库（默认全部选择）</legend><label><input type="checkbox" data-skp-research-provider="openalex" checked> OpenAlex</label><label><input type="checkbox" data-skp-research-provider="crossref" checked> Crossref</label><label><input type="checkbox" data-skp-research-provider="europepmc" checked> Europe PMC</label></fieldset><small>并行检索公开书目元数据，无需 API 密钥；不会下载全文或上传学习者数据。各来源独立显示成功状态。</small></form><div id="skp-research-results" class="skp-research-results" aria-live="polite"><div class="skp-empty">输入一个科学问题，开始发现相关研究。</div></div></section>'+
      '<section class="skp-section"><div class="skp-section-heading"><div><span class="skp-eyebrow">05 / OPEN DATA & VIRTUAL LABS</span><h3>从数据到实验</h3><p>不是只读知识：连接可下载、可分析、可重复验证的开放科学资源。</p></div></div>'+
      '<div class="skp-source-grid">'+sources.map(source=>'<a class="skp-source" href="'+escapeHtml(source.url)+'" target="_blank" rel="noopener noreferrer"><span>'+escapeHtml(source.kind)+'</span><strong>'+escapeHtml(source.name)+'</strong><p>'+escapeHtml(source.desc)+'</p><small>'+escapeHtml(source.license)+'</small><b>访问资源 ↗</b></a>').join('')+'</div></section>'+
      '<section class="skp-section skp-integrity"><div><span class="skp-eyebrow">06 / EVIDENCE & INTEGRITY</span><h3>科学学习，必须尊重证据。</h3><p>24 个课程主题已登记学习目标、参考来源、内容版本与来源检查日期；当前全部明确标记为“待人工审核”。来源链接不代表本平台正文和练习已经逐条核验。生成式 AI 的建议与已审校知识分开呈现；模型答案不自动成为标准答案。</p></div><ul><li>区分事实、假设、模型与观点</li><li>数据保留原始出处和许可信息</li><li>动态数据标注时间、单位和口径</li><li>实验结论报告误差与可重复性</li></ul></section>'+
      '<footer class="skp-footer">PENNY SCIENCE LAB · 本地学习进度保存在当前浏览器设备 · 外部数据按来源许可使用</footer></div>';
    if (window.PennyScienceSourceAtlas && typeof window.PennyScienceSourceAtlas.mount === 'function') window.PennyScienceSourceAtlas.mount(root);
    if (PROJECT_STUDIO && typeof PROJECT_STUDIO.mount === 'function') PROJECT_STUDIO.mount(root);
    const heroFigure = root.querySelector('.studio-hero-exhibit .skp-visual-lesson');
    if (heroFigure && VISUAL_LESSONS && typeof VISUAL_LESSONS.mount === 'function') VISUAL_LESSONS.mount(heroFigure);
    if (window.PennyScienceDynamicVisuals && typeof window.PennyScienceDynamicVisuals.mount === 'function') {
      window.PennyScienceDynamicVisuals.mount(root);
    }
    // Own subject navigation on the button itself. Do not rely on a page-level
    // delegated click handler: the legacy app also has global navigation handlers.
    root.querySelectorAll('[data-skp-subject]').forEach(button => {
      button.dataset.skpSubjectHandler = 'bound';
      button.onclick = event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        button.dataset.skpSubjectClick = 'received';
        window.__pennyScienceSubjectDebug = {
          stage: 'handler-enter',
          subjectId: button.dataset.skpSubject,
          scienceActive: scienceViewActive,
          rootConnected: root.isConnected
        };
        try {
          window.__pennyScienceSubjectDebug.stage = 'before-showSubject';
          showSubject(button.dataset.skpSubject);
          window.__pennyScienceSubjectDebug = Object.assign({}, window.__pennyScienceSubjectDebug, {
            stage: 'handler-return',
            detailSubject: document.querySelector('#view .skp-subject-detail')?.dataset.skpSubjectId || null,
            currentRootConnected: document.getElementById('view')?.isConnected || false
          });
        } catch (error) {
          window.__pennyScienceSubjectDebug = Object.assign({}, window.__pennyScienceSubjectDebug, {
            stage: 'handler-catch', message: String(error && error.message || error)
          });
          console.error('Science subject view failed to render:', error);
          const detail = root.querySelector('.skp-subject-detail');
          if (detail) detail.remove();
          const notice = document.createElement('p');
          notice.className = 'skp-storage-warning';
          notice.dataset.skpSubjectError = String(error && error.message || 'unknown-error');
          notice.setAttribute('role', 'alert');
          notice.textContent = '学科课程暂时无法打开：' + (error && error.message || '未知错误') + '。';
          button.closest('.skp-subject')?.appendChild(notice);
        }
      };
    });
    if (stateStorageLocked) {
      const warning=document.createElement('section');
      warning.className='skp-storage-warning';
      warning.setAttribute('role','alert');
      const recoveryMessage=stateRecoveryReason==='review-ledger-invalid'||stateRecoveryReason==='review-entry-invalid'
        ? '检测到复习历史结构异常，新增和修改已暂停。'
        : stateRecoveryReason==='storage-write-failed'
          ? '浏览器存储写入失败，已锁定后续修改。'
          : stateRecoveryReason==='storage-unavailable'
            ? '浏览器本地存储当前不可读取，无法生成空白备份冒充原始数据。'
            : '检测到本地记录格式异常，新增和修改已暂停。';
      warning.innerHTML='<strong>科学学习记录已锁定保护。</strong>'+escapeHtml(recoveryMessage)+(stateRecoveryRaw!==null?' <button type="button" data-skp-export-state-recovery>导出原始记录</button>':'');
      root.querySelector('.science-knowledge-platform').prepend(warning);
    }
    renderDailyPlan(root);
    renderWrongAnswerReview(root);
    renderKnowledgeGraph(root);
    renderReviewQueue(root);
    renderOpenDataLab(root);
    renderExperimentLab(root);
  }
  function readLearningArtifacts(state = readState()) {
    if (state.learningArtifacts === undefined) return [];
    const rows = state.learningArtifacts;
    const validation = ARTIFACTS && ARTIFACTS.validate(rows, allTopics().map(topic => topic.id));
    if (!validation || !validation.valid) {
      stateStorageLocked = true;
      stateRecoveryReason = 'learning-artifact-ledger-invalid';
      return [];
    }
    return rows;
  }

  function getLearningArtifact(topicId) {
    return readLearningArtifacts().find(record => record.topicId === topicId) || null;
  }

  function saveLearningArtifact(topicId, values, submit) {
    if (stateStorageLocked) throw new Error('科学学习记录已进入保护模式，请先导出原始记录。');
    const lesson = LESSONS && LESSONS.get(topicId);
    if (!lesson) throw new Error('当前主题没有有效课程，无法保存学习成果。');
    const state = readState();
    if (stateStorageLocked) throw new Error('科学学习记录已进入保护模式，请先导出原始记录。');
    const records = readLearningArtifacts(state);
    if (stateStorageLocked) throw new Error('学习成果记录结构异常，已停止写入以保护原始数据。');
    const previous = records.find(record => record.topicId === topicId) || null;
    const now = new Date().toISOString();
    const record = ARTIFACTS.normalize(values, {
      topicId,
      lessonVersion:LESSONS.version,
      title:lesson.title,
      now,
      previous,
      submit:submit === true
    });
    const next = records.filter(item => item.topicId !== topicId).concat(record);
    const validation = ARTIFACTS.validate(next, allTopics().map(topic => topic.id));
    if (!validation.valid) throw new Error('学习成果未通过结构校验：' + validation.errors.join('、'));
    state.learningArtifacts = next;
    state.updatedAt = now;
    if (!writeState(state)) throw new Error('学习成果未能写入本机存储；页面内容仍在，请先复制备份。');
    return record;
  }

  function renderLearningArtifact(topicId, lesson) {
    const record = getLearningArtifact(topicId);
    const scores = record ? record.selfAssessment : {};
    const scoreOptions = value => '<option value="0"'+(Number(value)===0?' selected':'')+'>未评价</option>'+
      '<option value="1"'+(Number(value)===1?' selected':'')+'>需要改进</option>'+
      '<option value="2"'+(Number(value)===2?' selected':'')+'>达到预期</option>';
    const criteria = ARTIFACTS.criteria.map(item =>
      '<label class="skp-artifact-rubric-item"><span><strong>'+escapeHtml(item.label)+'</strong><small>'+escapeHtml(item.description)+'</small></span>'+
      '<select name="score_'+escapeHtml(item.id)+'" aria-label="'+escapeHtml(item.label)+'自评">'+scoreOptions(scores[item.id] || 0)+'</select></label>'
    ).join('');
    const recordState = record ? (record.status === 'submitted' ? '已提交' : '草稿已保存') : '尚未保存';
    const timestamp = record
      ? (record.status === 'submitted' ? '提交于 '+new Date(record.submittedAt).toLocaleString() : '最近保存于 '+new Date(record.updatedAt).toLocaleString())
      : '尚无本机学习成果记录';
    const lockNote = stateStorageLocked ? '本机学习档案处于保护锁定状态；为保护原始记录，当前不可写入。' : '记录仅保存在当前浏览器与设备，不会自动上传或同步到其他设备。';
    return '<section class="skp-lesson-artifact" data-skp-artifact-section data-artifact-status="'+(record?record.status:'empty')+'" aria-label="实践成果提交与自评">'+
      '<header class="skp-artifact-header"><div><span class="skp-eyebrow">LEARNING PORTFOLIO / 本机学习档案</span><h5>实践成果 · 保存、提交与自评</h5></div>'+
      '<span class="skp-artifact-state" data-skp-artifact-badge>'+recordState+'</span></header>'+
      '<p class="skp-artifact-guide">将本课实践任务形成可复查的学习成果。提交代表你完成了学习者提交动作，不代表导师评分、专家审核或课程认证。</p>'+
      '<form data-skp-artifact-form data-skp-artifact-topic="'+escapeHtml(topicId)+'">'+
      '<label class="skp-artifact-field"><span>成果说明 <b>必填提交项 · 30 字以上</b></span><textarea name="workSummary" maxlength="5000" rows="5" placeholder="写明你实际完成了什么：方法、数据处理、计算或模型、关键结果与可复现步骤。">'+escapeHtml(record?record.workSummary:'')+'</textarea></label>'+
      '<label class="skp-artifact-field"><span>证据与来源 <b>必填提交项 · 10 字以上</b></span><textarea name="evidence" maxlength="2000" rows="3" placeholder="记录原始数据文件名、公开数据集/URL、视频帧号、仪器记录或可供复查的证据位置。">'+escapeHtml(record?record.evidence:'')+'</textarea></label>'+
      '<label class="skp-artifact-field"><span>反思与待解决问题 <b>必填提交项 · 10 字以上</b></span><textarea name="reflection" maxlength="1500" rows="3" placeholder="写明结果的局限、误差来源、尚未验证的假设，以及下一步如何改进。">'+escapeHtml(record?record.reflection:'')+'</textarea></label>'+
      renderEvidenceFileManager(topicId)+
      '<fieldset class="skp-artifact-rubric"><legend>学习者自评量表</legend><p>每项选择“需要改进”或“达到预期”后才可提交；这只是本人自评，不是第三方评分。</p>'+criteria+'</fieldset>'+
      '<div class="skp-artifact-actions"><button type="button" class="skp-primary" data-skp-artifact-action="save" '+(stateStorageLocked?'disabled':'')+'>保存草稿</button>'+
      '<button type="button" class="skp-secondary" data-skp-artifact-action="submit" '+(stateStorageLocked?'disabled':'')+'>提交学习成果</button>'+
      '<button type="button" class="skp-secondary" data-skp-artifact-action="export" '+(!record?'disabled':'')+'>导出 JSON</button></div>'+
      '<p class="skp-artifact-status" data-skp-artifact-status role="status" aria-live="polite">'+escapeHtml(timestamp)+'</p>'+
      '<p class="skp-artifact-review-note" data-skp-artifact-review-note>人工审核状态：尚未审核。'+escapeHtml(lockNote)+'</p>'+
      '<small class="skp-artifact-edit-note">保存草稿会将当前记录置为“草稿”；再次提交会更新时间。当前版本保留每个主题最新成果，不生成虚构的历史版本。</small>'+
      '</form></section>';
  }

  function renderEvidenceFileManager(topicId) {
    return '<section class="skp-evidence-file-manager" data-skp-evidence-files data-skp-evidence-topic="'+escapeHtml(topicId)+'" aria-label="学习证据附件">'+
      '<header><div><b>原始证据附件</b><small>照片、PDF、CSV 或文本记录；文件只保存在当前设备。</small></div><span data-skp-evidence-count>读取中…</span></header>'+
      '<label class="skp-evidence-file-picker"><span>＋ 添加证据文件</span><input type="file" data-skp-evidence-upload accept=".png,.jpg,.jpeg,.webp,.pdf,.txt,.csv" multiple></label>'+
      '<p class="skp-evidence-file-status" data-skp-evidence-status role="status" aria-live="polite">单文件不超过 8 MiB；每主题最多 5 个文件、合计不超过 25 MiB。不会上传到服务器。</p>'+
      '<div class="skp-evidence-file-list" data-skp-evidence-list><span>正在读取本机附件…</span></div></section>';
  }

  function formatEvidenceFileSize(bytes) {
    const size=Number(bytes)||0;
    return size>=1024*1024?(size/(1024*1024)).toFixed(2)+' MiB':(size/1024).toFixed(1)+' KiB';
  }

  function refreshEvidenceFileManager(host) {
    if(!host||!EVIDENCE_FILES)return Promise.resolve([]);
    const topicId=host.dataset.skpEvidenceTopic;
    const list=host.querySelector('[data-skp-evidence-list]');
    const count=host.querySelector('[data-skp-evidence-count]');
    const status=host.querySelector('[data-skp-evidence-status]');
    if(!list)return Promise.resolve([]);
    return EVIDENCE_FILES.list(topicId).then(rows=>{
      if(count)count.textContent=rows.length+' / '+EVIDENCE_FILES.limits.maxFilesPerTopic+' 个附件';
      list.innerHTML=rows.length?rows.map(file=>
        '<article class="skp-evidence-file-row" data-skp-evidence-id="'+escapeHtml(file.id)+'">'+
        '<div><b>'+escapeHtml(file.name)+'</b><small>'+escapeHtml(file.type)+' · '+formatEvidenceFileSize(file.size)+' · '+escapeHtml(new Date(file.createdAt).toLocaleString())+'</small></div>'+
        '<div><button type="button" data-skp-evidence-action="download" data-attachment-id="'+escapeHtml(file.id)+'">下载</button>'+
        '<button type="button" data-skp-evidence-action="delete" data-attachment-id="'+escapeHtml(file.id)+'">删除</button></div></article>'
      ).join(''):'<p class="skp-evidence-file-empty">尚未添加附件。可上传原始数据、实验照片或仪器记录。</p>';
      return rows;
    }).catch(error=>{
      if(count)count.textContent='附件不可用';
      list.innerHTML='<p class="skp-evidence-file-error">无法读取附件清单：'+escapeHtml(error.message)+'</p>';
      if(status)status.textContent='本机附件数据库不可用；文字成果仍可独立保存。';
      return [];
    });
  }

  function refreshEvidenceFileManagers(root=document) {
    if(!EVIDENCE_FILES)return Promise.resolve([]);
    return Promise.all(Array.from(root.querySelectorAll('[data-skp-evidence-files]')).map(refreshEvidenceFileManager));
  }

  async function handleEvidenceFileUpload(input) {
    const host=input&&input.closest('[data-skp-evidence-files]');
    if(!host||!EVIDENCE_FILES)return;
    const status=host.querySelector('[data-skp-evidence-status]');
    const files=Array.from(input.files||[]);
    if(!files.length)return;
    input.disabled=true;
    let added=0;
    const failures=[];
    for(const file of files){
      try{
        await EVIDENCE_FILES.add(host.dataset.skpEvidenceTopic,file,allTopics().map(topic=>topic.id));
        added++;
      }catch(error){
        failures.push(file.name+': '+error.message);
      }
    }
    input.value='';
    await refreshEvidenceFileManager(host);
    input.disabled=false;
    if(status)status.textContent=(added?'已保存 '+added+' 个附件。 ':'')+(failures.length?'未保存：'+failures.join('；'):'文件仍只保存在当前设备的 IndexedDB。');
  }

  async function handleEvidenceFileAction(button) {
    const host=button&&button.closest('[data-skp-evidence-files]');
    if(!host||!EVIDENCE_FILES)return;
    const status=host.querySelector('[data-skp-evidence-status]');
    const id=button.dataset.attachmentId;
    button.disabled=true;
    try{
      if(button.dataset.skpEvidenceAction==='download'){
        const record=await EVIDENCE_FILES.get(id);
        if(!record||!record.blob)throw new Error('附件不存在或已被删除。');
        const url=URL.createObjectURL(record.blob);
        const anchor=document.createElement('a');
        anchor.href=url;
        anchor.download=record.name;
        anchor.hidden=true;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(()=>URL.revokeObjectURL(url),30000);
        if(status)status.textContent='已生成附件下载：'+record.name+'。';
        if(button.isConnected)button.disabled=false;
      }else if(button.dataset.skpEvidenceAction==='delete'){
        const removed=await EVIDENCE_FILES.remove(id,host.dataset.skpEvidenceTopic);
        if(!removed)throw new Error('附件不存在，或不属于当前学习主题。');
        await refreshEvidenceFileManager(host);
        if(status)status.textContent='附件已从当前设备删除。';
      }
    }catch(error){
      if(status)status.textContent='附件操作失败：'+error.message;
      button.disabled=false;
    }
  }

  async function evidenceFileManifest(topicIds) {
    if(!EVIDENCE_FILES)return [];
    return Promise.all(topicIds.map(async topicId=>({
      topicId,
      files:await EVIDENCE_FILES.list(topicId)
    })));
  }

  function portfolioMetrics(records) {
    const rated = records.flatMap(record => ARTIFACTS.criteria
      .map(criterion => record.selfAssessment[criterion.id])
      .filter(score => Number.isInteger(score) && score > 0));
    return {
      total:records.length,
      drafts:records.filter(record => record.status === 'draft').length,
      submitted:records.filter(record => record.status === 'submitted').length,
      ratedCriteria:rated.length,
      meanScore:rated.length ? rated.reduce((sum,score)=>sum+score,0)/rated.length : null
    };
  }

  function renderPortfolioPage() {
    const root = document.getElementById('view');
    if (!root) return;
    const loadedRecords = readLearningArtifacts();
    const portfolioLocked = stateStorageLocked;
    const records = loadedRecords.slice().sort((a,b) =>
      Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    const all = allTopics();
    const topicsById = new Map(all.map(topic => [topic.id, topic]));
    const metrics = portfolioLocked
      ? {total:'—',drafts:'—',submitted:'—',ratedCriteria:0,meanScore:null}
      : portfolioMetrics(records);
    const subjectRows = subjects.map(subject => {
      const topicIds = new Set(subject.topics.map(topic=>topic.id));
      const rows = records.filter(record=>topicIds.has(record.topicId));
      const subjectMetrics = portfolioMetrics(rows);
      return {subject,rows,metrics:subjectMetrics};
    });
    const subjectOptions = subjects.map(subject =>
      '<option value="'+escapeHtml(subject.id)+'">'+escapeHtml(subject.name)+'</option>'
    ).join('');
    const subjectSummary = subjectRows.map(row =>
      '<tr><th scope="row">'+escapeHtml(row.subject.name)+'</th>'+
      '<td>'+(portfolioLocked?'暂不可读':row.metrics.total+' / '+row.subject.topics.length)+'</td>'+
      '<td>'+(portfolioLocked?'—':row.metrics.submitted)+'</td>'+
      '<td>'+(portfolioLocked?'—':(row.metrics.meanScore===null?'未自评':row.metrics.meanScore.toFixed(2)+'/2'))+'</td></tr>'
    ).join('');
    const cards = records.map(record => {
      const topic = topicsById.get(record.topicId);
      const lesson = LESSONS && LESSONS.get(record.topicId);
      if (!topic || !lesson) return '';
      const scores = ARTIFACTS.criteria.map(item => ({
        label:item.label,
        value:record.selfAssessment[item.id]
      }));
      const rated = scores.filter(item=>item.value>0).length;
      const points = scores.reduce((sum,item)=>sum+item.value,0);
      const statusLabel = record.status === 'submitted' ? '已提交' : '草稿';
      const timestamp = new Date(record.updatedAt).toLocaleString();
      const search = [topic.subjectName,topic.name,lesson.title,record.title,record.workSummary,record.evidence,record.reflection]
        .join(' ').toLocaleLowerCase();
      return '<article class="skp-portfolio-record" data-skp-portfolio-record data-status="'+record.status+'" data-subject="'+escapeHtml(topic.subjectId)+'" data-search="'+escapeHtml(search)+'">'+
        '<header class="skp-portfolio-record-head"><div><span class="skp-portfolio-domain">'+escapeHtml(topic.subjectName)+'</span>'+
        '<h4>'+escapeHtml(lesson.title)+'</h4><small>'+escapeHtml(topic.name)+' · '+escapeHtml(record.title)+'</small></div>'+
        '<span class="skp-portfolio-status skp-portfolio-status--'+record.status+'">'+statusLabel+'</span></header>'+
        '<p class="skp-portfolio-summary">'+escapeHtml(record.workSummary || '尚未填写成果说明。')+'</p>'+
        '<div class="skp-portfolio-record-meta"><span>更新于 '+escapeHtml(timestamp)+'</span><span>学习者自评 '+rated+'/4 项 · '+points+'/8 分</span></div>'+
        '<div class="skp-portfolio-rubric">'+scores.map(item=>'<span class="skp-portfolio-rubric-item"><b>'+escapeHtml(item.label)+'</b><em>'+(item.value===0?'未评':item.value===1?'待改进':'达预期')+'</em></span>').join('')+'</div>'+
        '<details class="skp-portfolio-evidence"><summary>查看证据与反思</summary><div><b>证据与来源</b><p>'+escapeHtml(record.evidence || '尚未填写。')+'</p><b>反思与待解决问题</b><p>'+escapeHtml(record.reflection || '尚未填写。')+'</p></div></details>'+
        renderEvidenceFileManager(record.topicId)+
        '<footer class="skp-portfolio-record-actions"><button type="button" class="skp-primary" data-skp-topic="'+escapeHtml(record.topicId)+'">继续编辑课程 ↗</button>'+
        '<span>人工审核：尚未审核</span></footer></article>';
    }).filter(Boolean).join('');
    root.innerHTML = '<div class="science-knowledge-platform skp-portfolio-page">'+
      '<header class="skp-portfolio-hero"><div><span class="skp-eyebrow">PENNY SCIENCE LAB / LEARNING PORTFOLIO</span>'+
      '<h2>让学习成果<br><em>成为可检索的作品集。</em></h2>'+
      '<p>汇集八大学科的实践记录、证据、反思和学习者自评。只展示当前设备已有记录，不补造未完成的项目。</p></div>'+
      '<button type="button" class="skp-secondary" data-skp-back-portfolio>← 返回科学平台</button></header>'+
      '<section class="skp-portfolio-metrics" aria-label="作品集概览">'+
      '<article><span>已保存成果</span><strong>'+metrics.total+'</strong><small>最多每主题保留一份最新记录</small></article>'+
      '<article><span>已提交</span><strong>'+metrics.submitted+'</strong><small>学习者已执行提交动作</small></article>'+
      '<article><span>草稿</span><strong>'+metrics.drafts+'</strong><small>仍可继续完善</small></article>'+
      '<article><span>自评均值</span><strong>'+(metrics.meanScore===null?'—':metrics.meanScore.toFixed(2)+'/2')+'</strong><small>'+metrics.ratedCriteria+' 项自评 · 非客观成绩</small></article></section>'+
      '<section class="skp-portfolio-subjects"><header><div><span class="skp-eyebrow">SUBJECT OVERVIEW</span><h3>八大学科成果分布</h3></div><small>自评分数只反映学习者自我评价</small></header>'+
      '<div class="skp-portfolio-table-wrap"><table><thead><tr><th scope="col">学科</th><th scope="col">有记录主题</th><th scope="col">已提交</th><th scope="col">自评均值</th></tr></thead><tbody>'+subjectSummary+'</tbody></table></div></section>'+
      '<section class="skp-portfolio-library"><header><div><span class="skp-eyebrow">PORTFOLIO LIBRARY</span><h3>成果档案</h3><p>按关键词、学科和提交状态筛选；可回到课程继续修改。</p></div>'+
      '<div class="skp-portfolio-export-actions"><button type="button" class="skp-secondary" data-skp-export-portfolio '+(records.length&&!portfolioLocked?'':'disabled')+'>导出作品集 JSON</button><button type="button" class="skp-primary" data-skp-export-backup '+(portfolioLocked?'disabled':'')+'>完整备份 ZIP ↗</button></div></header>'+
      '<div class="skp-portfolio-filters"><label>搜索成果<input type="search" data-skp-portfolio-search maxlength="120" placeholder="课程、主题、结果、数据来源或反思"></label>'+
      '<label>学科<select data-skp-portfolio-filter="subject"><option value="">全部学科</option>'+subjectOptions+'</select></label>'+
      '<label>状态<select data-skp-portfolio-filter="status"><option value="">全部状态</option><option value="draft">草稿</option><option value="submitted">已提交</option></select></label></div>'+
      '<p class="skp-portfolio-result-count" data-skp-portfolio-result-count>显示 '+records.length+' / '+records.length+' 份成果</p>'+
      '<div class="skp-portfolio-record-list" data-skp-portfolio-record-list>'+(portfolioLocked
        ? '<div class="skp-portfolio-empty skp-portfolio-locked" role="alert"><b>学习档案已进入保护模式</b><p>检测到本机学习记录结构异常。当前不显示为空作品集，也不会覆盖原始记录。请先导出原始数据恢复文件，再检查存储内容。</p><button type="button" class="skp-primary" data-skp-export-state-recovery>导出原始学习记录 ↗</button></div>'
        : (cards||'<div class="skp-portfolio-empty"><b>作品集还没有成果记录</b><p>先进入任意一门课程，完成实践任务并保存草稿或提交成果。完成后，这里会自动汇集记录。</p><button type="button" class="skp-primary" data-skp-back-portfolio>去探索课程 ↗</button></div>'))+'</div>'+
      '<p class="skp-portfolio-disclaimer">数据范围：当前浏览器设备的 Penny Science 学习记录。不会自动同步到其他设备；自评不是导师评分、专业审查或课程认证。</p></section></div>';
    const title = document.getElementById('navTitle');
    if (title) title.textContent = '学习作品集';
    applyPortfolioFilters();
    refreshEvidenceFileManagers(root);
  }

  function applyPortfolioFilters() {
    const page = document.querySelector('.skp-portfolio-page');
    if (!page) return;
    const query = String(page.querySelector('[data-skp-portfolio-search]')?.value || '').trim().toLocaleLowerCase();
    const subject = page.querySelector('[data-skp-portfolio-filter="subject"]')?.value || '';
    const status = page.querySelector('[data-skp-portfolio-filter="status"]')?.value || '';
    const cards = Array.from(page.querySelectorAll('[data-skp-portfolio-record]'));
    let visible = 0;
    cards.forEach(card => {
      const match = (!query || (card.dataset.search || '').includes(query)) &&
        (!subject || card.dataset.subject === subject) &&
        (!status || card.dataset.status === status);
      card.hidden = !match;
      if (match) visible += 1;
    });
    const count = page.querySelector('[data-skp-portfolio-result-count]');
    if (count) count.textContent = '显示 '+visible+' / '+cards.length+' 份成果';
    const list = page.querySelector('[data-skp-portfolio-record-list]');
    if (list) {
      let empty = list.querySelector('[data-skp-portfolio-filter-empty]');
      if (!visible && cards.length) {
        if (!empty) {
          empty = document.createElement('p');
          empty.dataset.skpPortfolioFilterEmpty = 'true';
          empty.className = 'skp-portfolio-filter-empty';
          empty.textContent = '没有符合当前筛选条件的成果记录。';
          list.appendChild(empty);
        }
        empty.hidden = false;
      } else if (empty) empty.hidden = true;
    }
  }

  async function exportLearningPortfolio() {
    const records = readLearningArtifacts();
    const recallResponses = window.PennyScienceRecallPractice
      ? window.PennyScienceRecallPractice.readStrict() : [];
    const investigationRecords = window.PennyScienceInvestigationNotebook
      ? window.PennyScienceInvestigationNotebook.readStrict() : [];
    if (!records.length && !recallResponses.length && !investigationRecords.length) return false;
    const topicIndex = new Map(allTopics().map(topic=>[topic.id,topic]));
    const attachmentManifest = await evidenceFileManifest(records.map(record=>record.topicId));
    const payload = {
      format:'penny-science-learning-portfolio',
      schemaVersion:1,
      exportedAt:new Date().toISOString(),
      scope:'current-browser-device',
      recordCount:records.length,
      recallResponseCount:recallResponses.length,
      investigationRecordCount:investigationRecords.length,
      summary:portfolioMetrics(records),
      recallSummary:window.PennyScienceRecallPractice
        ? window.PennyScienceRecallPractice.summarize(recallResponses) : null,
      recallResponses,
      attachmentManifest,
      attachmentNote:'附件二进制文件保存在本机 IndexedDB；JSON 仅包含附件清单。请在作品集页面逐个下载文件进行完整备份。',
      investigationRecords,
      records:records.map(record=>({
        ...record,
        subjectName:(topicIndex.get(record.topicId)||{}).subjectName || null,
        topicName:(topicIndex.get(record.topicId)||{}).name || null
      }))
    };
    return downloadRawText('penny-science-learning-portfolio-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(payload,null,2));
  }

  function downloadBlobFile(filename,blob){
    try{
      const url=URL.createObjectURL(blob);
      const link=document.createElement('a');
      link.href=url;
      link.download=filename;
      link.hidden=true;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),30000);
      return true;
    }catch(_){return false;}
  }

  async function exportLearningBackup(){
    if(stateStorageLocked)throw new Error('学习档案处于保护模式，已停止完整备份以避免导出不一致数据。');
    if(!ZIP_ARCHIVE||!EVIDENCE_FILES)throw new Error('本机 ZIP 备份组件尚未加载。');
    const records=readLearningArtifacts();
    if(stateStorageLocked)throw new Error('学习档案校验失败，已停止备份。');
    const recallResponses=window.PennyScienceRecallPractice
      ? window.PennyScienceRecallPractice.readStrict() : [];
    const investigationRecords=window.PennyScienceInvestigationNotebook
      ? window.PennyScienceInvestigationNotebook.readStrict() : [];
    const topics=allTopics();
    const topicIndex=new Map(topics.map(topic=>[topic.id,topic]));
    const attachmentManifest=[];
    const archiveEntries=[];
    let attachmentCount=0;
    for(const topic of topics){
      const files=await EVIDENCE_FILES.list(topic.id);
      const manifestFiles=[];
      for(const metadata of files){
        const record=await EVIDENCE_FILES.get(metadata.id);
        if(!record||!record.blob)throw new Error('附件缺失或不可读取：'+metadata.name);
        const archivePath='attachments/'+topic.id+'/'+record.id+'-'+record.name;
        ZIP_ARCHIVE.safePath(archivePath);
        archiveEntries.push({
          name:archivePath,
          data:record.blob,
          lastModified:record.createdAt
        });
        manifestFiles.push({...metadata,archivePath});
        attachmentCount++;
      }
      attachmentManifest.push({topicId:topic.id,subjectName:topic.subjectName,topicName:topic.name,files:manifestFiles});
    }
    const exportedAt=new Date().toISOString();
    const payload={
      format:'penny-science-learning-backup',
      schemaVersion:1,
      exportedAt,
      scope:'current-browser-device',
      recordCount:records.length,
      recallResponseCount:recallResponses.length,
      investigationRecordCount:investigationRecords.length,
      attachmentCount,
      summary:portfolioMetrics(records),
      recallSummary:window.PennyScienceRecallPractice
        ? window.PennyScienceRecallPractice.summarize(recallResponses) : null,
      recallResponses,
      investigationRecords,
      records:records.map(record=>({
        ...record,
        subjectName:(topicIndex.get(record.topicId)||{}).subjectName||null,
        topicName:(topicIndex.get(record.topicId)||{}).name||null
      })),
      attachmentManifest,
      restorationNote:'本 ZIP 包含学习成果 JSON、主动回忆答案、模型探究参数快照与解释，以及所有列出的原始附件。附件路径位于 attachments/；导入前请核对文件清单。该文件不包含登录凭据或云端同步状态。'
    };
    archiveEntries.unshift({
      name:'backup.json',
      data:JSON.stringify(payload,null,2),
      lastModified:exportedAt
    });
    const archive=await ZIP_ARCHIVE.create(archiveEntries);
    const ok=downloadBlobFile('penny-science-learning-backup-'+exportedAt.slice(0,10)+'.zip',archive);
    if(!ok)throw new Error('浏览器未能创建 ZIP 下载文件。');
    return {recordCount:records.length,recallResponseCount:recallResponses.length,investigationRecordCount:investigationRecords.length,attachmentCount,archiveBytes:archive.size};
  }

  function renderTopicLesson(topicId) {
    const lesson = LESSONS && LESSONS.get(topicId);
    if (!lesson) {
      return '<section class="skp-full-lesson skp-full-lesson--missing" role="alert"><h4>课程内容尚未建立</h4><p>该主题当前没有结构化课程，不能用简介或完成标记代替教学内容。</p></section>';
    }
    const objectives = lesson.objectives.map((item,index) =>
      '<article class="skp-lesson-objective"><b>'+String(index+1).padStart(2,'0')+'</b><span>'+escapeHtml(item)+'</span></article>'
    ).join('');
    const knowledgeSignalsUi = Array.isArray(lesson.summary) && lesson.summary.length
      ? '<section class="skp-lesson-signals" aria-label="本课核心知识结论"><div class="skp-lesson-signals__heading"><span>KNOWLEDGE SIGNAL / '+String(Math.min(lesson.summary.length,4)).padStart(2,'0')+'</span><strong>本课核心结论</strong><small>由本课程审定中的结构化总结提炼 · '+lesson.summary.length+' 条</small></div><div class="skp-lesson-signals__grid">'+lesson.summary.slice(0,4).map((item,index)=>
        '<article class="skp-lesson-signal"><b>'+String(index+1).padStart(2,'0')+'</b><p>'+escapeHtml(item)+'</p><span class="skp-lesson-signal__trace" aria-hidden="true"></span></article>'
      ).join('')+'</div></section>' : '';
    const visualUi = VISUAL_LESSONS && typeof VISUAL_LESSONS.render === 'function'
      ? VISUAL_LESSONS.render(topicId,undefined,{interactive:true}) : '';
    const dynamicVisualUi = topicId !== 'algorithms' && window.PennyScienceDynamicVisuals && typeof window.PennyScienceDynamicVisuals.render === 'function'
      ? window.PennyScienceDynamicVisuals.render(topicId) : '';
    const courseTopic = allTopics().find(item => item.id === topicId);
    const courseSubjectName = courseTopic ? courseTopic.subjectName : '科学探索';
    const visualDeck = (visualUi || dynamicVisualUi)
      ? '<section class="skp-course-visual-deck" aria-label="课程图解与动态实验模型">' +
        '<div class="skp-course-visual-deck__heading"><div><span>VISUAL ENGINE / 01</span><strong>先看见原理，再改变参数</strong></div><span class="skp-course-visual-deck__mode">DIAGRAM + LIVE MODEL</span></div>' +
        '<div class="skp-course-visual-deck__grid">' +
        (visualUi ? '<div class="skp-course-visual-deck__diagram">' + visualUi + '</div>' : '') +
        (dynamicVisualUi ? '<div class="skp-course-visual-deck__model">' + dynamicVisualUi + '</div>' : '') +
        '</div></section>' : '';
    const inquiryUi = window.PennyScienceInquiryStudio && typeof window.PennyScienceInquiryStudio.render === 'function'
      ? window.PennyScienceInquiryStudio.render(topicId) : '';
    const investigationUi = window.PennyScienceInvestigationNotebook && typeof window.PennyScienceInvestigationNotebook.render === 'function'
      ? window.PennyScienceInvestigationNotebook.render(topicId) : '';
    const contentRevision = LESSONS && typeof LESSONS.revisionFor === 'function'
      ? LESSONS.revisionFor(lesson) : (LESSONS ? LESSONS.version : undefined);
    const progress = LESSON_PROGRESS
      ? LESSON_PROGRESS.get(topicId, lesson.sections.length, undefined, contentRevision)
      : {completedSections:[], complete:false, locked:true, revisionChanged:false, reason:'章节进度模块未加载。'};
    const completed = new Set(progress.completedSections);
    const humanAudioCourseUi = window.PennyScienceHumanAudio && typeof window.PennyScienceHumanAudio.renderCourse === 'function'
      ? window.PennyScienceHumanAudio.renderCourse(topicId, lesson.sections) : '';
    const sections = lesson.sections.map((section,index) =>
      '<section class="skp-lesson-section'+(completed.has(index)?' is-complete':'')+'" id="skp-lesson-section-'+index+'" data-skp-lesson-section="'+index+'">'+
      '<div class="skp-lesson-section-heading"><span>'+String(index+1).padStart(2,'0')+'</span><div><h5>'+escapeHtml(section.heading)+'</h5><small>第 '+(index+1)+' 节 / '+lesson.sections.length+'</small></div>'+
      '<label class="skp-lesson-section-check"><input type="checkbox" data-skp-lesson-section-toggle value="'+index+'" '+(completed.has(index)?'checked ':'')+(progress.locked?'disabled ':'')+'><span>已学完</span></label></div>'+
      '<button type="button" class="skp-human-audio-jump" data-human-audio-jump="'+index+'" aria-label="在课程语音工作区打开第 '+(index+1)+' 节">♫ 本节语音</button>'+
      '<details class="skp-lesson-reading"><summary>展开本节文字讲解 · '+section.paragraphs.length+' 段</summary><div class="skp-lesson-reading-copy">'+section.paragraphs.map(paragraph=>'<p>'+escapeHtml(paragraph)+'</p>').join('')+'</div></details></section>'
    ).join('');
    const completedCount = progress.completedSections.length;
    const progressPercent = lesson.sections.length ? Math.round(completedCount / lesson.sections.length * 100) : 0;
    const missionHeader = '<header class="skp-lesson-command">' +
      '<div class="skp-lesson-command__identity"><span class="skp-lesson-command__eyebrow">LEARNING MISSION / ' + escapeHtml(courseSubjectName.toUpperCase()) + '</span>' +
      '<h4>' + escapeHtml(lesson.title) + '</h4><p>' + escapeHtml(lesson.objectives[0] || '观察概念、操作模型并检验理解。') + '</p>' +
      '<div class="skp-lesson-command__tags"><span>' + escapeHtml(lesson.level) + '</span><span>' + escapeHtml(lesson.duration) + '</span><span>' + lesson.sections.length + ' 个学习单元</span></div></div>' +
      '<div class="skp-lesson-command__telemetry"><div class="skp-lesson-progress-ring" data-skp-lesson-progress-ring style="--skp-course-progress:' + progressPercent + '%"><strong data-skp-lesson-progress-ring-value>' + progressPercent + '%</strong><small>CHAPTERS</small></div>' +
      '<div class="skp-lesson-command__telemetry-copy"><span>章节标记进度</span><strong data-skp-lesson-progress-ring-count>' + completedCount + '<i> / ' + lesson.sections.length + '</i></strong><small>仅统计学习者标记完成的章节，不代表知识掌握或课程认证。</small></div></div></header>';
    const nextSection = progress.locked ? -1 : lesson.sections.findIndex((_,index)=>!completed.has(index));
    const nextDisabled = progress.locked || nextSection < 0;
    const nextLabel = progress.locked ? '进度不可读取' : nextSection < 0 ? '本课章节已全部标记学完' : '继续第 '+(nextSection+1)+' 节 ↘';
    const progressNote = progress.locked
      ? (progress.reason || '进度记录不可读取；原始数据未覆盖。')
      : progress.revisionChanged ? progress.reason
      : progress.complete ? '本课所有章节均已标记学完；这不代表已掌握或通过测验。'
      : '每完成一节就保存一次；下次打开本课可继续未完成章节。';
    const progressUi = '<section class="skp-lesson-progress" aria-label="本课章节进度"><div class="skp-lesson-progress-heading"><strong>章节进度</strong><span data-skp-lesson-progress-text>'+completedCount+' / '+lesson.sections.length+' 节</span></div>'+
      '<div class="skp-lesson-progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="'+lesson.sections.length+'" aria-valuenow="'+completedCount+'"><span data-skp-lesson-progress-fill style="width:'+progressPercent+'%"></span></div>'+
      '<div class="skp-lesson-progress-actions"><button type="button" class="skp-lesson-next" data-skp-lesson-next="'+(nextSection>=0?nextSection:'')+'" '+(nextDisabled?'disabled':'')+'>'+nextLabel+'</button><small data-skp-lesson-progress-note>'+escapeHtml(progressNote)+'</small></div></section>';
    const example = lesson.example;
    const activity = lesson.activity;
    const artifactUi = renderLearningArtifact(topicId, lesson);
    const projectUi = PROJECT_STUDIO && typeof PROJECT_STUDIO.renderForTopic === 'function'
      ? PROJECT_STUDIO.renderForTopic(topicId) : '';
    const motionLabUi = topicId === 'mechanics' && MOTION_LAB ? MOTION_LAB.render() : '';
    const statisticsLabUi = topicId === 'statistics' && STATISTICS_LAB ? STATISTICS_LAB.render() : '';
    const stoichLabUi = topicId === 'reactions' && STOICH_LAB ? STOICH_LAB.render() : '';
    const kineticsLabUi = topicId === 'kinetics' && KINETICS_LAB ? KINETICS_LAB.render() : '';
    const cellMembraneLabUi = topicId === 'cell' && CELL_MEMBRANE_LAB ? CELL_MEMBRANE_LAB.render() : '';
    const evolutionLabUi = topicId === 'evolution' && EVOLUTION_LAB ? EVOLUTION_LAB.render() : '';
    const pidControlLabUi = topicId === 'systems' && PID_CONTROL_LAB ? PID_CONTROL_LAB.render() : '';
    const industrialTelemetryLabUi = topicId === 'systems' && INDUSTRIAL_TELEMETRY_LAB ? INDUSTRIAL_TELEMETRY_LAB.render() : '';
    const conceptLabUi = topicId !== 'algorithms' && CONCEPT_LABS && typeof CONCEPT_LABS.render === 'function' ? CONCEPT_LABS.render(topicId) : '';
    const algorithmWorkbenchUi = topicId === 'algorithms' && ALGORITHM_WORKBENCH && typeof ALGORITHM_WORKBENCH.render === 'function' ? ALGORITHM_WORKBENCH.render() : '';
    const mlDecisionLabUi = topicId === 'ml' && ML_DECISION_LAB && typeof ML_DECISION_LAB.render === 'function' ? ML_DECISION_LAB.render() : '';
    const fuelCellDataLabUi = topicId === 'fuelcell' && window.PennyFuelCellDataLab && typeof window.PennyFuelCellDataLab.render === 'function'
      ? window.PennyFuelCellDataLab.render() : '';
    const functionLabUi = topicId === 'functions' && FUNCTION_LAB && typeof FUNCTION_LAB.render === 'function'
      ? FUNCTION_LAB.render() : '';
    const calculusLabUi = topicId === 'calculus' && CALCULUS_LAB && typeof CALCULUS_LAB.render === 'function'
      ? CALCULUS_LAB.render() : '';
    const climateCaseUi = topicId === 'climate' && CLIMATE_CASE ? CLIMATE_CASE.render() : '';
    const noaaCo2CaseUi = topicId === 'climate' && NOAA_CO2_CASE ? NOAA_CO2_CASE.render() : '';
    const lessonSequenceUi = '<section class="skp-course-sequence" aria-label="本课可视化章节路线"><div class="skp-course-sequence__heading"><div><span>LEARNING SEQUENCE / '+String(lesson.sections.length).padStart(2,'0')+' STEPS</span><strong>这门课如何逐步展开</strong><small>点击节点跳到对应章节。节点顺序来自当前课程大纲。</small></div><b data-skp-route-progress>'+progressPercent+'% COMPLETE</b></div><ol class="skp-course-sequence__track">'+
      lesson.sections.map((section,index)=>{
        const isComplete=completed.has(index);
        const isCurrent=index===nextSection;
        return '<li class="'+(isComplete?'is-complete':'')+(isCurrent?' is-current':'')+'"><button type="button" data-skp-lesson-jump="'+index+'" data-skp-route-node><span class="skp-course-sequence__index">'+String(index+1).padStart(2,'0')+'</span><strong>'+escapeHtml(section.heading)+'</strong><small data-skp-lesson-status>'+(isComplete?'已标记完成':isCurrent?'下一步学习':section.paragraphs.length+' 段知识内容')+'</small></button></li>';
      }).join('')+'</ol></section>';
    const lessonNavigation = '<nav class="skp-lesson-toc" aria-label="本课章节导航"><div class="skp-lesson-toc-heading"><span>CURRICULUM MAP / 02</span><strong>本课学习路线</strong><small>'+lesson.sections.length+' 个学习单元 · '+completedCount+' 个已标记</small></div>' +
      '<div class="skp-course-route-progress"><span>CHAPTER TRACKER</span><b data-skp-route-progress>'+progressPercent+'%</b></div><ol>' +
      lesson.sections.map((section,index)=>{
        const isComplete=completed.has(index);
        const isCurrent=index===nextSection;
        return '<li class="'+(isComplete?'is-complete':'')+(isCurrent?' is-current':'')+'"><button type="button" data-skp-lesson-jump="'+index+'" data-skp-lesson-status'+(isCurrent?' aria-current="step"':'')+'><span>'+String(index+1).padStart(2,'0')+'</span><b>'+escapeHtml(section.heading)+'</b><small>'+(isComplete?'已标记完成':isCurrent?'下一学习单元':'待学习')+'</small></button></li>';
      }).join('')+'</ol><p>章节路线连接本课实际学习单元；完成标记只记录学习进度。</p></nav>';
    return '<article class="skp-full-lesson skp-course-cockpit" data-skp-lesson="'+escapeHtml(lesson.topicId)+'" data-lesson-version="'+escapeHtml(LESSONS.version)+'">'+
      missionHeader+
      visualDeck+
      functionLabUi+
      knowledgeSignalsUi+
      investigationUi+
      calculusLabUi+
      inquiryUi+
      lessonSequenceUi+
      '<section class="skp-lesson-objectives" aria-label="本课学习目标"><div class="skp-lesson-objectives__heading"><span>MISSION OBJECTIVES / '+String(lesson.objectives.length).padStart(2,'0')+'</span><strong>学习目标</strong></div><div class="skp-lesson-objectives__grid">'+objectives+'</div>'+
      '<small>难度：'+escapeHtml(lesson.level)+' · 学习内容版本：'+escapeHtml(LESSONS.version)+' · 状态：待学科审校</small></section>'+
      progressUi+
      humanAudioCourseUi+
      evolutionLabUi+
      '<div class="skp-lesson-reading-toolbar"><div><strong>图解优先</strong><small>先观察、再操作；文字推导与实践说明按需展开</small></div><button type="button" data-skp-lesson-text-toggle>展开全部文字</button></div>'+
      '<div class="skp-lesson-layout">'+lessonNavigation+
      '<div class="skp-lesson-main"><div class="skp-lesson-body">'+sections+'</div>'+
      '<details class="skp-lesson-example skp-lesson-extra"><summary><span class="skp-eyebrow">WORKED EXAMPLE / 逐步推导</span><strong>'+escapeHtml(example.title)+'</strong><small>展开例题与推导步骤</small></summary><div class="skp-lesson-extra-content"><h5>'+escapeHtml(example.title)+'</h5><p class="skp-lesson-question">'+escapeHtml(example.question)+'</p><ol>'+example.steps.map(step=>'<li>'+escapeHtml(step)+'</li>').join('')+'</ol><p class="skp-lesson-result"><strong>结论：</strong>'+escapeHtml(example.result)+'</p></div></details>'+
      '<details class="skp-lesson-activity skp-lesson-extra"><summary><span class="skp-eyebrow">HANDS-ON / 实践任务</span><strong>'+escapeHtml(activity.title)+'</strong><small>展开操作步骤、成果与安全边界</small></summary><div class="skp-lesson-extra-content"><h5>'+escapeHtml(activity.title)+'</h5><p>'+escapeHtml(activity.purpose)+'</p><ol>'+activity.steps.map(step=>'<li>'+escapeHtml(step)+'</li>').join('')+'</ol><p><strong>应提交的学习成果：</strong>'+escapeHtml(activity.deliverable)+'</p><p class="skp-lesson-caution"><strong>实验与数据边界：</strong>'+escapeHtml(activity.caution)+'</p></div></details>'+
      statisticsLabUi+
      motionLabUi+
      kineticsLabUi+
      cellMembraneLabUi+
      stoichLabUi+
      conceptLabUi+
      algorithmWorkbenchUi+
      mlDecisionLabUi+
      pidControlLabUi+
      industrialTelemetryLabUi+
      fuelCellDataLabUi+
      climateCaseUi+
      noaaCo2CaseUi+
      projectUi+
      artifactUi+
      '<details class="skp-lesson-summary skp-lesson-extra"><summary><span class="skp-eyebrow">RECALL LOOP / 复习核对</span><strong>文字版知识回顾</strong><small>先自己复述，再展开核对关键结论</small></summary><div class="skp-lesson-extra-content"><ol class="skp-lesson-recall-list">'+lesson.summary.map((item,index)=>'<li><b>CHECK / '+String(index+1).padStart(2,'0')+'</b><p>'+escapeHtml(item)+'</p></li>').join('')+'</ol></div></details>'+
      '</div></div>'+
      '</article>';
  }

  function buildTopicLearningEvidence(topicId) {
    const topic=allTopics().find(item=>item.id===topicId);
    if(!topic)throw new Error('学习证据主题不存在。');
    const lesson=LESSONS&&LESSONS.get(topicId);
    const totalSections=lesson&&Array.isArray(lesson.sections)?lesson.sections.length:0;
    const contentRevision=lesson&&LESSONS&&typeof LESSONS.revisionFor==='function'
      ? LESSONS.revisionFor(lesson):(LESSONS?LESSONS.version:undefined);
    const sectionProgress=LESSON_PROGRESS
      ? LESSON_PROGRESS.get(topicId,totalSections,undefined,contentRevision)
      : {completedSections:[],locked:true,revisionChanged:false};
    let quizRows=[];
    let quizLocked=stateStorageLocked;
    try{
      quizRows=readTopicQuizAttempts().filter(row=>row.topicId===topicId);
      quizLocked=quizLocked||stateStorageLocked;
    }catch(_){quizLocked=true;}
    const quizBank=PRACTICE&&PRACTICE.get(topicId);
    const questions=quizBank&&Array.isArray(quizBank.questions)?quizBank.questions:[];
    const latestByQuestion=new Map();
    quizRows.forEach(row=>latestByQuestion.set(row.questionId,row));
    const latestAttempts=Array.from(latestByQuestion.values());
    let recall=null;
    let recallLocked=false;
    try{
      const rows=window.PennyScienceRecallPractice
        ? window.PennyScienceRecallPractice.readStrict() : [];
      recall=rows.find(row=>row.topicId===topicId)||null;
    }catch(_){recallLocked=true;}
    let artifact=null;
    let artifactLocked=stateStorageLocked;
    try{
      artifact=getLearningArtifact(topicId);
      artifactLocked=artifactLocked||stateStorageLocked;
    }catch(_){artifactLocked=true;}
    const experimentStore=readExperimentStore();
    const experimentCount=experimentStore.items.filter(item=>item.subjectId===topic.subjectId).length;
    const reviewRows=readTopicReviews(topicId);
    const reviewLocked=stateStorageLocked;
    const lastReview=reviewRows.length?reviewRows[reviewRows.length-1]:null;
    let investigationCount=0;
    let investigationLocked=false;
    try{
      investigationCount=window.PennyScienceInvestigationNotebook
        ? window.PennyScienceInvestigationNotebook.readTopic(topicId).length : 0;
    }catch(_){investigationLocked=true;}
    const source=EVIDENCE&&EVIDENCE.get(topicId);
    return {
      topicId:topic.id,topicName:topic.name,subjectName:topic.subjectName,
      sections:{
        completed:sectionProgress.completedSections.length,total:totalSections,
        contentRevision:sectionProgress.contentRevision||contentRevision||null,
        revisionChanged:sectionProgress.revisionChanged===true,
        locked:sectionProgress.locked===true,updatedAt:sectionProgress.updatedAt
      },
      quiz:{
        answered:latestAttempts.length,total:questions.length,
        correct:latestAttempts.filter(row=>row.correct).length,
        attempts:quizRows.length,locked:quizLocked
      },
      recall:{quality:recall?recall.quality:null,at:recall?recall.at:null,locked:recallLocked},
      artifact:{
        status:artifactLocked?'locked':artifact?(artifact.status==='submitted'?'submitted':'draft'):'missing',
        updatedAt:artifact?artifact.updatedAt:null,locked:artifactLocked
      },
      experiments:{count:experimentCount,locked:experimentStore.locked},
      investigations:{count:investigationCount,locked:investigationLocked},
      review:{count:reviewRows.length,dueAt:lastReview?lastReview.dueAt:null,locked:reviewLocked},
      source:{registered:!!source,checkedAt:source&&source.sourceCheckedAt||null,pending:true}
    };
  }

  function showTopic(id) {
    const focusReturnTarget = document.activeElement;
    // Closing a lesson must return to the same subject context. Keep the
    // detached node reference so a concurrent home-shell refresh cannot strand
    // the learner outside the subject map while the modal is open.
    const subjectContext = document.querySelector('#view .skp-subject-detail');
    const topic = allTopics().find(item => item.id === id);
    if (!topic) return;
    const subject = subjects.find(item => item.id === topic.subjectId);
    const p = progress();
    const done = p.completed.includes(id);
    document.querySelectorAll('.skp-modal-backdrop').forEach(openModal=>openModal.remove());
    const related=DOMAIN.connectionsFor(id,allTopics());
    const topicReviews=readTopicReviews(id);
    const lastReview=topicReviews.length?topicReviews[topicReviews.length-1]:null;
    const nextReviewText=lastReview
      ? '下次排期 '+new Date(lastReview.dueAt).toLocaleString()+' · 已自评 '+topicReviews.length+' 次'
      : '尚无复习记录；完成主动回忆后建立个人复习计划。';
    const lessonUi=renderTopicLesson(id);
    const quizUi=renderTopicQuiz(id);
    const learningEvidenceUi=window.PennyScienceLearningEvidence
      ? window.PennyScienceLearningEvidence.render(buildTopicLearningEvidence(id)) : '';
    const evidence = EVIDENCE && EVIDENCE.get(id);
    const evidenceUi = evidence
      ? '<aside class="skp-topic-evidence" aria-label="主题来源和审核状态"><div class="skp-topic-evidence-heading"><b>学习目标与知识来源</b><span class="skp-evidence-pending">待人工审核</span></div>'+
        '<p><strong>学习目标：</strong>'+escapeHtml(evidence.learningGoal)+'</p>'+
        '<a href="'+escapeHtml(evidence.sourceUrl)+'" target="_blank" rel="noopener noreferrer">'+escapeHtml(evidence.publisher+' · '+evidence.sourceTitle)+' ↗</a>'+
        '<small>内容版本 '+escapeHtml(evidence.contentVersion)+' · 来源链接核验 '+escapeHtml(evidence.sourceCheckedAt)+' · '+escapeHtml(evidence.sourceType)+'</small>'+
        '<small class="skp-evidence-note">'+escapeHtml(evidence.reviewNote)+'</small></aside>'
      : '<aside class="skp-topic-evidence skp-topic-evidence--missing" role="alert"><b>来源登记缺失</b><small>本主题暂未建立来源记录；请勿将其视为已审核知识。</small></aside>';
    const reviewUi='<div class="skp-review-card"><b>主动回忆自评</b><p>先合上材料，尝试复述或推导本主题，再选择真实的回忆难度。自评不是客观考试成绩。</p><div class="skp-review-buttons">'+
      '<button type="button" data-skp-review="0">忘记了</button><button type="button" data-skp-review="3">很困难</button><button type="button" data-skp-review="4">良好</button><button type="button" data-skp-review="5">轻松</button></div>'+
      '<small data-skp-review-status>'+escapeHtml(nextReviewText)+(lastReview&&Number.isSafeInteger(lastReview.fsrsShadowIntervalDays)?' · FSRS-6 影子估算 '+lastReview.fsrsShadowIntervalDays+' 天（不参与排期）':'')+'</small></div>';
    const relatedHtml=related.length?'<div class="skp-practice-prompt"><b>关联知识点</b><div class="skp-related-list">'+related.map(edge=>{
      const other=edge.from.id===id?edge.to:edge.from;
      const relation=edge.type==='prerequisite'?'先修':(edge.type==='application'?'应用':'关联');
      return '<button type="button" data-skp-topic="'+escapeHtml(other.id)+'">'+escapeHtml(other.subjectName+' · '+other.name)+'<small>'+relation+'：'+escapeHtml(edge.label)+'</small></button>';
    }).join('')+'</div></div>':'';
    const modal = document.createElement('div');
    modal.className = 'skp-modal-backdrop';
    modal.innerHTML = '<section class="skp-modal" role="dialog" aria-modal="true" aria-labelledby="skp-modal-title"><button class="skp-modal-close" type="button" data-skp-close aria-label="关闭">×</button><span class="skp-eyebrow">'+escapeHtml(subject.name)+' / '+escapeHtml(topic.level)+'</span><h3 id="skp-modal-title">'+escapeHtml(topic.name)+'</h3><p class="skp-modal-question">'+escapeHtml(topic.question)+'</p><details class="skp-topic-brief"><summary>主题背景 · 展开文字介绍</summary><div class="skp-modal-body">'+escapeHtml(topic.body)+'</div></details>'+lessonUi+quizUi+learningEvidenceUi+evidenceUi+relatedHtml+reviewUi+'<div class="skp-modal-actions"><button type="button" class="skp-secondary" data-skp-close>稍后学习</button><button type="button" class="skp-primary" data-skp-complete="'+escapeHtml(id)+'">'+(done?'取消完成标记':'标记已学完')+'</button></div><small>学习完成标记仅表示你主动记录了本主题，不代表通过考试或获得知识认证。</small></section>';
    // Keep the reaction stoichiometry workbench directly visible in its topic
    // modal. A course-layout refactor must not strand the core lab inside a
    // collapsed/hidden lesson container or silently omit it when lesson data
    // is temporarily unavailable.
    if (id === 'reactions' && window.PennyStoichiometryLab &&
        typeof window.PennyStoichiometryLab.render === 'function') {
      let stoichPanel = modal.querySelector('[data-stoich-lab]');
      if (!stoichPanel) {
        const panelHost = document.createElement('div');
        panelHost.innerHTML = window.PennyStoichiometryLab.render();
        stoichPanel = panelHost.firstElementChild;
      }
      if (stoichPanel) {
        const topicBrief = modal.querySelector('.skp-topic-brief');
        if (topicBrief && (!stoichPanel.isConnected || stoichPanel.getClientRects().length === 0)) {
          topicBrief.insertAdjacentElement('afterend', stoichPanel);
        }
      }
    }
    document.body.appendChild(modal);
    if (PROJECT_STUDIO && typeof PROJECT_STUDIO.mount === 'function') PROJECT_STUDIO.mount(modal);
    if (window.PennyScienceHumanAudio && typeof window.PennyScienceHumanAudio.mount === 'function') window.PennyScienceHumanAudio.mount(modal);
    if (VISUAL_LESSONS && typeof VISUAL_LESSONS.mount === 'function') VISUAL_LESSONS.mount(modal);
    if (window.PennyScienceDynamicVisuals && typeof window.PennyScienceDynamicVisuals.mount === 'function') {
      window.PennyScienceDynamicVisuals.mount(modal);
    }
    if (window.PennyScienceInquiryStudio && typeof window.PennyScienceInquiryStudio.mount === 'function') {
      window.PennyScienceInquiryStudio.mount(modal);
    }
    if (id === 'fuelcell' && window.PennyFuelCellDataLab && typeof window.PennyFuelCellDataLab.mount === 'function') {
      window.PennyFuelCellDataLab.mount(modal);
    }
    if (id === 'functions' && FUNCTION_LAB && typeof FUNCTION_LAB.mount === 'function') FUNCTION_LAB.mount(modal);
    if (id === 'calculus' && CALCULUS_LAB && typeof CALCULUS_LAB.mount === 'function') CALCULUS_LAB.mount(modal);
    if (id === 'ml' && ML_DECISION_LAB && typeof ML_DECISION_LAB.mount === 'function') ML_DECISION_LAB.mount(modal);
    if (window.PennyScienceInvestigationNotebook && typeof window.PennyScienceInvestigationNotebook.mount === 'function') {
      window.PennyScienceInvestigationNotebook.mount(modal);
    }
    if (window.PennyScienceRecallPractice && typeof window.PennyScienceRecallPractice.mount === 'function') {
      window.PennyScienceRecallPractice.mount(modal,{topicId:id,prompt:topic.question,reference:topic.body});
    }
    if (id === 'statistics' && STATISTICS_LAB) STATISTICS_LAB.mount(modal);
    if (id === 'mechanics' && MOTION_LAB) MOTION_LAB.mount(modal);
    if (id === 'reactions' && STOICH_LAB) STOICH_LAB.mount(modal);
    if (id === 'kinetics' && KINETICS_LAB) KINETICS_LAB.mount(modal);
    if (id === 'cell' && CELL_MEMBRANE_LAB) CELL_MEMBRANE_LAB.mount(modal);
    if (id === 'evolution' && EVOLUTION_LAB) EVOLUTION_LAB.mount(modal);
    if (id === 'systems' && PID_CONTROL_LAB) PID_CONTROL_LAB.mount(modal);
    if (id === 'systems' && INDUSTRIAL_TELEMETRY_LAB) INDUSTRIAL_TELEMETRY_LAB.mount(modal);
    if (CONCEPT_LABS) CONCEPT_LABS.mount(modal);
    if (id === 'algorithms' && ALGORITHM_WORKBENCH) ALGORITHM_WORKBENCH.mount(modal);
    if (EXPLORATION_QUESTS) EXPLORATION_QUESTS.mount(modal, id === 'algorithms' ? ALGORITHM_WORKBENCH : CONCEPT_LABS, STOICH_LAB);
    if (id === 'climate' && CLIMATE_CASE) CLIMATE_CASE.mount(modal);
    if (id === 'climate' && NOAA_CO2_CASE) NOAA_CO2_CASE.mount(modal);
    if (id === 'exoplanets' && window.PennyScienceExoplanetInvestigation) window.PennyScienceExoplanetInvestigation.mount(modal);
    refreshEvidenceFileManagers(modal);
    modal.querySelector('.skp-modal-close').focus();
    const subjectIdBeforeModal = subjectContext && subjectContext.dataset.skpSubjectId || null;
    const topicIdBeforeModal = id;
    const closeTopicModal = () => {
      if (!modal.isConnected) return;
      modal.remove();
      const currentRoot = document.getElementById('view');
      renderWrongAnswerReview(currentRoot);

      // Rebuild the subject detail from the current science route instead of
      // reattaching a possibly stale detached DOM node. This guarantees that
      // its delegated actions and close control belong to the live workspace.
      const restoreSubject = () => {
        const liveRoot = document.getElementById('view');
        const liveMap = liveRoot && liveRoot.querySelector('#skp-subjects');
        let liveDetail = liveRoot && liveRoot.querySelector('.skp-subject-detail');
        if (scienceViewActive && subjectIdBeforeModal && liveMap) {
          // Remove every stale detail surface before rebuilding, not just the
          // first match. A legacy duplicate may retain a handler bound to an
          // earlier detached node.
          liveRoot.querySelectorAll('.skp-subject-detail').forEach(detail => detail.remove());
          showSubject(subjectIdBeforeModal, { scroll:false });
          liveDetail = liveRoot.querySelector('.skp-subject-detail[data-skp-subject-id="' + subjectIdBeforeModal + '"]');
        }
        const returnTarget = liveDetail && liveDetail.querySelector('[data-skp-topic="' + topicIdBeforeModal + '"]')
          || (liveDetail && liveDetail.querySelector('[data-skp-close-subject]'))
          || (focusReturnTarget && focusReturnTarget.isConnected ? focusReturnTarget : null)
          || document.querySelector('#skp-subjects [data-skp-subject]');
        if (returnTarget && typeof returnTarget.focus === 'function') returnTarget.focus({ preventScroll:true });
        window.__pennyScienceModalReturnDebug = {
          scienceActive: scienceViewActive,
          subjectContextRestored: !!(liveDetail && liveDetail.isConnected),
          subjectId: liveDetail && liveDetail.dataset.skpSubjectId || subjectIdBeforeModal,
          mapConnected: !!(liveMap && liveMap.isConnected),
          closeControlPresent: !!(liveDetail && liveDetail.querySelector('[data-skp-close-subject]')),
          topicControlPresent: !!(liveDetail && liveDetail.querySelector('[data-skp-topic="' + topicIdBeforeModal + '"]')),
          detailCount: liveRoot ? liveRoot.querySelectorAll('.skp-subject-detail').length : 0,
          detailParentClass: liveDetail && liveDetail.parentElement && liveDetail.parentElement.className || null,
          restoreMode: 'reconstructed-from-current-route'
        };
      };
      if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(restoreSubject);
      } else {
        restoreSubject();
      }
    };
    modal.__pennyScienceCloseTopicModal = closeTopicModal;
    // Keep the current dialog's focus-return target outside the modal. Some
    // embedded lesson controls intercept synthetic clicks, so Escape closes
    // the active overlay directly rather than depending on delegated clicks.
    window.__pennyScienceModalFocusReturn = focusReturnTarget;
    if (!window.__pennyScienceEscapeCloseInstalled) {
      window.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        const stack = document.querySelectorAll('.skp-modal-backdrop');
        const activeModal = stack[stack.length - 1];
        if (!activeModal) return;
        event.preventDefault();
        event.stopPropagation();
        const closeActiveModal = activeModal.__pennyScienceCloseTopicModal;
        if (typeof closeActiveModal === 'function') {
          closeActiveModal();
        } else {
          activeModal.remove();
          renderWrongAnswerReview(document.getElementById('view'));
          const returnTarget = window.__pennyScienceModalFocusReturn;
          window.__pennyScienceModalFocusReturn = null;
          const fallbackFocus = document.querySelector('.skp-subject-detail [data-skp-topic], #skp-subjects [data-skp-subject]');
          const target = returnTarget && returnTarget.isConnected ? returnTarget : fallbackFocus;
          if (target && typeof target.focus === 'function') target.focus();
        }
      }, true);
      window.__pennyScienceEscapeCloseInstalled = true;
    }
    modal.addEventListener('click', event => {
      const textToggle = event.target.closest('[data-skp-lesson-text-toggle]');
      if (textToggle) {
        const details = Array.from(modal.querySelectorAll('.skp-topic-brief,.skp-lesson-reading,.skp-lesson-example,.skp-lesson-activity,.skp-lesson-summary'));
        const openAll = details.some(detail => !detail.open);
        details.forEach(detail => { detail.open = openAll; });
        textToggle.textContent = openAll ? '收起全部文字' : '展开全部文字';
        return;
      }
      const lessonJump = event.target.closest('[data-skp-lesson-jump]');
      if (lessonJump) {
        const targetSection = modal.querySelector('[data-skp-lesson-section="'+lessonJump.dataset.skpLessonJump+'"]');
        if (targetSection) targetSection.scrollIntoView({behavior:'smooth',block:'start'});
        return;
      }
      const nextLesson = event.target.closest('[data-skp-lesson-next]');
      if (nextLesson && !nextLesson.disabled) {
        const targetSection = modal.querySelector('[data-skp-lesson-section="'+nextLesson.dataset.skpLessonNext+'"]');
        if (targetSection) {
          targetSection.scrollIntoView({behavior:'smooth',block:'start'});
          const checkbox = targetSection.querySelector('[data-skp-lesson-section-toggle]');
          if (checkbox && !checkbox.disabled) checkbox.focus();
        }
        return;
      }
      const artifactAction=event.target.closest('[data-skp-artifact-action]');
      if(artifactAction){
        const form=artifactAction.closest('[data-skp-artifact-form]');
        const section=artifactAction.closest('[data-skp-artifact-section]');
        if(!form||!section)return;
        const topicId=form.dataset.skpArtifactTopic;
        const action=artifactAction.dataset.skpArtifactAction;
        const status=section.querySelector('[data-skp-artifact-status]');
        if(action==='export'){
          const record=getLearningArtifact(topicId);
          if(!record){if(status)status.textContent='请先保存草稿或提交学习成果，再导出档案。';return;}
          evidenceFileManifest([topicId]).then(manifest=>{
            const payload={format:'penny-science-learning-artifact',schemaVersion:1,exportedAt:new Date().toISOString(),artifact:record,attachmentManifest:manifest,attachmentNote:'附件二进制文件保存在本机 IndexedDB；请在附件清单中逐个下载备份。'};
            const ok=downloadRawText('penny-science-artifact-'+topicId+'.json',JSON.stringify(payload,null,2));
            if(status)status.textContent=ok?'JSON 学习成果与附件清单已导出；附件文件需单独下载。':'浏览器未能创建导出文件。';
          }).catch(error=>{if(status)status.textContent='导出失败：'+error.message;});
          return;
        }
        const values=Object.fromEntries(new FormData(form).entries());
        try{
          const record=saveLearningArtifact(topicId,values,action==='submit');
          const badge=section.querySelector('[data-skp-artifact-badge]');
          const meta=record.status==='submitted'
            ? '提交于 '+new Date(record.submittedAt).toLocaleString()
            : '最近保存于 '+new Date(record.updatedAt).toLocaleString();
          section.dataset.artifactStatus=record.status;
          if(badge)badge.textContent=record.status==='submitted'?'已提交':'草稿已保存';
          if(status)status.textContent=meta+' · 已写入当前设备。';
          const note=section.querySelector('[data-skp-artifact-review-note]');
          if(note)note.textContent='人工审核状态：尚未审核。提交仅表示学习者本人已提交，不代表导师评分、专家审校或课程认证。';
          const exportButton=section.querySelector('[data-skp-artifact-action="export"]');
          if(exportButton)exportButton.disabled=false;
        }catch(error){
          if(status)status.textContent='未能保存：'+error.message;
        }
        return;
      }
      const wrongFilter=event.target.closest('[data-skp-quiz-wrong-filter]');
      if(wrongFilter){
        const section=wrongFilter.closest('[data-skp-topic-quiz]');
        if(!section)return;
        const active=wrongFilter.getAttribute('aria-pressed')==='true';
        const nextActive=!active;
        const cards=Array.from(section.querySelectorAll('[data-skp-question-id]'));
        const wrongCount=cards.filter(card=>card.dataset.skpQuestionWrong==='true').length;
        cards.forEach(card=>{card.hidden=nextActive&&card.dataset.skpQuestionWrong!=='true';});
        wrongFilter.setAttribute('aria-pressed',String(nextActive));
        wrongFilter.textContent=(nextActive?'显示全部题目（':'仅看错题（')+wrongCount+'）';
        const status=section.querySelector('[data-skp-quiz-filter-status]');
        if(status)status.textContent=nextActive?'当前仅显示有过错误作答记录的题目。':'已显示全部题目；错题筛选依据本机已保存的答题记录。';
        return;
      }
      const quizSubmit=event.target.closest('[data-skp-quiz-submit]');
      if(quizSubmit){
        const section=quizSubmit.closest('[data-skp-topic-quiz]');
        const questionCard=quizSubmit.closest('[data-skp-question-id]');
        const quizTopicId=section&&section.dataset.skpTopicId;
        const questionId=questionCard&&questionCard.dataset.skpQuestionId;
        const question=quizTopicId&&questionId&&PRACTICE.getQuestion(quizTopicId,questionId);
        const selected=questionCard&&questionCard.querySelector('input:checked');
        const feedback=questionCard&&questionCard.querySelector('[data-skp-quiz-feedback]');
        if(!question||!selected){if(feedback)feedback.textContent='请先选择一个答案。';return;}
        const isCorrect=selected.value===question.answerId;
        questionCard.querySelectorAll('input[type="radio"]').forEach(input=>{input.disabled=true;});
        quizSubmit.disabled=true;
        const retry=questionCard.querySelector('[data-skp-quiz-retry]');
        if(retry)retry.hidden=false;
        let saved=true;
        let saveError='';
        try{recordTopicQuizAttempt(quizTopicId,questionId,selected.value);}catch(error){saved=false;saveError=error.message;}
        if(saved){
          const summary=section.querySelector('[data-skp-quiz-summary]');
          const filter=section.querySelector('[data-skp-quiz-wrong-filter]');
          if(!isCorrect)questionCard.dataset.skpQuestionWrong='true';
          if(summary){
            const attempts=readTopicQuizAttempts().filter(row=>row.topicId===quizTopicId);
            const completedIds=new Set(attempts.map(row=>row.questionId));
            summary.textContent=attempts.length+' 次答题 · '+attempts.filter(row=>row.correct).length+' 次答对';
            const progress=section.querySelector('.skp-quiz-progress>span');
            if(progress)progress.textContent='已完成 '+completedIds.size+' / '+(PRACTICE.get(quizTopicId).questions||[]).length+' 个不同题目';
          }
          renderWrongAnswerReview(document.getElementById('view'));
          if(filter){
            const wrongCount=section.querySelectorAll('[data-skp-question-wrong="true"]').length;
            filter.disabled=wrongCount===0;
            filter.textContent=(filter.getAttribute('aria-pressed')==='true'?'显示全部题目（':'仅看错题（')+wrongCount+'）';
            if(filter.getAttribute('aria-pressed')==='true')questionCard.hidden=false;
          }
        }
        if(feedback){
          feedback.textContent=(isCorrect?'回答正确。':'这次没有答对。')+'正确答案：'+question.options.find(option=>option.id===question.answerId).label+'。'+question.explanation+
            (saved?' 本次答题已保存到本机。':' 本次结果未保存：'+saveError);
          feedback.dataset.result=isCorrect?'correct':'incorrect';
        }
        return;
      }
      const quizRetry=event.target.closest('[data-skp-quiz-retry]');
      if(quizRetry){
        const questionCard=quizRetry.closest('[data-skp-question-id]');
        if(questionCard){
          questionCard.querySelectorAll('input[type="radio"]').forEach(input=>{input.disabled=false;input.checked=false;});
          const submit=questionCard.querySelector('[data-skp-quiz-submit]');
          if(submit)submit.disabled=false;
          const feedback=questionCard.querySelector('[data-skp-quiz-feedback]');
          if(feedback){feedback.textContent='已重置。重新选择答案后检查。';delete feedback.dataset.result;}
          quizRetry.hidden=true;
        }
        return;
      }
      if (event.target === modal || event.target.closest('[data-skp-close]')) { closeTopicModal(); return; }
      const reviewButton=event.target.closest('[data-skp-review]');
      if(reviewButton){
        const quality=Number(reviewButton.dataset.skpReview);
        const status=modal.querySelector('[data-skp-review-status]');
        modal.querySelectorAll('[data-skp-review]').forEach(button=>button.disabled=true);
        if(status)status.textContent='正在保存复习记录并计算排期…';
        recordTopicReview(id,quality).then(result=>{
          modal.remove();
          render();
          const nextStatus=document.querySelector('#skp-review-queue .skp-review-next');
          if(nextStatus)nextStatus.textContent='复习记录已保存。下次计划复习：'+new Date(result.live.dueAt).toLocaleString()+'；FSRS-6 影子估算 '+result.shadow.intervalDays+' 天（不参与排期）。';
        }).catch(error=>{
          modal.querySelectorAll('[data-skp-review]').forEach(button=>button.disabled=false);
          if(status)status.textContent='复习记录保存失败：'+error.message;
        });
        return;
      }
      const complete = event.target.closest('[data-skp-complete]');
      if (!complete) return;
      const state = readState();
      state.completed = Array.isArray(state.completed) ? state.completed : [];
      state.completed = state.completed.includes(id) ? state.completed.filter(value=>value!==id) : state.completed.concat(id);
      state.updatedAt = new Date().toISOString();
      if(!writeState(state)){
        const body=modal.querySelector('.skp-modal-body');
        if(body)body.textContent='学习记录未能保存。为避免覆盖原始记录，请检查浏览器存储后重试。';
        return;
      }
      modal.remove();
      render();
    });
    modal.addEventListener('change', event => {
      const toggle = event.target.closest('[data-skp-lesson-section-toggle]');
      if (!toggle || !LESSON_PROGRESS) return;
      const section = toggle.closest('[data-skp-lesson-section]');
      const lesson = LESSONS && LESSONS.get(id);
      if (!section || !lesson) return;
      const index = Number(toggle.value);
      try {
        const contentRevision = LESSONS && typeof LESSONS.revisionFor === 'function'
          ? LESSONS.revisionFor(lesson) : (LESSONS ? LESSONS.version : undefined);
        const result = LESSON_PROGRESS.toggle(id, index, lesson.sections.length, undefined, contentRevision);
        section.classList.toggle('is-complete', toggle.checked);
        const count = result.completedSections.length;
        const percent = Math.round(count / lesson.sections.length * 100);
        const progressText = modal.querySelector('[data-skp-lesson-progress-text]');
        const progressFill = modal.querySelector('[data-skp-lesson-progress-fill]');
        const progressBar = modal.querySelector('.skp-lesson-progress-bar[role="progressbar"]');
        const progressNote = modal.querySelector('[data-skp-lesson-progress-note]');
        const progressRing = modal.querySelector('[data-skp-lesson-progress-ring]');
        const progressRingValue = modal.querySelector('[data-skp-lesson-progress-ring-value]');
        const progressRingCount = modal.querySelector('[data-skp-lesson-progress-ring-count]');
        const routeProgress = modal.querySelector('[data-skp-route-progress]');
        if (progressRing) progressRing.style.setProperty('--skp-course-progress',percent+'%');
        if (progressRingValue) progressRingValue.textContent = percent+'%';
        if (progressRingCount) progressRingCount.innerHTML = count+'<i> / '+lesson.sections.length+'</i>';
        if (routeProgress) routeProgress.textContent = percent+'%';
        const navigationItems = Array.from(modal.querySelectorAll('[data-skp-lesson-jump="'+index+'"]'));
        navigationItems.forEach(navigationItem=>{
          const navigationStateNode=navigationItem.closest('li')||navigationItem;
          navigationStateNode.classList.toggle('is-complete',toggle.checked);
          navigationStateNode.classList.toggle('is-current',false);
          const status=navigationItem.querySelector('[data-skp-lesson-status]')||navigationItem.querySelector('small');
          if(status)status.textContent=toggle.checked?'已标记完成':'待学习';
        });
        if (progressText) progressText.textContent = count+' / '+lesson.sections.length+' 节';
        if (progressFill) progressFill.style.width = percent+'%';
        if (progressBar) progressBar.setAttribute('aria-valuenow', String(count));
        if (progressNote) progressNote.textContent = result.complete
          ? '本课所有章节均已标记学完；这不代表已掌握或通过测验。'
          : '进度已保存到当前设备；关闭后再次进入会从下一节未完成内容继续。';
        const nextIndex = lesson.sections.findIndex((_,sectionIndex)=>!result.completedSections.includes(sectionIndex));
        const nextRouteItem = nextIndex >= 0 ? modal.querySelector('[data-skp-lesson-jump="'+nextIndex+'"]') : null;
        modal.querySelectorAll('[data-skp-lesson-jump]').forEach(item => {
          item.classList.toggle('is-current', item === nextRouteItem);
          if (item === nextRouteItem) item.setAttribute('aria-current','step');
          else item.removeAttribute('aria-current');
          const itemStatus = item.querySelector('small');
          if (itemStatus && !item.classList.contains('is-complete')) itemStatus.textContent = item === nextRouteItem ? '下一学习单元' : '待学习';
        });
        const nextButton = modal.querySelector('[data-skp-lesson-next]');
        if (nextButton) {
          nextButton.disabled = nextIndex < 0;
          nextButton.dataset.skpLessonNext = nextIndex < 0 ? '' : String(nextIndex);
          nextButton.textContent = nextIndex < 0 ? '本课章节已全部标记学完' : '继续第 '+(nextIndex+1)+' 节 ↘';
        }
        const card = Array.from(document.querySelectorAll('.skp-topic-card[data-course-unit]'))
          .find(node => node.dataset.courseUnit === id);
        const cardProgress = card && card.querySelector('[data-skp-course-progress]');
        if (cardProgress) cardProgress.textContent = count+' / '+lesson.sections.length+' 节已学习';
      } catch (error) {
        toggle.checked = !toggle.checked;
        const progressNote = modal.querySelector('[data-skp-lesson-progress-note]');
        if (progressNote) progressNote.textContent = '进度未能保存：'+error.message;
      }
    });
    modal.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeTopicModal();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(modal.querySelectorAll(
        'button:not([disabled]):not([hidden]),a[href],input:not([disabled]):not([hidden]),select:not([disabled]):not([hidden]),textarea:not([disabled]):not([hidden]),[tabindex]:not([tabindex="-1"])'
      )).filter(element => !element.closest('[hidden]'));
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    });
  }
  function showSubject(id, options = {}) {
    const subject = subjects.find(item=>item.id===id);
    const root = document.getElementById('view');
    window.__pennyScienceSubjectDebug = Object.assign({}, window.__pennyScienceSubjectDebug, {
      stage: 'showSubject-enter', subjectFound: !!subject, subjectId: id,
      rootFound: !!root, rootConnected: !!(root && root.isConnected),
      scienceActive: scienceViewActive
    });
    if (!subject) throw new Error('Unknown science subject id: '+String(id));
    if (!root) throw new Error('Science view root #view is missing.');
    const section = root.querySelector('#skp-subjects');
    window.__pennyScienceSubjectDebug = Object.assign({}, window.__pennyScienceSubjectDebug, {
      stage: 'showSubject-map-checked', mapFound: !!section, rootHtmlHasMap: root.innerHTML.includes('skp-subjects')
    });
    if (!section) throw new Error('Science subject map #skp-subjects is missing from the active view.');
    const old = root.querySelector('.skp-subject-detail');
    if (old && old.dataset.skpSubjectId === id) {
      if (options.scroll !== false) old.scrollIntoView({behavior:'auto',block:'start'});
      return;
    }
    if (old) old.remove();
    const detail = document.createElement('section');
    detail.className = 'skp-subject-detail skp-domain-board';
    detail.dataset.skpSubjectId = id;
    const availableLessons = subject.topics.filter(topic=>LESSONS&&LESSONS.get(topic.id)).length;
    const subjectProgress = progress();
    const completedTopics = subject.topics.filter(topic=>subjectProgress.completed.includes(topic.id)).length;
    const spotlightTopic = subject.topics.find(topic=>VISUAL_LESSONS&&VISUAL_LESSONS.get(topic.id)) || subject.topics[0];
    const spotlightVisual = spotlightTopic && VISUAL_LESSONS && typeof VISUAL_LESSONS.render === 'function'
      ? VISUAL_LESSONS.render(spotlightTopic.id,undefined,{interactive:true}) : '';
    const spotlightLesson = spotlightTopic && LESSONS ? LESSONS.get(spotlightTopic.id) : null;
    const visualCount = subject.topics.filter(topic=>VISUAL_LESSONS&&VISUAL_LESSONS.has(topic.id)).length;
    const dynamicCount = subject.topics.filter(topic=>window.PennyScienceDynamicVisuals&&typeof window.PennyScienceDynamicVisuals.has==='function'&&window.PennyScienceDynamicVisuals.has(topic.id)).length;
    const practiceCount = subject.topics.reduce((total,topic)=>{
      const item=PRACTICE&&typeof PRACTICE.get==='function'?PRACTICE.get(topic.id):null;
      return total+(item&&Array.isArray(item.questions)?item.questions.length:0);
    },0);
    const sectionCount = subject.topics.reduce((total,topic)=>{
      const item=LESSONS&&LESSONS.get(topic.id);
      return total+(item&&Array.isArray(item.sections)?item.sections.length:0);
    },0);
    const totalPercent = subject.topics.length ? Math.round(completedTopics/subject.topics.length*100) : 0;
    detail.innerHTML = '<div class="skp-domain-overview">'+
      '<header class="skp-subject-command">'+
        '<div class="skp-subject-command__identity">'+
          '<span class="skp-subject-command__eyebrow">SCIENCE DOMAIN / '+escapeHtml(subject.group.toUpperCase())+' / '+subject.topics.length+' NODES</span>'+
          '<h3>'+subject.icon+' '+escapeHtml(subject.name)+'</h3>'+
          '<p>'+escapeHtml(subject.summary)+'</p>'+
          '<div class="skp-domain-stat-grid" aria-label="本学科真实课程内容统计">'+
            '<article><strong>'+availableLessons+'</strong><span>结构化课程</span></article>'+
            '<article><strong>'+visualCount+'</strong><span>交互图解</span></article>'+
            '<article><strong>'+dynamicCount+'</strong><span>动态模型</span></article>'+
            '<article><strong>'+practiceCount+'</strong><span>练习题</span></article>'+
          '</div>'+
          '<div class="skp-domain-progress"><div><span>本机课程标记进度</span><strong>'+completedTopics+' / '+subject.topics.length+'</strong></div>'+
            '<div class="skp-domain-progress__track" role="progressbar" aria-label="本学科课程标记进度" aria-valuemin="0" aria-valuemax="'+subject.topics.length+'" aria-valuenow="'+completedTopics+'"><span style="width:'+totalPercent+'%"></span></div></div>'+
          '<div class="skp-subject-command__actions"><button type="button" data-skp-topic="'+escapeHtml(spotlightTopic?spotlightTopic.id:'')+'">开始精选课程 ↗</button><button type="button" class="skp-subject-command__close" data-skp-close-subject>返回学科地图</button></div>'+
        '</div>'+
        '<div class="skp-subject-command__visual"><div class="skp-subject-command__visual-top"><span>DOMAIN SPOTLIGHT / 01</span><strong>'+escapeHtml(spotlightTopic?spotlightTopic.name:subject.name)+'</strong></div>'+
          (spotlightVisual || '<div class="skp-subject-command__fallback">'+escapeHtml(subject.name)+'</div>')+
          '<div class="skp-subject-command__visual-foot"><span>'+(spotlightLesson?escapeHtml(spotlightLesson.duration):'探索课程')+'</span><span>'+(spotlightLesson?escapeHtml(spotlightLesson.level):'学科主题')+'</span></div></div>'+
      '</header></div>'+
      '<section class="skp-domain-route" aria-label="学科课程探索路线">'+
        '<div class="skp-domain-route__heading"><div><span>LEARNING ROUTE / '+subject.topics.length+' COURSE NODES</span><h4>沿课程节点展开学习</h4><p>每个节点都有实际课程、图解、练习和本机章节进度。这里的排列仅用于浏览，不替代知识网络中的先修关系。</p></div>'+
          '<div class="skp-domain-route__legend"><span><i class="is-visual"></i>图解课程</span><span><i class="is-model"></i>动态模型</span><span><i class="is-progress"></i>章节进度</span></div></div>'+
        '<div class="skp-subject-course-deck__heading"><div><span>COURSE CONSTELLATION / 02</span><strong>'+availableLessons+' / '+subject.topics.length+' 门课程已建立</strong></div><span>'+sectionCount+' 个学习单元 · '+practiceCount+' 道练习题</span></div>'+
        '<div class="skp-topic-grid skp-topic-grid--mission">'+subject.topics.map((topic,index)=>topicCard(subject,topic,index)).join('')+'</div>'+
      '</section>';
    section.after(detail);
    if (VISUAL_LESSONS && typeof VISUAL_LESSONS.mount === 'function') {
      detail.querySelectorAll('.skp-subject-command__visual .skp-visual-lesson, .studio-topic-visual .skp-visual-lesson').forEach(figure => VISUAL_LESSONS.mount(figure));
    }
    window.__pennyScienceSubjectDebug = Object.assign({}, window.__pennyScienceSubjectDebug, {
      stage: 'showSubject-detail-inserted', detailConnected: detail.isConnected,
      rootSame: document.getElementById('view') === root,
      detailParentClass: detail.parentElement?.className || null,
      detailSubject: detail.dataset.skpSubjectId
    });
    detail.querySelectorAll('[data-skp-topic]').forEach(button => {
      button.onclick = event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        const topicId = button.dataset.skpTopic;
        window.setTimeout(() => {
          if (button.isConnected) showTopic(topicId);
        }, 200);
      };
    });
    const closeSubject = detail.querySelector('[data-skp-close-subject]');
    if (closeSubject) closeSubject.onclick = event => {
      event.preventDefault();
      event.stopPropagation();
      const activeDetail = event.currentTarget.closest('.skp-subject-detail');
      const rootView = document.getElementById('view');
      const countBefore = rootView ? rootView.querySelectorAll('.skp-subject-detail').length : 0;
      window.__pennyScienceSubjectCloseDebug = {
        stage:'handler-enter',
        targetConnected:!!(event.currentTarget && event.currentTarget.isConnected),
        detailConnected:!!(activeDetail && activeDetail.isConnected),
        subjectId:activeDetail && activeDetail.dataset.skpSubjectId || null,
        countBefore
      };
      if (activeDetail) activeDetail.remove();
      window.__pennyScienceSubjectCloseDebug = Object.assign({}, window.__pennyScienceSubjectCloseDebug, {
        stage:'handler-removed',
        detailConnectedAfter:!!(activeDetail && activeDetail.isConnected),
        countAfter:rootView ? rootView.querySelectorAll('.skp-subject-detail').length : 0
      });
    };
    const renderedCourseCount = detail.querySelectorAll('.skp-topic-grid [data-skp-topic]').length;
    if (renderedCourseCount !== subject.topics.length) {
      throw new Error('Subject course-card rendering mismatch: '+renderedCourseCount+' / '+subject.topics.length);
    }
    window.__pennyScienceSubjectDebug = Object.assign({}, window.__pennyScienceSubjectDebug, {
      stage: 'showSubject-complete',
      detailConnected: detail.isConnected,
      detailPresentInCurrentRoot: !!document.querySelector('#view .skp-subject-detail[data-skp-subject-id="'+id+'"]'),
      rootSame: document.getElementById('view') === root
    });
    if (options.scroll !== false) detail.scrollIntoView({behavior:'auto',block:'start'});
  }
let researchRequestId = 0;
  async function searchResearch(query, selectedProviders) {
    const target=document.getElementById('skp-research-results');
    if(!target)return;
    const cleanQuery=String(query||'').trim().slice(0,160);
    if(!cleanQuery)return;
    const providerIds=Array.isArray(selectedProviders)&&selectedProviders.length
      ? [...new Set(selectedProviders)].sort()
      : ['openalex','crossref','europepmc'];
    const requestId=++researchRequestId;
    const cacheKey=providerIds.join(',')+'|'+cleanQuery.toLowerCase();
    const maxAgeMs=6*60*60*1000;
    const now=Date.now();
    let cached=null;
    try{
      const cache=JSON.parse(localStorage.getItem(SEARCH_CACHE_KEY)||'{}');
      const entry=cache&&cache[cacheKey];
      if(entry&&entry.payload&&Array.isArray(entry.payload.results)&&now-entry.fetchedAt<maxAgeMs)cached=entry;
    }catch(_){}
    target.replaceChildren();
    const status=document.createElement('div');
    status.className='skp-research-status';
    status.setAttribute('role','status');
    status.setAttribute('aria-live','polite');
    status.textContent=cached?'正在读取本机科研文献缓存…':'正在并行连接已选科研数据库…';
    target.appendChild(status);
    let payload;
    let fetchedAt=now;
    let usedCache=false;
    if(cached){
      payload=cached.payload;
      fetchedAt=cached.fetchedAt;
      usedCache=true;
    }else{
      const federation=window.PennyScienceResearchFederation;
      if(!federation||typeof federation.search!=='function'){
        status.textContent='科研联合检索模块未能加载，请刷新页面后重试。';
        return;
      }
      try{
        payload=await federation.search(cleanQuery,providerIds);
        fetchedAt=Date.now();
        try{
          const cache=JSON.parse(localStorage.getItem(SEARCH_CACHE_KEY)||'{}');
          cache[cacheKey]={fetchedAt,payload};
          const entries=Object.entries(cache).sort((a,b)=>b[1].fetchedAt-a[1].fetchedAt).slice(0,12);
          localStorage.setItem(SEARCH_CACHE_KEY,JSON.stringify(Object.fromEntries(entries)));
        }catch(_){}
      }catch(error){
        if(requestId!==researchRequestId)return;
        status.textContent='科研文献检索失败：'+String(error&&error.message||error)+'。请检查网络后重试。';
        return;
      }
    }
    if(requestId!==researchRequestId||!target.isConnected)return;
    target.replaceChildren();
    const providerBar=document.createElement('div');
    providerBar.className='skp-provider-status';
    (payload.providers||[]).forEach(provider=>{
      const chip=document.createElement('span');
      chip.className='skp-provider-chip '+(provider.ok?'is-ready':'is-error');
      chip.textContent=provider.name+' · '+(provider.ok?provider.count+' 条':'暂不可用');
      if(!provider.ok)chip.title=provider.error||'来源暂不可用';
      providerBar.appendChild(chip);
    });
    target.appendChild(providerBar);
    const results=Array.isArray(payload.results)?payload.results:[];
    if(!results.length){
      const empty=document.createElement('div');
      empty.className='skp-empty';
      empty.textContent=(payload.failed===providerIds.length)
        ?'所有已选来源暂时无法访问。可稍后重试，或打开各数据库官方页面。'
        :'没有找到匹配的文献元数据。试试更精确的关键词、英文术语或学科同义词。';
      target.appendChild(empty);
    }
    results.forEach(item=>{
      const card=document.createElement('article');
      card.className='skp-paper';
      const sourceLine=document.createElement('div');
      sourceLine.className='skp-paper-sources';
      (item.sources||[item.sourceName||item.source]).forEach(name=>{
        const badge=document.createElement('span');
        badge.textContent=name;
        sourceLine.appendChild(badge);
      });
      const title=document.createElement('h4');
      title.textContent=item.title||'未提供标题';
      const meta=document.createElement('p');
      meta.textContent=[
        item.year||'年份未知',
        item.type||'类型未知',
        item.journal||'未提供期刊',
        (item.authors||[]).slice(0,3).join(', '),
        Number(item.citedBy)>0?'被引 '+item.citedBy+' 次':'',
        item.accessLabel||'开放获取状态未知'
      ].filter(Boolean).join(' · ');
      const link=document.createElement('a');
      link.href=item.url;
      link.target='_blank';
      link.rel='noopener noreferrer';
      link.textContent=item.doi?'打开 DOI / 出版记录 ↗':'打开来源记录 ↗';
      card.append(sourceLine,title,meta,link);
      target.appendChild(card);
    });
    const note=document.createElement('small');
    note.className='skp-result-note';
    const ageMinutes=Math.max(0,Math.round((Date.now()-fetchedAt)/60000));
    note.textContent='共收到 '+(payload.total||0)+' 条来源记录，合并为 '+results.length+' 条去重结果。'+
      (payload.failed?' 有 '+payload.failed+' 个来源未能响应。':'')+
      (usedCache?' 使用本机缓存，约 '+ageMinutes+' 分钟前更新。':' 刚刚查询。')+
      ' 仅展示书目元数据；开放获取标记不代表允许自由转载或再分发全文。';
    target.appendChild(note);
    lastResearchResult={
      source:'federated-research',
      sourceName:'OpenAlex + Crossref + Europe PMC',
      query:cleanQuery,
      endpoint:(payload.providers||[]).map(p=>p.endpoint).join(' | '),
      docs:(payload.providers||[]).map(p=>p.docs).join(' | '),
      fetchedAt:new Date(fetchedAt).toISOString(),
      cached:usedCache,
      recordCount:results.length,
      rows:results.map(item=>({
        'Sources':(item.sources||[item.sourceName||item.source]).join('; '),
        'Title':item.title||'',
        'Publication year':item.year||'',
        'Work type':item.type||'',
        'Journal':item.journal||'',
        'Authors':(item.authors||[]).join('; '),
        'DOI':item.doi||'',
        'Cited by (maximum reported)':item.citedBy||0,
        'Access signal':item.accessLabel||'Unknown',
        'Record URL':item.url||''
      }))
    };
    if(results.length){
      const importButton=document.createElement('button');
      importButton.type='button';
      importButton.className='skp-secondary';
      importButton.dataset.skpImportResearch='true';
      importButton.textContent='导入 '+results.length+' 条去重文献元数据到数据工作台 ↗';
      target.appendChild(importButton);
    }
  }
  function updateActiveTab(activeButton) {
    document.querySelectorAll('#tabbar button[data-tab]').forEach(button => {
      const active = button === activeButton;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  }
  function isChildMode() { return !!(window.state && window.state.childMode); }
  function activate() {
    // 严格孩子模式（2026-12-21 Dai 裁决）：科学工作区孩子模式不可达。
    if (isChildMode()) return false;
    scienceViewActive = true;
    // The science workspace owns #view, but it still needs the shared cabin
    // navigation. A previous legacy detail route may have left .hidden on it
    // before the science workspace took ownership of rendering.
    const sharedNavigation = document.getElementById('tabbar');
    if (sharedNavigation) sharedNavigation.classList.remove('hidden');
    const scienceButton = document.querySelector('#tabbar button[data-tab="science"]');
    if (scienceButton) updateActiveTab(scienceButton);
    const title = document.getElementById('navTitle');
    if (title) title.textContent = 'Penny Science Lab';
    render();
  }
  function restoreTab(page, button, originalGo, routeContext, options = []) {
    scienceViewActive = false;
    const workspace = window.PennyScienceHub;
    const activeBeforeDeactivate = !!(workspace && typeof workspace.isActive === 'function' && workspace.isActive());
    if (workspace && typeof workspace.deactivate === 'function') workspace.deactivate();
    const router = typeof originalGo === 'function' ? originalGo : window.go;
    if (typeof router === 'function') {
      const navigationResult = router.apply(routeContext || window, [page, ...options]);
      window.__pennyNavigationHandoffDebug = {
        page,
        navigationResult,
        activeBeforeDeactivate,
        activeAfterRender: !!(workspace && typeof workspace.isActive === 'function' && workspace.isActive()),
        statePage: window.state && window.state.page || null,
        astronomyClassroomMounted: !!document.querySelector('#view .astronomy-classroom'),
        scienceRootMounted: !!document.querySelector('#view .science-knowledge-platform')
      };
      return;
    }
    if (button) updateActiveTab(button);
    const title = document.getElementById('navTitle');
    if (title) title.textContent = button ? button.textContent.trim() : String(page);
  }
  let navigationInitialized = false;
  function init() {
    const nav = document.getElementById('tabbar');
    if (!nav || navigationInitialized) return;
    navigationInitialized = true;
    let button = nav.querySelector('[data-tab="science"]');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button'; button.dataset.tab = 'science';
      button.innerHTML = '<span class="ico">🧪</span>科学平台';
      nav.prepend(button);
    }
    const oldHome=nav.querySelector('button[data-tab="home"]');
    if(oldHome)oldHome.innerHTML='<span class="ico">🪐</span>天文';
    // Route ownership belongs at the router boundary, not in pointer handlers.
    // Native button clicks finish normally; view changes run after the click action.
    const originalGo = window.go;
    if (typeof originalGo === 'function' && !originalGo.__pennyScienceWorkspaceHandoff) {
      let pendingScienceActivation = null;
      let pendingLegacyNavigation = null;
      const wrappedGo = function (page, ...options) {
        if (page === 'science') {
          if (pendingLegacyNavigation !== null) {
            window.clearTimeout(pendingLegacyNavigation);
            pendingLegacyNavigation = null;
          }
          if (!scienceViewActive) {
            if (pendingScienceActivation !== null) window.clearTimeout(pendingScienceActivation);
            pendingScienceActivation = window.setTimeout(() => {
              pendingScienceActivation = null;
              if (!scienceViewActive) activate();
            }, 600);
          }
          return true;
        }
        if (pendingScienceActivation !== null) {
          window.clearTimeout(pendingScienceActivation);
          pendingScienceActivation = null;
        }
        if (pendingLegacyNavigation !== null) {
          window.clearTimeout(pendingLegacyNavigation);
          pendingLegacyNavigation = null;
        }
        if (scienceViewActive) {
          const routeContext = this;
          pendingLegacyNavigation = window.setTimeout(() => {
            pendingLegacyNavigation = null;
            restoreTab(page, null, originalGo, routeContext, options);
          }, 600);
          return true;
        }
        return originalGo.apply(this, [page, ...options]);
      };
      Object.defineProperty(wrappedGo, '__pennyScienceWorkspaceHandoff', { value: true });
      window.go = wrappedGo;
    }
    document.addEventListener('click', event => {
      const evidenceAction=event.target.closest('[data-skp-evidence-action]');
      if(evidenceAction){event.preventDefault();handleEvidenceFileAction(evidenceAction);return;}
      const portfolioOpen = event.target.closest('[data-skp-open-portfolio]');
      if (portfolioOpen) {
        event.preventDefault();
        event.stopPropagation();
        window.setTimeout(() => {
          if (portfolioOpen.isConnected) renderPortfolioPage();
        }, 200);
        return;
      }
      const portfolioBack = event.target.closest('[data-skp-back-portfolio]');
      if (portfolioBack) {
        event.preventDefault();
        event.stopPropagation();
        window.setTimeout(() => {
          if (portfolioBack.isConnected) activate();
        }, 200);
        return;
      }
      const backupExport=event.target.closest('[data-skp-export-backup]');
      if(backupExport){
        const status=document.querySelector('.skp-portfolio-disclaimer');
        backupExport.disabled=true;
        if(status)status.textContent='正在读取 24 个主题的本机附件、生成清单并构建 ZIP…';
        exportLearningBackup().then(result=>{
          if(status)status.textContent='完整备份已生成：'+result.recordCount+' 份学习成果、'+result.recallResponseCount+' 条主动回忆答案、'+result.attachmentCount+' 个原始附件，ZIP '+formatEvidenceFileSize(result.archiveBytes)+'。文件仅下载到本机，不会上传。';
        }).catch(error=>{
          if(status)status.textContent='完整备份失败：'+error.message;
        }).finally(()=>{if(backupExport.isConnected)backupExport.disabled=false;});
        return;
      }
      const portfolioExport = event.target.closest('[data-skp-export-portfolio]');
      if (portfolioExport) {
        const status = document.querySelector('.skp-portfolio-disclaimer');
        if (status) status.textContent = '正在整理作品集与附件清单…';
        exportLearningPortfolio().then(ok=>{
          if(status)status.textContent=ok?'作品集 JSON（含主动回忆答案）与附件清单已生成；附件文件需单独下载。':'当前没有可导出的学习成果或主动回忆答案，或浏览器无法创建下载文件。';
        }).catch(error=>{if(status)status.textContent='作品集导出失败：'+error.message;});
        return;
      }
      const wrongReviewToggle=event.target.closest('[data-skp-wrong-review-toggle]');
      if(wrongReviewToggle){
        const section=wrongReviewToggle.closest('#skp-wrong-answer-review');
        if(section){
          const showCorrected=wrongReviewToggle.getAttribute('aria-expanded')!=='true';
          section.querySelectorAll('[data-skp-wrong-state="corrected"]').forEach(card=>{card.hidden=!showCorrected;});
          wrongReviewToggle.setAttribute('aria-expanded',String(showCorrected));
          wrongReviewToggle.textContent=(showCorrected?'隐藏':'显示')+'最近一次已答对的题目（'+section.querySelectorAll('[data-skp-wrong-state="corrected"]').length+'）';
          const status=section.querySelector('[data-skp-wrong-review-status]');
          if(status)status.textContent=showCorrected?'已显示全部历史错题；仍需复习的题目保持优先状态。':'当前仅显示最近一次仍答错的题目。';
        }
        return;
      }
      const wrongReviewOpen=event.target.closest('[data-skp-wrong-review-topic]');
      if(wrongReviewOpen){
        const topicId=wrongReviewOpen.dataset.skpWrongReviewTopic;
        const questionId=wrongReviewOpen.dataset.skpWrongReviewQuestion;
        showTopic(topicId);
        const modal=document.querySelector('.skp-modal-backdrop');
        const wrongFilter=modal&&modal.querySelector('[data-skp-quiz-wrong-filter]');
        if(wrongFilter&&wrongFilter.disabled===false&&wrongFilter.getAttribute('aria-pressed')!=='true')wrongFilter.click();
        const questionCard=modal&&Array.from(modal.querySelectorAll('[data-skp-question-id]')).find(card=>card.dataset.skpQuestionId===questionId);
        if(questionCard){
          questionCard.scrollIntoView({behavior:'smooth',block:'center'});
          const answerInput=questionCard.querySelector('input[type="radio"]:not(:disabled)');
          if(answerInput)answerInput.focus({preventScroll:true});
        }
        return;
      }
      const cardModelToggle=event.target.closest('[data-skp-card-model]');
      if(cardModelToggle){
        event.preventDefault();
        event.stopPropagation();
        const topicId=cardModelToggle.dataset.skpCardModel;
        const card=cardModelToggle.closest('[data-course-unit]');
        const host=card&&card.querySelector('[data-skp-card-model-host]');
        const models=window.PennyScienceDynamicVisuals;
        if(!host||!models||typeof models.render!=='function'||typeof models.mount!=='function'){
          cardModelToggle.textContent='动态模型暂不可用';
          cardModelToggle.setAttribute('aria-expanded','false');
          return;
        }
        const expanded=cardModelToggle.getAttribute('aria-expanded')==='true';
        if(expanded){
          host.hidden=true;
          cardModelToggle.setAttribute('aria-expanded','false');
          cardModelToggle.textContent='展开动态模型 ↘';
          return;
        }
        host.hidden=false;
        if(host.dataset.rendered!=='true'){
          try{
            const preview=models.render(topicId,{compact:true});
            if(!preview)throw new Error('当前主题尚无可用动态模型。');
            host.innerHTML=preview;
            models.mount(host);
            host.dataset.rendered='true';
          }catch(error){
            host.replaceChildren();
            const message=document.createElement('p');
            message.className='skp-empty';
            message.setAttribute('role','status');
            message.textContent=error instanceof Error?error.message:'动态模型加载失败。';
            host.appendChild(message);
          }
        }
        cardModelToggle.setAttribute('aria-expanded','true');
        cardModelToggle.textContent='收起动态模型 ↑';
        return;
      }
      const topic = event.target.closest('[data-skp-topic]');
      if (topic) {
        const topicId = topic.dataset.skpTopic;
        event.preventDefault();
        event.stopPropagation();
        window.setTimeout(() => {
          if (topic.isConnected) showTopic(topicId);
        }, 200);
        return;
      }
      const subject = event.target.closest('[data-skp-subject]');
      if (subject) {
        const subjectId = subject.dataset.skpSubject;
        event.preventDefault();
        event.stopPropagation();
        window.setTimeout(() => {
          if (subject.isConnected) showSubject(subjectId);
        }, 200);
        return;
      }
      const close = event.target.closest('[data-skp-close-subject]');
      if (close) {
        event.preventDefault();
        event.stopPropagation();
        window.setTimeout(() => {
          const detail = close.closest('.skp-subject-detail');
          if (detail) detail.remove();
        }, 200);
        return;
      }
      const pathButton=event.target.closest('[data-skp-build-path]');
      if(pathButton){
        const select=document.getElementById('skp-path-target');
        const output=document.getElementById('skp-path-output');
        const path=select&&output?DOMAIN.buildPath(select.value,allTopics()):{valid:false,error:'target-not-found',steps:[]};
        if(output){
          output.innerHTML=path.valid
            ? '<div class="skn-path-chips">'+path.steps.map(step=>'<li class="'+(step.target?'is-target':'')+'"><span>'+String(step.order).padStart(2,'0')+'</span><button type="button" data-skn-select="'+escapeHtml(step.id)+'">'+escapeHtml(step.node.name)+'</button></li>').join('')+'</div><p class="skp-path-note">共 '+path.steps.length+' 个节点；先修知识在前，目标知识点在最后。路径已在网络图中高亮。</p>'
            : '<div class="skp-empty">知识图谱目前无法生成该路径：'+escapeHtml(path.error||'数据校验失败')+'</div>';
        }
        const graphSection=document.getElementById('skp-knowledge-graph');
        if(graphSection)graphSection.dispatchEvent(new CustomEvent('skn-path-ready',{detail:path}));
        return;
      }
      const exportOpenData=event.target.closest('[data-skp-export-open-data]');
      if(exportOpenData){
        if(!exportOpenDataCsv())alert('当前没有可导出的数据记录。');
        return;
      }
      const gbifNext=event.target.closest('[data-skp-gbif-next]');
      if(gbifNext){loadMoreGbifResults(false);return;}
      const gbifBatch=event.target.closest('[data-skp-gbif-batch]');
      if(gbifBatch){loadMoreGbifResults(true);return;}
      const importOpenData=event.target.closest('[data-skp-import-open-data]');
      if(importOpenData){
        if(lastOpenDataResult && !lastOpenDataResult.externalOnly){
          const imported=emitWorkbenchImport({
            source:lastOpenDataResult.source,
            sourceName:lastOpenDataResult.sourceName,
            query:lastOpenDataResult.term,
            endpoint:lastOpenDataResult.endpoint,
            docs:lastOpenDataResult.docs,
            fetchedAt:new Date(lastOpenDataResult.fetchedAt).toISOString(),
            cached:lastOpenDataResult.cached,
            recordCount:lastOpenDataResult.recordCount,
            rows:lastOpenDataResult.rows
          });
          if(!imported)alert('当前查询没有可导入记录。');
        }
        return;
      }
      const importResearch=event.target.closest('[data-skp-import-research]');
      if(importResearch){
        if(lastResearchResult && !emitWorkbenchImport(lastResearchResult)){
          alert('当前 OpenAlex 查询没有可导入的文献元数据。');
        }
        return;
      }
      const deleteExperiment=event.target.closest('[data-skp-delete-experiment]');
      if(deleteExperiment){
        const store=readExperimentStore();
        if(store.locked)return;
        const nextRecords=store.items.filter(item=>item.id!==deleteExperiment.dataset.skpDeleteExperiment);
        if(writeExperiments(nextRecords))render();
        return;
      }
      const exportStateRecovery=event.target.closest('[data-skp-export-state-recovery]');
      if(exportStateRecovery){
        if(stateRecoveryRaw===null){alert('浏览器未能读取原始记录，不能生成空白恢复文件。');return;}
        const ok=downloadRawText('penny-science-original-state-'+new Date().toISOString().slice(0,10)+'.json',stateRecoveryRaw);
        if(!ok)alert('原始记录导出失败，请检查浏览器下载权限。');
        return;
      }
      const exportExperiments=event.target.closest('[data-skp-export-experiments]');
      if(exportExperiments){
        const store=readExperimentStore();
        const payload=store.locked
          ? {schemaVersion:1,exportedAt:new Date().toISOString(),recoveryRequired:true,raw:store.raw}
          : {schemaVersion:1,exportedAt:new Date().toISOString(),source:'penny-science-local-experiment-notebook',recordCount:store.items.length,records:store.items};
        const status=document.getElementById('skp-experiment-status');
        if(status)status.textContent=downloadJson('penny-science-experiments-'+new Date().toISOString().slice(0,10)+'.json',payload)?'已生成 JSON 导出文件。':'浏览器未能创建导出文件。';
        return;
      }
      const scroll = event.target.closest('[data-skp-scroll]');
      if (scroll) { const targets={subjects:'skp-subjects','visual-atlas':'skp-visual-atlas',research:'skp-research'}; const id=targets[scroll.dataset.skpScroll]; const node=id&&document.getElementById(id); if(node)node.scrollIntoView({behavior:'smooth',block:'start'}); }
    });
    document.addEventListener('input', event => {
      if (event.target.matches('[data-skp-portfolio-search]')) applyPortfolioFilters();
    });
    document.addEventListener('change', event => {
      if(event.target.matches('[data-skp-evidence-upload]')){handleEvidenceFileUpload(event.target);return;}
      if(event.target.id==='skp-data-source'||event.target.id==='skp-usgs-collection'){syncUsgsControls();return;}
      if (event.target.matches('[data-skp-portfolio-filter]')) { applyPortfolioFilters(); return; }
      if (event.target.id !== 'skp-plan-minutes') return;
      const minutes = Number(event.target.value);
      if (![15,30,45,60].includes(minutes)) return;
      if (stateStorageLocked) {
        const status = document.getElementById('skp-daily-plan-status');
        if (status) status.textContent = '本机学习记录处于保护锁定状态，未修改今日时间预算。';
        return;
      }
      const state = readState();
      state.dailyPlanMinutes = minutes;
      state.updatedAt = new Date().toISOString();
      if (!writeState(state)) {
        const status = document.getElementById('skp-daily-plan-status');
        if (status) status.textContent = '今日时间预算未能保存，请检查浏览器本地存储。';
        return;
      }
      render();
    });
    document.addEventListener('submit', event => {
      if(event.target.id==='skp-research-form'){
        event.preventDefault();
        const input=document.getElementById('skp-research-query');
        const providers=[...document.querySelectorAll('[data-skp-research-provider]:checked')].map(node=>node.dataset.skpResearchProvider);
        if(!providers.length){const target=document.getElementById('skp-research-results');if(target)target.textContent='请至少选择一个科研文献数据库。';return;}
        if(input&&input.value.trim())searchResearch(input.value.trim(),providers);
        return;
      }
      if(event.target.id==='skp-data-query-form'){
        event.preventDefault();
        const source=document.getElementById('skp-data-source');
        const input=document.getElementById('skp-data-term');
        const target=document.getElementById('skp-data-results');
        if(!source||!input||!target)return;
        const requestId=++openDataRequestId;
        target.textContent='正在连接公共科学数据库…';
        const sourceOptions=source.value==='usgs'?{
          collection:document.getElementById('skp-usgs-collection')?.value||'daily',
          parameterCode:document.getElementById('skp-usgs-parameter')?.value||'00060',
          period:document.getElementById('skp-usgs-period')?.value||'P90D'
        }:null;
        fetchOpenData(source.value,input.value,null,sourceOptions).then(result=>{
          if(requestId===openDataRequestId)renderOpenDataResult(result);
        }).catch(error=>{
          if(requestId!==openDataRequestId)return;
          target.replaceChildren();
          const message=document.createElement('p');
          message.className='skp-empty';
          message.textContent='数据查询失败：'+error.message+'。可能原因包括网络中断、浏览器跨源限制或数据源限流。';
          const docsBySource={
            pubchem:'https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest',
            gbif:'https://techdocs.gbif.org/en/openapi/v1/occurrence',
            exoplanet:'https://exoplanetarchive.ipac.caltech.edu/docs/TAP/usingTAP.html',
            usgs:'https://api.waterdata.usgs.gov/docs/ogcapi/'
          };
          const help=document.createElement('a');
          help.href=docsBySource[source.value]||'https://openalex.org/';
          help.target='_blank';help.rel='noopener noreferrer';
          help.textContent='打开该数据源的官方 API 文档 ↗';
          target.append(message,help);
        });
        return;
      }
      if(event.target.id==='skp-experiment-form'){
        event.preventDefault();
        const status=document.getElementById('skp-experiment-status');
        const store=readExperimentStore();
        if(store.locked){if(status)status.textContent='实验记录处于保护锁定状态，拒绝覆盖原始数据。';return;}
        const form=event.target;
        const formData=Object.fromEntries(new FormData(form).entries());
        const normalized=DOMAIN.normalizeExperiment(formData,subjects.map(subject=>subject.id),new Date().toISOString());
        if(!normalized.valid){
          if(status)status.textContent=normalized.fields?'请补全必填字段：'+normalized.fields.join('、'):'记录校验失败：'+normalized.error;
          return;
        }
        if(store.items.length>=DOMAIN.MAX_EXPERIMENTS){
          if(status)status.textContent='实验档案已达到 '+DOMAIN.MAX_EXPERIMENTS+' 条上限。请先导出备份，再删除不需要的记录。';
          return;
        }
        const updated=store.items.concat(normalized.record);
        if(!writeExperiments(updated)){
          if(status)status.textContent='保存失败：浏览器存储不可用或空间不足，表单内容仍保留，请先复制备份。';
          return;
        }
        form.reset();
        render();
        const nextStatus=document.getElementById('skp-experiment-status');
        if(nextStatus)nextStatus.textContent='实验记录已保存到当前设备；尚未同步到其他设备。';
      }
    });
    // Keep the existing astronomy home as the initial route; science opens only
    // when its navigation item is selected.
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.PennyScienceHub = {
    activate, render, subjects, sources, searchResearch,
    deactivate: () => { scienceViewActive = false; },
    isActive: () => scienceViewActive,
    relationships: DOMAIN.RELATIONSHIPS
  };
})();