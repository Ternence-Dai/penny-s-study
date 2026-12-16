/* Penny Science NASA GISTEMP case study v1
 * Loads the official NASA GISS global land-ocean temperature anomaly CSV
 * through a same-origin, fixed-destination Pages Function. No sample fallback.
 */
(function (root) {
  'use strict';

  const ENDPOINT = '/api/gistemp';
  const SOURCE_URL = 'https://data.giss.nasa.gov/gistemp/';
  const DOWNLOADS_URL = 'https://data.giss.nasa.gov/gistemp/data_v4.html';
  const CACHE_TTL_MS = 30 * 60 * 1000;
  const STORAGE_KEY = 'penny-gistemp-cache-v1';
  let cachedDataset = null;

  function parseCsvLine(line) {
    const cells = [];
    let value = '';
    let quoted = false;
    for (let index = 0; index < line.length; index += 1) {
      const character = line[index];
      if (quoted) {
        if (character === '"' && line[index + 1] === '"') {
          value += '"';
          index += 1;
        } else if (character === '"') {
          quoted = false;
        } else {
          value += character;
        }
      } else if (character === '"' && value.length === 0) {
        quoted = true;
      } else if (character === ',') {
        cells.push(value.trim());
        value = '';
      } else {
        value += character;
      }
    }
    if (quoted) throw new TypeError('NASA CSV 中存在未闭合的引号。');
    cells.push(value.trim());
    return cells;
  }

  function numericCell(value) {
    const text = String(value == null ? '' : value).trim();
    if (!text || text === '***' || text.toLowerCase() === 'nan') return null;
    const number = Number(text);
    if (!Number.isFinite(number) || number < -5 || number > 5) {
      throw new TypeError('NASA CSV 包含不合理的温度异常值。');
    }
    return number;
  }

  function parseCsv(content) {
    if (typeof content !== 'string' || content.length < 100 || content.length > 256 * 1024) {
      throw new RangeError('NASA GISTEMP CSV 为空或超过 256 KB。');
    }
    const lines = content.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim());
    const headerIndex = lines.findIndex(line => /^\s*"?Year"?\s*,/i.test(line));
    if (headerIndex < 1 || !/^Land-Ocean:/i.test(lines[0].trim())) {
      throw new TypeError('无法识别 NASA GISTEMP v4 的数据说明行和字段表头。');
    }

    const headers = parseCsvLine(lines[headerIndex]).map(value => value.replace(/^"|"$/g, ''));
    const yearIndex = headers.findIndex(value => value.toLowerCase() === 'year');
    const annualIndex = headers.findIndex(value => value.toLowerCase() === 'j-d');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    if (yearIndex < 0 || annualIndex < 0 ||
        monthNames.some(month => !headers.includes(month))) {
      throw new TypeError('NASA GISTEMP CSV 缺少年份、年度 J-D 或月份字段。');
    }

    const rows = [];
    let previousYear = 1879;
    const maximumYear = new Date().getUTCFullYear() + 1;
    for (const line of lines.slice(headerIndex + 1)) {
      const cells = parseCsvLine(line);
      const rawYear = cells[yearIndex];
      if (!/^\d{4}$/.test(rawYear || '')) continue;
      const year = Number(rawYear);
      if (year < 1880 || year > maximumYear) {
        throw new RangeError('NASA GISTEMP 数据中的年份超出预期范围。');
      }
      if (year <= previousYear) {
        throw new TypeError('NASA GISTEMP 年份必须严格递增且不能重复。');
      }
      previousYear = year;
      if (cells.length < headers.length) {
        throw new TypeError('NASA GISTEMP 数据行字段数量不足。');
      }
      const annualAnomalyC = numericCell(cells[annualIndex]);
      const months = monthNames.map(month => numericCell(cells[headers.indexOf(month)]));
      if (annualAnomalyC !== null) {
        rows.push({ year, anomalyC: annualAnomalyC, months });
      }
    }
    if (rows.length < 10) {
      throw new RangeError('NASA GISTEMP 可用完整年度数据不足 10 年，拒绝绘制不完整图表。');
    }
    return rows;
  }

  function rollingAverage(series, endIndex, windowSize) {
    const size = windowSize || 5;
    if (endIndex < size - 1) return null;
    const values = series.slice(endIndex - size + 1, endIndex + 1);
    if (values.length !== size) return null;
    for (let index = 1; index < values.length; index += 1) {
      if (values[index].year !== values[index - 1].year + 1) return null;
    }
    return values.reduce((sum, row) => sum + row.anomalyC, 0) / size;
  }

  function format(value, digits) {
    if (!Number.isFinite(value)) return '—';
    return value.toFixed(digits === undefined ? 2 : digits);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, character =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]
    );
  }

  function makePath(points) {
    const segments = [];
    let segment = [];
    let previousYear = null;
    for (const point of points) {
      if (!Number.isFinite(point.y)) {
        if (segment.length) segments.push(segment);
        segment = [];
        previousYear = null;
        continue;
      }
      if (previousYear !== null && Number.isFinite(point.year) && point.year !== previousYear + 1) {
        if (segment.length) segments.push(segment);
        segment = [];
      }
      segment.push(point);
      previousYear = Number.isFinite(point.year) ? point.year : null;
    }
    if (segment.length) segments.push(segment);
    return segments.map(items => items.map((point, index) =>
      (index === 0 ? 'M' : 'L') + format(point.x, 2) + ' ' + format(point.y, 2)
    ).join(' ')).join(' ');
  }

  function renderChart(series, selectedIndex) {
    const width = 680, height = 286, left = 58, right = 22, top = 18, bottom = 46;
    const years = series.map(row => row.year);
    const values = series.map(row => row.anomalyC);
    const rolling = series.map((_, index) => rollingAverage(series, index, 5));
    const minValue = Math.min(0, ...values, ...rolling.filter(Number.isFinite));
    const maxValue = Math.max(0, ...values, ...rolling.filter(Number.isFinite));
    const padding = Math.max(0.12, (maxValue - minValue) * 0.1);
    const yMin = minValue - padding;
    const yMax = maxValue + padding;
    const firstYear = years[0];
    const lastYear = years[years.length - 1];
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const x = year => left + (year - firstYear) / Math.max(1, lastYear - firstYear) * plotWidth;
    const y = value => top + (yMax - value) / (yMax - yMin) * plotHeight;
    const annualPoints = series.map(row => ({ year: row.year, x: x(row.year), y: y(row.anomalyC) }));
    const rollingPoints = series.map((row, index) => ({
      year: row.year, x: x(row.year), y: rolling[index] === null ? null : y(rolling[index])
    })).filter(point => point.y !== null);
    const selected = series[selectedIndex];
    const yTicks = Array.from({ length: 5 }, (_, index) => yMin + (yMax - yMin) * index / 4);
    const grid = yTicks.map(value =>
      '<line x1="' + left + '" y1="' + format(y(value), 2) + '" x2="' + (width - right) + '" y2="' + format(y(value), 2) + '" class="skp-gistemp-grid"/>' +
      '<text x="' + (left - 9) + '" y="' + format(y(value) + 4, 2) + '" text-anchor="end">' + format(value, 1) + '</text>'
    ).join('');
    const annualDots = series.map(row =>
      '<circle cx="' + format(x(row.year), 2) + '" cy="' + format(y(row.anomalyC), 2) + '" r="1.8" class="skp-gistemp-dot"><title>' +
      row.year + ' 年：' + format(row.anomalyC, 2) + ' °C</title></circle>'
    ).join('');
    const selectedMean = rollingAverage(series, selectedIndex, 5);
    return '<svg class="skp-gistemp-chart" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-labelledby="skp-gistemp-chart-title skp-gistemp-chart-desc">' +
      '<title id="skp-gistemp-chart-title">NASA GISTEMP v4 全球年度陆海温度异常时间序列</title>' +
      '<desc id="skp-gistemp-chart-desc">细线为 NASA 发布的年度 J-D 温度异常，粗线为连续五年的滑动平均，虚线为零异常基准。单位摄氏度，基准期为 1951 至 1980 年。</desc>' +
      grid +
      '<line x1="' + left + '" y1="' + format(y(0), 2) + '" x2="' + (width - right) + '" y2="' + format(y(0), 2) + '" class="skp-gistemp-zero"/>' +
      '<path d="' + makePath(annualPoints) + '" class="skp-gistemp-annual"/>' +
      '<path d="' + makePath(rollingPoints) + '" class="skp-gistemp-average"/>' +
      annualDots +
      '<line x1="' + format(x(selected.year), 2) + '" y1="' + top + '" x2="' + format(x(selected.year), 2) + '" y2="' + (height - bottom) + '" class="skp-gistemp-selected-line"/>' +
      '<circle cx="' + format(x(selected.year), 2) + '" cy="' + format(y(selected.anomalyC), 2) + '" r="5.5" class="skp-gistemp-selected"><title>当前选择：' + selected.year + ' 年 ' + format(selected.anomalyC, 2) + ' °C</title></circle>' +
      '<line x1="' + left + '" y1="' + (height - bottom) + '" x2="' + (width - right) + '" y2="' + (height - bottom) + '" class="skp-gistemp-axis"/>' +
      '<text x="' + left + '" y="' + (height - 17) + '">' + firstYear + '</text>' +
      '<text x="' + (width - right) + '" y="' + (height - 17) + '" text-anchor="end">' + lastYear + '</text>' +
      '<text x="14" y="' + (top + 4) + '">异常（°C）</text>' +
      '<text x="' + (width / 2) + '" y="' + (height - 3) + '" text-anchor="middle">年份</text>' +
      '<g class="skp-gistemp-legend"><line x1="440" y1="16" x2="466" y2="16" class="skp-gistemp-annual"/><text x="472" y="20">年度 J-D</text><line x1="548" y1="16" x2="574" y2="16" class="skp-gistemp-average"/><text x="580" y="20">5 年均值</text></g>' +
      '</svg>' +
      '<div class="skp-gistemp-selected-readout"><strong>' + selected.year + ' 年</strong><span>年度异常 ' + format(selected.anomalyC, 2) + ' °C</span><span>5 年滑动均值 ' + format(selectedMean, 2) + ' °C</span></div>';
  }

  function renderResult(series, retrievedAt, selectedIndex) {
    const first = series[0];
    const latest = series[series.length - 1];
    const fiveYear = rollingAverage(series, series.length - 1, 5);
    const change = latest.anomalyC - first.anomalyC;
    const selected = series[selectedIndex];
    return '<div class="skp-gistemp-summary" aria-label="数据摘要">' +
      '<article><span>最新完整年度</span><strong>' + latest.year + '</strong><small>' + format(latest.anomalyC, 2) + ' °C 异常</small></article>' +
      '<article><span>最新 5 年平均</span><strong>' + format(fiveYear, 2) + '</strong><small>°C 异常</small></article>' +
      '<article><span>首末年度异常差</span><strong>' + (change >= 0 ? '+' : '') + format(change, 2) + '</strong><small>°C（不是绝对气温差）</small></article>' +
      '<article><span>完整年度样本</span><strong>' + series.length + '</strong><small>' + first.year + '—' + latest.year + '</small></article></div>' +
      '<div class="skp-gistemp-chart-wrap">' + renderChart(series, selectedIndex) + '</div>' +
      '<div class="skp-gistemp-year-control"><label for="skp-gistemp-year">选择年份</label><input id="skp-gistemp-year" type="range" min="0" max="' + (series.length - 1) + '" step="1" value="' + selectedIndex + '" data-gistemp-index><strong data-gistemp-selected-year>' + selected.year + '</strong></div>' +
      '<p class="skp-gistemp-readout" data-gistemp-selected-value aria-live="polite">所选年份的年度异常为 <strong>' + format(selected.anomalyC, 2) + ' °C</strong>；5 年滑动均值为 <strong>' + format(rollingAverage(series, selectedIndex, 5), 2) + ' °C</strong>。</p>' +
      '<p class="skp-gistemp-retrieved">本次读取时间：' + escapeHtml(retrievedAt) + '。只显示 NASA 已发布年度 J-D 数值的完整年度；当前未完成年度的 “***” 不参与年度均值。</p>';
  }

  function persistDataset(csv, dataset) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1,
        source: 'NASA GISS GISTEMP v4',
        csv,
        retrievedAt: dataset.retrievedAt,
        retrievedAtMs: dataset.retrievedAtMs
      }));
      return true;
    } catch (_) {
      return false;
    }
  }

  function readPersistedDataset() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw || raw.length > 300 * 1024) return null;
      const entry = JSON.parse(raw);
      if (!entry || entry.version !== 1 || entry.source !== 'NASA GISS GISTEMP v4' ||
          typeof entry.csv !== 'string' || typeof entry.retrievedAt !== 'string' || entry.retrievedAt.length > 64 ||
          !Number.isFinite(entry.retrievedAtMs)) return null;
      return {
        series: parseCsv(entry.csv),
        retrievedAt: entry.retrievedAt,
        retrievedAtMs: entry.retrievedAtMs,
        cachedOffline: true
      };
    } catch (_) {
      return null;
    }
  }

  function render() {
    return '<section class="skp-gistemp-case" data-gistemp-case aria-labelledby="skp-gistemp-title">' +
      '<header class="skp-gistemp-head"><div><span class="skp-eyebrow">REAL DATA CASE / NASA GISTEMP v4</span><h5 id="skp-gistemp-title">全球地表温度异常：1880 年至今</h5>' +
      '<p>读取 NASA Goddard Institute for Space Studies 发布的全球陆地—海洋温度指数年度数据。加载后可查看真实观测序列，并拖动年份研究年际波动和长期变化。</p></div><span class="skp-gistemp-tag">官方数据 · 无需密钥</span></header>' +
      '<div class="skp-gistemp-toolbar"><button type="button" data-gistemp-load>加载 NASA 最新数据</button><span data-gistemp-status role="status" aria-live="polite">尚未加载数据。离线时不会显示伪造的示例曲线。</span></div>' +
      '<div class="skp-gistemp-output" data-gistemp-output><div class="skp-gistemp-empty">加载后显示 NASA 原始年度数据、时间序列图、五年滑动平均和年份选择器。</div></div>' +
      '<div class="skp-gistemp-method"><strong>读图前先理解数据定义</strong><p>温度异常是相对于 1951—1980 年基准期平均值的偏差（°C），不是当地绝对气温，也不是相对于工业化前 1850—1900 年基准期的数值。J-D 表示 1—12 月年度平均；未完成年度的缺失值用 <code>***</code> 表示，不纳入完整年度统计。</p>' +
      '<p>NASA GISTEMP v4 综合地面气象站与海表温度资料，全球序列会随着迟到观测和质量控制而修订。年度异常差值描述该数据集两端年份的差，不单独证明某个单一因素的因果效应。</p></div>' +
      '<details class="skp-gistemp-exercise"><summary>数据解读练习</summary><ol><li>选择两个相隔较远的年份，比较它们相对于 1951—1980 年基准期的异常值。</li><li>比较细年度曲线和五年滑动平均：短期波动与长期变化分别表现在哪里？</li><li>解释为什么不能把图中的 +1.0 °C 直接说成某地气温为 1.0 °C。</li><li>指出该序列的基准期，并说明为什么跨数据集比较时必须核对基准期和分析方法。</li></ol></details>' +
      '<footer class="skp-gistemp-source">数据来源：<a href="' + SOURCE_URL + '" target="_blank" rel="noopener noreferrer">NASA GISS GISTEMP v4</a> · <a href="' + DOWNLOADS_URL + '" target="_blank" rel="noopener noreferrer">官方 CSV 下载与字段说明</a>。原始数据在加载时从 NASA 实时读取，未在应用内硬编码温度数值。</footer>' +
      '</section>';
  }

  function updateSelection(rootElement, series, index) {
    const safeIndex = Math.max(0, Math.min(series.length - 1, Math.round(index)));
    const slider = rootElement.querySelector('[data-gistemp-index]');
    if (slider) slider.value = String(safeIndex);
    const selected = series[safeIndex];
    const selectedYear = rootElement.querySelector('[data-gistemp-selected-year]');
    const output = rootElement.querySelector('[data-gistemp-output]');
    const readout = rootElement.querySelector('[data-gistemp-selected-value]');
    if (selectedYear) selectedYear.textContent = String(selected.year);
    if (readout) {
      readout.innerHTML = '所选年份的年度异常为 <strong>' + format(selected.anomalyC, 2) +
        ' °C</strong>；5 年滑动均值为 <strong>' +
        format(rollingAverage(series, safeIndex, 5), 2) + ' °C</strong>。';
    }
    if (output) {
      const chart = output.querySelector('.skp-gistemp-chart');
      const oldReadout = output.querySelector('.skp-gistemp-selected-readout');
      if (chart && oldReadout) {
        const wrapper = output.querySelector('.skp-gistemp-chart-wrap');
        if (wrapper) wrapper.innerHTML = renderChart(series, safeIndex);
      }
    }
  }

  async function load(rootElement) {
    const status = rootElement.querySelector('[data-gistemp-status]');
    const output = rootElement.querySelector('[data-gistemp-output]');
    const button = rootElement.querySelector('[data-gistemp-load]');
    if (button) button.disabled = true;
    if (status) status.textContent = '正在从 NASA GISS 读取 CSV 并校验字段…';
    try {
      let dataset;
      if (cachedDataset && Date.now() - cachedDataset.retrievedAtMs < CACHE_TTL_MS) {
        dataset = cachedDataset;
      } else {
        const response = await fetch(ENDPOINT, {
          method: 'GET',
          headers: { Accept: 'text/csv' },
          credentials: 'omit',
          cache: 'no-store'
        });
        if (!response.ok) {
          let message = 'NASA 数据暂时不可用（HTTP ' + response.status + '）。';
          try {
            const payload = await response.json();
            if (payload && typeof payload.error === 'string') message = payload.error;
          } catch (_) {}
          throw new Error(message);
        }
        const csv = await response.text();
        const series = parseCsv(csv);
        dataset = {
          series,
          retrievedAt: new Date().toLocaleString(),
          retrievedAtMs: Date.now()
        };
        cachedDataset = dataset;
        persistDataset(csv, dataset);
      }
      if (output) {
        output.innerHTML = renderResult(dataset.series, dataset.retrievedAt, dataset.series.length - 1);
      }
      if (status) {
        const first = dataset.series[0].year;
        const last = dataset.series[dataset.series.length - 1].year;
        status.textContent = '已通过字段和年份校验：' + dataset.series.length +
          ' 个完整年度，覆盖 ' + first + '—' + last + '。';
      }
    } catch (error) {
      const offlineDataset = readPersistedDataset();
      if (offlineDataset) {
        cachedDataset = offlineDataset;
        if (output) output.innerHTML = renderResult(
          offlineDataset.series, offlineDataset.retrievedAt + '（本地缓存）',
          offlineDataset.series.length - 1
        );
        if (status) status.textContent = '网络不可用，已使用此前成功校验的本机数据缓存；数据读取时间：' + offlineDataset.retrievedAt + '。';
      } else {
        if (output) output.innerHTML = '<div class="skp-gistemp-error" role="alert">' +
          String(error && error.message ? error.message : 'NASA 数据读取失败。')
            .replace(/[&<>"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character]) +
          '<p>请检查网络后重试，或直接打开 NASA 官方数据下载页。此案例不会使用虚构数据替代加载失败。</p></div>';
        if (status) status.textContent = '未取得可验证的 NASA 数据。';
      }
    } finally {
      if (button) button.disabled = false;
    }
  }

  function mount(container) {
    const rootElement = container && container.querySelector ? container.querySelector('[data-gistemp-case]') : null;
    if (!rootElement || rootElement.dataset.gistempMounted === 'true') return false;
    rootElement.dataset.gistempMounted = 'true';
    rootElement.addEventListener('click', async event => {
      const button = event.target.closest('[data-gistemp-load]');
      if (button) await load(rootElement);
    });
    rootElement.addEventListener('input', event => {
      if (!event.target.matches('[data-gistemp-index]') || !cachedDataset) return;
      const index = Number(event.target.value);
      updateSelection(rootElement, cachedDataset.series, index);
    });
    return true;
  }

  root.PennyClimateCase = Object.freeze({
    version: '1.0.0',
    render,
    mount,
    parseCsv,
    rollingAverage
  });
})(typeof window !== 'undefined' ? window : globalThis);
