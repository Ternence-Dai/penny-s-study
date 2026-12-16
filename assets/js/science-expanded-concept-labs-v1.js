/* Penny Science expanded concept labs v1
 * Extends the four original offline labs with four additional parameter-driven models.
 * All numeric values are instructional models, not measurements.
 */
(function (root) {
  'use strict';

  const base = root.PennyScienceConceptLabs;
  if (!base) throw new Error('基础科学交互实验模块必须先加载。');

  const NEW_TOPICS = Object.freeze(['functions', 'mechanics', 'electrochem', 'solar']);
  const TOPICS = Object.freeze(Array.from(base.topicIds).concat(NEW_TOPICS));
  const R = 8.314462618;
  const FARADAY = 96485.33212;
  const TEMPERATURE_K = 298.15;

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
  function signed(value, digits) {
    return (value < 0 ? '−' : '+') + fmt(Math.abs(value), digits);
  }

  function calculate(topicId, input) {
    const values = input && typeof input === 'object' ? input : {};
    if (topicId === 'functions') {
      const slope = clamp(number(values.slope, 2), -5, 5);
      const intercept = clamp(number(values.intercept, 1), -10, 10);
      const x = clamp(number(values.x, 3), -10, 10);
      const y = slope * x + intercept;
      return { slope, intercept, x, y, derivative: slope, isIncreasing: slope > 0, isConstant: slope === 0 };
    }
    if (topicId === 'mechanics') {
      const speed = clamp(number(values.speed, 20), 1, 50);
      const angleDeg = clamp(number(values.angleDeg, 45), 5, 85);
      const gravity = clamp(number(values.gravity, 9.8), 1, 20);
      const progressPct = clamp(number(values.progressPct, 50), 0, 100);
      const angleRad = angleDeg * Math.PI / 180;
      const vx = speed * Math.cos(angleRad);
      const vy0 = speed * Math.sin(angleRad);
      const flightTime = 2 * vy0 / gravity;
      const range = vx * flightTime;
      const maxHeight = vy0 * vy0 / (2 * gravity);
      const time = flightTime * progressPct / 100;
      const x = vx * time;
      const y = Math.max(0, vy0 * time - 0.5 * gravity * time * time);
      const vy = vy0 - gravity * time;
      return { speed, angleDeg, gravity, progressPct, angleRad, vx, vy0, vy, time, flightTime, range, maxHeight, x, y };
    }
    if (topicId === 'electrochem') {
      const zincConcentration = clamp(number(values.zincConcentration, 1), 0.1, 10);
      const copperConcentration = clamp(number(values.copperConcentration, 1), 0.1, 10);
      const standardPotential = 1.10;
      const electrons = 2;
      const reactionQuotient = zincConcentration / copperConcentration;
      const nernstFactor = R * TEMPERATURE_K / (electrons * FARADAY);
      const cellPotential = standardPotential - nernstFactor * Math.log(reactionQuotient);
      return {
        zincConcentration, copperConcentration, standardPotential, electrons,
        reactionQuotient, nernstFactor, cellPotential, temperatureK: TEMPERATURE_K
      };
    }
    if (topicId === 'solar') {
      const semiMajorAxis = clamp(number(values.semiMajorAxis, 1), 0.5, 5);
      const eccentricity = clamp(number(values.eccentricity, 0.2), 0, 0.8);
      const phaseDeg = clamp(number(values.phaseDeg, 0), 0, 360);
      const phaseRad = phaseDeg * Math.PI / 180;
      const radiusAU = semiMajorAxis * (1 - eccentricity * eccentricity) /
        (1 + eccentricity * Math.cos(phaseRad));
      const perihelionAU = semiMajorAxis * (1 - eccentricity);
      const aphelionAU = semiMajorAxis * (1 + eccentricity);
      const orbitalPeriodYears = Math.pow(semiMajorAxis, 1.5);
      return {
        semiMajorAxis, eccentricity, phaseDeg, phaseRad, radiusAU,
        perihelionAU, aphelionAU, orbitalPeriodYears,
        xAU: radiusAU * Math.cos(phaseRad),
        yAU: radiusAU * Math.sin(phaseRad)
      };
    }
    return base.calculate(topicId, values);
  }

  function shell(title, eyebrow, intro, controls, output, note) {
    return '<section class="skp-concept-lab" data-concept-lab aria-labelledby="skp-concept-lab-title">' +
      '<header class="skp-concept-lab-head"><div><span class="skp-eyebrow">' + eyebrow + '</span><h5 id="skp-concept-lab-title">' + title + '</h5><p>' + intro + '</p></div><span class="skp-concept-lab-tag">本地交互模型</span></header>' +
      '<div class="skp-concept-lab-controls">' + controls + '</div>' +
      '<div class="skp-concept-lab-output" data-concept-output aria-live="polite">' + output + '</div>' +
      '<p class="skp-concept-lab-note">' + note + '</p></section>';
  }

  function renderFunctions() {
    const controls =
      '<label>斜率 m <strong data-concept-value="slope">2</strong><input type="range" min="-5" max="5" step="0.5" value="2" data-concept-field="slope"></label>' +
      '<label>截距 b <strong data-concept-value="intercept">1</strong><input type="range" min="-10" max="10" step="1" value="1" data-concept-field="intercept"></label>' +
      '<label>观察位置 x <strong data-concept-value="x">3</strong><input type="range" min="-10" max="10" step="1" value="3" data-concept-field="x"></label>';
    return shell('一次函数：斜率如何改变图像', 'INTERACTIVE LAB / FUNCTIONS',
      '拖动斜率、截距和观察位置。图像上的点会同步移动；斜率就是直线的变化率，截距决定它与纵轴的交点。',
      controls, renderFunctionsOutput(calculate('functions', {})),
      '这是线性模型的精确教学图，不是实验拟合结果。真实数据建模还需检查残差、单位、适用范围与不确定度。');
  }

  function renderMechanics() {
    const controls =
      '<label>初速度 v₀（m/s）<strong data-concept-value="speed">20</strong><input type="range" min="1" max="50" step="1" value="20" data-concept-field="speed"></label>' +
      '<label>发射角 θ（°）<strong data-concept-value="angleDeg">45</strong><input type="range" min="5" max="85" step="1" value="45" data-concept-field="angleDeg"></label>' +
      '<label>重力加速度 g（m/s²）<strong data-concept-value="gravity">9.8</strong><input type="range" min="1" max="20" step="0.1" value="9.8" data-concept-field="gravity"></label>' +
      '<label>观察进度 <strong data-concept-value="progressPct">50%</strong><input type="range" min="0" max="100" step="1" value="50" data-concept-field="progressPct"></label>';
    return shell('抛体运动：从初速度到轨迹', 'INTERACTIVE LAB / PROJECTILE MOTION',
      '先观察完整轨迹，再拖动观察进度。速度、发射角和重力会共同决定飞行时间、水平射程和最高点。',
      controls, renderOutput('mechanics', calculate('mechanics', {})),
      '理想模型：忽略空气阻力，发射点与落地点等高，g 恒定。若实际实验有高度差、风阻或旋转，需改用更完整模型。');
  }

  function renderElectrochem() {
    const controls =
      '<label>锌离子浓度 [Zn²⁺]（mol/L）<strong data-concept-value="zincConcentration">1.00</strong><input type="range" min="0.1" max="10" step="0.1" value="1" data-concept-field="zincConcentration"></label>' +
      '<label>铜离子浓度 [Cu²⁺]（mol/L）<strong data-concept-value="copperConcentration">1.00</strong><input type="range" min="0.1" max="10" step="0.1" value="1" data-concept-field="copperConcentration"></label>';
    return shell('丹尼尔电池：浓度如何改变电池电势', 'INTERACTIVE LAB / ELECTROCHEMISTRY',
      '改变两侧离子浓度，观察反应商 Q 与电池电势 E 的变化。外电路电子由锌负极流向铜正极，盐桥维持电中性。',
      controls, renderOutput('electrochem', calculate('electrochem', {})),
      '采用 298.15 K、E°=1.10 V、n=2，并以浓度近似活度的理想稀溶液教学模型。高离子强度下应使用活度而非直接使用浓度；真实电池电压还受极化、内阻与液接电势影响。');
  }

  function renderSolar() {
    const controls =
      '<label>半长轴 a（AU）<strong data-concept-value="semiMajorAxis">1.00</strong><input type="range" min="0.5" max="5" step="0.1" value="1" data-concept-field="semiMajorAxis"></label>' +
      '<label>轨道偏心率 e <strong data-concept-value="eccentricity">0.20</strong><input type="range" min="0" max="0.8" step="0.05" value="0.2" data-concept-field="eccentricity"></label>' +
      '<label>真近点角 ν（°）<strong data-concept-value="phaseDeg">0</strong><input type="range" min="0" max="360" step="5" value="0" data-concept-field="phaseDeg"></label>';
    return shell('开普勒轨道：位置与周期如何变化', 'INTERACTIVE LAB / ORBITAL MECHANICS',
      '调整轨道半长轴、偏心率和真近点角。太阳位于椭圆的一个焦点，行星位置按焦点极坐标方程计算。',
      controls, renderOutput('solar', calculate('solar', {})),
      '周期使用开普勒第三定律的太阳质量归一化形式 P²=a³（P 为年、a 为 AU），假定中心天体质量为 1 个太阳质量且行星质量可忽略。图形尺寸为教学示意。');
  }

  function renderFunctionsOutput(result) {
    const width = 620, height = 300, left = 60, right = 20, top = 20, bottom = 42;
    const px = x => left + (x + 10) / 20 * (width - left - right);
    const py = y => top + (65 - y) / 130 * (height - top - bottom);
    const points = [];
    for (let i = 0; i <= 100; i += 1) {
      const x = -10 + 20 * i / 100;
      const y = result.slope * x + result.intercept;
      points.push((i ? 'L' : 'M') + fmt(px(x), 2) + ' ' + fmt(py(y), 2));
    }
    const formula = 'y = ' + String(Number(result.slope.toFixed(1))) + 'x ' + (result.intercept < 0 ? '− ' : '+ ') + String(Number(Math.abs(result.intercept).toFixed(1)));
    return '<div class="skp-concept-lab-metrics"><article><span>当前函数值 f(x)</span><strong>' + fmt(result.y, 2) + '</strong><small>x = ' + fmt(result.x, 1) + '</small></article><article><span>变化率 dy/dx</span><strong>' + fmt(result.derivative, 2) + '</strong><small>直线斜率 m</small></article></div>' +
      '<svg class="skp-concept-chart" viewBox="0 0 620 300" role="img" aria-labelledby="skp-functions-title skp-functions-desc">' +
      '<title id="skp-functions-title">一次函数交互图像</title><desc id="skp-functions-desc">坐标系显示 y 等于 mx 加 b 的直线，橙色圆点表示当前 x 对应的函数值；斜率控制倾斜程度，截距控制纵轴交点。</desc>' +
      '<line x1="' + left + '" y1="' + py(0) + '" x2="' + (width-right) + '" y2="' + py(0) + '" class="skp-concept-axis"/><line x1="' + px(0) + '" y1="' + top + '" x2="' + px(0) + '" y2="' + (height-bottom) + '" class="skp-concept-axis"/>' +
      '<path d="' + points.join(' ') + '" class="skp-concept-curve"/><line x1="' + px(result.x) + '" y1="' + py(0) + '" x2="' + px(result.x) + '" y2="' + py(result.y) + '" class="skp-concept-marker"/><circle cx="' + px(result.x) + '" cy="' + py(result.y) + '" r="6" class="skp-concept-current-point"/>' +
      '<text x="' + (width-right-4) + '" y="' + (py(0)-8) + '" text-anchor="end">x</text><text x="' + (px(0)+9) + '" y="' + (top+10) + '">y</text><text x="' + px(result.x) + '" y="' + (py(result.y)-12) + '" text-anchor="middle">(' + fmt(result.x,1) + ', ' + fmt(result.y,2) + ')</text></svg>' +
      '<p class="skp-concept-lab-equation">' + formula + '；当前代入：f(' + fmt(result.x,1) + ') = ' + fmt(result.y,2) + '</p>' +
      '<p class="skp-concept-lab-explain">' + (result.isIncreasing ? '斜率为正，x 增大时函数值增大。' : result.isConstant ? '斜率为零，函数值保持不变。' : '斜率为负，x 增大时函数值减小。') + '截距 b = ' + fmt(result.intercept,1) + '，表示 x=0 时的函数值。</p>';
  }

  function renderMechanicsOutput(result) {
    const width = 620, height = 300, left = 48, right = 22, top = 20, bottom = 42;
    const maxX = Math.max(result.range, 0.1);
    const maxY = Math.max(result.maxHeight * 1.28, 0.1);
    const px = x => left + x / maxX * (width-left-right);
    const py = y => height-bottom - y / maxY * (height-top-bottom);
    const points = [];
    for (let i = 0; i <= 80; i += 1) {
      const t = result.flightTime * i / 80;
      const x = result.vx * t;
      const y = Math.max(0, result.vy0 * t - 0.5 * result.gravity * t * t);
      points.push((i ? 'L' : 'M') + fmt(px(x),2) + ' ' + fmt(py(y),2));
    }
    return '<div class="skp-concept-lab-metrics skp-concept-lab-metrics--three"><article><span>飞行时间</span><strong>' + fmt(result.flightTime,3) + '</strong><small>s</small></article><article><span>水平射程</span><strong>' + fmt(result.range,2) + '</strong><small>m</small></article><article><span>最大高度</span><strong>' + fmt(result.maxHeight,2) + '</strong><small>m</small></article></div>' +
      '<svg class="skp-concept-chart" viewBox="0 0 620 300" role="img" aria-labelledby="skp-mechanics-title skp-mechanics-desc">' +
      '<title id="skp-mechanics-title">抛体轨迹交互图</title><desc id="skp-mechanics-desc">抛体轨迹是抛物线；标记点显示当前进度 ' + fmt(result.progressPct,0) + '% 时的位置。忽略空气阻力且起落高度相同。</desc>' +
      '<line x1="' + left + '" y1="' + py(0) + '" x2="' + (width-right) + '" y2="' + py(0) + '" class="skp-concept-axis"/><path d="' + points.join(' ') + '" class="skp-concept-curve"/>' +
      '<line x1="' + px(result.x) + '" y1="' + py(0) + '" x2="' + px(result.x) + '" y2="' + py(result.y) + '" class="skp-concept-marker"/><circle cx="' + px(result.x) + '" cy="' + py(result.y) + '" r="6" class="skp-concept-current-point"/>' +
      '<text x="' + left + '" y="' + (height-12) + '">0 m</text><text x="' + (width-right) + '" y="' + (height-12) + '" text-anchor="end">' + fmt(result.range,1) + ' m</text><text x="' + (px(result.x)+8) + '" y="' + (py(result.y)-10) + '">当前点</text></svg>' +
      '<p class="skp-concept-lab-equation">T = 2v₀sinθ/g = ' + fmt(result.flightTime,3) + ' s；R = v₀²sin(2θ)/g = ' + fmt(result.range,2) + ' m；H = v₀²sin²θ/(2g) = ' + fmt(result.maxHeight,2) + ' m</p>' +
      '<p class="skp-concept-lab-explain">当前 t = ' + fmt(result.time,3) + ' s，位置 (x, y) = (' + fmt(result.x,2) + ', ' + fmt(result.y,2) + ') m；速度分量 vₓ = ' + fmt(result.vx,2) + ' m/s，vᵧ = ' + fmt(result.vy,2) + ' m/s。</p>';
  }

  function renderElectrochemOutput(result) {
    return '<div class="skp-concept-lab-metrics"><article><span>电池电势 E</span><strong>' + fmt(result.cellPotential,4) + '</strong><small>V</small></article><article><span>反应商 Q</span><strong>' + fmt(result.reactionQuotient,3) + '</strong><small>[Zn²⁺] / [Cu²⁺]</small></article></div>' +
      '<svg class="skp-concept-chart" viewBox="0 0 620 250" role="img" aria-labelledby="skp-electrochem-title skp-electrochem-desc">' +
      '<title id="skp-electrochem-title">锌铜原电池示意图</title><desc id="skp-electrochem-desc">左侧锌电极为阳极，发生氧化并释放电子；电子经外电路流向右侧铜阴极，盐桥中的离子迁移维持两侧电中性。</desc>' +
      '<rect x="76" y="88" width="172" height="122" rx="8" class="skp-concept-system-box"/><rect x="372" y="88" width="172" height="122" rx="8" class="skp-concept-system-box"/>' +
      '<path d="M140 54 V160 M480 54 V160" class="skp-concept-flow-line"/><path d="M140 54 H480" class="skp-concept-flow-work"/>' +
      '<path d="M305 54 l-12 -7 v14 z" class="skp-concept-arrowhead"/><text x="310" y="35" text-anchor="middle">电子 e⁻：Zn → Cu</text>' +
      '<rect x="140" y="118" width="18" height="70" class="skp-concept-split-test"/><rect x="462" y="118" width="18" height="70" class="skp-concept-split-validation"/>' +
      '<path d="M246 105 Q310 28 374 105" fill="none" stroke="#8bc8cf" stroke-width="9" stroke-linecap="round"/><text x="310" y="119" text-anchor="middle">盐桥</text>' +
      '<text x="162" y="226" text-anchor="middle">阳极（−）：Zn → Zn²⁺ + 2e⁻</text><text x="458" y="226" text-anchor="middle">阴极（+）：Cu²⁺ + 2e⁻ → Cu</text></svg>' +
      '<p class="skp-concept-lab-equation">能斯特方程：E = E° − (RT/nF) ln Q = 1.10 − (' + fmt(result.nernstFactor,5) + ') ln(' + fmt(result.reactionQuotient,3) + ') = ' + fmt(result.cellPotential,4) + ' V</p>' +
      '<p class="skp-concept-lab-explain">T = ' + fmt(result.temperatureK,2) + ' K，n = 2；[Zn²⁺] = ' + fmt(result.zincConcentration,2) + ' mol/L，[Cu²⁺] = ' + fmt(result.copperConcentration,2) + ' mol/L。按当前简化模型，增大反应商 Q 会降低电池电势。</p>';
  }

  function renderSolarOutput(result) {
    const centerX = 310, centerY = 145, rx = 210;
    const ry = rx * Math.sqrt(1 - result.eccentricity * result.eccentricity);
    const focusX = centerX - rx * result.eccentricity;
    const displayRadius = rx * result.radiusAU / result.semiMajorAxis;
    const planetX = focusX + displayRadius * Math.cos(result.phaseRad);
    const planetY = centerY - displayRadius * Math.sin(result.phaseRad);
    return '<div class="skp-concept-lab-metrics skp-concept-lab-metrics--three"><article><span>当前日心距离</span><strong>' + fmt(result.radiusAU,3) + '</strong><small>AU</small></article><article><span>轨道周期</span><strong>' + fmt(result.orbitalPeriodYears,3) + '</strong><small>年</small></article><article><span>近日点 / 远日点</span><strong>' + fmt(result.perihelionAU,2) + ' / ' + fmt(result.aphelionAU,2) + '</strong><small>AU</small></article></div>' +
      '<svg class="skp-concept-chart" viewBox="0 0 620 290" role="img" aria-labelledby="skp-solar-title skp-solar-desc">' +
      '<title id="skp-solar-title">开普勒椭圆轨道与太阳焦点</title><desc id="skp-solar-desc">椭圆中心与太阳焦点不同，太阳位于左侧焦点；行星位置由半长轴、偏心率和真近点角决定。轨道几何为等比例教学示意。</desc>' +
      '<ellipse cx="' + centerX + '" cy="' + centerY + '" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="#79d1c2" stroke-width="3"/>' +
      '<line x1="' + centerX + '" y1="' + centerY + '" x2="' + planetX + '" y2="' + planetY + '" class="skp-concept-marker"/>' +
      '<circle cx="' + focusX + '" cy="' + centerY + '" r="10" fill="#f1c17b"/><text x="' + focusX + '" y="' + (centerY+26) + '" text-anchor="middle">太阳（焦点）</text>' +
      '<circle cx="' + planetX + '" cy="' + planetY + '" r="7" class="skp-concept-current-point"/><text x="' + planetX + '" y="' + (planetY-14) + '" text-anchor="middle">行星</text>' +
      '<circle cx="' + centerX + '" cy="' + centerY + '" r="3" fill="#aac4d1"/><text x="' + (centerX+8) + '" y="' + (centerY+18) + '">椭圆中心</text></svg>' +
      '<p class="skp-concept-lab-equation">r = a(1−e²)/(1+e cosν) = ' + fmt(result.radiusAU,3) + ' AU；近日点 q = a(1−e) = ' + fmt(result.perihelionAU,3) + ' AU；远日点 Q = a(1+e) = ' + fmt(result.aphelionAU,3) + ' AU</p>' +
      '<p class="skp-concept-lab-explain">当前 ν = ' + fmt(result.phaseDeg,0) + '°。开普勒第三定律：P² = a³，因此 P = a<sup>3/2</sup> = ' + fmt(result.orbitalPeriodYears,3) + ' 年（太阳质量中心天体假设）。</p>';
  }

  function renderOutput(topicId, result) {
    if (topicId === 'functions') return renderFunctionsOutput(result);
    if (topicId === 'mechanics') return renderMechanicsOutput(result);
    if (topicId === 'electrochem') return renderElectrochemOutput(result);
    if (topicId === 'solar') return renderSolarOutput(result);
    return base.renderOutput(topicId, result);
  }

  function render(topicId) {
    let html = '';
    if (topicId === 'functions') html = renderFunctions();
    else if (topicId === 'mechanics') html = renderMechanics();
    else if (topicId === 'electrochem') html = renderElectrochem();
    else if (topicId === 'solar') html = renderSolar();
    else return base.render(topicId);
    return html.replace('data-concept-lab ', 'data-concept-topic="' + topicId + '" data-concept-lab ');
  }

  function update(rootElement, topicId) {
    const values = {};
    rootElement.querySelectorAll('[data-concept-field]').forEach(field => {
      values[field.dataset.conceptField] = field.type === 'checkbox' ? field.checked : Number(field.value);
    });
    const result = calculate(topicId, values);
    rootElement.querySelectorAll('[data-concept-value]').forEach(node => {
      const key = node.dataset.conceptValue;
      const value = result[key];
      if (value === undefined) return;
      if (key === 'progressPct') node.textContent = fmt(value, 0) + '%';
      else if (key === 'zincConcentration' || key === 'copperConcentration' || key === 'semiMajorAxis' || key === 'eccentricity') node.textContent = fmt(value, 2);
      else if (key === 'slope' || key === 'intercept' || key === 'x' || key === 'gravity') node.textContent = fmt(value, 1);
      else node.textContent = fmt(value, 0);
    });
    const output = rootElement.querySelector('[data-concept-output]');
    if (output) output.innerHTML = renderOutput(topicId, result);
    return result;
  }

  function mount(container) {
    const rootElement = container && container.querySelector ? container.querySelector('[data-concept-lab]') : null;
    if (!rootElement || rootElement.dataset.conceptMounted === 'true') return false;
    const topicId = rootElement.dataset.conceptTopic;
    if (NEW_TOPICS.includes(topicId)) {
      rootElement.dataset.conceptMounted = 'true';
      rootElement.addEventListener('input', event => {
        if (event.target && event.target.matches('[data-concept-field]')) update(rootElement, topicId);
      });
      update(rootElement, topicId);
      return true;
    }
    return base.mount(container);
  }

  root.PennyScienceConceptLabs = Object.freeze({
    version: '1.1.0',
    topicIds: TOPICS,
    calculate,
    render,
    renderOutput,
    mount
  });
})(typeof window !== 'undefined' ? window : globalThis);
