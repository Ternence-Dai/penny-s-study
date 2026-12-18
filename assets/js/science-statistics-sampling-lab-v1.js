/* Penny Science sampling investigation v1
 * A transparent, deterministic synthetic population for teaching sampling bias.
 * No learner data, network requests, persistence, or claims about a real population.
 */
(function (root) {
  'use strict';

  const VERSION = '1.0.0';
  const MIN_SAMPLE = 10;
  const MAX_SAMPLE = 120;
  const DEFAULT_REPETITIONS = 500;
  const TARGET_MEAN = 50;

  function makePopulation() {
    const groupA = Array.from({ length: 600 }, function (_, index) {
      return 40 + ((index % 20) - 9.5) * 0.8;
    });
    const groupB = Array.from({ length: 400 }, function (_, index) {
      return 65 + ((index % 20) - 9.5) * 0.8;
    });
    return Object.freeze({
      all: Object.freeze(groupA.concat(groupB)),
      convenience: Object.freeze(groupB),
      groupA: Object.freeze(groupA),
      groupB: Object.freeze(groupB)
    });
  }

  const POPULATION = makePopulation();

  function mean(values) {
    if (!Array.isArray(values) || !values.length) return null;
    return values.reduce(function (sum, value) { return sum + value; }, 0) / values.length;
  }

  function standardDeviation(values) {
    if (!Array.isArray(values) || values.length < 2) return 0;
    const center = mean(values);
    const sumSquares = values.reduce(function (sum, value) {
      return sum + Math.pow(value - center, 2);
    }, 0);
    return Math.sqrt(sumSquares / (values.length - 1));
  }

  function mulberry32(seed) {
    let state = Number(seed) >>> 0;
    return function () {
      state = (state + 0x6D2B79F5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawSample(frame, sampleSize, random) {
    const indexes = new Uint16Array(frame.length);
    for (let index = 0; index < frame.length; index += 1) indexes[index] = index;
    let total = 0;
    let totalSquares = 0;
    for (let index = 0; index < sampleSize; index += 1) {
      const selected = index + Math.floor(random() * (frame.length - index));
      const temporary = indexes[index];
      indexes[index] = indexes[selected];
      indexes[selected] = temporary;
      const value = frame[indexes[index]];
      total += value;
      totalSquares += value * value;
    }
    const sampleMean = total / sampleSize;
    const variance = sampleSize > 1
      ? Math.max(0, (totalSquares - (total * total) / sampleSize) / (sampleSize - 1))
      : 0;
    return { mean: sampleMean, standardDeviation: Math.sqrt(variance) };
  }

  function validateOptions(options) {
    const strategy = options && options.strategy === 'convenience' ? 'convenience' : 'srs';
    const sampleSize = Math.round(Number(options && options.sampleSize));
    const repetitions = Math.round(Number(options && options.repetitions));
    const seed = Math.round(Number(options && options.seed));
    if (!Number.isFinite(sampleSize) || sampleSize < MIN_SAMPLE || sampleSize > MAX_SAMPLE) {
      throw new RangeError('样本量必须在 10 到 120 之间。');
    }
    if (!Number.isFinite(repetitions) || repetitions < 100 || repetitions > 1000 || repetitions % 100 !== 0) {
      throw new RangeError('模拟次数必须为 100 到 1000 之间的 100 倍数。');
    }
    if (!Number.isFinite(seed)) throw new TypeError('随机种子必须是有效数字。');
    const frameSize = strategy === 'srs' ? POPULATION.all.length : POPULATION.convenience.length;
    if (sampleSize >= frameSize) throw new RangeError('样本量必须小于抽样框容量。');
    return { strategy, sampleSize, repetitions, seed: seed >>> 0 };
  }

  function simulate(options) {
    const settings = validateOptions(options || {});
    const frame = settings.strategy === 'srs' ? POPULATION.all : POPULATION.convenience;
    const random = mulberry32(settings.seed);
    const sampleMeans = [];
    let covered = 0;

    for (let repetition = 0; repetition < settings.repetitions; repetition += 1) {
      const sample = drawSample(frame, settings.sampleSize, random);
      sampleMeans.push(sample.mean);
      const correction = Math.sqrt((frame.length - settings.sampleSize) / (frame.length - 1));
      const margin = 1.96 * sample.standardDeviation / Math.sqrt(settings.sampleSize) * correction;
      if (TARGET_MEAN >= sample.mean - margin && TARGET_MEAN <= sample.mean + margin) covered += 1;
    }

    const average = mean(sampleMeans);
    const spread = standardDeviation(sampleMeans);
    return Object.freeze({
      version: VERSION,
      strategy: settings.strategy,
      sampleSize: settings.sampleSize,
      repetitions: settings.repetitions,
      seed: settings.seed,
      targetMean: TARGET_MEAN,
      frameSize: frame.length,
      meanOfMeans: average,
      bias: average - TARGET_MEAN,
      spread: spread,
      coverage: covered / settings.repetitions,
      sampleMeans: Object.freeze(sampleMeans)
    });
  }

  function histogram(values, target, bins) {
    const binCount = Number.isInteger(bins) ? Math.max(8, Math.min(32, bins)) : 20;
    const minimum = Math.min.apply(null, values.concat([target]));
    const maximum = Math.max.apply(null, values.concat([target]));
    const span = Math.max(1, maximum - minimum);
    const padding = Math.max(0.35, span * 0.07);
    const min = minimum - padding;
    const max = maximum + padding;
    const counts = new Array(binCount).fill(0);
    values.forEach(function (value) {
      const index = Math.min(binCount - 1, Math.max(0, Math.floor((value - min) / (max - min) * binCount)));
      counts[index] += 1;
    });
    return { min, max, counts, binWidth: (max - min) / binCount };
  }

  function chartMarkup(result) {
    const width = 760;
    const height = 290;
    const left = 58;
    const right = 24;
    const top = 30;
    const bottom = 54;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const chart = histogram(result.sampleMeans, result.targetMean, 22);
    const maxCount = Math.max.apply(null, chart.counts.concat([1]));
    const x = function (value) {
      return left + (value - chart.min) / (chart.max - chart.min) * plotWidth;
    };
    const y = function (count) {
      return top + plotHeight - count / maxCount * plotHeight;
    };
    const bars = chart.counts.map(function (count, index) {
      const barWidth = plotWidth / chart.counts.length;
      const barHeight = plotHeight - (y(count) - top);
      return '<rect class="psl-bar" x="' + (left + index * barWidth + 1).toFixed(2) +
        '" y="' + y(count).toFixed(2) + '" width="' + Math.max(1, barWidth - 2).toFixed(2) +
        '" height="' + Math.max(0, barHeight).toFixed(2) + '"><title>' +
        count + ' 次模拟的样本均值落在该区间</title></rect>';
    }).join('');
    const guide = [0, 1, 2, 3].map(function (step) {
      const value = maxCount * step / 3;
      const py = y(value);
      return '<line class="psl-gridline" x1="' + left + '" y1="' + py.toFixed(2) +
        '" x2="' + (width - right) + '" y2="' + py.toFixed(2) + '"/>' +
        '<text class="psl-tick" x="' + (left - 9) + '" y="' + (py + 4).toFixed(2) +
        '" text-anchor="end">' + Math.round(value) + '</text>';
    }).join('');
    const targetX = x(result.targetMean);
    const averageX = x(result.meanOfMeans);
    return '<svg class="psl-chart" viewBox="0 0 ' + width + ' ' + height +
      '" role="img" aria-labelledby="psl-chart-title psl-chart-desc">' +
      '<title id="psl-chart-title">样本均值抽样分布</title>' +
      '<desc id="psl-chart-desc">柱形表示重复抽样得到的样本均值频数。蓝色竖线为总体真实均值，橙色虚线为模拟样本均值的平均值。</desc>' +
      guide + bars +
      '<line class="psl-target" x1="' + targetX.toFixed(2) + '" y1="' + top +
      '" x2="' + targetX.toFixed(2) + '" y2="' + (top + plotHeight) + '"/>' +
      '<line class="psl-average" x1="' + averageX.toFixed(2) + '" y1="' + top +
      '" x2="' + averageX.toFixed(2) + '" y2="' + (top + plotHeight) + '"/>' +
      '<text class="psl-mark-label" x="' + Math.min(width - right - 4, Math.max(left + 4, targetX + 6)).toFixed(2) +
      '" y="17">总体均值 ' + result.targetMean.toFixed(1) + '</text>' +
      '<text class="psl-mark-label psl-mark-label--average" x="' +
      Math.min(width - right - 4, Math.max(left + 4, averageX + 6)).toFixed(2) +
      '" y="29">样本均值 ' + result.meanOfMeans.toFixed(2) + '</text>' +
      '<line class="psl-axis" x1="' + left + '" y1="' + (top + plotHeight) +
      '" x2="' + (width - right) + '" y2="' + (top + plotHeight) + '"/>' +
      '<text class="psl-tick" x="' + left + '" y="' + (height - 23) + '" text-anchor="start">' + chart.min.toFixed(1) + '</text>' +
      '<text class="psl-tick" x="' + (width - right) + '" y="' + (height - 23) + '" text-anchor="end">' + chart.max.toFixed(1) + '</text>' +
      '<text class="psl-axis-label" x="' + (left + plotWidth / 2) + '" y="' + (height - 5) +
      '" text-anchor="middle">样本均值（合成单位）</text></svg>';
  }

  function formatSigned(value) {
    return (value > 0 ? '+' : '') + value.toFixed(2);
  }

  function render() {
    return '<section class="psl-lab" data-sampling-lab aria-labelledby="psl-title">' +
      '<header class="psl-head"><div><span class="psl-kicker">STATISTICS / SAMPLING EXPERIMENT</span>' +
      '<h5 id="psl-title">抽样偏差实验室</h5>' +
      '<p>同一个合成总体，换一种抽样方式，结论可能相差多远？调整样本量并重复抽样，亲眼观察抽样误差与选择偏差。</p></div>' +
      '<span class="psl-badge">本地模拟 · 无外部数据</span></header>' +
      '<div class="psl-population"><div><small>已知总体均值</small><strong>50.0</strong><span>总体 N = 1,000</span></div>' +
      '<div class="psl-population-mix"><span><i class="psl-dot psl-dot--a"></i>A 组 · 600 人 · 均值 40</span>' +
      '<span><i class="psl-dot psl-dot--b"></i>B 组 · 400 人 · 均值 65</span></div></div>' +
      '<fieldset class="psl-strategies"><legend>选择抽样设计</legend>' +
      '<button type="button" data-sampling-strategy="srs" aria-pressed="true"><b>01</b><strong>简单随机抽样</strong><small>从完整总体随机抽取</small></button>' +
      '<button type="button" data-sampling-strategy="convenience" aria-pressed="false"><b>02</b><strong>便利抽样</strong><small>只从 B 组招募样本</small></button></fieldset>' +
      '<div class="psl-controls"><label><span>每次样本量 <output data-sampling-size-label>30</output></span>' +
      '<input type="range" min="10" max="120" step="5" value="30" data-sampling-size aria-label="每次抽样的样本量"></label>' +
      '<label><span>重复抽样次数 <output data-sampling-repetitions-label>500</output></span>' +
      '<input type="range" min="100" max="1000" step="100" value="500" data-sampling-repetitions aria-label="重复抽样次数"></label>' +
      '<div class="psl-actions"><button type="button" data-sampling-run>运行模拟</button>' +
      '<button type="button" data-sampling-next>换一批随机结果</button></div></div>' +
      '<p class="psl-status" data-sampling-status role="status" aria-live="polite">正在准备模拟……</p>' +
      '<div class="psl-metrics" aria-live="polite">' +
      '<article><span>重复样本均值</span><strong data-sampling-mean>—</strong><small>模拟抽样均值的平均数</small></article>' +
      '<article><span>估计偏差</span><strong data-sampling-bias>—</strong><small>样本均值 − 总体真实均值</small></article>' +
      '<article><span>抽样分布标准差</span><strong data-sampling-spread>—</strong><small>重复抽样均值的离散程度</small></article>' +
      '<article><span>近似 95% 区间覆盖率</span><strong data-sampling-coverage>—</strong><small>区间是否包含总体均值</small></article></div>' +
      '<div class="psl-chart-card"><div class="psl-chart-heading"><div><b>样本均值抽样分布</b><small data-sampling-chart-caption>每根柱代表一段样本均值区间</small></div>' +
      '<span><i class="psl-legend-target"></i>总体均值 <i class="psl-legend-average"></i>样本均值</span></div>' +
      '<div data-sampling-chart><div class="psl-empty">运行模拟后生成抽样分布图。</div></div></div>' +
      '<p class="psl-insight" data-sampling-insight>模拟结果会在这里解释。</p>' +
      '<details class="psl-boundary"><summary>模拟设定与统计边界</summary><p>这里使用明确标注的合成有限总体：A 组 600 个观测值，均值 40；B 组 400 个观测值，均值 65；总体均值因此为 50。简单随机抽样从 1,000 个观测中不放回抽取；便利抽样只从 B 组的 400 个观测中不放回抽取。它用于区分随机抽样误差与抽样框选择偏差，不代表任何现实人群。</p>' +
      '<p>区间覆盖率采用正态近似和有限总体修正，属于教学模拟指标，不是对所有抽样分布都精确的 95% 保证。真实研究还需要设计合理的抽样框、非应答分析、测量误差评估及适用的区间方法。</p></details>' +
      '</section>';
  }

  function explain(result) {
    if (result.strategy === 'convenience') {
      return '你只从 B 组抽样，但目标是估计 A、B 两组合成的总体。重复次数再多，也只会更稳定地估计 B 组附近的均值；增加样本量能降低随机波动，却不能消除抽样框造成的系统偏差。';
    }
    return '简单随机抽样覆盖完整总体。单次样本均值仍会波动，但重复抽样的均值应围绕总体真实均值 50.0 分布；增大样本量通常会缩小抽样分布的离散程度。';
  }

  function mount(container) {
    const panel = container && container.querySelector ? container.querySelector('[data-sampling-lab]') : null;
    if (!panel || panel.dataset.samplingMounted === 'true') return false;
    panel.dataset.samplingMounted = 'true';
    const sizeInput = panel.querySelector('[data-sampling-size]');
    const repetitionsInput = panel.querySelector('[data-sampling-repetitions]');
    const sizeLabel = panel.querySelector('[data-sampling-size-label]');
    const repetitionsLabel = panel.querySelector('[data-sampling-repetitions-label]');
    const status = panel.querySelector('[data-sampling-status]');
    const metricMean = panel.querySelector('[data-sampling-mean]');
    const metricBias = panel.querySelector('[data-sampling-bias]');
    const metricSpread = panel.querySelector('[data-sampling-spread]');
    const metricCoverage = panel.querySelector('[data-sampling-coverage]');
    const chart = panel.querySelector('[data-sampling-chart]');
    const insight = panel.querySelector('[data-sampling-insight]');
    let strategy = 'srs';
    let seed = 20261218;

    function run(nextSeed) {
      if (Number.isFinite(nextSeed)) seed = nextSeed >>> 0;
      const result = simulate({
        strategy,
        sampleSize: Number(sizeInput.value),
        repetitions: Number(repetitionsInput.value),
        seed
      });
      metricMean.textContent = result.meanOfMeans.toFixed(2);
      metricBias.textContent = formatSigned(result.bias);
      metricSpread.textContent = result.spread.toFixed(2);
      metricCoverage.textContent = (result.coverage * 100).toFixed(1) + '%';
      chart.innerHTML = chartMarkup(result);
      insight.textContent = explain(result);
      status.textContent = (strategy === 'srs' ? '简单随机抽样' : '便利抽样') +
        ' · 抽样框 N=' + result.frameSize + ' · 每次 n=' + result.sampleSize +
        ' · 重复 ' + result.repetitions + ' 次 · 随机种子 ' + result.seed;
      return result;
    }

    panel.addEventListener('input', function (event) {
      if (event.target === sizeInput) sizeLabel.textContent = sizeInput.value;
      if (event.target === repetitionsInput) repetitionsLabel.textContent = repetitionsInput.value;
    });
    panel.addEventListener('change', function (event) {
      if (event.target === sizeInput || event.target === repetitionsInput) run();
    });
    panel.addEventListener('click', function (event) {
      const strategyButton = event.target.closest('[data-sampling-strategy]');
      if (strategyButton) {
        strategy = strategyButton.dataset.samplingStrategy === 'convenience' ? 'convenience' : 'srs';
        panel.querySelectorAll('[data-sampling-strategy]').forEach(function (button) {
          button.setAttribute('aria-pressed', String(button === strategyButton));
        });
        run();
        return;
      }
      if (event.target.closest('[data-sampling-run]')) {
        run();
        return;
      }
      if (event.target.closest('[data-sampling-next]')) {
        run((seed + 1) >>> 0);
      }
    });

    run(seed);
    return true;
  }

  root.PennyScienceSamplingLab = Object.freeze({
    version: VERSION,
    targetMean: TARGET_MEAN,
    population: POPULATION,
    mean,
    standardDeviation,
    simulate,
    histogram,
    chartMarkup,
    render,
    mount
  });
})(window);
