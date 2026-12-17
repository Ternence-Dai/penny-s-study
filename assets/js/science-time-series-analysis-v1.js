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
