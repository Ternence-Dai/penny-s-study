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
      topicId: 'algorithms', id: 'algorithms-binary-search', title: '在 4 次比较内找到 17',
      goal: '把目标值设为 17，逐步推进二分查找，直到中间位置命中目标。',
      hint: '先确认数组是升序，再观察 low、mid、high 每一步如何缩小候选区间。',
      feedback: '目标值设为 17，然后把“手动推进比较步骤”滑块推到命中那一步。',
      evaluate: function (result) {
        return Boolean(result) && result.target === 17 && result.found === true &&
          result.current && result.current.found === true && result.currentStep <= 4;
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
      '<details class="skp-quest-hint"><summary>任务提示</summary><p>' + mission.hint + '</p></details>' +
      '<div class="skp-quest-actions"><button type="button" data-quest-verify="' + topicId + '"' + (completed || locked ? ' disabled' : '') + '>' + (completed ? '挑战已完成' : '验证实验结果') + '</button>' +
      '<span class="skp-quest-progress" data-quest-progress>' + current.completedCount + ' / ' + current.totalCount + ' 项完成 · ' + current.points + ' XP</span></div>' +
      '<p class="skp-quest-status" data-quest-status aria-live="polite">' +
      (locked ? mission.title + '：' + current.reason : (completed ? '已完成该探索挑战。继续探索其他主题！' : '调整上方实验参数，达到目标后点击“验证实验结果”。')) + '</p>' +
      '<div class="skp-quest-level"><span>当前等级</span><strong data-quest-level>' + current.level + '</strong></div>' +
      '</section>';
  }

  function readValues(rootElement) {
    const values = Object.create(null);
    rootElement.querySelectorAll('[data-concept-field]').forEach(function (field) {
      values[field.dataset.conceptField] = field.type === 'checkbox' ? field.checked : Number(field.value);
    });
    return values;
  }

  function mount(container, labs) {
    const rootElement = container && container.querySelector ? container.querySelector('[data-concept-lab]') : null;
    if (!rootElement || !labs || typeof labs.calculate !== 'function' || rootElement.dataset.questMounted === 'true') return false;
    const topicId = rootElement.dataset.conceptTopic;
    const mission = MISSION_BY_TOPIC[topicId];
    if (!mission) return false;
    rootElement.dataset.questMounted = 'true';
    rootElement.insertAdjacentHTML('beforeend', render(topicId, getProgress()));
    rootElement.addEventListener('click', function (event) {
      const button = event.target && event.target.closest ? event.target.closest('[data-quest-verify]') : null;
      if (!button || !rootElement.contains(button) || button.disabled) return;
      const values = readValues(rootElement);
      const result = labs.calculate(topicId, values);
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
    version: '1.0.0',
    storeKey: STORE_KEY,
    pointsPerQuest: POINTS_PER_QUEST,
    missions: MISSIONS,
    evaluate: evaluate,
    verify: verify,
    getProgress: getProgress,
    render: render,
    mount: mount
  });
})(typeof window !== 'undefined' ? window : globalThis);
