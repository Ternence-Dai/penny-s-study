/* Penny Science Concept Labs v1
 * Local, deterministic, parameter-driven learning experiments.
 * Every numerical scenario is an instructional model, not a measurement.
 */
(function (root) {
  'use strict';

  const TOPICS = Object.freeze(['statistics', 'energy', 'ml', 'systems']);
  const LIMITS = Object.freeze({
    statistics: { n: [5, 200], sigma: [1, 20] },
    energy: { q: [-1000, 1000], w: [-1000, 1000] },
    ml: { trainPct: [50, 80] },
    systems: { tau: [1, 20], time: [0, 60] }
  });

  function number(value, fallback) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  function clamp(value, low, high) {
    return Math.min(high, Math.max(low, value));
  }
  function fmt(value, digits) {
    return Number(value.toFixed(digits === undefined ? 2 : digits)).toLocaleString('zh-CN');
  }

  function calculate(topicId, input) {
    const values = input && typeof input === 'object' ? input : {};
    if (topicId === 'statistics') {
      const n = Math.round(clamp(number(values.n, 30), 5, 200));
      const sigma = clamp(number(values.sigma, 10), 1, 20);
      const standardError = sigma / Math.sqrt(n);
      const margin95 = 1.96 * standardError;
      return {
        n, sigma, standardError, margin95,
        lower: -margin95, upper: margin95,
        assumption: '独立随机抽样；总体标准差已知；正态总体或样本量足够大时采用正态近似。'
      };
    }
    if (topicId === 'energy') {
      const q = clamp(number(values.q, 250), -1000, 1000);
      const w = clamp(number(values.w, 100), -1000, 1000);
      return { q, w, deltaU: q - w, heatDirection: q >= 0 ? '进入系统' : '离开系统', workDirection: w >= 0 ? '系统对外做功' : '外界对系统做功' };
    }
    if (topicId === 'ml') {
      const trainPct = Math.round(clamp(number(values.trainPct, 70), 50, 80));
      const total = 1000;
      const train = Math.round(total * trainPct / 100);
      const validation = Math.floor((total - train) / 2);
      const test = total - train - validation;
      const leakage = Boolean(values.leakage);
      return {
        total, trainPct, train, validation, test, leakage,
        validationPct: validation / total * 100,
        testPct: test / total * 100,
        warning: leakage
          ? '泄漏情形：预处理器在切分前看到了验证集和测试集的信息，评估不再独立，不能作为可靠泛化性能证据。'
          : '正确顺序：先切分；只在训练集上拟合预处理器；再用同一变换处理验证集和测试集。'
      };
    }
    if (topicId === 'systems') {
      const tau = Math.round(clamp(number(values.tau, 8), 1, 20));
      const time = Math.round(clamp(number(values.time, 8), 0, 60));
      const fraction = 1 - Math.exp(-time / tau);
      return {
        tau, time, fraction, percent: fraction * 100,
        time63: tau, time95: 3 * tau,
        normalizedOutput: fraction
      };
    }
    throw new RangeError('未知的交互实验主题。');
  }

  function shell(title, eyebrow, intro, controls, output, note) {
    return '<section class="skp-concept-lab" data-concept-lab aria-labelledby="skp-concept-lab-title">' +
      '<header class="skp-concept-lab-head"><div><span class="skp-eyebrow">' + eyebrow + '</span><h5 id="skp-concept-lab-title">' + title + '</h5><p>' + intro + '</p></div><span class="skp-concept-lab-tag">本地交互模型</span></header>' +
      '<div class="skp-concept-lab-controls">' + controls + '</div>' +
      '<div class="skp-concept-lab-output" data-concept-output aria-live="polite">' + output + '</div>' +
      '<p class="skp-concept-lab-note">' + note + '</p></section>';
  }

  function renderStatistics() {
    const controls = '<label>样本量 n <strong data-concept-value="n">30</strong><input type="range" min="5" max="200" step="5" value="30" data-concept-field="n"></label>' +
      '<label>总体标准差 σ <strong data-concept-value="sigma">10</strong><input type="range" min="1" max="20" step="0.5" value="10" data-concept-field="sigma"></label>';
    return shell('抽样分布与标准误', 'INTERACTIVE LAB / STATISTICS',
      '拖动样本量与总体标准差，观察样本均值的不确定性如何变化。图中的钟形曲线表示样本均值分布的正态近似。',
      controls, renderOutput('statistics', calculate('statistics', {n:30,sigma:10})), '这里假定独立随机抽样且总体标准差已知。±1.96×标准误是约 95% 的正态近似区间，不是所有小样本场景都适用的 t 区间。');
  }

  function renderEnergy() {
    const controls = '<label>热量 Q（kJ）<strong data-concept-value="q">250</strong><input type="range" min="-1000" max="1000" step="25" value="250" data-concept-field="q"></label>' +
      '<label>系统对外做功 W（kJ）<strong data-concept-value="w">100</strong><input type="range" min="-1000" max="1000" step="25" value="100" data-concept-field="w"></label>';
    return shell('热力学第一定律：能量收支', 'INTERACTIVE LAB / THERMODYNAMICS',
      '明确系统边界，再改变热量与功的方向和大小。约定 Q＞0 表示热量进入系统，W＞0 表示系统对外做功。',
      controls, renderOutput('energy', calculate('energy', {q:250,w:100})), '模型使用 ΔU = Q − W。正负号取决于所声明的符号约定；这里的数值是教学输入，不代表任何设备的实测热量或功。');
  }

  function renderMl() {
    const controls = '<label>训练集比例<strong data-concept-value="trainPct">70%</strong><input type="range" min="50" max="80" step="5" value="70" data-concept-field="trainPct"></label>' +
      '<label class="skp-concept-lab-check"><input type="checkbox" data-concept-field="leakage"> 演示预处理数据泄漏</label>';
    return shell('数据划分与数据泄漏', 'INTERACTIVE LAB / MACHINE LEARNING',
      '观察训练、验证、测试三部分如何分配。样本总数固定为 1,000 条仅用于说明比例；切换泄漏开关，查看错误的数据处理顺序。',
      controls, renderOutput('ml', calculate('ml', {trainPct:70,leakage:false})), '本实验不生成模型准确率，也不暗示某种划分比例永远最佳。时间序列、分组数据和类别不平衡任务需要采用相应的划分策略。');
  }

  function renderSystems() {
    const controls = '<label>时间常数 τ（s）<strong data-concept-value="tau">8</strong><input type="range" min="1" max="20" step="1" value="8" data-concept-field="tau"></label>' +
      '<label>观察时刻 t（s）<strong data-concept-value="time">8</strong><input type="range" min="0" max="60" step="1" value="8" data-concept-field="time"></label>';
    return shell('一阶系统阶跃响应', 'INTERACTIVE LAB / SYSTEM DYNAMICS',
      '改变时间常数与观察时刻，观察标准化输出接近稳态值的过程。模型适用于理想的一阶、无延迟、无超调响应。',
      controls, renderOutput('systems', calculate('systems', {tau:8,time:8})), '时间常数 τ 对应约 63.2% 的最终变化量；约 3τ 达到 95%。实际温控系统可能存在纯滞后、非线性、饱和和多时间常数。');
  }

  function normalChart(result) {
    const width = 620, base = 172, left = 48, right = 18, top = 20;
    const x = z => left + (z + 4) / 8 * (width - left - right);
    const y = z => base - Math.exp(-0.5 * z * z) * 108;
    const path = [];
    for (let i = 0; i <= 100; i += 1) {
      const z = -4 + 8 * i / 100;
      path.push((i ? 'L' : 'M') + fmt(x(z), 2) + ' ' + fmt(y(z), 2));
    }
    const leftX = x(-1.96), rightX = x(1.96), meanX = x(0);
    return '<svg class="skp-concept-chart" viewBox="0 0 620 225" role="img" aria-labelledby="skp-stats-chart-title skp-stats-chart-desc">' +
      '<title id="skp-stats-chart-title">样本均值的正态近似分布</title><desc id="skp-stats-chart-desc">曲线中心为总体均值，阴影区间标出正态近似的负 1.96 到正 1.96 个标准误。</desc>' +
      '<defs><clipPath id="skp-stats-clip"><rect x="' + leftX + '" y="' + top + '" width="' + (rightX-leftX) + '" height="' + (base-top) + '"/></clipPath></defs>' +
      '<path d="' + path.join(' ') + ' L' + x(4) + ' ' + base + ' L' + x(-4) + ' ' + base + ' Z" class="skp-concept-curve-fill"/>' +
      '<path d="' + path.join(' ') + '" class="skp-concept-curve"/>' +
      '<rect x="' + leftX + '" y="' + top + '" width="' + (rightX-leftX) + '" height="' + (base-top) + '" class="skp-concept-ci-band"/>' +
      '<line x1="' + leftX + '" y1="' + top + '" x2="' + leftX + '" y2="' + base + '" class="skp-concept-marker"/><line x1="' + rightX + '" y1="' + top + '" x2="' + rightX + '" y2="' + base + '" class="skp-concept-marker"/>' +
      '<line x1="' + meanX + '" y1="' + top + '" x2="' + meanX + '" y2="' + base + '" class="skp-concept-mean"/>' +
      '<line x1="' + left + '" y1="' + base + '" x2="' + (width-right) + '" y2="' + base + '" class="skp-concept-axis"/>' +
      '<g class="skp-concept-axis-label"><text x="' + leftX + '" y="194" text-anchor="middle">−1.96 SE</text><text x="' + meanX + '" y="194" text-anchor="middle">均值</text><text x="' + rightX + '" y="194" text-anchor="middle">+1.96 SE</text></g>' +
      '<text x="310" y="216" text-anchor="middle" class="skp-concept-chart-caption">标准化偏差（以标准误 SE 为单位）</text></svg>';
  }

  function energyDiagram(result) {
    const qPositive = result.q >= 0;
    const wPositive = result.w >= 0;
    const q1 = qPositive ? 34 : 215, q2 = qPositive ? 215 : 34;
    const w1 = wPositive ? 405 : 586, w2 = wPositive ? 586 : 405;
    return '<svg class="skp-concept-chart" viewBox="0 0 620 210" role="img" aria-labelledby="skp-energy-title skp-energy-desc">' +
      '<title id="skp-energy-title">系统边界与能量传递方向</title><desc id="skp-energy-desc">中间矩形为研究系统，左侧箭头表示热量传递方向，右侧箭头表示功的传递方向，方向随参数正负改变。</desc>' +
      '<defs><marker id="skp-energy-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" class="skp-concept-arrowhead"/></marker></defs>' +
      '<rect x="218" y="60" width="184" height="92" rx="12" class="skp-concept-system-box"/><text x="310" y="101" text-anchor="middle" class="skp-concept-system-label">研究系统</text><text x="310" y="123" text-anchor="middle" class="skp-concept-system-sub">控制体 / 边界</text>' +
      '<line x1="' + q1 + '" y1="105" x2="' + q2 + '" y2="105" marker-end="url(#skp-energy-arrow)" class="skp-concept-flow-heat"/><text x="125" y="82" text-anchor="middle" class="skp-concept-flow-label">Q = ' + fmt(result.q,0) + ' kJ</text><text x="125" y="135" text-anchor="middle" class="skp-concept-flow-caption">' + result.heatDirection + '</text>' +
      '<line x1="' + w1 + '" y1="105" x2="' + w2 + '" y2="105" marker-end="url(#skp-energy-arrow)" class="skp-concept-flow-work"/><text x="495" y="82" text-anchor="middle" class="skp-concept-flow-label">W = ' + fmt(result.w,0) + ' kJ</text><text x="495" y="135" text-anchor="middle" class="skp-concept-flow-caption">' + result.workDirection + '</text>' +
      '<text x="310" y="184" text-anchor="middle" class="skp-concept-chart-caption">能量跨越系统边界传递；内能变化由净能量收支决定</text></svg>';
  }

  function mlDiagram(result) {
    const trainWidth = result.trainPct * 5.2;
    const valWidth = result.validationPct * 5.2;
    const testWidth = result.testPct * 5.2;
    return '<svg class="skp-concept-chart" viewBox="0 0 620 190" role="img" aria-labelledby="skp-ml-title skp-ml-desc">' +
      '<title id="skp-ml-title">训练、验证和测试数据分区</title><desc id="skp-ml-desc">总计一千条示意记录，按当前滑块比例拆分为训练、验证、测试三组。</desc>' +
      '<rect x="38" y="54" width="' + trainWidth + '" height="45" rx="5" class="skp-concept-split-train"/>' +
      '<rect x="' + (38+trainWidth) + '" y="54" width="' + valWidth + '" height="45" class="skp-concept-split-validation"/>' +
      '<rect x="' + (38+trainWidth+valWidth) + '" y="54" width="' + testWidth + '" height="45" rx="5" class="skp-concept-split-test"/>' +
      '<text x="38" y="39" class="skp-concept-chart-caption">总样本 N = 1,000（示意）</text>' +
      '<text x="' + (38+trainWidth/2) + '" y="81" text-anchor="middle" class="skp-concept-split-label">训练</text>' +
      '<text x="' + (38+trainWidth+valWidth/2) + '" y="81" text-anchor="middle" class="skp-concept-split-label">验证</text>' +
      '<text x="' + (38+trainWidth+valWidth+testWidth/2) + '" y="81" text-anchor="middle" class="skp-concept-split-label">测试</text>' +
      '<text x="38" y="130" class="skp-concept-chart-caption">拟合参数</text><path d="M95 126 H175" class="skp-concept-flow-line"/><text x="188" y="130" class="skp-concept-chart-caption">仅训练集拟合预处理器</text>' +
      '<path d="M360 126 H420" class="skp-concept-flow-line"/><text x="433" y="130" class="skp-concept-chart-caption">验证 / 测试只做变换</text></svg>';
  }

  function systemChart(result) {
    const width=620, height=220, left=48, right=20, top=18, bottom=44;
    const maxTime=Math.max(3*result.tau,result.time,1);
    const x=t=>left+t/maxTime*(width-left-right);
    const y=v=>top+(1-v)*(height-top-bottom);
    const points=[];
    for(let i=0;i<=100;i+=1){
      const t=maxTime*i/100;
      const v=1-Math.exp(-t/result.tau);
      points.push((i?'L':'M')+fmt(x(t),2)+' '+fmt(y(v),2));
    }
    const markerT=Math.min(result.time,maxTime);
    const markerV=1-Math.exp(-markerT/result.tau);
    return '<svg class="skp-concept-chart" viewBox="0 0 620 220" role="img" aria-labelledby="skp-system-title skp-system-desc">' +
      '<title id="skp-system-title">一阶系统单位阶跃响应</title><desc id="skp-system-desc">输出按一减去 e 的负 t 除以 tau 次方增长，水平线表示最终稳态值，竖线表示当前观察时刻。</desc>' +
      '<line x1="' + left + '" y1="' + y(1) + '" x2="' + (width-right) + '" y2="' + y(1) + '" class="skp-concept-reference"/><line x1="' + left + '" y1="' + y(0.632) + '" x2="' + (width-right) + '" y2="' + y(0.632) + '" class="skp-concept-reference"/>' +
      '<path d="' + points.join(' ') + '" class="skp-concept-curve"/><line x1="' + x(markerT) + '" y1="' + top + '" x2="' + x(markerT) + '" y2="' + (height-bottom) + '" class="skp-concept-marker"/>' +
      '<circle cx="' + x(markerT) + '" cy="' + y(markerV) + '" r="5" class="skp-concept-current-point"/><line x1="' + left + '" y1="' + (height-bottom) + '" x2="' + (width-right) + '" y2="' + (height-bottom) + '" class="skp-concept-axis"/>' +
      '<text x="8" y="' + (y(1)+4) + '" class="skp-concept-chart-caption">100%</text><text x="8" y="' + (y(0.632)+4) + '" class="skp-concept-chart-caption">63.2%</text>' +
      '<text x="' + left + '" y="200" class="skp-concept-chart-caption">0 s</text><text x="' + (width-right) + '" y="200" text-anchor="end" class="skp-concept-chart-caption">' + fmt(maxTime,0) + ' s</text>' +
      '<text x="310" y="216" text-anchor="middle" class="skp-concept-chart-caption">时间 t（s）</text></svg>';
  }

  function renderOutput(topicId, result) {
    if (topicId === 'statistics') {
      return '<div class="skp-concept-lab-metrics"><article><span>标准误 SE</span><strong>' + fmt(result.standardError,3) + '</strong><small>σ / √n</small></article><article><span>约 95% 区间半宽</span><strong>±' + fmt(result.margin95,3) + '</strong><small>1.96 × SE</small></article></div>' +
        normalChart(result) + '<p class="skp-concept-lab-explain">样本量增大时，标准误按 1 / √n 缩小；总体波动 σ 越大，样本均值的不确定性越高。当前参数：n = ' + result.n + '，σ = ' + fmt(result.sigma,1) + '。</p>';
    }
    if (topicId === 'energy') {
      const sign = result.deltaU > 0 ? '增加' : result.deltaU < 0 ? '减少' : '不变';
      return '<div class="skp-concept-lab-metrics"><article><span>系统内能变化 ΔU</span><strong>' + fmt(result.deltaU,0) + '</strong><small>kJ</small></article><article><span>能量结果</span><strong>' + sign + '</strong><small>按当前符号约定</small></article></div>' +
        energyDiagram(result) + '<p class="skp-concept-lab-equation">ΔU = Q − W = ' + fmt(result.q,0) + ' − (' + fmt(result.w,0) + ') = ' + fmt(result.deltaU,0) + ' kJ</p>';
    }
    if (topicId === 'ml') {
      const warning = result.leakage
        ? '<div class="skp-concept-lab-warning" role="alert">⚠ ' + result.warning + '</div>'
        : '<div class="skp-concept-lab-success">' + result.warning + '</div>';
      return '<div class="skp-concept-lab-metrics skp-concept-lab-metrics--three"><article><span>训练集</span><strong>' + result.train + '</strong><small>' + result.trainPct + '%</small></article><article><span>验证集</span><strong>' + result.validation + '</strong><small>' + fmt(result.validationPct,1) + '%</small></article><article><span>测试集</span><strong>' + result.test + '</strong><small>' + fmt(result.testPct,1) + '%</small></article></div>' +
        mlDiagram(result) + warning + '<p class="skp-concept-lab-explain">记录总数：' + result.total + '；三组互斥且完整覆盖所有记录。改变比例会改变可用于拟合、调参和最终评估的数据量，但不能只凭比例判断模型质量。</p>';
    }
    if (topicId === 'systems') {
      return '<div class="skp-concept-lab-metrics"><article><span>当前输出</span><strong>' + fmt(result.percent,1) + '%</strong><small>相对最终变化量</small></article><article><span>63.2% 响应时间</span><strong>' + result.time63 + '</strong><small>τ（s）</small></article><article><span>约 95% 响应时间</span><strong>' + result.time95 + '</strong><small>3τ（s）</small></article></div>' +
        systemChart(result) + '<p class="skp-concept-lab-explain">t = ' + result.time + ' s、τ = ' + result.tau + ' s。响应关系：y(t) / y∞ = 1 − e<sup>−t/τ</sup>。当前输出按归一化稳态值计算。</p>';
    }
    return '';
  }

  function currentValues(rootElement, topicId) {
    const values = {};
    rootElement.querySelectorAll('[data-concept-field]').forEach(function (field) {
      values[field.dataset.conceptField] = field.type === 'checkbox' ? field.checked : Number(field.value);
    });
    return calculate(topicId, values);
  }

  function update(rootElement, topicId) {
    const result = currentValues(rootElement, topicId);
    rootElement.querySelectorAll('[data-concept-value]').forEach(function (node) {
      const key = node.dataset.conceptValue;
      const value = result[key];
      node.textContent = key === 'trainPct' ? String(value) + '%' : fmt(value, key === 'sigma' ? 1 : 0);
    });
    const output = rootElement.querySelector('[data-concept-output]');
    if (output) output.innerHTML = renderOutput(topicId, result);
    return result;
  }

  function render(topicId) {
    if (topicId === 'statistics') return renderStatistics();
    if (topicId === 'energy') return renderEnergy();
    if (topicId === 'ml') return renderMl();
    if (topicId === 'systems') return renderSystems();
    return '';
  }

  function mount(container) {
    const rootElement = container && container.querySelector ? container.querySelector('[data-concept-lab]') : null;
    if (!rootElement || rootElement.dataset.conceptMounted === 'true') return false;
    const topicId = rootElement.dataset.conceptTopic;
    if (!TOPICS.includes(topicId)) return false;
    rootElement.dataset.conceptMounted = 'true';
    rootElement.addEventListener('input', function (event) {
      if (event.target && event.target.matches('[data-concept-field]')) update(rootElement, topicId);
    });
    update(rootElement, topicId);
    return true;
  }

  // Topic is stored on a data attribute by render() so mounting does not infer
  // a lesson from DOM position or depend on global mutable state.
  const originalRender = render;
  function renderForTopic(topicId) {
    const html = originalRender(topicId);
    return html.replace('data-concept-lab ', 'data-concept-topic="' + topicId + '" data-concept-lab ');
  }

  root.PennyScienceConceptLabs = Object.freeze({
    version: '1.0.0',
    topicIds: TOPICS,
    calculate,
    render: renderForTopic,
    renderOutput,
    mount
  });
})(typeof window !== 'undefined' ? window : globalThis);
