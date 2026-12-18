/* Penny Science Lab · Interactive Function Lab
 * Browser-native parameter exploration for the mathematics/functions lesson.
 * No remote libraries, synthetic external claims, or persisted learner data.
 */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const X_MIN = -5;
  const X_MAX = 5;
  const Y_MIN = -10;
  const Y_MAX = 10;

  function render() {
    return '<section class="penny-function-lab" data-penny-function-lab aria-labelledby="penny-function-title">' +
      '<header class="penny-function-lab__header">' +
        '<div><span class="penny-function-lab__eyebrow">PARAMETER PLAYGROUND / MATH-01</span>' +
        '<h4 id="penny-function-title">函数实验台 · 改变参数，观察图像</h4>' +
        '<p>拖动系数 a 与常数 b，观察函数曲线、截距和特定输入值如何同步变化。</p></div>' +
        '<label class="penny-function-lab__model">函数模型<select data-function-model aria-label="选择函数模型"><option value="linear">一次函数 · y = ax + b</option><option value="quadratic">二次函数 · y = ax² + b</option></select></label>' +
      '</header>' +
      '<div class="penny-function-lab__layout">' +
        '<div class="penny-function-lab__plot-panel">' +
          '<div class="penny-function-lab__plot-top"><span>FUNCTION GRAPH / x ∈ [−5, 5]</span><strong data-function-equation>y = 1.0x + 0.0</strong></div>' +
          '<svg class="penny-function-lab__graph" viewBox="0 0 480 270" role="img" aria-label="函数图像坐标系，横轴为 x，纵轴为 y">' +
            '<defs><linearGradient id="penny-function-line" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2386c1"/><stop offset="1" stop-color="#18a89f"/></linearGradient></defs>' +
            '<g data-function-grid></g>' +
            '<path class="penny-function-lab__axis" d="M40 120H440 M240 20V220"/>' +
            '<path class="penny-function-lab__curve" data-function-curve d="M40 170L440 70"/>' +
            '<circle class="penny-function-lab__origin" cx="240" cy="120" r="4"/>' +
            '<text x="447" y="136">x</text><text x="250" y="17">y</text>' +
            '<text x="28" y="238">−5</text><text x="236" y="238">0</text><text x="432" y="238">5</text>' +
            '<text x="12" y="24">10</text><text x="18" y="224">−10</text>' +
          '</svg>' +
          '<div class="penny-function-lab__legend"><span><i></i>函数曲线</span><small>图像范围固定；超出显示范围的部分会被裁切。</small></div>' +
        '</div>' +
        '<div class="penny-function-lab__controls">' +
          '<div class="penny-function-lab__control"><div><label for="penny-function-a">参数 a <small data-function-a-value>1.0</small></label><span data-function-a-hint>控制直线斜率</span></div><input id="penny-function-a" type="range" min="-3" max="3" step="0.1" value="1" data-function-a aria-valuetext="1.0"></div>' +
          '<div class="penny-function-lab__control"><div><label for="penny-function-b">参数 b <small data-function-b-value>0.0</small></label><span>控制 y 轴截距 / 上下平移</span></div><input id="penny-function-b" type="range" min="-5" max="5" step="0.5" value="0" data-function-b aria-valuetext="0.0"></div>' +
          '<div class="penny-function-lab__metrics">' +
            '<article><span>y 轴截距</span><strong data-function-intercept>0.0</strong></article>' +
            '<article><span>f(2)</span><strong data-function-at-two>2.0</strong></article>' +
            '<article><span>原点处变化率</span><strong data-function-slope>1.0</strong></article>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="penny-function-lab__table-wrap"><div class="penny-function-lab__table-heading"><strong>输入—输出采样</strong><span>同一函数，不同输入值</span></div>' +
        '<table class="penny-function-lab__table"><thead><tr><th>x</th><th>−2</th><th>−1</th><th>0</th><th>1</th><th>2</th></tr></thead><tbody><tr><th>f(x)</th><td data-function-sample="-2">−2.0</td><td data-function-sample="-1">−1.0</td><td data-function-sample="0">0.0</td><td data-function-sample="1">1.0</td><td data-function-sample="2">2.0</td></tr></tbody></table>' +
      '</div>' +
      '<p class="penny-function-lab__status" data-function-status role="status" aria-live="polite">当前模型：一次函数。移动滑块即可重新计算。</p>' +
    '</section>';
  }

  function format(value) {
    const clean = Math.abs(value) < 0.0000001 ? 0 : value;
    return clean.toFixed(1).replace('-', '−');
  }

  function valueAt(model, a, b, x) {
    return model === 'quadratic' ? a * x * x + b : a * x + b;
  }

  function mapX(x) {
    return 40 + ((x - X_MIN) / (X_MAX - X_MIN)) * 400;
  }

  function mapY(y) {
    const bounded = Math.max(Y_MIN, Math.min(Y_MAX, y));
    return 220 - ((bounded - Y_MIN) / (Y_MAX - Y_MIN)) * 200;
  }

  function drawGrid(svgGroup) {
    if (svgGroup.childElementCount) return;
    for (let x = X_MIN; x <= X_MAX; x += 1) {
      const line = document.createElementNS(NS, 'line');
      const px = mapX(x);
      line.setAttribute('x1', px); line.setAttribute('x2', px);
      line.setAttribute('y1', 20); line.setAttribute('y2', 220);
      line.setAttribute('class', x === 0 ? 'is-axis' : 'is-grid');
      svgGroup.appendChild(line);
    }
    for (let y = Y_MIN; y <= Y_MAX; y += 2) {
      const line = document.createElementNS(NS, 'line');
      const py = mapY(y);
      line.setAttribute('x1', 40); line.setAttribute('x2', 440);
      line.setAttribute('y1', py); line.setAttribute('y2', py);
      line.setAttribute('class', y === 0 ? 'is-axis' : 'is-grid');
      svgGroup.appendChild(line);
    }
  }

  function mount(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return false;
    const labs = root.matches && root.matches('[data-penny-function-lab]')
      ? [root]
      : Array.from(root.querySelectorAll('[data-penny-function-lab]'));
    labs.forEach(lab => {
      if (lab.dataset.functionLabMounted === 'true') return;
      const model = lab.querySelector('[data-function-model]');
      const aInput = lab.querySelector('[data-function-a]');
      const bInput = lab.querySelector('[data-function-b]');
      const curve = lab.querySelector('[data-function-curve]');
      const grid = lab.querySelector('[data-function-grid]');
      if (!model || !aInput || !bInput || !curve || !grid) return;
      lab.dataset.functionLabMounted = 'true';
      drawGrid(grid);

      const update = () => {
        const mode = model.value === 'quadratic' ? 'quadratic' : 'linear';
        const a = Number(aInput.value);
        const b = Number(bInput.value);
        if (!Number.isFinite(a) || !Number.isFinite(b)) return;
        const points = [];
        for (let index = 0; index <= 100; index += 1) {
          const x = X_MIN + (X_MAX - X_MIN) * index / 100;
          points.push((index ? 'L' : 'M') + mapX(x).toFixed(2) + ' ' + mapY(valueAt(mode, a, b, x)).toFixed(2));
        }
        curve.setAttribute('d', points.join(' '));
        lab.querySelector('[data-function-a-value]').textContent = format(a);
        lab.querySelector('[data-function-b-value]').textContent = format(b);
        aInput.setAttribute('aria-valuetext', format(a));
        bInput.setAttribute('aria-valuetext', format(b));
        lab.querySelector('[data-function-intercept]').textContent = format(b);
        lab.querySelector('[data-function-at-two]').textContent = format(valueAt(mode, a, b, 2));
        lab.querySelector('[data-function-slope]').textContent = format(mode === 'linear' ? a : 0);
        lab.querySelector('[data-function-equation]').textContent = mode === 'linear'
          ? 'y = ' + format(a) + 'x + ' + format(b)
          : 'y = ' + format(a) + 'x² + ' + format(b);
        [-2, -1, 0, 1, 2].forEach(x => {
          const cell = lab.querySelector('[data-function-sample="' + x + '"]');
          if (cell) cell.textContent = format(valueAt(mode, a, b, x));
        });
        lab.querySelector('[data-function-a-hint]').textContent = mode === 'linear'
          ? '控制直线斜率' : '控制抛物线开口与弯曲程度';
        lab.querySelector('[data-function-status]').textContent = mode === 'linear'
          ? '一次函数：a 决定斜率，b 决定与 y 轴的交点。当前曲线由本机实时计算。'
          : '二次函数：a 决定开口方向与弯曲程度，b 决定上下平移。原点处导数为 0。';
      };
      lab.addEventListener('input', event => {
        if (event.target === aInput || event.target === bInput) update();
      });
      model.addEventListener('change', update);
      update();
    });
    return true;
  }

  window.PennyScienceFunctionLab = Object.freeze({ version: '1.0.0', render, mount, evaluate: valueAt });
})();
