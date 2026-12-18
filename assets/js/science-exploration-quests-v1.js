/* Penny Science Exploration Quests v1
 * Measurable, local-first challenges layered onto the seven interactive labs.
 * Completion means the learner reached the displayed model target, not certification.
 */
(function (root) {
  'use strict';

  const STORE_KEY = 'penny-science-exploration-quests-v1';
  const VERSION = 1;
  const POINTS_PER_QUEST = 50;
  const MISSIONS = Object.freeze([
    {
      topicId: 'cell', id: 'cell-missense-mutation', title: '让一个碱基替换产生错义突变',
      goal: '启用单碱基替换，把第 5 位 A 改为 T，观察 mRNA 密码子从 GAA 变为 GUA，突变类型显示为“错义突变”。',
      hint: '打开突变开关；位点滑块设为 5，替换碱基选择 T。留意氨基酸序列是否随之改变。',
      feedback: '试试第 5 位 A → T。DNA 改变后转录出的 mRNA 密码子会从 GAA 变成 GUA。',
      evaluate: function (result, values) {
        return Boolean(values.mutationEnabled) && result && result.mutation &&
          result.mutation.kind === '错义突变' && result.mutation.originalCodon === 'GAA' &&
          result.mutation.mutatedCodon === 'GUA';
      }
    },
    {
      topicId: 'ecosystem', id: 'ecosystem-energy-transfer', title: '让三级消费者获得至少 8 kJ',
      goal: '生产者净能量保持 1,000 kJ，把三个营养级传递效率都调整到 20%，让三级消费者获得 8 kJ。',
      hint: '每一层都要把本层能量乘以自己的传递效率；三次 20% 连乘后是初始能量的 0.8%。',
      feedback: '把生产者净能量设为 1,000 kJ，三个效率都设为 20%，观察最后一级的能量。',
      evaluate: function (result, values) {
        return Boolean(result) && Math.abs(result.producerKj - 1000) < 1e-9 &&
          Array.isArray(result.efficiencies) && result.efficiencies.length === 3 &&
          result.efficiencies.every(function (value) { return value === 20; }) &&
          result.levels && result.levels[3] && result.levels[3].energyKj >= 8;
      }
    },
    {
      topicId: 'algorithms', id: 'algorithms-binary-search', title: '在 5 次比较内找到 17',
      goal: '使用升序数组，把目标值设为 17，逐步推进二分查找，并在不超过 5 次比较内命中。',
      hint: '观察 low、mid、high 每一步如何缩小候选区间；N=24 时本组目标的实际路径最多需要 5 次比较。',
      feedback: '保持二分搜索模式，把目标值设为 17，再运行到命中步骤。',
      evaluate: function (result) {
        return Boolean(result) && result.mode === 1 && result.target === 17 && result.found === true &&
          result.current && result.current.found === true && result.currentStep <= 5;
      }
    },
    {
      topicId: 'climate', id: 'climate-albedo', title: '用反照率改变吸收的太阳短波',
      goal: '把行星反照率调到 0.40 或更高，观察吸收短波降到 205 W/m² 以下。',
      hint: '反照率越高，被反射回太空的短波比例越大，吸收短波就越少。',
      feedback: '把反照率 α 调到 0.40 以上，并观察吸收短波读数。',
      evaluate: function (result) {
        return Boolean(result) && result.albedo >= 0.4 && result.absorbedShortwave < 205;
      }
    },
    {
      topicId: 'remote', id: 'remote-low-ndvi', title: '找到一个低植被指数像元',
      goal: '调节红光和近红外反射率，让教学像元的 NDVI 低于 0.20。',
      hint: 'NDVI = (近红外 − 红光) / (近红外 + 红光)。提高红光相对反射、降低近红外相对反射，会让指数下降。',
      feedback: '尝试提高红光、降低近红外，直到 NDVI 小于 0.20。',
      evaluate: function (result) {
        return Boolean(result) && Number.isFinite(result.ndvi) && result.ndvi < 0.2;
      }
    },
    {
      topicId: 'materials', id: 'materials-fine-grains', title: '观察细晶粒与低孔隙率的组合',
      goal: '把晶粒尺寸调到 10 µm 或更小、孔隙率控制在 5% 或更低，使教学相对强度指数超过 1.20。',
      hint: '在本实验的简化模型中，晶粒尺寸减小、孔隙率降低都会提高相对指数。它不是 MPa 实测强度。',
      feedback: '将晶粒尺寸调到 10 µm 或更小，并把孔隙率控制在 5% 以内。',
      evaluate: function (result) {
        return Boolean(result) && result.grainSize <= 10 && result.porosity <= 5 &&
          result.relativeStrengthIndex > 1.2;
      }
    },
    {
      topicId: 'stars', id: 'stars-mass-lifetime', title: '发现大质量恒星的短主序寿命',
      goal: '把恒星质量调到至少 1.50 个太阳质量，观察近似主序寿命降到 3.70 Gyr 以下。',
      hint: '在太阳型恒星附近的近似标度模型中，质量更大意味着光度增长更快、主序燃料消耗更快。',
      feedback: '将质量滑块调到 1.50 M☉ 或更高，再观察主序寿命。',
      evaluate: function (result) {
        return Boolean(result) && result.massSolar >= 1.5 && result.mainSequenceLifetimeGyr < 3.7;
      }
    },
    {
      topicId: 'reactions', id: 'reactions-limiting-reagent', title: '识别氢氧反应中的限量试剂',
      goal: '载入教学示例数据并计算，识别氢气为限量试剂，理论产水质量应在 35.7 g 附近。',
      hint: '先将反应式按 2H₂ + O₂ → 2H₂O 配平，再把质量换算为物质的量并比较 nᵢ/νᵢ。示例数据是合成教学输入。',
      feedback: '载入合成示例后点击“计算限量试剂与产量”，核对限量试剂和理论产量。',
      evaluate: function (result) { return Boolean(result) && result.limitingReagent === 'A' && result.theoreticalProductMass >= 35.7 && result.theoreticalProductMass <= 35.8; }
    },
    {
      topicId: 'statistics', id: 'statistics-precision-target', title: '把均值标准误降到 0.50 以下',
      goal: '将样本量 n 调整到至少 100、总体标准差 σ 调整到 5 或更低，观察标准误降至 0.50 以下。',
      hint: '标准误为 σ/√n。增大样本量会降低抽样波动，但不能修复有偏抽样。',
      feedback: '把样本量提高到 100 以上，并把 σ 调到 5 或更低。',
      evaluate: function (result) { return Boolean(result) && result.n >= 100 && result.sigma <= 5 && result.standardError <= 0.5; }
    },
    {
      topicId: 'energy', id: 'energy-balance-positive', title: '完成 400 kJ 的系统能量增加',
      goal: '把热量 Q 设为 600 kJ、系统对外做功 W 设为 200 kJ，验证 ΔU = Q − W = 400 kJ。',
      hint: '注意符号约定：Q 为进入系统的热量，W 为系统对外做功。',
      feedback: '将 Q 调至 600 kJ、W 调至 200 kJ，检查能量收支。',
      evaluate: function (result) { return Boolean(result) && result.q === 600 && result.w === 200 && Math.abs(result.deltaU - 400) < 1e-9; }
    },
    {
      topicId: 'ml', id: 'ml-clean-split', title: '建立无数据泄漏的数据划分',
      goal: '训练集占比设为 70%，并保持“切分前拟合预处理器”的数据泄漏开关关闭。',
      hint: '先切分数据，再只在训练集拟合预处理器；验证集用于模型选择，测试集留到最后。',
      feedback: '将训练集比例设为 70%，并确认数据泄漏开关处于关闭状态。',
      evaluate: function (result) { return Boolean(result) && result.trainPct === 70 && result.leakage === false && result.train + result.validation + result.test === result.total; }
    },
    {
      topicId: 'systems', id: 'systems-settling-response', title: '观察一阶系统达到约 95% 响应',
      goal: '将时间常数 τ 设为 5 s、观察时间设为 15 s，观察一阶响应达到约 95%。',
      hint: '一阶系统在 3τ 时达到约 95% 的最终变化量；这是理想模型，不代表真实设备测试结果。',
      feedback: '将 τ 设为 5 s、时间设为 15 s，再查看响应百分比。',
      evaluate: function (result) { return Boolean(result) && result.tau === 5 && result.time === 15 && result.percent >= 94 && result.percent <= 96; }
    },
    {
      topicId: 'functions', id: 'functions-linear-model', title: '构建并验证线性函数模型',
      goal: '设置斜率 k=3、截距 b=2、输入 x=4，验证模型输出 y=14。',
      hint: '线性模型 y=kx+b；斜率描述单位输入变化对应的输出变化率。',
      feedback: '把斜率设为 3、截距设为 2、输入设为 4。',
      evaluate: function (result) { return Boolean(result) && result.slope === 3 && result.intercept === 2 && result.x === 4 && result.y === 14; }
    },
    {
      topicId: 'mechanics', id: 'mechanics-projectile-range', title: '预测 45° 抛射的理想射程',
      goal: '把初速度设为 20 m/s、发射角设为 45°、重力加速度设为 9.8 m/s²，比较模型射程。',
      hint: '忽略空气阻力且起落高度相同，理论射程为 v₀²sin(2θ)/g。',
      feedback: '将速度调到 20 m/s、角度 45°、重力加速度 9.8 m/s²。',
      evaluate: function (result) { return Boolean(result) && result.speed === 20 && result.angleDeg === 45 && Math.abs(result.gravity - 9.8) < 1e-9 && Math.abs(result.range - 400/9.8) < 1e-6; }
    },
    {
      topicId: 'electrochem', id: 'electrochem-nernst-shift', title: '观察浓度差对电池电势的影响',
      goal: '把锌离子浓度设为 0.1 mol/L、铜离子浓度设为 10 mol/L，观察能斯特模型电势高于 1.15 V。',
      hint: '在本教学模型的 298.15 K 条件下，反应商变化会通过 ln(Q) 项改变电池电势。',
      feedback: '将锌离子浓度调至 0.1 mol/L、铜离子浓度调至 10 mol/L。',
      evaluate: function (result) { return Boolean(result) && result.zincConcentration === 0.1 && result.copperConcentration === 10 && result.cellPotential > 1.15; }
    },
    {
      topicId: 'solar', id: 'solar-kepler-orbit', title: '识别椭圆轨道的近日点与远日点',
      goal: '将半长轴设为 2 AU、偏心率设为 0.5、相位设为 0°，验证近日点 1 AU、远日点 3 AU。',
      hint: '椭圆轨道 r=a(1−e²)/(1+e cosν)；近日点与远日点分别为 a(1−e) 和 a(1+e)。',
      feedback: '将半长轴设为 2 AU、偏心率 0.5、相位 0°。',
      evaluate: function (result) { return Boolean(result) && result.semiMajorAxis === 2 && result.eccentricity === 0.5 && result.phaseDeg === 0 && Math.abs(result.perihelionAU - 1) < 1e-9 && Math.abs(result.aphelionAU - 3) < 1e-9; }
    }
  ]);

  const MISSION_BY_TOPIC = Object.freeze(MISSIONS.reduce(function (index, mission) {
    index[mission.topicId] = mission;
    return index;
  }, Object.create(null)));

  function storageFor(storage) {
    if (storage) return storage;
    try { return root.localStorage || null; } catch (_) { return null; }
  }

  function validDate(value) {
    return typeof value === 'string' && Number.isFinite(Date.parse(value));
  }

  function readStore(storage) {
    const target = storageFor(storage);
    if (!target) return { value: Object.create(null), locked: true, reason: '当前浏览器无法访问本机探索记录。' };
    let raw;
    try {
      raw = target.getItem(STORE_KEY);
      if (raw === null) return { value: Object.create(null), locked: false, reason: '' };
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
          parsed.schemaVersion !== VERSION || !parsed.records ||
          typeof parsed.records !== 'object' || Array.isArray(parsed.records)) {
        throw new TypeError('探索记录格式不兼容。');
      }
      Object.keys(parsed.records).forEach(function (topicId) {
        const record = parsed.records[topicId];
        const mission = MISSION_BY_TOPIC[topicId];
        if (!mission || !record || typeof record !== 'object' || Array.isArray(record) ||
            record.missionId !== mission.id || !validDate(record.completedAt) ||
            record.points !== POINTS_PER_QUEST) throw new TypeError('探索记录条目无效。');
      });
      return { value: parsed.records, locked: false, reason: '' };
    } catch (_) {
      return { value: Object.create(null), locked: true, reason: '检测到损坏或不兼容的探索记录。为保护原始数据，已暂停写入。' };
    }
  }

  function writeStore(records, storage) {
    const target = storageFor(storage);
    if (!target) return false;
    try {
      target.setItem(STORE_KEY, JSON.stringify({ schemaVersion: VERSION, records: records }));
      return true;
    } catch (_) { return false; }
  }

  function levelFor(points) {
    if (points >= 250) return '科学家';
    if (points >= 150) return '科学研究员';
    if (points >= 50) return '科学探索者';
    return '科学新手';
  }

  function getProgress(storage) {
    const state = readStore(storage);
    const completedTopics = MISSIONS.filter(function (mission) {
      return Boolean(state.value[mission.topicId]);
    }).map(function (mission) { return mission.topicId; });
    const completedCount = completedTopics.length;
    const points = completedCount * POINTS_PER_QUEST;
    return Object.freeze({
      completedTopics: completedTopics,
      completedCount: completedCount,
      totalCount: MISSIONS.length,
      points: points,
      level: levelFor(points),
      locked: state.locked,
      reason: state.reason
    });
  }

  function evaluate(topicId, result, values) {
    const mission = MISSION_BY_TOPIC[topicId];
    if (!mission) return false;
    try { return Boolean(mission.evaluate(result, values && typeof values === 'object' ? values : {})); }
    catch (_) { return false; }
  }

  function verify(topicId, result, values, storage, now) {
    const mission = MISSION_BY_TOPIC[topicId];
    if (!mission) throw new TypeError('该课程没有配置探索挑战。');
    if (!evaluate(topicId, result, values)) {
      return { passed: false, completed: false, pointsAwarded: 0 };
    }
    const state = readStore(storage);
    if (state.locked) {
      return { passed: true, completed: false, locked: true, pointsAwarded: 0, reason: state.reason };
    }
    if (state.value[topicId]) {
      return { passed: true, completed: true, alreadyCompleted: true, pointsAwarded: 0, record: state.value[topicId] };
    }
    const completedAt = now || new Date().toISOString();
    if (!validDate(completedAt)) throw new TypeError('挑战完成时间无效。');
    const next = Object.create(null);
    Object.keys(state.value).forEach(function (key) { next[key] = state.value[key]; });
    const record = { missionId: mission.id, completedAt: completedAt, points: POINTS_PER_QUEST };
    next[topicId] = record;
    if (!writeStore(next, storage)) {
      return { passed: true, completed: false, saveFailed: true, pointsAwarded: 0 };
    }
    return { passed: true, completed: true, alreadyCompleted: false, pointsAwarded: POINTS_PER_QUEST, record: record };
  }

  function metric(value, digits) {
    return Number.isFinite(Number(value)) ? Number(value).toFixed(digits === undefined ? 2 : digits) : '—';
  }

  function instrumentReading(topicId, result) {
    if (!result || typeof result !== 'object') throw new TypeError('实验模型尚未返回有效结果。');
    const readings = {
      cell: function () {
        const mutation = result.mutation || {};
        return {
          label: 'mRNA 密码子变化',
          value: (mutation.originalCodon || '—') + ' → ' + (mutation.mutatedCodon || '—'),
          unit: '密码子',
          target: 'GAA → GUA · 错义突变',
          note: '当前突变类型：' + (mutation.kind || '未计算')
        };
      },
      ecosystem: function () {
        const energy = result.levels && result.levels[3] ? result.levels[3].energyKj : NaN;
        return {
          label: '三级消费者可获得能量',
          value: metric(energy, 2),
          unit: 'kJ',
          target: '≥ 8.00 kJ',
          note: '从生产者到三级消费者，逐级乘上传递效率。',
          scale: { min: 0, max: 20, target: 8, minLabel: '0 kJ', maxLabel: '20 kJ' }
        };
      },
      algorithms: function () {
        const found = Boolean(result.current && result.current.found);
        return {
          label: '二分查找比较次数',
          value: found ? '第 ' + result.currentStep + ' 次命中 17' : (result.currentStep || 0) + ' / 5',
          unit: '次比较',
          target: '≤ 5 次命中 17',
          note: found ? '目标已定位；继续确认候选区间已收敛。' : '先选中目标 17，再逐步推进比较步骤。',
          scale: { min: 0, max: 5, target: 5, minLabel: '0 次', maxLabel: '5 次' }
        };
      },
      climate: function () {
        return {
          label: '吸收太阳短波',
          value: metric(result.absorbedShortwave, 2),
          unit: 'W/m²',
          target: '< 205 W/m²',
          note: '反照率升高时，反射短波增加，吸收短波减少。',
          scale: { min: 150, max: 260, target: 205, minLabel: '150', maxLabel: '260 W/m²' }
        };
      },
      remote: function () {
        return {
          label: '归一化植被指数 NDVI',
          value: metric(result.ndvi, 3),
          unit: 'NDVI',
          target: '< 0.200',
          note: (result.interpretation || '指数已计算') + '；指数不是地物分类的充分证据。',
          scale: { min: -1, max: 1, target: 0.2, minLabel: '−1', maxLabel: '+1' }
        };
      },
      materials: function () {
        return {
          label: '教学相对强度指数',
          value: metric(result.relativeStrengthIndex, 3),
          unit: '相对指数',
          target: '> 1.200',
          note: '无量纲教学趋势模型，不代表 MPa 实测强度。',
          scale: { min: 0, max: 2, target: 1.2, minLabel: '0', maxLabel: '2.0' }
        };
      },
      stars: function () {
        return {
          label: '近似主序寿命',
          value: metric(result.mainSequenceLifetimeGyr, 2),
          unit: 'Gyr',
          target: '< 3.70 Gyr',
          note: '太阳型恒星附近的近似标度，不是某颗恒星的观测年龄。',
          scale: { min: 0, max: 20, target: 3.7, minLabel: '0 Gyr', maxLabel: '20 Gyr' }
        };
      },
      reactions: function () {
        const limiting = result.limitingReagent === 'A' ? 'A 限量' :
          result.limitingReagent === 'B' ? 'B 限量' : '未识别';
        return {
          label: '限量试剂 · 理论产物质量',
          value: limiting + ' · ' + metric(result.theoreticalProductMass, 2),
          unit: 'g',
          target: 'A 限量 · 35.70–35.80 g',
          note: '理论产量取决于已配平的反应式、输入质量和摩尔质量。',
          scale: { min: 0, max: 50, target: 35.75, minLabel: '0 g', maxLabel: '50 g' }
        };
      },
      statistics: function () {
        return {
          label: '样本均值标准误',
          value: metric(result.standardError, 3),
          unit: 'SE',
          target: '≤ 0.500',
          note: '标准误 = 总体标准差 σ / √样本量 n。',
          scale: { min: 0, max: 5, target: 0.5, minLabel: '0', maxLabel: '5 SE' }
        };
      },
      energy: function () {
        return {
          label: '系统内能变化 ΔU',
          value: metric(result.deltaU, 0),
          unit: 'kJ',
          target: '= 400 kJ',
          note: '采用 ΔU = Q − W；W 表示系统对外做功。',
          scale: { min: -1000, max: 1000, target: 400, minLabel: '−1,000', maxLabel: '+1,000 kJ' }
        };
      },
      ml: function () {
        return {
          label: '训练 / 验证 / 测试集',
          value: [result.trainPct, result.validationPct, result.testPct].map(value => metric(value, 0)).join(' / '),
          unit: '%',
          target: '70 / 15 / 15 · 无数据泄漏',
          note: '预处理器数据泄漏：' + (result.leakage ? '开启（评估无效）' : '关闭（仅在训练集拟合）'),
          scale: { min: 50, max: 80, target: 70, minLabel: '50%', maxLabel: '80%' }
        };
      },
      systems: function () {
        return {
          label: '一阶系统当前响应',
          value: metric(result.percent, 2),
          unit: '%',
          target: '约 95%（3τ）',
          note: '当前观察时刻 ' + metric(result.time, 0) + ' s；时间常数 τ = ' + metric(result.tau, 0) + ' s。',
          scale: { min: 0, max: 100, target: 95, minLabel: '0%', maxLabel: '100%' }
        };
      },
      functions: function () {
        return {
          label: '线性函数输出 y',
          value: metric(result.y, 2),
          unit: 'y',
          target: '= 14',
          note: 'y = kx + b；当前 k = ' + metric(result.slope, 1) + '，b = ' + metric(result.intercept, 1) + '，x = ' + metric(result.x, 1) + '。',
          scale: { min: -60, max: 60, target: 14, minLabel: '−60', maxLabel: '+60' }
        };
      },
      mechanics: function () {
        return {
          label: '理想抛体水平射程',
          value: metric(result.range, 2),
          unit: 'm',
          target: '≈ 40.82 m',
          note: '当前 v₀ = ' + metric(result.speed, 1) + ' m/s，θ = ' + metric(result.angleDeg, 1) + '°；忽略空气阻力。',
          scale: { min: 0, max: 2500, target: 400 / 9.8, minLabel: '0 m', maxLabel: '2,500 m' }
        };
      },
      electrochem: function () {
        return {
          label: '锌—铜原电池电势',
          value: metric(result.cellPotential, 4),
          unit: 'V',
          target: '> 1.1500 V',
          note: '298.15 K 教学条件；浓度变化通过能斯特方程影响电势。',
          scale: { min: 0.9, max: 1.3, target: 1.15, minLabel: '0.90 V', maxLabel: '1.30 V' }
        };
      },
      solar: function () {
        return {
          label: '近日点 / 远日点距离',
          value: metric(result.perihelionAU, 2) + ' / ' + metric(result.aphelionAU, 2),
          unit: 'AU',
          target: '1.00 / 3.00 AU',
          note: '当前轨道半径 r = ' + metric(result.radiusAU, 2) + ' AU；相位 ' + metric(result.phaseDeg, 0) + '°。',
          scale: { min: 0, max: 5, target: 1, minLabel: '0 AU', maxLabel: '5 AU' }
        };
      }
    };
    const create = readings[topicId];
    if (typeof create !== 'function') throw new RangeError('尚无 ' + topicId + ' 主题的实时仪表定义。');
    return create();
  }

  function instrumentMarkup() {
    return '<section class="skp-quest-instrument" data-quest-instrument data-state="watch" aria-label="实验实时读数">' +
      '<header class="skp-quest-instrument-head"><span>LIVE LAB / 实验仪表</span><strong data-quest-instrument-state>正在连接模型</strong></header>' +
      '<div class="skp-quest-instrument-main"><div class="skp-quest-instrument-reading"><small data-quest-instrument-label>当前模型读数</small><strong data-quest-instrument-value>—</strong><span data-quest-instrument-unit></span></div>' +
      '<div class="skp-quest-instrument-target"><small>任务目标</small><strong data-quest-instrument-target>等待计算</strong></div></div>' +
      '<div class="skp-quest-instrument-scale" data-quest-instrument-scale hidden role="img" aria-label="当前读数与目标阈值的位置关系"><span class="skp-quest-instrument-fill" data-quest-instrument-fill></span><i class="skp-quest-instrument-marker" data-quest-instrument-marker></i></div>' +
      '<div class="skp-quest-instrument-scale-labels" data-quest-instrument-scale-labels hidden><span data-quest-instrument-min>—</span><span>当前读数 · 目标线</span><span data-quest-instrument-max>—</span></div>' +
      '<p class="skp-quest-instrument-note" data-quest-instrument-note>参数变化时，读数会同步刷新。</p></section>';
  }

  function updateInstrument(rootElement, topicId, labs, stoichLab, isStoich, mission, isAlgorithm) {
    const panel = rootElement.querySelector('[data-quest-instrument]');
    if (!panel) return null;
    try {
      const values = readValues(rootElement, isAlgorithm);
      const result = isStoich ? stoichLab.analyze(values) : labs.calculate(topicId, values);
      const reading = instrumentReading(topicId, result);
      const passed = Boolean(mission.evaluate(result, values));
      const progress = getProgress();
      const state = progress.locked ? 'locked' : passed ? 'passed' : 'watch';
      panel.dataset.state = state;
      const stateNode = panel.querySelector('[data-quest-instrument-state]');
      const labelNode = panel.querySelector('[data-quest-instrument-label]');
      const valueNode = panel.querySelector('[data-quest-instrument-value]');
      const unitNode = panel.querySelector('[data-quest-instrument-unit]');
      const targetNode = panel.querySelector('[data-quest-instrument-target]');
      const noteNode = panel.querySelector('[data-quest-instrument-note]');
      const track = panel.querySelector('[data-quest-instrument-scale]');
      const labels = panel.querySelector('[data-quest-instrument-scale-labels]');
      if (stateNode) stateNode.textContent = state === 'locked' ? '记录保护中' : passed ? '目标已达成' : '继续调节';
      if (labelNode) labelNode.textContent = reading.label;
      if (valueNode) valueNode.textContent = reading.value;
      if (unitNode) unitNode.textContent = reading.unit || '';
      if (targetNode) targetNode.textContent = reading.target;
      if (noteNode) noteNode.textContent = reading.note || '';
      if (track && labels) {
        const scale = reading.scale;
        track.hidden = !scale;
        labels.hidden = !scale;
        if (scale) {
          const span = scale.max - scale.min;
          const valueForScale = reading.scaleValue !== undefined ? reading.scaleValue :
            (reading.scaleKey ? result[reading.scaleKey] :
              ({ ecosystem: result.levels && result.levels[3] && result.levels[3].energyKj,
                 algorithms: result.currentStep,
                 climate: result.absorbedShortwave, remote: result.ndvi,
                 materials: result.relativeStrengthIndex, stars: result.mainSequenceLifetimeGyr,
                 reactions: result.theoreticalProductMass, statistics: result.standardError,
                 energy: result.deltaU, ml: result.trainPct, systems: result.percent,
                 functions: result.y, mechanics: result.range, electrochem: result.cellPotential,
                 solar: result.perihelionAU })[topicId]);
          const position = span > 0 && Number.isFinite(Number(valueForScale))
            ? Math.max(0, Math.min(100, (Number(valueForScale) - scale.min) / span * 100)) : 0;
          const targetPosition = span > 0 ? Math.max(0, Math.min(100, (scale.target - scale.min) / span * 100)) : 0;
          const fill = panel.querySelector('[data-quest-instrument-fill]');
          const marker = panel.querySelector('[data-quest-instrument-marker]');
          if (fill) fill.style.width = position + '%';
          if (marker) marker.style.left = targetPosition + '%';
          const minNode = panel.querySelector('[data-quest-instrument-min]');
          const maxNode = panel.querySelector('[data-quest-instrument-max]');
          if (minNode) minNode.textContent = scale.minLabel || String(scale.min);
          if (maxNode) maxNode.textContent = scale.maxLabel || String(scale.max);
          track.setAttribute('aria-label', '当前读数 ' + reading.value + '；任务目标 ' + reading.target + '；刻度范围 ' + (scale.minLabel || scale.min) + ' 至 ' + (scale.maxLabel || scale.max));
        }
      }
      return { result: result, values: values, passed: passed };
    } catch (error) {
      panel.dataset.state = 'invalid';
      const stateNode = panel.querySelector('[data-quest-instrument-state]');
      const valueNode = panel.querySelector('[data-quest-instrument-value]');
      const unitNode = panel.querySelector('[data-quest-instrument-unit]');
      const noteNode = panel.querySelector('[data-quest-instrument-note]');
      if (stateNode) stateNode.textContent = '检查输入';
      if (valueNode) valueNode.textContent = '—';
      if (unitNode) unitNode.textContent = '';
      if (noteNode) noteNode.textContent = '填写有效参数后显示模型读数。';
      return null;
    }
  }

  function render(topicId, progress) {
    const mission = MISSION_BY_TOPIC[topicId];
    if (!mission) return '';
    const current = progress || getProgress();
    const completed = Array.isArray(current.completedTopics) && current.completedTopics.includes(topicId);
    const locked = current.locked === true;
    return '<section class="skp-exploration-quest" data-quest-panel data-quest-topic="' + topicId + '" aria-labelledby="skp-quest-title-' + topicId + '">' +
      '<header class="skp-quest-head"><div><span class="skp-quest-eyebrow">FIELD MISSION / 探索挑战</span><h6 id="skp-quest-title-' + topicId + '">任务目标</h6></div>' +
      '<span class="skp-quest-award">+' + POINTS_PER_QUEST + ' XP</span></header>' +
      '<p class="skp-quest-goal">' + mission.goal + '</p>' +
      instrumentMarkup() +
      '<details class="skp-quest-hint"><summary>任务提示</summary><p>' + mission.hint + '</p></details>' +
      '<div class="skp-quest-actions"><button type="button" data-quest-verify="' + topicId + '"' + (completed || locked ? ' disabled' : '') + '>' + (completed ? '挑战已完成' : '验证实验结果') + '</button>' +
      '<span class="skp-quest-progress" data-quest-progress>' + current.completedCount + ' / ' + current.totalCount + ' 项完成 · ' + current.points + ' XP</span></div>' +
      '<p class="skp-quest-status" data-quest-status aria-live="polite">' +
      (locked ? mission.title + '：' + current.reason : (completed ? '已完成该探索挑战。继续探索其他主题！' : '调整上方实验参数，达到目标后点击“验证实验结果”。')) + '</p>' +
      '<div class="skp-quest-level"><span>当前等级</span><strong data-quest-level>' + current.level + '</strong></div>' +
      '</section>';
  }

  function readValues(rootElement, isAlgorithm) {
    const values = Object.create(null);
    if (isAlgorithm) {
      rootElement.querySelectorAll('[data-algo-field]').forEach(function (field) {
        values[field.dataset.algoField] = Number(field.value);
      });
      return values;
    }
    const stoichForm = rootElement.querySelector('[data-stoich-form]');
    if (stoichForm) {
      Array.from(stoichForm.elements).forEach(function (field) {
        if (field.name) values[field.name] = field.value;
      });
      return values;
    }
    rootElement.querySelectorAll('[data-concept-field]').forEach(function (field) {
      values[field.dataset.conceptField] = field.type === 'checkbox' ? field.checked : Number(field.value);
    });
    return values;
  }

  function mount(container, labs, stoichLab) {
    const conceptRoot = container && container.querySelector ? container.querySelector('[data-concept-lab]') : null;
    const stoichRoot = !conceptRoot && container && container.querySelector ? container.querySelector('[data-stoich-lab]') : null;
    const algorithmRoot = !conceptRoot && !stoichRoot && container && container.querySelector ? container.querySelector('[data-algorithm-workbench]') : null;
    const rootElement = conceptRoot || stoichRoot || algorithmRoot;
    const isStoich = Boolean(stoichRoot);
    const isAlgorithm = Boolean(algorithmRoot);
    if (!rootElement || (isStoich ? !stoichLab || typeof stoichLab.analyze !== 'function' : !labs || typeof labs.calculate !== 'function') || rootElement.dataset.questMounted === 'true') return false;
    const topicId = isStoich ? 'reactions' : isAlgorithm ? 'algorithms' : rootElement.dataset.conceptTopic;
    const mission = MISSION_BY_TOPIC[topicId];
    if (!mission) return false;
    rootElement.dataset.questMounted = 'true';
    rootElement.insertAdjacentHTML('beforeend', render(topicId, getProgress()));
    updateInstrument(rootElement, topicId, labs, stoichLab, isStoich, mission, isAlgorithm);
    const refreshInstrument = function (event) {
      const target = event && event.target;
      if (!target || !target.matches) return;
      if (target.matches('[data-concept-field], [data-stoich-form] input, [data-algo-field]')) {
        updateInstrument(rootElement, topicId, labs, stoichLab, isStoich, mission, isAlgorithm);
      }
    };
    rootElement.addEventListener('input', refreshInstrument);
    rootElement.addEventListener('change', refreshInstrument);
    rootElement.addEventListener('click', function (event) {
      if (isAlgorithm && event.target && event.target.closest && event.target.closest('[data-algo-step], [data-algo-jump], [data-algo-reset]')) {
        updateInstrument(rootElement, topicId, labs, stoichLab, isStoich, mission, isAlgorithm);
        return;
      }
      const button = event.target && event.target.closest ? event.target.closest('[data-quest-verify]') : null;
      if (!button || !rootElement.contains(button) || button.disabled) return;
      const live = updateInstrument(rootElement, topicId, labs, stoichLab, isStoich, mission, isAlgorithm);
      if (!live) {
        const invalidStatus = rootElement.querySelector('[data-quest-status]');
        if (invalidStatus) invalidStatus.textContent = '请检查实验参数与单位，输入有效数据后再验证。';
        return;
      }
      const values = live.values;
      const result = live.result;
      const outcome = verify(topicId, result, values);
      const status = rootElement.querySelector('[data-quest-status]');
      const progressNode = rootElement.querySelector('[data-quest-progress]');
      const levelNode = rootElement.querySelector('[data-quest-level]');
      if (outcome.locked) {
        if (status) status.textContent = outcome.reason + '原始记录未被覆盖。';
        return;
      }
      if (outcome.saveFailed) {
        if (status) status.textContent = '目标已达到，但浏览器无法保存本机进度；请检查存储权限。';
        return;
      }
      if (!outcome.passed) {
        if (status) status.textContent = mission.feedback;
        return;
      }
      button.disabled = true;
      button.textContent = '挑战已完成';
      const progress = getProgress();
      if (progressNode) progressNode.textContent = progress.completedCount + ' / ' + progress.totalCount + ' 项完成 · ' + progress.points + ' XP';
      if (levelNode) levelNode.textContent = progress.level;
      if (status) status.textContent = outcome.alreadyCompleted
        ? '你已完成该挑战，积分不会重复增加。'
        : '挑战完成！获得 50 XP。成果已保存在当前设备，可以继续下一项探索。';
    });
    return true;
  }

  root.PennyScienceExplorationQuests = Object.freeze({
    version: '1.3.0',
    storeKey: STORE_KEY,
    pointsPerQuest: POINTS_PER_QUEST,
    missions: MISSIONS,
    evaluate: evaluate,
    verify: verify,
    getProgress: getProgress,
    instrumentReading: instrumentReading,
    render: render,
    mount: mount
  });
})(typeof window !== 'undefined' ? window : globalThis);
