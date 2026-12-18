/* Penny Science Calculus Tangent Lab v1
 * Local-first secant-to-tangent investigation for quadratic functions.
 * No network, learner-data storage, or remote computation.
 */
(function (root) {
  'use strict';

  const VERSION = '1.0.0';
  const DEFAULTS = Object.freeze({ a: 0.8, b: 0.4, c: 0, x0: 0.5, h: 1 });
  const LIMITS = Object.freeze({
    a: [-1.5, 1.5], b: [-3, 3], c: [-2, 2],
    x0: [-2, 2], h: [0.05, 2]
  });

  function evaluate(a, b, c, x) {
    return a * x * x + b * x + c;
  }

  function compute(input) {
    const values = {};
    Object.keys(DEFAULTS).forEach(function (key) {
      const raw = input && input[key] !== undefined ? Number(input[key]) : DEFAULTS[key];
      if (!Number.isFinite(raw) || raw < LIMITS[key][0] || raw > LIMITS[key][1]) {
        throw new RangeError(key + ' 超出允许范围。');
      }
      values[key] = raw;
    });
    if (!(values.h > 0)) throw new RangeError('割线间隔 h 必须大于零。');

    const x0 = values.x0;
    const x1 = x0 + values.h;
    const y0 = evaluate(values.a, values.b, values.c, x0);
    const y1 = evaluate(values.a, values.b, values.c, x1);
    const derivative = 2 * values.a * x0 + values.b;
    const secant = (y1 - y0) / values.h;
    const signedError = secant - derivative;

    return Object.freeze({
      ...values,
      x1,
      y0,
      y1,
      derivative,
      secant,
      signedError,
      absoluteError: Math.abs(signedError),
      exactError: values.a * values.h,
      equation: 'f(x) = ' + values.a + 'x² + ' + values.b + 'x + ' + values.c,
      derivativeEquation: 'f′(x) = ' + (2 * values.a) + 'x + ' + values.b
    });
  }

  function format(value, digits) {
    const number = Number(value);
    const rounded = Math.abs(number) < Math.pow(10, -(digits || 3)) / 2 ? 0 : number;
    return rounded.toFixed(digits === undefined ? 3 : digits);
  }

  function chartMarkup(result) {
    const width = 760;
    const height = 330;
    const left = 54;
    const right = 24;
    const top = 32;
    const bottom = 48;
    const xMin = -4.5;
    const xMax = 4.5;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const x0 = result.x0;
    const x1 = result.x1;
    const y0 = result.y0;
    const y1 = result.y1;
    const tangent = result.derivative;
    const secant = result.secant;
    const curveValues = [];
    for (let index = 0; index <= 90; index += 1) {
      const x = xMin + (xMax - xMin) * index / 90;
      curveValues.push(evaluate(result.a, result.b, result.c, x));
    }
    const lineValues = [
      y0 + tangent * (xMin - x0),
      y0 + tangent * (xMax - x0),
      y0 + secant * (xMin - x0),
      y0 + secant * (xMax - x0)
    ];
    const allValues = curveValues.concat(lineValues, [0]);
    let yMin = Math.min.apply(null, allValues);
    let yMax = Math.max.apply(null, allValues);
    const padding = Math.max(1.2, (yMax - yMin) * 0.12);
    yMin -= padding;
    yMax += padding;
    const x = value => left + (value - xMin) / (xMax - xMin) * plotWidth;
    const y = value => top + (yMax - value) / (yMax - yMin) * plotHeight;
    const curve = curveValues.map((value, index) => {
      const xv = xMin + (xMax - xMin) * index / 90;
      return (index ? 'L' : 'M') + x(xv).toFixed(2) + ' ' + y(value).toFixed(2);
    }).join(' ');
    const axisY = y(0);
    const axisX = x(0);
    const zeroAxis = axisY >= top && axisY <= top + plotHeight
      ? '<line class="pcl-axis" x1="' + left + '" y1="' + axisY.toFixed(2) + '" x2="' + (width - right) + '" y2="' + axisY.toFixed(2) + '"/>'
      : '';
    const guides = [-4, -2, 0, 2, 4].map(value => {
      const px = x(value);
      return '<line class="pcl-grid" x1="' + px.toFixed(2) + '" y1="' + top + '" x2="' + px.toFixed(2) + '" y2="' + (top + plotHeight) + '"/>' +
        '<text class="pcl-tick" x="' + px.toFixed(2) + '" y="' + (height - 21) + '" text-anchor="middle">' + value + '</text>';
    }).join('');
    const secantYStart = y(y0 + secant * (xMin - x0));
    const secantYEnd = y(y0 + secant * (xMax - x0));
    const tangentYStart = y(y0 + tangent * (xMin - x0));
    const tangentYEnd = y(y0 + tangent * (xMax - x0));
    return '<svg class="pcl-chart" viewBox="0 0 ' + width + ' ' + height +
      '" role="img" aria-labelledby="pcl-chart-title pcl-chart-desc">' +
      '<title id="pcl-chart-title">函数曲线的割线逐步逼近切线</title>' +
      '<desc id="pcl-chart-desc">蓝色曲线是二次函数，橙色直线是从 x0 到 x0 加 h 的割线，绿色直线是 x0 处的切线。两个实心点为割线端点。</desc>' +
      guides + zeroAxis +
      '<line class="pcl-axis" x1="' + axisX.toFixed(2) + '" y1="' + top + '" x2="' + axisX.toFixed(2) + '" y2="' + (top + plotHeight) + '"/>' +
      '<path class="pcl-curve" d="' + curve + '"/>' +
      '<line class="pcl-secant" x1="' + x(xMin).toFixed(2) + '" y1="' + secantYStart.toFixed(2) +
      '" x2="' + x(xMax).toFixed(2) + '" y2="' + secantYEnd.toFixed(2) + '"/>' +
      '<line class="pcl-tangent" x1="' + x(xMin).toFixed(2) + '" y1="' + tangentYStart.toFixed(2) +
      '" x2="' + x(xMax).toFixed(2) + '" y2="' + tangentYEnd.toFixed(2) + '"/>' +
      '<line class="pcl-probe" x1="' + x(x0).toFixed(2) + '" y1="' + top + '" x2="' + x(x0).toFixed(2) +
      '" y2="' + (top + plotHeight) + '"/>' +
      '<line class="pcl-probe pcl-probe--next" x1="' + x(x1).toFixed(2) + '" y1="' + top + '" x2="' +
      x(x1).toFixed(2) + '" y2="' + (top + plotHeight) + '"/>' +
      '<circle class="pcl-point" cx="' + x(x0).toFixed(2) + '" cy="' + y(y0).toFixed(2) + '" r="6"><title>切点 x₀=' + format(x0, 2) + '</title></circle>' +
      '<circle class="pcl-point pcl-point--next" cx="' + x(x1).toFixed(2) + '" cy="' + y(y1).toFixed(2) + '" r="5"><title>第二点 x₀+h=' + format(x1, 2) + '</title></circle>' +
      '<text class="pcl-axis-label" x="' + (width - right) + '" y="' + (height - 4) + '" text-anchor="end">x</text>' +
      '<text class="pcl-axis-label" x="12" y="' + (top + 4) + '">f(x)</text>' +
      '<text class="pcl-chart-note" x="' + (left + 7) + '" y="17">x₀ = ' + format(x0, 2) + ' · h = ' + format(result.h, 2) + '</text>' +
      '</svg>';
  }

  function render() {
    const result = compute(DEFAULTS);
    const controls = [
      ['a', '二次项系数 a', -1.5, 1.5, 0.1, result.a],
      ['b', '一次项系数 b', -3, 3, 0.1, result.b],
      ['c', '常数项 c', -2, 2, 0.1, result.c],
      ['x0', '观察点 x₀', -2, 2, 0.1, result.x0],
      ['h', '割线间隔 h', 0.05, 2, 0.05, result.h]
    ];
    const controlsHtml = controls.map(([key, label, min, max, step, value]) =>
      '<label class="pcl-control"><span>' + label + '<output data-calculus-label="' + key + '">' +
      format(value, 2) + '</output></span><input type="range" min="' + min + '" max="' + max +
      '" step="' + step + '" value="' + value + '" data-calculus-field="' + key +
      '" aria-label="' + label + '"></label>'
    ).join('');
    return '<section class="pcl-lab" data-calculus-lab aria-labelledby="pcl-title">' +
      '<header class="pcl-head"><div><span class="pcl-kicker">CALCULUS / SECANT → TANGENT</span>' +
      '<h5 id="pcl-title">割线到切线：导数可视化实验室</h5>' +
      '<p>拖动观察点 x₀ 与间隔 h：看平均变化率如何逼近瞬时变化率，并把图像、公式和误差连在一起。</p></div>' +
      '<span class="pcl-badge">即时计算 · 本地运行</span></header>' +
      '<div class="pcl-equations"><div><small>当前函数</small><strong data-calculus-equation>' + result.equation + '</strong></div>' +
      '<div><small>解析导数</small><strong data-calculus-derivative-equation>' + result.derivativeEquation + '</strong></div></div>' +
      '<div class="pcl-layout"><div class="pcl-plot-panel"><div class="pcl-plot-heading"><b>函数、割线与切线</b>' +
      '<span><i class="pcl-legend-curve"></i>函数 <i class="pcl-legend-secant"></i>割线 <i class="pcl-legend-tangent"></i>切线</span></div>' +
      '<div data-calculus-chart>' + chartMarkup(result) + '</div></div>' +
      '<div class="pcl-control-panel"><div class="pcl-panel-heading"><b>参数控制台</b><small>调整模型与观察位置</small></div>' +
      controlsHtml +
      '<button type="button" class="pcl-reset" data-calculus-reset>恢复默认参数</button></div></div>' +
      '<div class="pcl-metrics">' +
      '<article><span>平均变化率（割线斜率）</span><strong data-calculus-secant>' + format(result.secant) + '</strong><small>[f(x₀+h) − f(x₀)] / h</small></article>' +
      '<article><span>瞬时变化率（导数）</span><strong data-calculus-derivative>' + format(result.derivative) + '</strong><small>f′(x₀) = 2ax₀ + b</small></article>' +
      '<article><span>近似误差</span><strong data-calculus-error>' + format(result.absoluteError) + '</strong><small>|割线斜率 − 导数|</small></article>' +
      '<article><span>切点函数值</span><strong data-calculus-value>' + format(result.y0) + '</strong><small>f(x₀)</small></article></div>' +
      '<p class="pcl-insight" data-calculus-insight>对于二次函数，向前差分的割线斜率与切线斜率之差满足 a·h；当 h 逐渐减小时，割线逼近切线。</p>' +
      '<details class="pcl-boundary"><summary>展开数学推导与模型边界</summary>' +
      '<p>平均变化率为 [f(x₀+h) − f(x₀)] / h。对 f(x)=ax²+bx+c 展开并约去 h，可得 2ax₀+b+ah；当 h→0，极限为 f′(x₀)=2ax₀+b。</p>' +
      '<p>本实验使用可导的二次多项式和正向差分 h&gt;0。它演示极限思想，不代表所有函数都处处可导；真实数据的差分还会受到采样间隔、噪声与测量分辨率影响。</p></details>' +
      '</section>';
  }

  function insightText(result) {
    if (result.absoluteError < 0.01) {
      return '当前 h 已很小，割线与切线斜率非常接近。注意：极限描述 h 趋近于 0 的过程，不要求把 h 设成 0。';
    }
    return '当前割线斜率比切线斜率' + (result.signedError > 0 ? '大 ' : '小 ') +
      format(result.absoluteError) + '。本模型中误差绝对值 = |a·h|；减小 h 会线性缩小前向差分误差。';
  }

  function mount(container) {
    const panel = container && container.querySelector ? container.querySelector('[data-calculus-lab]') : null;
    if (!panel || panel.dataset.calculusMounted === 'true') return false;
    panel.dataset.calculusMounted = 'true';
    const defaults = { ...DEFAULTS };
    const readValues = () => {
      const values = {};
      Object.keys(DEFAULTS).forEach(key => {
        values[key] = Number(panel.querySelector('[data-calculus-field="' + key + '"]').value);
      });
      return values;
    };
    const update = () => {
      const result = compute(readValues());
      panel.querySelector('[data-calculus-chart]').innerHTML = chartMarkup(result);
      panel.querySelector('[data-calculus-secant]').textContent = format(result.secant);
      panel.querySelector('[data-calculus-derivative]').textContent = format(result.derivative);
      panel.querySelector('[data-calculus-error]').textContent = format(result.absoluteError);
      panel.querySelector('[data-calculus-value]').textContent = format(result.y0);
      panel.querySelector('[data-calculus-equation]').textContent = result.equation;
      panel.querySelector('[data-calculus-derivative-equation]').textContent = result.derivativeEquation;
      Object.keys(DEFAULTS).forEach(key => {
        const field = panel.querySelector('[data-calculus-field="' + key + '"]');
        const output = panel.querySelector('[data-calculus-label="' + key + '"]');
        output.textContent = format(field.value, 2);
        field.setAttribute('aria-valuetext', format(field.value, 2));
      });
      panel.querySelector('[data-calculus-insight]').textContent = insightText(result);
      panel.querySelector('[data-calculus-insight]').setAttribute('aria-live', 'polite');
      return result;
    };
    panel.addEventListener('input', event => {
      if (event.target && event.target.matches('[data-calculus-field]')) update();
    });
    panel.addEventListener('click', event => {
      if (!event.target.closest('[data-calculus-reset]')) return;
      Object.keys(DEFAULTS).forEach(key => {
        panel.querySelector('[data-calculus-field="' + key + '"]').value = defaults[key];
      });
      update();
    });
    update();
    return true;
  }

  root.PennyScienceCalculusLab = Object.freeze({
    version: VERSION,
    defaults: DEFAULTS,
    limits: LIMITS,
    evaluate,
    compute,
    chartMarkup,
    render,
    mount
  });
})(window);
