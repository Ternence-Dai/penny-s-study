/* Penny Science expanded concept labs v2
 * Four local, deterministic, accessible learning experiments:
 * central-dogma mutation, trophic energy transfer, binary-search tracing,
 * and planetary top-of-atmosphere energy balance.
 * All inputs are instructional models, never measured records.
 */
(function (root) {
  'use strict';

  const base = root.PennyScienceConceptLabs;
  if (!base) throw new Error('前置科学交互实验模块必须先加载。');

  const NEW_TOPICS = Object.freeze(['cell', 'ecosystem', 'algorithms', 'climate']);
  const TOPICS = Object.freeze(Array.from(base.topicIds).concat(NEW_TOPICS));
  const DNA_TEMPLATE = 'ATGGAATTTTAA'; // synthetic coding-strand teaching sequence, 5′→3′
  const DNA_BASES = Object.freeze(['A', 'C', 'G', 'T']);
  const SIGMA = 5.670374419e-8; // Stefan–Boltzmann constant, W m⁻² K⁻⁴
  const SEARCH_VALUES = Object.freeze([2, 4, 7, 10, 13, 17, 21, 25, 29, 34, 40, 48, 53, 61, 72, 85]);

  const GENETIC_CODE = Object.freeze({
    UUU:'F',UUC:'F',UUA:'L',UUG:'L',UCU:'S',UCC:'S',UCA:'S',UCG:'S',
    UAU:'Y',UAC:'Y',UAA:'*',UAG:'*',UGU:'C',UGC:'C',UGA:'*',UGG:'W',
    CUU:'L',CUC:'L',CUA:'L',CUG:'L',CCU:'P',CCC:'P',CCA:'P',CCG:'P',
    CAU:'H',CAC:'H',CAA:'Q',CAG:'Q',CGU:'R',CGC:'R',CGA:'R',CGG:'R',
    AUU:'I',AUC:'I',AUA:'I',AUG:'M',ACU:'T',ACC:'T',ACA:'T',ACG:'T',
    AAU:'N',AAC:'N',AAA:'K',AAG:'K',AGU:'S',AGC:'S',AGA:'R',AGG:'R',
    GUU:'V',GUC:'V',GUA:'V',GUG:'V',GCU:'A',GCC:'A',GCA:'A',GCG:'A',
    GAU:'D',GAC:'D',GAA:'E',GAG:'E',GGU:'G',GGC:'G',GGA:'G',GGG:'G'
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
  function shell(title, eyebrow, intro, controls, output, note) {
    return '<section class="skp-concept-lab" data-concept-lab aria-labelledby="skp-concept-lab-title">' +
      '<header class="skp-concept-lab-head"><div><span class="skp-eyebrow">' + eyebrow + '</span><h5 id="skp-concept-lab-title">' + title + '</h5><p>' + intro + '</p></div><span class="skp-concept-lab-tag">本地交互模型</span></header>' +
      '<div class="skp-concept-lab-controls">' + controls + '</div>' +
      '<div class="skp-concept-lab-output" data-concept-output aria-live="polite">' + output + '</div>' +
      '<p class="skp-concept-lab-note">' + note + '</p></section>';
  }
  function sourceLink(url, label) {
    return '<p class="skp-concept-lab-source">延伸阅读：<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + '</a></p>';
  }

  function translateCodingStrand(dna) {
    const mrna = dna.replace(/T/g, 'U');
    const codons = mrna.match(/.{3}/g) || [];
    const aminoAcids = [];
    let stopCodon = null;
    for (const codon of codons) {
      const aminoAcid = GENETIC_CODE[codon];
      if (aminoAcid === undefined) break;
      if (aminoAcid === '*') {
        stopCodon = codon;
        break;
      }
      aminoAcids.push(aminoAcid);
    }
    return {
      dna,
      mrna,
      codons,
      protein: aminoAcids.join(''),
      aminoAcids,
      stopCodon,
      startCodonIntact: dna.slice(0, 3) === 'ATG'
    };
  }

  function calculateCell(input) {
    const values = input && typeof input === 'object' ? input : {};
    const mutationEnabled = Boolean(values.mutationEnabled);
    const mutationIndex = Math.round(clamp(number(values.mutationIndex, 4), 0, DNA_TEMPLATE.length - 1));
    const replacementCode = Math.round(clamp(number(values.replacementCode, 3), 0, 3));
    const replacementBase = DNA_BASES[replacementCode];
    const original = translateCodingStrand(DNA_TEMPLATE);
    const chars = DNA_TEMPLATE.split('');
    if (mutationEnabled) chars[mutationIndex] = replacementBase;
    const mutatedDNA = chars.join('');
    const mutated = translateCodingStrand(mutatedDNA);
    const originalCodonIndex = Math.floor(mutationIndex / 3);
    const originalCodon = original.codons[originalCodonIndex] || '';
    const mutatedCodon = mutated.codons[originalCodonIndex] || '';
    const originalAA = GENETIC_CODE[originalCodon];
    const mutatedAA = GENETIC_CODE[mutatedCodon];
    let kind = '未启用变异';
    if (mutationEnabled) {
      if (mutatedDNA === DNA_TEMPLATE) kind = '替换碱基与原碱基相同';
      else if (mutationIndex < 3 && !mutated.startCodonIntact) kind = '起始密码子变异';
      else if (originalAA === mutatedAA) kind = '同义突变';
      else if (mutatedAA === '*') kind = '无义突变';
      else if (originalAA === '*') kind = '终止密码子丢失';
      else kind = '错义突变';
    }
    return {
      mutationEnabled, mutationIndex, replacementCode, replacementBase,
      original, mutated, mutation: {
        kind, position: mutationIndex + 1,
        originalBase: DNA_TEMPLATE[mutationIndex],
        replacementBase,
        codonIndex: originalCodonIndex,
        originalCodon, mutatedCodon,
        originalAA: originalAA === '*' ? '终止' : originalAA,
        mutatedAA: mutatedAA === '*' ? '终止' : mutatedAA
      }
    };
  }

  function calculateEcosystem(input) {
    const values = input && typeof input === 'object' ? input : {};
    const producerKj = Math.round(clamp(number(values.producerKj, 1000), 100, 10000));
    const efficiencies = [
      Math.round(clamp(number(values.efficiency1, 10), 5, 30)),
      Math.round(clamp(number(values.efficiency2, 10), 5, 30)),
      Math.round(clamp(number(values.efficiency3, 10), 5, 30))
    ];
    const names = ['生产者', '初级消费者', '次级消费者', '三级消费者'];
    const energies = [producerKj];
    for (let index = 0; index < efficiencies.length; index += 1) {
      energies.push(energies[index] * efficiencies[index] / 100);
    }
    const levels = names.map((name, index) => ({ name, energyKj: energies[index] }));
    return {
      producerKj, efficiencies, efficiency1: efficiencies[0], efficiency2: efficiencies[1], efficiency3: efficiencies[2], levels,
      totalTransferredPercent: energies[3] / producerKj * 100,
      totalLossKj: producerKj - energies[3]
    };
  }

  function calculateAlgorithms(input) {
    const values = input && typeof input === 'object' ? input : {};
    const target = Math.round(clamp(number(values.target, 17), 0, 90));
    const lowLimit = 0;
    const highLimit = SEARCH_VALUES.length - 1;
    const trace = [];
    let low = lowLimit;
    let high = highLimit;
    let foundIndex = -1;
    while (low <= high) {
      const mid = low + Math.floor((high - low) / 2);
      const value = SEARCH_VALUES[mid];
      let comparison;
      let nextLow = low;
      let nextHigh = high;
      if (target === value) {
        comparison = '命中：目标值等于中间元素。';
        foundIndex = mid;
      } else if (target < value) {
        comparison = '目标值更小：排除中间元素及其右侧区间。';
        nextHigh = mid - 1;
      } else {
        comparison = '目标值更大：排除中间元素及其左侧区间。';
        nextLow = mid + 1;
      }
      trace.push({ low, high, mid, value, comparison, nextLow, nextHigh, found: target === value });
      if (target === value) break;
      low = nextLow;
      high = nextHigh;
    }
    const requestedStep = Math.round(clamp(number(values.step, 0), 0, 5));
    const currentStep = Math.min(requestedStep, trace.length);
    const current = currentStep > 0 ? trace[currentStep - 1] : null;
    return {
      target,
      values: SEARCH_VALUES,
      steps: trace,
      found: foundIndex >= 0,
      foundIndex,
      currentStep,
      step: currentStep,
      maxComparisons: 5,
      current,
      currentLow: current ? (current.found ? current.mid : current.nextLow) : lowLimit,
      currentHigh: current ? (current.found ? current.mid : current.nextHigh) : highLimit
    };
  }

  function calculateClimate(input) {
    const values = input && typeof input === 'object' ? input : {};
    const solarConstant = clamp(number(values.solarConstant, 1361), 1300, 1420);
    const albedo = clamp(number(values.albedo, 0.3), 0.05, 0.6);
    const radiativeForcing = clamp(number(values.radiativeForcing, 0), -4, 8);
    const effectiveTemperatureK = clamp(number(values.effectiveTemperatureK, 254.6), 220, 280);
    const incomingSolar = solarConstant;
    const incomingAverage = incomingSolar / 4;
    const reflectedShortwave = incomingAverage * albedo;
    const absorbedShortwave = incomingAverage - reflectedShortwave;
    const outgoingLongwave = SIGMA * Math.pow(effectiveTemperatureK, 4);
    const netImbalance = absorbedShortwave + radiativeForcing - outgoingLongwave;
    const equilibriumEffectiveTemperatureK = Math.pow(
      Math.max(1, absorbedShortwave + radiativeForcing) / SIGMA, 0.25
    );
    return {
      solarConstant, albedo, radiativeForcing, effectiveTemperatureK,
      incomingSolar, incomingAverage, reflectedShortwave, absorbedShortwave,
      outgoingLongwave, netImbalance, equilibriumEffectiveTemperatureK
    };
  }

  function calculate(topicId, input) {
    if (topicId === 'cell') return calculateCell(input);
    if (topicId === 'ecosystem') return calculateEcosystem(input);
    if (topicId === 'algorithms') return calculateAlgorithms(input);
    if (topicId === 'climate') return calculateClimate(input);
    return base.calculate(topicId, input);
  }

  function renderCell() {
    const controls =
      '<label>是否启用单碱基替换<strong data-concept-value="mutationEnabled">关闭</strong><input type="checkbox" data-concept-field="mutationEnabled"></label>' +
      '<label>替换位点（从 1 开始）<strong data-concept-value="mutationIndex">5</strong><input type="range" min="0" max="11" step="1" value="4" data-concept-field="mutationIndex"></label>' +
      '<label>替换后的 DNA 碱基<strong data-concept-value="replacementCode">T</strong><input type="range" min="0" max="3" step="1" value="3" data-concept-field="replacementCode"></label>';
    return shell('基因表达：DNA 转录、翻译与突变', 'INTERACTIVE LAB / CELL BIOLOGY',
      '从一段教学用 DNA 编码链开始，观察转录出的 mRNA 和核糖体读取的密码子。启用单碱基替换，比较氨基酸序列的变化。',
      controls, renderCellOutput(calculateCell({})),
      '本例是合成的短编码序列，不对应真实基因或个体。它只演示编码链、密码子与替换突变；不模拟启动子调控、RNA 剪接、蛋白质折叠或功能结果。' +
      sourceLink('https://www.ncbi.nlm.nih.gov/books/NBK21050/','NCBI Bookshelf：How Cells Read the Genome'));
  }

  function codonMarkup(sequence) {
    return sequence.codons.map(codon => '<span class="skp-concept-codon">' + codon + '</span>').join('');
  }
  function renderCellOutput(result) {
    const changed = result.mutationEnabled && result.mutated.dna !== result.original.dna;
    const protein = value => value.protein ? value.protein.split('').join(' · ') : '未形成完整氨基酸序列';
    return '<div class="skp-concept-lab-metrics skp-concept-lab-metrics--three">' +
      '<article><span>原始氨基酸序列</span><strong>' + result.original.protein + '</strong><small>按本例阅读框翻译</small></article>' +
      '<article><span>当前氨基酸序列</span><strong>' + result.mutated.protein + '</strong><small>' + (changed ? result.mutation.kind : '与原始序列一致') + '</small></article>' +
      '<article><span>突变类型</span><strong>' + result.mutation.kind + '</strong><small>' + (result.mutationEnabled ? '第 ' + result.mutation.position + ' 位' : '原始序列') + '</small></article>' +
      '</div>' +
      '<svg class="skp-concept-chart" viewBox="0 0 620 245" role="img" aria-labelledby="skp-cell-title skp-cell-desc">' +
      '<title id="skp-cell-title">DNA 到蛋白质的中心法则交互示意</title><desc id="skp-cell-desc">同一条合成 DNA 编码链转录为 mRNA，mRNA 每三个碱基组成一个密码子，核糖体按密码子顺序连接氨基酸直到终止密码子。</desc>' +
      '<rect x="24" y="68" width="164" height="104" rx="12" class="skp-concept-system-box"/><rect x="228" y="68" width="164" height="104" rx="12" class="skp-concept-system-box"/><rect x="432" y="68" width="164" height="104" rx="12" class="skp-concept-system-box"/>' +
      '<path d="M58 98C100 118 58 144 100 157M100 98C58 118 100 144 58 157M65 108H93M62 128H96M65 147H93" fill="none" stroke="#83d5c4" stroke-width="3"/>' +
      '<path d="M194 119H218 M212 112L220 119L212 126 M398 119H422 M416 112L424 119L416 126" fill="none" stroke="#e9b779" stroke-width="3"/>' +
      '<ellipse cx="514" cy="119" rx="43" ry="29" fill="#285b69" stroke="#91d5c8" stroke-width="2"/><path d="M475 119H553" stroke="#e9b779" stroke-width="3"/>' +
      '<g class="skp-concept-chart-caption"><text x="106" y="51" text-anchor="middle">DNA 编码链</text><text x="310" y="51" text-anchor="middle">mRNA</text><text x="514" y="51" text-anchor="middle">核糖体翻译</text><text x="106" y="196" text-anchor="middle">5′ → 3′</text><text x="310" y="196" text-anchor="middle">AUG · GAA · UUU · UAA</text><text x="514" y="196" text-anchor="middle">氨基酸链</text></g>' +
      '<text x="310" y="225" text-anchor="middle" class="skp-concept-chart-caption">转录：T → U；翻译：每 3 个 RNA 碱基对应 1 个密码子</text></svg>' +
      '<section class="skp-concept-sequence-grid"><article><strong>原始 DNA（5′→3′）</strong><div class="skp-concept-sequence">' + result.original.dna + '</div><strong>原始 mRNA</strong><div class="skp-concept-codons">' + codonMarkup(result.original) + '</div><strong>原始蛋白质简写</strong><div class="skp-concept-sequence">' + protein(result.original) + '</div></article>' +
      '<article><strong>当前 DNA（5′→3′）</strong><div class="skp-concept-sequence">' + result.mutated.dna + '</div><strong>当前 mRNA</strong><div class="skp-concept-codons">' + codonMarkup(result.mutated) + '</div><strong>当前蛋白质简写</strong><div class="skp-concept-sequence">' + protein(result.mutated) + '</div></article></section>' +
      '<p class="skp-concept-lab-equation">DNA → mRNA → 蛋白质；当前位点：第 ' + result.mutation.position + ' 位，' + result.mutation.originalBase + ' → ' + result.mutation.replacementBase + '；密码子：' + (result.mutation.originalCodon || '—') + ' → ' + (result.mutation.mutatedCodon || '—') + '。</p>' +
      '<p class="skp-concept-lab-explain">' + (result.mutated.startCodonIntact ? '起始密码子 AUG 保持完整。' : '起始密码子 AUG 已改变，真实细胞中的翻译起始可能受影响。') +
      ' 本模型只比较序列翻译结果，不等于真实蛋白质功能或疾病预测。</p>' +
      sourceLink('https://www.ncbi.nlm.nih.gov/books/NBK21050/','NCBI：DNA → RNA → protein');
  }

  function renderEcosystem() {
    const controls =
      '<label>生产者净能量（kJ）<strong data-concept-value="producerKj">1,000</strong><input type="range" min="100" max="10000" step="100" value="1000" data-concept-field="producerKj"></label>' +
      '<label>生产者 → 初级消费者<strong data-concept-value="efficiency1">10%</strong><input type="range" min="5" max="30" step="1" value="10" data-concept-field="efficiency1"></label>' +
      '<label>初级 → 次级消费者<strong data-concept-value="efficiency2">10%</strong><input type="range" min="5" max="30" step="1" value="10" data-concept-field="efficiency2"></label>' +
      '<label>次级 → 三级消费者<strong data-concept-value="efficiency3">10%</strong><input type="range" min="5" max="30" step="1" value="10" data-concept-field="efficiency3"></label>';
    return shell('生态系统：能量如何穿过营养级', 'INTERACTIVE LAB / ECOLOGY',
      '分别调整三次营养级传递效率，比较生产者、初级、次级和三级消费者可获得的能量。每一级的效率都可以不同。',
      controls, renderEcosystemOutput(calculateEcosystem({})),
      '所有输入都是教学假设，不是某个生态系统的观测值。不同生态系统、物种和营养级效率会变化；“10% 规则”是粗略经验，不是固定定律。' +
      sourceLink('https://openstax.org/books/biology-2e/pages/46-2-energy-flow-through-ecosystems','OpenStax Biology 2e：Energy Flow through Ecosystems') +
      sourceLink('https://www.gbif.org/occurrence/search','GBIF：全球物种观测记录'));
  }

  function renderEcosystemOutput(result) {
    const colors = ['skp-concept-eco-producer','skp-concept-eco-primary','skp-concept-eco-secondary','skp-concept-eco-tertiary'];
    const rows = result.levels.map((level, index) => {
      const width = result.producerKj ? 500 * level.energyKj / result.producerKj : 0;
      const y = 44 + index * 53;
      return '<text x="18" y="' + (y+17) + '" class="skp-concept-eco-label">' + level.name + '</text>' +
        '<rect x="155" y="' + y + '" width="' + fmt(width,2) + '" height="28" rx="5" class="' + colors[index] + '"/>' +
        '<text x="668" y="' + (y+18) + '" text-anchor="end" class="skp-concept-eco-value">' + fmt(level.energyKj,2) + ' kJ</text>';
    }).join('');
    return '<div class="skp-concept-lab-metrics skp-concept-lab-metrics--three">' +
      '<article><span>初级消费者可利用</span><strong>' + fmt(result.levels[1].energyKj,2) + '</strong><small>kJ</small></article>' +
      '<article><span>三级消费者可利用</span><strong>' + fmt(result.levels[3].energyKj,2) + '</strong><small>kJ</small></article>' +
      '<article><span>最终传递比例</span><strong>' + fmt(result.totalTransferredPercent,3) + '%</strong><small>从生产者到三级消费者</small></article></div>' +
      '<svg class="skp-concept-chart" viewBox="0 0 690 270" role="img" aria-labelledby="skp-ecosystem-title skp-ecosystem-desc">' +
      '<title id="skp-ecosystem-title">四级生态能量金字塔</title><desc id="skp-ecosystem-desc">每层柱宽按该营养级获得的教学能量比例缩放，数字列出各层能量，传递效率由三个独立滑块控制。</desc>' +
      rows + '<text x="155" y="258" class="skp-concept-chart-caption">柱宽与能量成比例；能量逐级减少，未传递部分并非全部都是同一种损失途径。</text></svg>' +
      '<p class="skp-concept-lab-equation">E₃ = E₀ × ' + result.efficiencies.join('% × ') + '% = ' + fmt(result.levels[3].energyKj,2) + ' kJ；三级总损失（相对初始净能量）= ' + fmt(result.totalLossKj,2) + ' kJ。</p>' +
      '<p class="skp-concept-lab-explain">各级效率分别为 ' + result.efficiencies.join('%、') + '%。本例由滑块给出假设值，不是固定的 10% 定律。能量用于呼吸、活动和维持等生命过程，部分以热散失；物质元素仍可能在生物与环境之间循环。</p>';
  }

  function renderAlgorithms() {
    const controls =
      '<label>要查找的目标值<strong data-concept-value="target">17</strong><input type="range" min="0" max="90" step="1" value="17" data-concept-field="target"></label>' +
      '<label>手动推进比较步骤<strong data-concept-value="step">0</strong><input type="range" min="0" max="5" step="1" value="0" data-concept-field="step"></label>';
    return shell('二分查找：每一步缩小候选范围', 'INTERACTIVE LAB / ALGORITHMS',
      '数组固定为升序示例。先选择目标，再推进步骤，观察 low、mid、high 如何根据每次比较更新。',
      controls, renderAlgorithmsOutput(calculateAlgorithms({})),
      '二分查找前提是数据已按同一规则升序排列，并且能高效访问中间元素。本例数组是固定教学夹具，不代表真实测量数据。' +
      sourceLink('https://opendsa-server.cs.vt.edu/OpenDSA/Books/Catalog/html/AAIntro.html','Virginia Tech OpenDSA：算法分析与交互学习'));
  }

  function renderAlgorithmsOutput(result) {
    const current = result.current;
    const activeMid = current ? current.mid : -1;
    const low = current ? current.low : 0;
    const high = current ? current.high : result.values.length - 1;
    const cells = result.values.map((value, index) => {
      const state = index === activeMid ? 'skp-concept-binary-cell--mid'
        : index >= low && index <= high ? 'skp-concept-binary-cell--candidate'
        : 'skp-concept-binary-cell--discarded';
      return '<g><rect x="' + (14 + index * 46) + '" y="72" width="40" height="42" rx="5" class="' + state + '"/>' +
        '<text x="' + (34 + index * 46) + '" y="98" text-anchor="middle">' + value + '</text></g>';
    }).join('');
    const trace = result.steps.map((step, index) =>
      '<li class="' + (index + 1 === result.currentStep ? 'is-current' : '') + '"><strong>第 ' + (index + 1) + ' 步</strong>：low=' + step.low + '，mid=' + step.mid + '，high=' + step.high + '；A[mid]=' + step.value + '。' + step.comparison + '</li>'
    ).join('');
    let status;
    if (result.currentStep === 0) status = '尚未比较。当前候选范围覆盖整个数组。';
    else if (current && current.found) status = '已找到目标 ' + result.target + '，数组索引为 ' + current.mid + '。';
    else if (result.currentStep === result.steps.length && !result.found) status = '候选范围已为空；数组中没有目标值 ' + result.target + '。';
    else status = '本步比较 A[' + current.mid + ']=' + current.value + '；下一步候选范围为 [' + current.nextLow + ', ' + current.nextHigh + ']。';
    return '<div class="skp-concept-lab-metrics"><article><span>当前步骤</span><strong>' + result.currentStep + ' / ' + result.steps.length + '</strong><small>比较次数</small></article>' +
      '<article><span>最终结果</span><strong>' + (result.found ? '命中' : '未命中') + '</strong><small>' + (result.found ? '索引 ' + result.foundIndex : '检查后无匹配') + '</small></article></div>' +
      '<svg class="skp-concept-chart" viewBox="0 0 760 145" role="img" aria-labelledby="skp-algorithms-title skp-algorithms-desc">' +
      '<title id="skp-algorithms-title">二分查找数组范围与中间元素</title><desc id="skp-algorithms-desc">蓝绿色格子表示当前保留的候选范围，金色格子是本步比较的中间元素，灰色格子已被排除。</desc>' +
      '<text x="15" y="32">目标值：' + result.target + '　当前候选区间：[ ' + low + ' , ' + high + ' ]</text>' + cells +
      '<text x="15" y="135" class="skp-concept-chart-caption">索引从 0 开始；本步中间位置使用金色标记，已排除位置变灰。</text></svg>' +
      '<p class="skp-concept-lab-success">' + status + '</p>' +
      '<ol class="skp-concept-trace-list">' + (trace || '<li>推进步骤滑块，执行第一次比较。</li>') + '</ol>' +
      '<p class="skp-concept-lab-equation">前提：数组已按升序排列。每次比较后候选元素数量约减半；时间复杂度 O(log₂ n)。若数组无序，必须先排序或改用适合无序数据的搜索方法。</p>';
  }

  function renderClimate() {
    const controls =
      '<label>太阳常数 S₀（W/m²）<strong data-concept-value="solarConstant">1,361</strong><input type="range" min="1300" max="1420" step="1" value="1361" data-concept-field="solarConstant"></label>' +
      '<label>行星反照率 α<strong data-concept-value="albedo">0.30</strong><input type="range" min="0.05" max="0.6" step="0.01" value="0.3" data-concept-field="albedo"></label>' +
      '<label>净辐射强迫 ΔF（W/m²）<strong data-concept-value="radiativeForcing">0.0</strong><input type="range" min="-4" max="8" step="0.5" value="0" data-concept-field="radiativeForcing"></label>' +
      '<label>当前有效辐射温度（K）<strong data-concept-value="effectiveTemperatureK">254.6</strong><input type="range" min="220" max="280" step="0.1" value="254.6" data-concept-field="effectiveTemperatureK"></label>';
    return shell('地球能量收支：从太阳短波到地球长波', 'INTERACTIVE LAB / CLIMATE SCIENCE',
      '改变反照率、太阳辐照和净辐射强迫，观察全球平均吸收短波、出射长波与净能量不平衡。先建立能量收支，再讨论温室效应。',
      controls, renderClimateOutput(calculateClimate({})),
      '这是顶层大气的简化黑体能量收支模型。有效辐射温度不是地表平均温度；模型不模拟云、海洋热惯性、垂直温度结构或完整反馈，因此不是气候预测。' +
      sourceLink('https://science.nasa.gov/earth/earth-observatory/climate-and-earths-energy-budget/','NASA Earth Observatory：Climate and Earth’s Energy Budget'));
  }

  function renderClimateOutput(result) {
    const arrows = [
      { y:48, name:'平均入射短波', value:result.incomingAverage, color:'skp-concept-climate-in' },
      { y:94, name:'反射回太空', value:result.reflectedShortwave, color:'skp-concept-climate-reflect' },
      { y:140, name:'吸收短波', value:result.absorbedShortwave, color:'skp-concept-climate-absorb' },
      { y:186, name:'出射长波', value:result.outgoingLongwave, color:'skp-concept-climate-out' }
    ];
    const lines = arrows.map(item =>
      '<text x="18" y="' + (item.y+14) + '">' + item.name + '</text>' +
      '<rect x="174" y="' + item.y + '" width="' + Math.max(2, 360 * item.value / 360) + '" height="22" rx="5" class="' + item.color + '"/>' +
      '<text x="550" y="' + (item.y+15) + '" text-anchor="end">' + fmt(item.value,2) + ' W/m²</text>'
    ).join('');
    const balance = result.netImbalance > 0.05 ? '正不平衡：输入多于输出，系统净吸收能量。'
      : result.netImbalance < -0.05 ? '负不平衡：输出多于输入，系统净释放能量。'
      : '近似平衡：吸收与向太空释放的能量接近。';
    return '<div class="skp-concept-lab-metrics skp-concept-lab-metrics--three">' +
      '<article><span>吸收太阳短波</span><strong>' + fmt(result.absorbedShortwave,2) + '</strong><small>W/m²</small></article>' +
      '<article><span>向太空出射长波</span><strong>' + fmt(result.outgoingLongwave,2) + '</strong><small>W/m²</small></article>' +
      '<article><span>净能量不平衡</span><strong>' + fmt(result.netImbalance,2) + '</strong><small>W/m²</small></article></div>' +
      '<svg class="skp-concept-chart" viewBox="0 0 620 235" role="img" aria-labelledby="skp-climate-title skp-climate-desc">' +
      '<title id="skp-climate-title">全球平均顶层大气能量收支图</title><desc id="skp-climate-desc">平均入射太阳短波分为反射和吸收两部分，地球系统以红外长波向太空释放能量。净辐射强迫会改变收支差额。</desc>' +
      '<text x="18" y="25">全球平均能量通量（W/m²）</text>' + lines +
      '<text x="18" y="229" class="skp-concept-chart-caption">入射平均值 S₀/4 = ' + fmt(result.incomingAverage,2) + '；净强迫 ΔF = ' + fmt(result.radiativeForcing,2) + ' W/m²</text></svg>' +
      '<p class="skp-concept-lab-success">' + balance + '</p>' +
      '<p class="skp-concept-lab-equation">吸收短波 = (S₀/4)(1−α) = ' + fmt(result.absorbedShortwave,2) + ' W/m²；出射长波 = σT⁴ = ' + fmt(result.outgoingLongwave,2) + ' W/m²；黑体平衡有效辐射温度 ≈ ' + fmt(result.equilibriumEffectiveTemperatureK,2) + ' K。</p>' +
      '<p class="skp-concept-lab-explain">NASA 以全球平均约 340 W/m² 的入射通量说明地球能量预算；本模型根据当前滑块重新计算，并将净强迫 ΔF 作为顶层大气净通量扰动。本图的有效辐射温度不是地表温度预测，也不把单一强迫转换成现实温升。</p>';
  }

  function renderOutput(topicId, result) {
    if (topicId === 'cell') return renderCellOutput(result);
    if (topicId === 'ecosystem') return renderEcosystemOutput(result);
    if (topicId === 'algorithms') return renderAlgorithmsOutput(result);
    if (topicId === 'climate') return renderClimateOutput(result);
    return base.renderOutput(topicId, result);
  }
  function render(topicId) {
    let html = '';
    if (topicId === 'cell') html = renderCell();
    else if (topicId === 'ecosystem') html = renderEcosystem();
    else if (topicId === 'algorithms') html = renderAlgorithms();
    else if (topicId === 'climate') html = renderClimate();
    else return base.render(topicId);
    return html.replace('data-concept-lab ', 'data-concept-topic="' + topicId + '" data-concept-lab ');
  }

  function formatControl(key, value, result) {
    if (key === 'mutationEnabled') return value ? '开启' : '关闭';
    if (key === 'mutationIndex') return String(value + 1);
    if (key === 'replacementCode') return DNA_BASES[value] || 'A';
    if (key.startsWith('efficiency')) return String(value) + '%';
    if (key === 'step') return String(value) + ' / ' + result.steps.length;
    if (key === 'albedo') return fmt(value, 2);
    if (key === 'radiativeForcing' || key === 'effectiveTemperatureK') return fmt(value, 1);
    if (key === 'solarConstant') return fmt(value, 0);
    return fmt(value, 0);
  }
  function update(rootElement, topicId) {
    const values = {};
    rootElement.querySelectorAll('[data-concept-field]').forEach(field => {
      values[field.dataset.conceptField] = field.type === 'checkbox' ? field.checked : Number(field.value);
    });
    const result = calculate(topicId, values);
    rootElement.querySelectorAll('[data-concept-value]').forEach(node => {
      const key = node.dataset.conceptValue;
      if (result[key] === undefined) return;
      node.textContent = formatControl(key, result[key], result);
    });
    const output = rootElement.querySelector('[data-concept-output]');
    if (output) output.innerHTML = renderOutput(topicId, result);
    return result;
  }
  function mount(container) {
    const rootElement = container && container.querySelector ? container.querySelector('[data-concept-lab]') : null;
    if (!rootElement || rootElement.dataset.conceptMounted === 'true') return false;
    const topicId = rootElement.dataset.conceptTopic;
    if (!NEW_TOPICS.includes(topicId)) return base.mount(container);
    rootElement.dataset.conceptMounted = 'true';
    rootElement.addEventListener('input', event => {
      if (event.target && event.target.matches('[data-concept-field]')) update(rootElement, topicId);
    });
    update(rootElement, topicId);
    return true;
  }

  root.PennyScienceConceptLabs = Object.freeze({
    version: '1.2.0',
    topicIds: TOPICS,
    calculate,
    render,
    renderOutput,
    mount
  });
})(typeof window !== 'undefined' ? window : globalThis);
