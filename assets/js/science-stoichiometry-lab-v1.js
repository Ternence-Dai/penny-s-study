/* Penny Science Stoichiometry Lab v1
 * Two-reactant limiting-reagent and theoretical-yield calculator.
 * Requires coefficients from a separately balanced reaction equation.
 * All calculations are local; no learner measurements are uploaded.
 */
(function (root) {
  'use strict';

  const VERSION = '1.0.0';
  const MAX_COEFFICIENT = 100;
  const MAX_MASS_G = 1000000;
  const MAX_MOLAR_MASS = 10000;

  function numeric(value, label, options) {
    const config = options || {};
    const text = value === undefined || value === null ? '' : String(value).trim();
    if (!text) throw new TypeError(label + '不能为空。');
    const number = Number(text);
    if (!Number.isFinite(number)) throw new TypeError(label + '必须是有效数字。');
    if (config.integer && !Number.isSafeInteger(number)) {
      throw new TypeError(label + '必须是整数。');
    }
    const min = config.min === undefined ? Number.MIN_VALUE : config.min;
    const max = config.max === undefined ? Number.MAX_VALUE : config.max;
    if (number < min || number > max) {
      throw new RangeError(label + '必须在 ' + min + ' 到 ' + max + ' 之间。');
    }
    return number;
  }

  function normalize(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new TypeError('请提供有效的反应计量输入。');
    }
    const coefficientA = numeric(input.coefficientA, '反应物 A 化学计量系数', { min: 1, max: MAX_COEFFICIENT, integer: true });
    const coefficientB = numeric(input.coefficientB, '反应物 B 化学计量系数', { min: 1, max: MAX_COEFFICIENT, integer: true });
    const coefficientProduct = numeric(input.coefficientProduct, '产物化学计量系数', { min: 1, max: MAX_COEFFICIENT, integer: true });
    const massA = numeric(input.massA, '反应物 A 质量（g）', { min: 0.000001, max: MAX_MASS_G });
    const massB = numeric(input.massB, '反应物 B 质量（g）', { min: 0.000001, max: MAX_MASS_G });
    const molarMassA = numeric(input.molarMassA, '反应物 A 摩尔质量（g/mol）', { min: 0.000001, max: MAX_MOLAR_MASS });
    const molarMassB = numeric(input.molarMassB, '反应物 B 摩尔质量（g/mol）', { min: 0.000001, max: MAX_MOLAR_MASS });
    const molarMassProduct = numeric(input.molarMassProduct, '产物摩尔质量（g/mol）', { min: 0.000001, max: MAX_MOLAR_MASS });
    if (massA <= 0 || massB <= 0) throw new RangeError('两种反应物的初始质量必须大于零。');
    if (molarMassA <= 0 || molarMassB <= 0 || molarMassProduct <= 0) {
      throw new RangeError('所有摩尔质量都必须大于零。');
    }
    const actualText = input.actualProductMass === undefined || input.actualProductMass === null
      ? '' : String(input.actualProductMass).trim();
    let actualProductMass = null;
    if (actualText) {
      actualProductMass = numeric(actualText, '实际产物质量（g）', { min: 0, max: MAX_MASS_G });
    }
    return Object.freeze({
      coefficientA, coefficientB, coefficientProduct,
      massA, massB, molarMassA, molarMassB, molarMassProduct,
      actualProductMass
    });
  }

  function analyze(input) {
    const values = normalize(input);
    const molesA = values.massA / values.molarMassA;
    const molesB = values.massB / values.molarMassB;
    const extentA = molesA / values.coefficientA;
    const extentB = molesB / values.coefficientB;
    const extent = Math.min(extentA, extentB);
    const tolerance = Math.max(1e-12, Math.max(Math.abs(extentA), Math.abs(extentB)) * 1e-9);
    const bothLimiting = Math.abs(extentA - extentB) <= tolerance;
    const limitingReagent = bothLimiting ? 'stoichiometric'
      : extentA < extentB ? 'A' : 'B';
    const consumedA = values.coefficientA * extent;
    const consumedB = values.coefficientB * extent;
    const remainingA = Math.max(0, molesA - consumedA);
    const remainingB = Math.max(0, molesB - consumedB);
    const productMoles = values.coefficientProduct * extent;
    const theoreticalProductMass = productMoles * values.molarMassProduct;
    const actualYieldPercent = values.actualProductMass === null
      ? null : values.actualProductMass / theoreticalProductMass * 100;

    if (![molesA, molesB, extent, productMoles, theoreticalProductMass,
      remainingA, remainingB].every(Number.isFinite)) {
      throw new RangeError('计算结果超出数值范围，请检查输入。');
    }
    return Object.freeze({
      inputs: values,
      molesA, molesB, extentA, extentB, extent,
      limitingReagent,
      consumedA, consumedB,
      remainingA, remainingB,
      remainingMassA: remainingA * values.molarMassA,
      remainingMassB: remainingB * values.molarMassB,
      productMoles,
      theoreticalProductMass,
      actualYieldPercent
    });
  }

  function format(value, digits) {
    if (!Number.isFinite(value)) return '—';
    return String(Number(value.toFixed(digits === undefined ? 4 : digits)));
  }

  function sampleInput() {
    return {
      coefficientA: 2, coefficientB: 1, coefficientProduct: 2,
      massA: 4, molarMassA: 2.016,
      massB: 32, molarMassB: 31.998,
      molarMassProduct: 18.015,
      actualProductMass: ''
    };
  }

  function render() {
    return '<section class="skp-stoich-lab" data-stoich-lab aria-labelledby="skp-stoich-title">' +
      '<header class="skp-stoich-head"><div><span class="skp-eyebrow">INTERACTIVE LAB / STOICHIOMETRY</span>' +
      '<h5 id="skp-stoich-title">反应计量与限量试剂实验台</h5>' +
      '<p>输入已配平反应式中的化学计量系数、反应物质量与摩尔质量，计算限量试剂、理论产量和剩余反应物。</p></div><span class="skp-stoich-tag">本地计算</span></header>' +
      '<div class="skp-stoich-notice" role="note"><strong>前置要求：</strong>请先独立完成并核对反应方程式配平。本工具只使用你提供的系数，不会自动配平，也不会验证元素守恒或副反应。</div>' +
      '<div class="skp-stoich-toolbar"><button type="button" data-stoich-action="sample">载入合成示例</button><button type="button" data-stoich-action="reset">清空输入</button><button type="button" class="skp-stoich-primary" data-stoich-action="calculate">计算限量试剂与产量</button></div>' +
      '<form class="skp-stoich-form" data-stoich-form novalidate>' +
      '<fieldset><legend>01 / 已配平反应式系数</legend><div class="skp-stoich-equation">' +
      '<label>反应物 A 系数<input name="coefficientA" type="number" min="1" max="100" step="1" value="2" required></label><b>A +</b>' +
      '<label>反应物 B 系数<input name="coefficientB" type="number" min="1" max="100" step="1" value="1" required></label><b>B →</b>' +
      '<label>产物系数<input name="coefficientProduct" type="number" min="1" max="100" step="1" value="2" required></label><b>P</b></div><small>通用形式：νA A + νB B → νP P。此处只处理两种反应物和一种目标产物。</small></fieldset>' +
      '<fieldset><legend>02 / 反应物初始量</legend><div class="skp-stoich-grid">' +
      '<label>反应物 A 质量（g）<input name="massA" type="number" min="0.000001" max="1000000" step="any" value="4" required></label>' +
      '<label>反应物 A 摩尔质量（g/mol）<input name="molarMassA" type="number" min="0.000001" max="10000" step="any" value="2.016" required></label>' +
      '<label>反应物 B 质量（g）<input name="massB" type="number" min="0.000001" max="1000000" step="any" value="32" required></label>' +
      '<label>反应物 B 摩尔质量（g/mol）<input name="molarMassB" type="number" min="0.000001" max="10000" step="any" value="31.998" required></label>' +
      '<label>产物 P 摩尔质量（g/mol）<input name="molarMassProduct" type="number" min="0.000001" max="10000" step="any" value="18.015" required></label>' +
      '<label>实际产物质量（g，可选）<input name="actualProductMass" type="number" min="0" max="1000000" step="any" placeholder="留空则只计算理论产量"></label>' +
      '</div></fieldset>' +
      '</form><p class="skp-stoich-status" data-stoich-status role="status" aria-live="polite">当前数值为合成演示数据。点击“计算”查看限量试剂和理论产量；改成真实实验值前请核对纯度与测量单位。</p>' +
      '<div class="skp-stoich-output" data-stoich-output aria-live="polite"><div class="skp-stoich-empty">计算结果将在这里显示。</div></div>' +
      '<small class="skp-stoich-disclaimer">模型假设：反应按给定化学计量关系进行，反应完全且没有副反应；纯度、转化率、平衡限制、气体逸散和回收损失未自动修正。实际产率可能超过 100%，应检查称量、干燥、纯度和反应模型，而不是把数据截断。</small>' +
      '</section>';
  }

  function renderResult(result) {
    const limitingLabel = result.limitingReagent === 'stoichiometric'
      ? '按化学计量比恰好匹配'
      : result.limitingReagent === 'A' ? '反应物 A 是限量试剂' : '反应物 B 是限量试剂';
    const remaining = result.limitingReagent === 'A'
      ? '<article><span>反应物 B 剩余</span><strong>' + format(result.remainingB, 5) + ' mol</strong><small>' + format(result.remainingMassB, 5) + ' g</small></article>'
      : result.limitingReagent === 'B'
        ? '<article><span>反应物 A 剩余</span><strong>' + format(result.remainingA, 5) + ' mol</strong><small>' + format(result.remainingMassA, 5) + ' g</small></article>'
        : '<article><span>反应物 A 剩余</span><strong>' + format(result.remainingA, 5) + ' mol</strong><small>' + format(result.remainingMassA, 5) + ' g</small></article>' +
          '<article><span>反应物 B 剩余</span><strong>' + format(result.remainingB, 5) + ' mol</strong><small>' + format(result.remainingMassB, 5) + ' g</small></article>';
    const yieldUi = result.actualYieldPercent === null ? '' :
      '<article><span>实际产率</span><strong>' + format(result.actualYieldPercent, 3) + '%</strong><small>基于输入的实际产物质量</small></article>';
    const yieldWarning = result.actualYieldPercent !== null && result.actualYieldPercent > 100
      ? '<p class="skp-stoich-warning">实际产率超过 100%。请复查产品是否未干燥、含杂质、称量单位是否正确，或反应式/摩尔质量是否适用；不要将结果强行修正为 100%。</p>'
      : '';
    return '<section class="skp-stoich-result"><header><span class="skp-eyebrow">CALCULATION RESULT</span><h6>' + limitingLabel + '</h6></header>' +
      '<div class="skp-stoich-metrics"><article><span>A 初始物质的量</span><strong>' + format(result.molesA, 5) + '</strong><small>mol</small></article>' +
      '<article><span>B 初始物质的量</span><strong>' + format(result.molesB, 5) + '</strong><small>mol</small></article>' +
      '<article><span>反应进度 ξ</span><strong>' + format(result.extent, 5) + '</strong><small>mol</small></article>' +
      '<article><span>理论产物物质的量</span><strong>' + format(result.productMoles, 5) + '</strong><small>mol</small></article>' +
      '<article><span>理论产物质量</span><strong>' + format(result.theoreticalProductMass, 5) + '</strong><small>g</small></article>' +
      yieldUi + '</div><div class="skp-stoich-leftovers">' + remaining + '</div>' +
      '<details><summary>展开计算过程</summary><ol><li>n(A) = m(A) / M(A) = ' + format(result.inputs.massA, 4) + ' / ' + format(result.inputs.molarMassA, 4) + ' = ' + format(result.molesA, 6) + ' mol。</li>' +
      '<li>n(B) = m(B) / M(B) = ' + format(result.inputs.massB, 4) + ' / ' + format(result.inputs.molarMassB, 4) + ' = ' + format(result.molesB, 6) + ' mol。</li>' +
      '<li>比较 n(A)/νA = ' + format(result.extentA, 6) + ' 与 n(B)/νB = ' + format(result.extentB, 6) + '；较小者决定反应进度 ξ。</li>' +
      '<li>n(P) = νP × ξ = ' + result.inputs.coefficientProduct + ' × ' + format(result.extent, 6) + ' = ' + format(result.productMoles, 6) + ' mol。</li>' +
      '<li>m(P)理论 = n(P) × M(P) = ' + format(result.productMoles, 6) + ' × ' + format(result.inputs.molarMassProduct, 4) + ' = ' + format(result.theoreticalProductMass, 6) + ' g。</li></ol></details>' +
      yieldWarning + '<p class="skp-stoich-interpretation">理论产量是基于当前输入和模型假设的上限估计，不等于实际回收质量。限量试剂判断只对所输入的两种反应物有效。</p></section>';
  }

  function mount(container) {
    const panel = container && container.querySelector ? container.querySelector('[data-stoich-lab]') : null;
    if (!panel || panel.dataset.stoichMounted === 'true') return false;
    panel.dataset.stoichMounted = 'true';
    const form = panel.querySelector('[data-stoich-form]');
    const status = panel.querySelector('[data-stoich-status]');
    const output = panel.querySelector('[data-stoich-output]');

    function readForm() {
      return Object.fromEntries(new FormData(form).entries());
    }
    function calculate() {
      try {
        const result = analyze(readForm());
        output.innerHTML = renderResult(result);
        status.textContent = result.actualYieldPercent === null
          ? '计算完成。理论产量不代表实际产量；请结合反应条件、纯度和回收损失解释。'
          : '计算完成。实际产率仅按你输入的实测产品质量计算；请记录称量和干燥条件。';
        return result;
      } catch (error) {
        output.innerHTML = '<div class="skp-stoich-error" role="alert">' +
          String(error.message || '输入数据无效。').replace(/[&<>"]/g, function (character) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character];
          }) + '</div>';
        status.textContent = '尚未得到有效结果，请检查输入及单位。';
        return null;
      }
    }

    panel.addEventListener('click', function (event) {
      const button = event.target.closest('[data-stoich-action]');
      if (!button) return;
      const action = button.dataset.stoichAction;
      if (action === 'sample') {
        const sample = sampleInput();
        Object.keys(sample).forEach(function (key) {
          if (form.elements[key]) form.elements[key].value = sample[key];
        });
        status.textContent = '已载入合成演示数据，不代表真实实验测量。';
        output.innerHTML = '<div class="skp-stoich-empty">演示数据已载入，点击计算查看结果。</div>';
      } else if (action === 'reset') {
        form.reset();
        form.querySelectorAll('input').forEach(function (input) { input.value = ''; });
        output.innerHTML = '<div class="skp-stoich-empty">输入已清空。</div>';
        status.textContent = '请录入已配平反应式的系数、初始质量和摩尔质量。';
      } else if (action === 'calculate') {
        calculate();
      }
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      calculate();
    });
    return true;
  }

  root.PennyStoichiometryLab = Object.freeze({
    version: VERSION,
    maxCoefficient: MAX_COEFFICIENT,
    analyze: analyze,
    normalize: normalize,
    sampleInput: sampleInput,
    render: render,
    mount: mount
  });
})(window);
