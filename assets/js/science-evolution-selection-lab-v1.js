/* Penny Science evolution and natural selection lab v1
 * Deterministic diploid selection + symmetric mutation model.
 * Teaching model only: no real organism data, network calls, or learner-data storage.
 */
(function (root) {
  'use strict';

  const VERSION = '1.0.0';
  const DEFAULTS = Object.freeze({
    initialA: 0.35,
    selection: 0.2,
    mutation: 0.001,
    shiftGeneration: 35,
    generations: 80
  });
  const LIMITS = Object.freeze({
    initialA: [0.05, 0.95],
    selection: [0, 0.5],
    mutation: [0, 0.02],
    shiftGeneration: [5, 120],
    generations: [20, 120]
  });

  function validate(input) {
    const settings = {};
    Object.keys(DEFAULTS).forEach(function (key) {
      const value = input && input[key] !== undefined ? Number(input[key]) : DEFAULTS[key];
      if (!Number.isFinite(value) || value < LIMITS[key][0] || value > LIMITS[key][1]) {
        throw new RangeError(key + ' 超出允许范围。');
      }
      settings[key] = key === 'shiftGeneration' || key === 'generations' ? Math.round(value) : value;
    });
    if (settings.shiftGeneration < 5 || settings.generations < 20) {
      throw new RangeError('世代数和环境变化位置不符合范围。');
    }
    return settings;
  }

  function genotypeFrequencies(p) {
    const q = 1 - p;
    return Object.freeze({ AA: p * p, Aa: 2 * p * q, aa: q * q });
  }

  function step(p, selection, mutation, favorsA) {
    const genotype = genotypeFrequencies(p);
    const disadvantage = 1 - selection;
    const fitness = favorsA
      ? { AA: 1, Aa: 1 - selection / 2, aa: disadvantage }
      : { AA: disadvantage, Aa: 1 - selection / 2, aa: 1 };
    const weightedAA = genotype.AA * fitness.AA;
    const weightedAa = genotype.Aa * fitness.Aa;
    const weightedaa = genotype.aa * fitness.aa;
    const meanFitness = weightedAA + weightedAa + weightedaa;
    const pAfterSelection = (weightedAA + weightedAa / 2) / meanFitness;
    const pAfterMutation = pAfterSelection * (1 - mutation) + (1 - pAfterSelection) * mutation;
    return {
      next: Math.max(0, Math.min(1, pAfterMutation)),
      meanFitness,
      pAfterSelection,
      genotype
    };
  }

  function simulate(input) {
    const settings = validate(input || {});
    let p = settings.initialA;
    const rows = [{
      generation: 0,
      pA: p,
      pFavored: p,
      heterozygosity: 2 * p * (1 - p),
      meanFitness: 1,
      favorsA: true
    }];

    for (let generation = 1; generation <= settings.generations; generation += 1) {
      const favorsA = generation < settings.shiftGeneration;
      const result = step(p, settings.selection, settings.mutation, favorsA);
      p = result.next;
      rows.push({
        generation,
        pA: p,
        pFavored: favorsA ? p : 1 - p,
        heterozygosity: 2 * p * (1 - p),
        meanFitness: result.meanFitness,
        favorsA
      });
    }

    const final = rows[rows.length - 1];
    const genotype = genotypeFrequencies(final.pA);
    return Object.freeze({
      version: VERSION,
      settings: Object.freeze(settings),
      rows: Object.freeze(rows.map(row => Object.freeze(row))),
      final: Object.freeze({
        pA: final.pA,
        pA: final.pA,
        pFavored: final.pFavored,
        heterozygosity: final.heterozygosity,
        meanFitness: final.meanFitness,
        genotype
      }),
      environmentChanged: settings.shiftGeneration <= settings.generations
    });
  }

  function chartMarkup(result) {
    const width = 760;
    const height = 310;
    const left = 58;
    const right = 28;
    const top = 34;
    const bottom = 48;
    const maxGeneration = result.settings.generations;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const x = generation => left + generation / maxGeneration * plotWidth;
    const y = frequency => top + (1 - frequency) * plotHeight;
    const path = result.rows.map((row, index) =>
      (index ? 'L' : 'M') + x(row.generation).toFixed(2) + ' ' + y(row.pA).toFixed(2)
    ).join(' ');
    const grid = [0, 0.25, 0.5, 0.75, 1].map(value => {
      const py = y(value);
      return '<line class="pel-grid" x1="' + left + '" y1="' + py.toFixed(2) + '" x2="' + (width - right) +
        '" y2="' + py.toFixed(2) + '"/><text class="pel-tick" x="' + (left - 9) + '" y="' +
        (py + 4).toFixed(2) + '" text-anchor="end">' + value.toFixed(2) + '</text>';
    }).join('');
    const shiftX = x(Math.min(maxGeneration, result.settings.shiftGeneration));
    const marker = result.environmentChanged
      ? '<line class="pel-shift" x1="' + shiftX.toFixed(2) + '" y1="' + top + '" x2="' + shiftX.toFixed(2) +
        '" y2="' + (top + plotHeight) + '"/><text class="pel-shift-label" x="' +
        Math.min(width - right - 4, shiftX + 6).toFixed(2) + '" y="18">环境变化 · 第 ' +
        result.settings.shiftGeneration + ' 代</text>'
      : '<text class="pel-shift-label" x="' + (width - right) + '" y="18" text-anchor="end">本次模拟尚未达到环境变化代数</text>';
    const finalX = x(maxGeneration);
    const finalY = y(result.final.pA);
    return '<svg class="pel-chart" viewBox="0 0 ' + width + ' ' + height +
      '" role="img" aria-labelledby="pel-chart-title pel-chart-desc">' +
      '<title id="pel-chart-title">等位基因 A 频率随世代变化</title>' +
      '<desc id="pel-chart-desc">蓝色曲线表示等位基因 A 的频率，虚线表示环境变化时点。环境变化前 A 更有利，变化后 a 更有利。</desc>' +
      grid + marker +
      '<line class="pel-axis" x1="' + left + '" y1="' + (top + plotHeight) + '" x2="' + (width - right) + '" y2="' + (top + plotHeight) + '"/>' +
      '<path class="pel-line" d="' + path + '"/>' +
      '<circle class="pel-final" cx="' + finalX.toFixed(2) + '" cy="' + finalY.toFixed(2) + '" r="5"><title>最终 A 频率 ' + result.final.pA.toFixed(4) + '</title></circle>' +
      '<text class="pel-tick" x="' + left + '" y="' + (height - 18) + '" text-anchor="start">第 0 代</text>' +
      '<text class="pel-tick" x="' + (width - right) + '" y="' + (height - 18) + '" text-anchor="end">第 ' + maxGeneration + ' 代</text>' +
      '<text class="pel-axis-label" x="14" y="' + (top + 4) + '">A 等位基因频率</text>' +
      '<text class="pel-axis-label" x="' + (left + plotWidth / 2) + '" y="' + (height - 2) + '" text-anchor="middle">世代</text>' +
      '</svg>';
  }

  function insightText(result) {
    const before = result.rows.find(row => row.generation === Math.min(result.settings.shiftGeneration - 1, result.settings.generations));
    const final = result.final.pA;
    if (result.environmentChanged && before) {
      const change = final - before.pA;
      return change < -0.01
        ? '环境变化后，a 等位基因获得选择优势，A 的频率开始下降。演化不是朝固定“更高级”方向前进，而是种群遗传频率随环境条件改变。'
        : change > 0.01
          ? '虽然环境已变化，但 A 仍有较高频率或突变输入影响轨迹；选择不会让已有变异瞬间消失，群体变化需要世代累积。'
          : '环境变化已发生，但当前选择强度、突变率与剩余世代数下，A 频率变化较小。请调整参数观察不同机制的相对作用。';
    }
    return '当前模拟中 A 是有利等位基因。选择会提高其频率；突变可持续引入另一种变异。若尚未到达环境变化代数，优势关系不会自动翻转。';
  }

  function render() {
    const result = simulate(DEFAULTS);
    const controls = [
      ['initialA', '初始 A 等位基因频率', 0.05, 0.95, 0.01, result.settings.initialA, 2],
      ['selection', '选择强度 s', 0, 0.5, 0.01, result.settings.selection, 2],
      ['mutation', '对称突变率 μ', 0, 0.02, 0.001, result.settings.mutation, 3],
      ['shiftGeneration', '环境变化发生代数', 5, 120, 1, result.settings.shiftGeneration, 0],
      ['generations', '模拟总世代数', 20, 120, 1, result.settings.generations, 0]
    ];
    const controlMarkup = controls.map(([key, label, min, max, stepValue, value, digits]) =>
      '<label class="pel-control"><span>' + label + '<output data-evolution-label="' + key + '">' +
      Number(value).toFixed(digits) + '</output></span><input type="range" min="' + min + '" max="' + max +
      '" step="' + stepValue + '" value="' + value + '" data-evolution-field="' + key +
      '" aria-label="' + label + '"></label>'
    ).join('');
    return '<section class="pel-lab" data-evolution-lab aria-labelledby="pel-title">' +
      '<header class="pel-head"><div><span class="pel-kicker">BIOLOGY / NATURAL SELECTION SIMULATOR</span>' +
      '<h5 id="pel-title">自然选择与环境变化实验室</h5>' +
      '<p>从等位基因频率出发，调节选择压力与突变率，观察环境条件改变后种群遗传组成如何跨世代响应。</p></div>' +
      '<span class="pel-badge">理想化群体模型 · 本地模拟</span></header>' +
      '<div class="pel-principles"><span><i class="pel-dot pel-dot--selection"></i>可遗传变异</span>' +
      '<span><i class="pel-dot pel-dot--fitness"></i>差异繁殖成功</span>' +
      '<span><i class="pel-dot pel-dot--mutation"></i>突变引入变异</span></div>' +
      '<div class="pel-layout"><div class="pel-chart-panel"><div class="pel-panel-heading"><b>A 等位基因频率轨迹</b>' +
      '<span>环境变化前：A 有利 · 环境变化后：a 有利</span></div><div data-evolution-chart>' +
      chartMarkup(result) + '</div></div><div class="pel-control-panel"><div class="pel-panel-heading"><b>进化参数控制台</b><small>变化后自动重算</small></div>' +
      controlMarkup + '<button type="button" class="pel-reset" data-evolution-reset>恢复默认参数</button></div></div>' +
      '<div class="pel-metrics"><article><span>最终 A 等位基因频率</span><strong data-evolution-pA>' + result.final.pA.toFixed(3) + '</strong><small>p(A)</small></article>' +
      '<article><span>最终杂合度</span><strong data-evolution-heterozygosity>' + result.final.heterozygosity.toFixed(3) + '</strong><small>2pq · 群体遗传变异指标</small></article>' +
      '<article><span>AA 基因型频率</span><strong data-evolution-aa>' + result.final.genotype.AA.toFixed(3) + '</strong><small>在 Hardy–Weinberg 假设下由 p² 得到</small></article>' +
      '<article><span>aa 基因型频率</span><strong data-evolution-rr>' + result.final.genotype.aa.toFixed(3) + '</strong><small>由 q² 得到</small></article></div>' +
      '<p class="pel-insight" data-evolution-insight aria-live="polite">' + insightText(result) + '</p>' +
      '<details class="pel-boundary"><summary>模型假设与边界</summary>' +
      '<p>这是确定性的二倍体、单基因座教学模型。每代先按 Hardy–Weinberg 频率计算 AA、Aa、aa，再按加性显性简化适合度执行选择，最后执行 A↔a 对称突变。环境变化时，有利等位基因从 A 切换为 a。</p>' +
      '<p>模型假设大群体随机交配，忽略遗传漂变、基因流、年龄结构、空间结构、连锁、多基因性状和非随机交配；选择系数是教学参数，不对应某个真实物种。群体适合度和等位基因频率不能直接推出个体“为了适应而改变”。</p></details>' +
      '</section>';
  }

  function mount(container) {
    const panel = container && container.querySelector ? container.querySelector('[data-evolution-lab]') : null;
    if (!panel || panel.dataset.evolutionMounted === 'true') return false;
    panel.dataset.evolutionMounted = 'true';
    const readSettings = () => {
      const input = {};
      Object.keys(DEFAULTS).forEach(key => {
        input[key] = Number(panel.querySelector('[data-evolution-field="' + key + '"]').value);
      });
      return input;
    };
    const update = () => {
      const result = simulate(readSettings());
      panel.querySelector('[data-evolution-chart]').innerHTML = chartMarkup(result);
      panel.querySelector('[data-evolution-pA]').textContent = result.final.pA.toFixed(3);
      panel.querySelector('[data-evolution-heterozygosity]').textContent = result.final.heterozygosity.toFixed(3);
      panel.querySelector('[data-evolution-aa]').textContent = result.final.genotype.AA.toFixed(3);
      panel.querySelector('[data-evolution-rr]').textContent = result.final.genotype.aa.toFixed(3);
      panel.querySelector('[data-evolution-insight]').textContent = insightText(result);
      Object.keys(DEFAULTS).forEach(key => {
        const field = panel.querySelector('[data-evolution-field="' + key + '"]');
        const output = panel.querySelector('[data-evolution-label="' + key + '"]');
        const digits = key === 'shiftGeneration' || key === 'generations' ? 0 : (key === 'mutation' ? 3 : 2);
        output.textContent = Number(field.value).toFixed(digits);
        field.setAttribute('aria-valuetext', output.textContent);
      });
      return result;
    };
    panel.addEventListener('input', event => {
      if (event.target && event.target.matches('[data-evolution-field]')) update();
    });
    panel.addEventListener('click', event => {
      if (!event.target.closest('[data-evolution-reset]')) return;
      Object.keys(DEFAULTS).forEach(key => {
        panel.querySelector('[data-evolution-field="' + key + '"]').value = DEFAULTS[key];
      });
      update();
    });
    update();
    return true;
  }

  root.PennyScienceEvolutionLab = Object.freeze({
    version: VERSION,
    defaults: DEFAULTS,
    limits: LIMITS,
    genotypeFrequencies,
    step,
    simulate,
    chartMarkup,
    render,
    mount
  });
})(window);
