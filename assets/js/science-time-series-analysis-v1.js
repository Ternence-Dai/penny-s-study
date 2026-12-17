/* Penny Science Time-series Analysis v1
 * Local-first, deterministic time-series exploration. No network calls,
 * no imputation, no mutation of the imported source rows.
 */
(function (root) {
  'use strict';

  const DEFAULTS = Object.freeze({ windowSize: 7, anomalyThreshold: 3.5, maxLag: 12, minimumLagPairs: 6 });

  function median(values) {
    const sorted = values.filter(Number.isFinite).slice().sort((a, b) => a - b);
    if (!sorted.length) return null;
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  }

  function parseTimestamp(value) {
    const text = String(value == null ? '' : value).trim();
    if (!text) return null;
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (dateOnly) {
      const year = Number(dateOnly[1]);
      const month = Number(dateOnly[2]);
      const day = Number(dateOnly[3]);
      const date = new Date(Date.UTC(year, month - 1, day));
      if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
      return date.getTime();
    }
    // Datetime strings must carry Z or an explicit UTC offset; browser-local
    // timestamps are deliberately rejected to avoid machine-dependent results.
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(text)) return null;
    const timestamp = Date.parse(text);
    return Number.isFinite(timestamp) ? timestamp : null;
  }

  function validateShape(headers, rows) {
    if (!Array.isArray(headers) || !headers.length || headers.length > 50) throw new TypeError('时间序列分析需要有效的字段表头。');
    const normalized = headers.map(value => String(value == null ? '' : value).trim().toLocaleLowerCase());
    if (normalized.some(value => !value) || new Set(normalized).size !== normalized.length) throw new TypeError('字段名为空或重复，无法执行时间序列分析。');
    if (!Array.isArray(rows) || rows.length > 5000) throw new RangeError('时间序列数据行数无效或超过 5000 行上限。');
    rows.forEach((row, index) => {
      if (!Array.isArray(row) || row.length !== headers.length) throw new TypeError('第 ' + (index + 1) + ' 行字段数量与表头不一致。');
    });
  }

  function pearson(xs, ys) {
    if (xs.length !== ys.length || xs.length < 3) return null;
    const meanX = xs.reduce((sum, value) => sum + value, 0) / xs.length;
    const meanY = ys.reduce((sum, value) => sum + value, 0) / ys.length;
    let xx = 0, yy = 0, xy = 0;
    for (let index = 0; index < xs.length; index += 1) {
      const dx = xs[index] - meanX;
      const dy = ys[index] - meanY;
      xx += dx * dx;
      yy += dy * dy;
      xy += dx * dy;
    }
    if (xx <= 0 || yy <= 0) return null;
    return Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy)));
  }

  function timestampedRows(headers, rows, timeField) {
    const timeIndex = headers.indexOf(timeField);
    if (timeIndex < 0) throw new TypeError('所选时间字段不存在。');
    const records = [];
    let invalidTimeRows = 0;
    rows.forEach((row, rowIndex) => {
      const timestamp = parseTimestamp(row[timeIndex]);
      if (timestamp === null) {
        invalidTimeRows += 1;
        return;
      }
      records.push({ timestamp, rowIndex, row });
    });
    records.sort((left, right) => left.timestamp - right.timestamp || left.rowIndex - right.rowIndex);
    for (let index = 1; index < records.length; index += 1) {
      if (records[index].timestamp === records[index - 1].timestamp) {
        throw new TypeError('时间字段存在重复时间戳（' + new Date(records[index].timestamp).toISOString() + '），请先核实重复记录。');
      }
    }
    const intervals = records.slice(1).map((record, index) => record.timestamp - records[index].timestamp);
    const typicalIntervalMs = median(intervals);
    const intervalToleranceMs = typicalIntervalMs === null ? null : Math.max(1, typicalIntervalMs * 0.05);
    const regularSampling = intervals.length > 0 && intervals.every(value => Math.abs(value - typicalIntervalMs) <= intervalToleranceMs);
    return { records, invalidTimeRows, intervals, typicalIntervalMs, regularSampling };
  }

  function analyzeTimeSeries(headers, rows, timeField, valueField, options) {
    validateShape(headers, rows);
    const valueIndex = headers.indexOf(valueField);
    if (valueIndex < 0) throw new TypeError('所选测量字段不存在。');
    if (valueField === timeField) throw new TypeError('时间字段与测量字段必须不同。');
    const settings = Object.assign({}, DEFAULTS, options || {});
    const windowSize = Math.max(3, Math.min(60, Math.floor(Number(settings.windowSize) || DEFAULTS.windowSize)));
    const threshold = Math.max(1, Math.min(10, Number(settings.anomalyThreshold) || DEFAULTS.anomalyThreshold));
    const sorted = timestampedRows(headers, rows, timeField);
    const points = [];
    let invalidNumericRows = 0;
    sorted.records.forEach(record => {
      const raw = String(record.row[valueIndex] == null ? '' : record.row[valueIndex]).trim();
      const value = raw === '' ? NaN : Number(raw);
      if (!Number.isFinite(value)) {
        invalidNumericRows += 1;
        return;
      }
      points.push({ timestamp: record.timestamp, rowIndex: record.rowIndex, value });
    });
    if (points.length < 6) throw new RangeError('至少需要 6 组有效时间与数值配对；当前只有 ' + points.length + ' 组。');

    const origin = points[0].timestamp;
    const xs = points.map(point => (point.timestamp - origin) / 86400000);
    const ys = points.map(point => point.value);
    const meanX = xs.reduce((sum, value) => sum + value, 0) / xs.length;
    const meanY = ys.reduce((sum, value) => sum + value, 0) / ys.length;
    let sxx = 0, sxy = 0, syy = 0;
    for (let index = 0; index < points.length; index += 1) {
      const dx = xs[index] - meanX;
      const dy = ys[index] - meanY;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }
    const slopePerDay = sxx > 0 ? sxy / sxx : null;
    const intercept = slopePerDay === null ? null : meanY - slopePerDay * meanX;
    let residualSquares = 0;
    const fit = points.map((point, index) => {
      const predicted = intercept === null ? null : intercept + slopePerDay * xs[index];
      const residual = predicted === null ? null : point.value - predicted;
      if (residual !== null) residualSquares += residual * residual;
      return predicted;
    });
    const rSquared = syy > 0 && slopePerDay !== null ? Math.max(0, Math.min(1, 1 - residualSquares / syy)) : null;

    const enriched = points.map((point, index) => {
      const rollingValues = ys.slice(Math.max(0, index - windowSize + 1), index + 1);
      const previous = points.slice(Math.max(0, index - windowSize), index);
      const rollingMean = rollingValues.length === windowSize
        ? rollingValues.reduce((sum, value) => sum + value, 0) / rollingValues.length : null;
      const priorMedian = previous.length >= 3 ? median(previous.map(item => item.value)) : null;
      let baselinePrediction = null;
      let scale = null;
      let robustScore = null;
      let anomaly = false;
      let anomalyReason = '';
      if (previous.length >= 3) {
        // Theil-Sen local trend forecast: median of pairwise prior slopes and
        // median intercept, fitted strictly on earlier observations.
        const localOrigin = previous[0].timestamp;
        const priorDays = previous.map(item => (item.timestamp - localOrigin) / 86400000);
        const slopes = [];
        for (let left = 0; left < previous.length; left += 1) {
          for (let right = left + 1; right < previous.length; right += 1) {
            const elapsed = priorDays[right] - priorDays[left];
            if (elapsed > 0) slopes.push((previous[right].value - previous[left].value) / elapsed);
          }
        }
        const localSlope = median(slopes) || 0;
        const intercept = median(previous.map((item, priorIndex) => item.value - localSlope * priorDays[priorIndex]));
        const residuals = previous.map((item, priorIndex) => item.value - (intercept + localSlope * priorDays[priorIndex]));
        const residualCenter = median(residuals);
        const centeredResiduals = residuals.map(value => value - residualCenter);
        const mad = median(centeredResiduals.map(Math.abs));
        if (mad > 0) scale = 1.4826 * mad;
        else {
          const ordered = centeredResiduals.slice().sort((a, b) => a - b);
          const iqrScale = (quantile(ordered, 0.75) - quantile(ordered, 0.25)) / 1.349;
          if (iqrScale > 0) scale = iqrScale;
        }
        const currentDays = (point.timestamp - localOrigin) / 86400000;
        baselinePrediction = intercept + localSlope * currentDays + residualCenter;
        const deviation = Math.abs(point.value - baselinePrediction);
        if (scale !== null && scale > 0) {
          robustScore = deviation / scale;
          anomaly = robustScore >= threshold;
        } else {
          anomaly = deviation > Number.EPSILON * Math.max(1, Math.abs(baselinePrediction));
          anomalyReason = anomaly ? '历史趋势残差无离散度' : '';
        }
      }
      return Object.freeze({
        timestamp: point.timestamp,
        time: new Date(point.timestamp).toISOString(),
        rowIndex: point.rowIndex,
        value: point.value,
        elapsedDays: xs[index],
        rollingMean,
        priorMedian,
        baselinePrediction,
        robustScale: scale,
        robustScore,
        anomaly,
        anomalyReason,
        trend: fit[index]
      });
    });
    const anomalyCount = enriched.filter(point => point.anomaly).length;
    return Object.freeze({
      timeField, valueField, windowSize, anomalyThreshold: threshold,
      rowCount: rows.length,
      timestampCount: sorted.records.length,
      invalidTimeRows: sorted.invalidTimeRows,
      invalidNumericRows,
      n: enriched.length,
      startTime: enriched[0].time,
      endTime: enriched[enriched.length - 1].time,
      typicalIntervalMs: sorted.typicalIntervalMs,
      regularSampling: sorted.regularSampling,
      slopePerDay,
      rSquared,
      anomalyCount,
      points: Object.freeze(enriched)
    });
  }

  function quantile(sortedValues, fraction) {
    if (!sortedValues.length) return null;
    const position = (sortedValues.length - 1) * fraction;
    const lower = Math.floor(position);
    const upper = Math.ceil(position);
    return sortedValues[lower] + (sortedValues[upper] - sortedValues[lower]) * (position - lower);
  }

  function calculateLagCorrelation(headers, rows, timeField, xField, yField, options) {
    validateShape(headers, rows);
    if (headers.indexOf(xField) < 0 || headers.indexOf(yField) < 0) throw new TypeError('滞后相关字段不存在。');
    if (xField === timeField || yField === timeField) throw new TypeError('时间字段不能作为数值变量参与滞后相关。');
    const sorted = timestampedRows(headers, rows, timeField);
    const xIndex = headers.indexOf(xField);
    const yIndex = headers.indexOf(yField);
    const records = sorted.records.map(record => ({
      timestamp: record.timestamp,
      rowIndex: record.rowIndex,
      x: parseNumeric(record.row[xIndex]),
      y: parseNumeric(record.row[yIndex])
    }));
    const settings = Object.assign({}, DEFAULTS, options || {});
    const requestedLag = Math.max(1, Math.min(24, Math.floor(Number(settings.maxLag) || DEFAULTS.maxLag)));
    const minimumPairs = Math.max(4, Math.min(30, Math.floor(Number(settings.minimumLagPairs) || DEFAULTS.minimumLagPairs)));
    if (records.length < minimumPairs) {
      return Object.freeze({ xField, yField, regularSampling: sorted.regularSampling, typicalIntervalMs: sorted.typicalIntervalMs, maxLag: 0, minimumPairs, lags: [], bestLag: null, reason: '至少需要 ' + minimumPairs + ' 个按时间排列的时间点。' });
    }
    if (!sorted.regularSampling) {
      return Object.freeze({ xField, yField, regularSampling: false, typicalIntervalMs: sorted.typicalIntervalMs, maxLag: 0, minimumPairs, lags: [], bestLag: null, reason: '采样间隔不规则；为避免把“相邻行”误当成相同时间跨度，已禁用滞后计算。' });
    }
    const maxLag = Math.min(requestedLag, Math.floor((records.length - minimumPairs) / 1));
    const lags = [];
    for (let lag = -maxLag; lag <= maxLag; lag += 1) {
      const xs = [];
      const ys = [];
      records.forEach((record, index) => {
        const otherIndex = index + lag;
        if (otherIndex < 0 || otherIndex >= records.length) return;
        const other = records[otherIndex];
        if (Number.isFinite(record.x) && Number.isFinite(other.y)) {
          xs.push(record.x);
          ys.push(other.y);
        }
      });
      lags.push(Object.freeze({ lag, count: xs.length, coefficient: xs.length >= minimumPairs ? pearson(xs, ys) : null }));
    }
    const usable = lags.filter(item => item.coefficient !== null);
    const bestLag = usable.length ? usable.reduce((best, item) =>
      Math.abs(item.coefficient) > Math.abs(best.coefficient) ? item : best) : null;
    return Object.freeze({
      xField, yField, regularSampling: true,
      typicalIntervalMs: sorted.typicalIntervalMs,
      intervalLabel: formatInterval(sorted.typicalIntervalMs),
      maxLag, minimumPairs, lags: Object.freeze(lags), bestLag,
      convention: '正滞后 k 表示 X(t) 与 Y(t+k) 的相关；负滞后表示 X(t) 与 Y(t−|k|) 的相关。',
      reason: usable.length ? '' : '各滞后位置的完整配对不足，未计算相关系数。'
    });
  }

  function parseNumeric(value) {
    const text = String(value == null ? '' : value).trim();
    if (!text) return NaN;
    const number = Number(text);
    return Number.isFinite(number) ? number : NaN;
  }

  function formatInterval(value) {
    if (!Number.isFinite(value)) return '未知';
    if (value < 1000) return Math.round(value) + ' ms';
    if (value < 60000) return (value / 1000).toFixed(2) + ' 秒';
    if (value < 3600000) return (value / 60000).toFixed(2) + ' 分钟';
    if (value < 86400000) return (value / 3600000).toFixed(2) + ' 小时';
    return (value / 86400000).toFixed(2) + ' 天';
  }

  function detectTimeFields(headers, rows) {
    validateShape(headers, rows);
    return headers.map((name, index) => {
      const samples = rows.slice(0, Math.min(rows.length, 100)).map(row => row[index]).filter(value => String(value == null ? '' : value).trim() !== '');
      const valid = samples.filter(value => parseTimestamp(value) !== null).length;
      return { name, index, valid, total: samples.length, ratio: samples.length ? valid / samples.length : 0 };
    }).filter(field => field.valid >= 3 && field.ratio >= 0.6).sort((a, b) => b.ratio - a.ratio || b.valid - a.valid);
  }

  function csvCell(value) {
    const text = value === null || value === undefined ? '' : String(value);
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function exportAnalysisCsv(model) {
    if (!model || !Array.isArray(model.points)) throw new TypeError('没有可导出的时间序列分析结果。');
    const header = ['source_row_number', 'timestamp_utc', 'observed_value', 'rolling_mean', 'prior_median', 'baseline_prediction', 'robust_scale', 'robust_score', 'is_anomaly', 'trend_estimate'];
    const lines = [header.map(csvCell).join(',')];
    model.points.forEach(point => {
      lines.push([
        point.rowIndex + 2,
        point.time,
        point.value,
        point.rollingMean,
        point.priorMedian,
        point.baselinePrediction,
        point.robustScale,
        point.robustScore,
        point.anomaly,
        point.trend
      ].map(csvCell).join(','));
    });
    return '\uFEFF' + lines.join('\r\n');
  }

  const api = Object.freeze({
    DEFAULTS, parseTimestamp, median, pearson, detectTimeFields,
    analyzeTimeSeries, calculateLagCorrelation, exportAnalysisCsv
  });
  root.PennyScienceTimeSeriesAnalysis = api;

  if (typeof document === 'undefined') return;

  let latest = null;
  let selection = { timeField: '', valueField: '', xField: '', yField: '', windowSize: String(DEFAULTS.windowSize) };
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function option(select, value, label) {
    const item = el('option', '', label);
    item.value = value;
    item.selected = select.value === value;
    select.appendChild(item);
  }

  function makeSelect(labelText, key, values, selected) {
    const label = el('label', 'pdw-ts-control', labelText);
    const select = el('select', 'pdw-select');
    select.dataset.pdwTsControl = key;
    select.setAttribute('aria-label', labelText);
    values.forEach(item => option(select, item.value, item.label));
    select.value = selected;
    label.appendChild(select);
    return { label, select };
  }

  function metric(label, value, note) {
    const node = el('div', 'pdw-ts-metric');
    node.append(el('span', '', label), el('strong', '', value));
    if (note) node.appendChild(el('small', '', note));
    return node;
  }

  function svgNode(parent, tag, attrs, text) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([key, value]) => node.setAttribute(key, String(value)));
    if (text !== undefined) node.textContent = String(text);
    parent.appendChild(node);
    return node;
  }

  function renderChart(parent, model) {
    const wrap = el('div', 'pdw-ts-chart-wrap');
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 900 370');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', model.valueField + ' 时间序列观测、滚动均值和线性趋势');
    svg.setAttribute('class', 'pdw-ts-chart');
    svgNode(svg, 'title', {}, '时间序列趋势、滚动均值与候选异常点');
    svgNode(svg, 'desc', {}, model.valueField + ' 的真实观测值、滚动均值和线性趋势。菱形表示候选异常，原始数值可在数据预览与导出表中核对。');
    const defs = svgNode(svg, 'defs');
    const signalGradient = svgNode(defs, 'linearGradient', { id: 'pdw-ts-signal-gradient', x1: '0', y1: '0', x2: '1', y2: '0' });
    svgNode(signalGradient, 'stop', { offset: '0%', 'stop-color': '#58e3d6' });
    svgNode(signalGradient, 'stop', { offset: '55%', 'stop-color': '#68b9ff' });
    svgNode(signalGradient, 'stop', { offset: '100%', 'stop-color': '#a18aff' });
    const areaGradient = svgNode(defs, 'linearGradient', { id: 'pdw-ts-area-gradient', x1: '0', y1: '0', x2: '0', y2: '1' });
    svgNode(areaGradient, 'stop', { offset: '0%', 'stop-color': '#62dcca', 'stop-opacity': '.24' });
    svgNode(areaGradient, 'stop', { offset: '100%', 'stop-color': '#62dcca', 'stop-opacity': '0' });
    const glow = svgNode(defs, 'filter', { id: 'pdw-ts-signal-glow', x: '-40%', y: '-40%', width: '180%', height: '180%' });
    svgNode(glow, 'feGaussianBlur', { stdDeviation: '3.2', result: 'blur' });
    const merge = svgNode(glow, 'feMerge');
    svgNode(merge, 'feMergeNode', { in: 'blur' });
    svgNode(merge, 'feMergeNode', { in: 'SourceGraphic' });
    const margin = { left: 76, right: 28, top: 25, bottom: 56 };
    const width = 900 - margin.left - margin.right;
    const height = 370 - margin.top - margin.bottom;
    const first = model.points[0].timestamp;
    const last = model.points[model.points.length - 1].timestamp;
    const xSpan = Math.max(1, last - first);
    const values = model.points.flatMap(point => [point.value, point.rollingMean, point.trend]).filter(Number.isFinite);
    let low = Math.min(...values), high = Math.max(...values);
    if (low === high) { low -= 1; high += 1; }
    const yPad = (high - low) * 0.1;
    low -= yPad; high += yPad;
    const x = timestamp => margin.left + (timestamp - first) / xSpan * width;
    const y = value => margin.top + (high - value) / (high - low) * height;
    for (let tick = 0; tick <= 4; tick += 1) {
      const gx = margin.left + width * tick / 4;
      const gy = margin.top + height * tick / 4;
      svgNode(svg, 'line', { x1: gx, y1: margin.top, x2: gx, y2: margin.top + height, stroke: 'rgba(119,164,199,.12)', 'stroke-width': 1, 'stroke-dasharray': '2 7' });
      svgNode(svg, 'line', { x1: margin.left, y1: gy, x2: margin.left + width, y2: gy, stroke: 'rgba(119,164,199,.2)', 'stroke-width': 1, 'stroke-dasharray': '3 7' });
      const date = new Date(first + xSpan * tick / 4).toISOString().slice(0, 10);
      svgNode(svg, 'text', { x: gx, y: margin.top + height + 21, fill: '#8faac1', 'font-size': 11, 'text-anchor': 'middle' }, date);
      svgNode(svg, 'text', { x: margin.left - 10, y: gy + 4, fill: '#8faac1', 'font-size': 11, 'text-anchor': 'end' }, (high - (high - low) * tick / 4).toPrecision(4));
    }
    svgNode(svg, 'line', { x1: margin.left, y1: margin.top + height, x2: margin.left + width, y2: margin.top + height, stroke: '#8faac1', 'stroke-width': 1.4 });
    svgNode(svg, 'line', { x1: margin.left, y1: margin.top, x2: margin.left, y2: margin.top + height, stroke: '#8faac1', 'stroke-width': 1.4 });

    function addSeries(key, stroke, widthPx, dash) {
      let path = '';
      let drawing = false;
      let previousTimestamp = null;
      const cadence = model.typicalIntervalMs;
      model.points.forEach(point => {
        const value = point[key];
        if (!Number.isFinite(value)) { drawing = false; previousTimestamp = null; return; }
        const hasGap = previousTimestamp !== null && cadence && point.timestamp - previousTimestamp > cadence * 1.05;
        path += (drawing && !hasGap ? 'L' : 'M') + x(point.timestamp).toFixed(2) + ',' + y(value).toFixed(2) + ' ';
        drawing = true;
        previousTimestamp = point.timestamp;
      });
      if (!path.trim()) return;
      const attributes = { d: path.trim(), fill: 'none', stroke, 'stroke-width': widthPx, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', class: 'pdw-ts-series pdw-ts-series--' + key, ...(dash ? { 'stroke-dasharray': dash } : {}) };
      if (key === 'value') svgNode(svg, 'path', { ...attributes, stroke: 'url(#pdw-ts-signal-gradient)', 'stroke-width': 7, opacity: '.24', filter: 'url(#pdw-ts-signal-glow)' });
      svgNode(svg, 'path', attributes);
    }
    // Fill only contiguous observed segments; gaps are never bridged by the area.
    const segments = [];
    let segment = [];
    let previousTime = null;
    model.points.forEach(point => {
      const gap = previousTime !== null && model.typicalIntervalMs && point.timestamp - previousTime > model.typicalIntervalMs * 1.05;
      if (!Number.isFinite(point.value) || gap) {
        if (segment.length > 1) segments.push(segment);
        segment = [];
      }
      if (Number.isFinite(point.value)) segment.push(point);
      previousTime = Number.isFinite(point.value) ? point.timestamp : null;
    });
    if (segment.length > 1) segments.push(segment);
    const baselineY = margin.top + height;
    const areaPath = segments.map(points => {
      const line = points.map((point, index) => (index ? 'L' : 'M') + x(point.timestamp).toFixed(2) + ',' + y(point.value).toFixed(2)).join(' ');
      return line + ' L' + x(points[points.length - 1].timestamp).toFixed(2) + ',' + baselineY + ' L' + x(points[0].timestamp).toFixed(2) + ',' + baselineY + ' Z';
    }).join(' ');
    if (areaPath) svgNode(svg, 'path', { d: areaPath, fill: 'url(#pdw-ts-area-gradient)', stroke: 'none', class: 'pdw-ts-area' });
    addSeries('trend', '#ffc47d', 2, '7 6');
    addSeries('rollingMean', '#70f0d8', 2.5, '');
    addSeries('value', 'url(#pdw-ts-signal-gradient)', 2.2, '');
    const stride = Math.max(1, Math.ceil(model.points.length / 250));
    model.points.forEach((point, index) => {
      if (index % stride !== 0 && index !== model.points.length - 1 && !point.anomaly) return;
      const markerX = x(point.timestamp);
      const markerY = y(point.value);
      const marker = point.anomaly
        ? svgNode(svg, 'rect', { x: markerX - 4.4, y: markerY - 4.4, width: 8.8, height: 8.8, transform: 'rotate(45 ' + markerX + ' ' + markerY + ')', fill: '#ffb2a8', stroke: '#fff0ed', 'stroke-width': 1.5, class: 'pdw-ts-anomaly-marker' })
        : svgNode(svg, 'circle', { cx: markerX, cy: markerY, r: 2.3, fill: '#b8f8ed', stroke: '#e5fffa', 'stroke-width': .6, class: 'pdw-ts-observation-marker' });
      svgNode(marker, 'title', {}, new Date(point.timestamp).toISOString() + ' · ' + point.value + (point.anomaly ? ' · 候选异常 / 菱形标记' : ''));
    });
    const legend = el('div', 'pdw-ts-legend');
    [['观测值','#7ca7fb'],['滚动均值','#7bd7cc'],['线性趋势','#f1b86c'],['候选异常','#ff727f']].forEach(item => {
      const entry = el('span', '');
      const swatch = el('i', '');
      swatch.style.background = item[1];
      entry.append(swatch, document.createTextNode(item[0]));
      legend.appendChild(entry);
    });
    const chartMeta = el('div', 'pdw-ts-chart-meta');
    chartMeta.append(
      el('span', 'pdw-ts-chart-meta__tag', 'SIGNAL TRACE / 01'),
      el('strong', '', model.valueField),
      el('small', '', model.n + ' observations · ' + model.startTime.slice(0, 10) + ' — ' + model.endTime.slice(0, 10) + ' · UTC')
    );
    wrap.append(chartMeta, svg, legend);
    parent.appendChild(wrap);
  }

  function renderLagProfile(parent, report) {
    if (!report || !Array.isArray(report.lags) || !report.lags.length) return;
    const frame = el('div', 'pdw-ts-lag-visual');
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 900 210');
    svg.setAttribute('role', 'img');
    svg.setAttribute('class', 'pdw-ts-lag-svg');
    svg.setAttribute('aria-label', '滞后相关系数图：横轴为滞后步数，纵轴为 Pearson r，正相关向上、负相关向下。');
    svgNode(svg, 'title', {}, '滞后相关系数谱');
    svgNode(svg, 'desc', {}, report.convention + ' 每根柱代表一个滞后位置，颜色用于突出最强相关，不代表因果。');
    const margin = { left: 42, right: 22, top: 22, bottom: 43 };
    const width = 900 - margin.left - margin.right;
    const zeroY = 102;
    const amplitude = 66;
    const count = report.lags.length;
    const step = width / count;
    const barWidth = Math.max(5, Math.min(24, step * .58));
    [-1, -.5, 0, .5, 1].forEach(level => {
      const y = zeroY - level * amplitude;
      svgNode(svg, 'line', {
        x1: margin.left, y1: y, x2: margin.left + width, y2: y,
        stroke: level === 0 ? 'rgba(164,203,222,.62)' : 'rgba(119,164,199,.18)',
        'stroke-width': level === 0 ? 1.5 : 1,
        'stroke-dasharray': level === 0 ? '' : '3 7'
      });
      if (level === -1 || level === 0 || level === 1) {
        svgNode(svg, 'text', { x: margin.left - 10, y: y + 4, fill: '#7996b0', 'font-size': 10, 'text-anchor': 'end' }, level.toFixed(1));
      }
    });
    report.lags.forEach((item, index) => {
      const center = margin.left + step * (index + .5);
      if (item.coefficient === null) {
        svgNode(svg, 'line', { x1: center, y1: zeroY - 3, x2: center, y2: zeroY + 3, stroke: 'rgba(139,166,190,.3)', 'stroke-width': 2, 'stroke-linecap': 'round' });
      } else {
        const height = Math.max(2, Math.abs(item.coefficient) * amplitude);
        const isBest = report.bestLag && item.lag === report.bestLag.lag;
        const positive = item.coefficient >= 0;
        const fill = isBest ? '#ffc47d' : positive ? '#62e8d4' : '#a895ff';
        const rect = svgNode(svg, 'rect', {
          x: center - barWidth / 2,
          y: positive ? zeroY - height : zeroY,
          width: barWidth,
          height,
          rx: Math.min(4, barWidth / 3),
          fill,
          opacity: isBest ? 1 : .78,
          class: isBest ? 'pdw-ts-lag-bar is-best' : 'pdw-ts-lag-bar'
        });
        svgNode(rect, 'title', {}, '滞后 ' + item.lag + ' · r=' + item.coefficient.toFixed(4) + ' · n=' + item.count);
      }
      const label = item.lag === 0 || item.lag % 3 === 0;
      if (label) {
        const text = item.lag > 0 ? '+' + item.lag : String(item.lag);
        svgNode(svg, 'text', { x: center, y: 190, fill: report.bestLag && item.lag === report.bestLag.lag ? '#ffd49f' : '#8da8bf', 'font-size': 10, 'text-anchor': 'middle' }, text);
      }
    });
    svgNode(svg, 'text', { x: margin.left, y: 13, fill: '#91aec6', 'font-size': 10 }, 'PEARSON r');
    svgNode(svg, 'text', { x: margin.left + width, y: 205, fill: '#91aec6', 'font-size': 10, 'text-anchor': 'end' }, 'LAG STEPS →');
    const legend = el('div', 'pdw-ts-legend pdw-ts-lag-legend');
    [['正相关','#62e8d4'],['负相关','#a895ff'],['最强相关','#ffc47d']].forEach(item => {
      const entry = el('span', '');
      const swatch = el('i', '');
      swatch.style.background = item[1];
      entry.append(swatch, document.createTextNode(item[0]));
      legend.appendChild(entry);
    });
    frame.append(svg, legend);
    parent.appendChild(frame);
  }

  function renderLag(parent, headers, rows, timeField) {
    const candidates = headers.filter(name => name !== timeField && !/(^|\b)(id|key|code|cid|run\s*id|record\s*id)(\b|$)/i.test(name) && rows.filter(row => Number.isFinite(parseNumeric(row[headers.indexOf(name)]))).length >= 6);
    const controls = el('div', 'pdw-ts-controls pdw-ts-lag-controls');
    if (!candidates.length) {
      parent.appendChild(el('p', 'pdw-empty', '没有可参与滞后相关分析的数值字段。'));
      return;
    }
    if (!candidates.includes(selection.xField)) selection.xField = candidates[0];
    if (!candidates.includes(selection.yField)) selection.yField = candidates.find(name => name !== selection.xField) || candidates[0];
    const xControl = makeSelect('变量 X', 'xField', candidates.map(value => ({ value, label: value })), selection.xField);
    const yControl = makeSelect('变量 Y', 'yField', candidates.map(value => ({ value, label: value })), selection.yField);
    controls.append(xControl.label, yControl.label);
    parent.appendChild(controls);
    let report;
    try {
      report = calculateLagCorrelation(headers, rows, timeField, selection.xField, selection.yField, { maxLag: DEFAULTS.maxLag });
    } catch (error) {
      parent.appendChild(el('p', 'pdw-empty', error.message));
      return;
    }
    if (!report.regularSampling) {
      parent.appendChild(el('p', 'pdw-ts-warning', report.reason));
      return;
    }
    if (report.reason) {
      parent.appendChild(el('p', 'pdw-empty', report.reason));
      return;
    }
    const best = report.bestLag;
    const summary = el('div', 'pdw-ts-lag-summary');
    summary.append(
      metric('最强 |r| 对应滞后', best ? (best.lag > 0 ? '+' : '') + best.lag : '—', report.intervalLabel + '/采样间隔'),
      metric('Pearson r', best ? best.coefficient.toFixed(4) : '—', best ? best.count + ' 组有效配对' : ''),
      metric('变量关系', selection.xField === selection.yField ? '自相关' : '交叉相关', '不代表因果关系')
    );
    parent.appendChild(summary);
    renderLagProfile(parent, report);
    const table = el('table', 'pdw-table pdw-ts-lag-table');
    const head = el('tr');
    ['滞后步数 k','时间偏移','配对数 n','Pearson r'].forEach(label => head.appendChild(el('th', '', label)));
    const thead = el('thead'); thead.appendChild(head); table.appendChild(thead);
    const body = el('tbody');
    report.lags.forEach(item => {
      const row = el('tr');
      const offset = item.lag === 0 ? '0' : (item.lag > 0 ? '+' : '−') + formatInterval(Math.abs(item.lag) * report.typicalIntervalMs);
      [item.lag > 0 ? '+' + item.lag : String(item.lag), offset, item.count, item.coefficient === null ? '样本不足 / 零方差' : item.coefficient.toFixed(4)].forEach(value => row.appendChild(el('td', '', value)));
      if (best && item.lag === best.lag) row.className = 'is-best';
      body.appendChild(row);
    });
    table.appendChild(body);
    const wrap = el('div', 'pdw-table-wrap'); wrap.appendChild(table); parent.appendChild(wrap);
    parent.appendChild(el('p', 'pdw-ts-note', report.convention + ' 仅对等间隔采样计算；不进行插值、重采样或缺失值填补。滞后相关用于探索先后关系，不足以证明因果。'));
  }

  function renderPanel(parent, headers, rows) {
    const existingPanel = Array.from(parent.children).find(child => child.dataset && child.dataset.pdwTsPanel === 'true');
    if (existingPanel) existingPanel.remove();
    const panel = el('section', 'pdw-panel pdw-ts-panel');
    panel.dataset.pdwTsPanel = 'true';
    const panelHeader = el('div', 'pdw-ts-headline');
    const panelTitle = el('div', 'pdw-ts-title');
    panelTitle.append(el('span', 'pdw-ts-overline', 'TEMPORAL SIGNAL / ANALYSIS 01'), el('h4', '', '时间序列分析'));
    const panelState = el('div', 'pdw-ts-state');
    panelState.append(el('span', 'pdw-ts-state__dot', ''), el('span', '', 'LOCAL COMPUTE'), el('span', 'pdw-ts-state__utc', 'UTC'));
    panelHeader.append(panelTitle, panelState);
    panel.append(panelHeader, el('p', 'pdw-ts-intro', '趋势、异常与变量时序关系。全部计算在本机完成，原始记录保持不变。'));
    const timeFields = detectTimeFields(headers, rows);
    const numericFields = headers.filter((name, index) => rows.filter(row => Number.isFinite(parseNumeric(row[index])) && String(row[index] == null ? '' : row[index]).trim() !== '').length >= 6 && !/(^|\b)(id|key|code|cid|run\s*id|record\s*id)(\b|$)/i.test(name));
    if (!timeFields.length || !numericFields.length) {
      panel.appendChild(el('p', 'pdw-empty', '未识别到可分析的 ISO 日期/时区时间字段与数值测量字段。建议时间采用 YYYY-MM-DD 或带 Z/UTC 偏移的 ISO 8601 时间戳；至少需要 6 个有效观测值。'));
      parent.appendChild(panel);
      return;
    }
    if (!timeFields.some(field => field.name === selection.timeField)) selection.timeField = timeFields[0].name;
    if (!numericFields.includes(selection.valueField)) selection.valueField = numericFields[0];
    if (!numericFields.includes(selection.xField)) selection.xField = numericFields[0];
    if (!numericFields.includes(selection.yField)) selection.yField = numericFields.find(name => name !== selection.xField) || numericFields[0];
    const controls = el('div', 'pdw-ts-controls');
    const timeControl = makeSelect('时间字段', 'timeField', timeFields.map(field => ({ value: field.name, label: field.name })), selection.timeField);
    const valueControl = makeSelect('测量变量', 'valueField', numericFields.map(value => ({ value, label: value })), selection.valueField);
    const windowControl = makeSelect('滚动窗口', 'windowSize', [3,5,7,14].map(value => ({ value: String(value), label: value + ' 个观测点' })), selection.windowSize);
    controls.append(timeControl.label, valueControl.label, windowControl.label);
    panel.appendChild(controls);
    let model;
    try {
      model = analyzeTimeSeries(headers, rows, selection.timeField, selection.valueField, { windowSize: Number(selection.windowSize) });
    } catch (error) {
      panel.appendChild(el('p', 'pdw-empty', error.message));
      parent.appendChild(panel);
      return;
    }
    latest = { headers, rows, model };
    const format = value => Number.isFinite(value) ? value.toPrecision(5) : '—';
    const interval = model.typicalIntervalMs === null ? '无法估计' : formatInterval(model.typicalIntervalMs);
    const metrics = el('div', 'pdw-ts-metrics');
    metrics.append(
      metric('有效观测 n', model.n, model.invalidNumericRows + ' 行数值缺失/无效'),
      metric('变化速率 / 天', format(model.slopePerDay), model.slopePerDay > 0 ? '总体上升' : model.slopePerDay < 0 ? '总体下降' : '线性趋势不明显'),
      metric('趋势拟合 R²', format(model.rSquared), '仅描述样本内线性拟合'),
      metric('候选异常点', model.anomalyCount, 'Theil-Sen 趋势 + 残差 MAD 3.5'),
      metric('时间覆盖', model.timestampCount, model.invalidTimeRows + ' 行时间无效'),
      metric('典型采样间隔', interval, model.regularSampling ? '间隔近似稳定' : '间隔不规则 / 未知')
    );
    panel.appendChild(metrics);
    if (!model.regularSampling) panel.appendChild(el('p', 'pdw-ts-warning', '检测到时间间隔不规则或有效时间点不足。趋势图仍按实际时间戳绘制，但滞后相关不会把相邻行当作固定时间步长。'));
    renderChart(panel, model);
    const anomalies = model.points.filter(point => point.anomaly);
    const anomalyPanel = el('div', 'pdw-ts-anomalies');
    anomalyPanel.append(el('h5', '', '候选异常观测'), el('p', 'pdw-ts-note', '异常基线只使用当前时点之前的数据：先用 Theil-Sen 估计局部趋势，再对历史趋势残差计算 MAD。持续性工况变化、季节性和传感器校准问题仍需结合业务知识复核。'));
    if (!anomalies.length) {
      anomalyPanel.appendChild(el('p', 'pdw-empty', '当前阈值下未发现候选异常点。'));
    } else {
      const table = el('table', 'pdw-table pdw-ts-anomaly-table');
      const tr = el('tr'); ['时间（UTC）','观测值','此前中位数','趋势预测值','稳健偏差分数','行号'].forEach(label => tr.appendChild(el('th', '', label)));
      const thead = el('thead'); thead.appendChild(tr); table.appendChild(thead);
      const body = el('tbody');
      anomalies.slice(0, 20).forEach(point => {
        const row = el('tr');
        [point.time.replace('T',' ').replace('Z',''), point.value, point.priorMedian, point.baselinePrediction, point.robustScore === null ? point.anomalyReason : point.robustScore.toFixed(3), point.rowIndex + 2].forEach(value => row.appendChild(el('td', '', value)));
        body.appendChild(row);
      });
      table.appendChild(body);
      const wrap = el('div', 'pdw-table-wrap'); wrap.appendChild(table); anomalyPanel.appendChild(wrap);
      if (anomalies.length > 20) anomalyPanel.appendChild(el('p', 'pdw-ts-note', '表格仅显示前 20 个候选异常点；完整结果可导出。'));
    }
    panel.appendChild(anomalyPanel);
    const lagPanel = el('div', 'pdw-ts-lag');
    lagPanel.append(el('h5', '', '滞后相关 / 自相关'), el('p', 'pdw-ts-note', '观察变量之间的时间偏移结构；选择同一字段可计算自相关。'));
    renderLag(lagPanel, headers, rows, selection.timeField);
    panel.appendChild(lagPanel);
    const actions = el('div', 'pdw-cleaning-row');
    const exportButton = el('button', 'pdw-action pdw-action-primary', '导出时间序列分析 CSV');
    exportButton.type = 'button'; exportButton.dataset.pdwTsAction = 'export';
    actions.appendChild(exportButton);
    panel.append(actions, el('p', 'pdw-ts-note', '导出文件包含源数据行号、UTC 时间、观测值、滚动均值、历史中位数、稳健尺度、异常标记和趋势估计；不会覆写导入数据。'));
    parent.appendChild(panel);
  }

  function render(parent, headers, rows) {
    latest = { headers, rows, model: null };
    renderPanel(parent, headers, rows);
  }

  document.addEventListener('change', event => {
    const control = event.target && event.target.closest('[data-pdw-ts-control]');
    if (!control || !latest) return;
    const key = control.dataset.pdwTsControl;
    if (!Object.prototype.hasOwnProperty.call(selection, key)) return;
    selection[key] = control.value;
    if (key === 'valueField') {
      selection.xField = control.value;
      selection.yField = latest.headers.filter(name => name !== selection.timeField && name !== control.value)[0] || control.value;
    }
    const panel = control.closest('[data-pdw-ts-panel]');
    if (panel && panel.parentElement) renderPanel(panel.parentElement, latest.headers, latest.rows);
  });

  document.addEventListener('click', event => {
    const button = event.target && event.target.closest('[data-pdw-ts-action="export"]');
    if (!button || !latest || !latest.model) return;
    const blob = new Blob([exportAnalysisCsv(latest.model)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'penny-time-series-analysis-' + new Date().toISOString().slice(0, 10) + '.csv';
    link.hidden = true;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  });
})(typeof window !== 'undefined' ? window : globalThis);
