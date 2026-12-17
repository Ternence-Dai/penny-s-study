/* Penny Science Data Workbench v1
 * Local-first CSV/JSON inspection. No upload, remote execution, or network calls.
 */
(function (root) {
  'use strict';

  const LIMITS = Object.freeze({
    fileBytes: 4 * 1024 * 1024,
    rows: 5000,
    columns: 50,
    cellChars: 20000,
    persistedChars: 500000,
    previewRows: 8,
    previewColumns: 8
  });

  function asCell(value) {
    if (value === null || value === undefined) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    return JSON.stringify(value);
  }

  function countDelimiter(line, delimiter) {
    let count = 0;
    let quoted = false;
    for (let index = 0; index < line.length; index += 1) {
      const char = line[index];
      if (char === '"') {
        if (quoted && line[index + 1] === '"') index += 1;
        else quoted = !quoted;
      } else if (char === delimiter && !quoted) count += 1;
    }
    return count;
  }

  function detectDelimiter(input) {
    const firstLine = String(input || '').replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0] || '';
    const candidates = [',', '\t', ';'];
    return candidates
      .map(delimiter => ({ delimiter, count: countDelimiter(firstLine, delimiter) }))
      .sort((left, right) => right.count - left.count)[0].delimiter;
  }

  function parseCsv(input, options) {
    const text = String(input == null ? '' : input).replace(/^\uFEFF/, '');
    if (!text.trim()) throw new TypeError('CSV 文件为空。');
    if (text.length > LIMITS.fileBytes) throw new RangeError('文件超过 4 MB 导入上限。');
    const delimiter = options && options.delimiter ? options.delimiter : detectDelimiter(text);
    if (![',', '\t', ';'].includes(delimiter)) throw new TypeError('不支持的 CSV 分隔符。');

    const records = [];
    let record = [];
    let cell = '';
    let quoted = false;
    let afterQuote = false;

    function pushCell() {
      if (cell.length > LIMITS.cellChars) throw new RangeError('单元格长度超过限制。');
      record.push(cell);
      cell = '';
      afterQuote = false;
    }
    function pushRecord() {
      pushCell();
      if (record.some(value => value.trim() !== '')) {
        records.push(record);
        if (records.length > LIMITS.rows + 1) throw new RangeError('CSV 超过 5000 行数据上限。');
      }
      record = [];
    }

    for (let index = 0; index < text.length; index += 1) {
      const char = text[index];
      if (quoted) {
        if (char === '"') {
          if (text[index + 1] === '"') {
            cell += '"';
            index += 1;
          } else {
            quoted = false;
            afterQuote = true;
          }
        } else {
          cell += char;
        }
        continue;
      }

      if (afterQuote) {
        if (char === delimiter) {
          pushCell();
        } else if (char === '\n' || char === '\r') {
          if (char === '\r' && text[index + 1] === '\n') index += 1;
          pushRecord();
        } else if (char === ' ' || char === '\t') {
          // Whitespace after a closing quote is insignificant.
        } else {
          throw new TypeError('CSV 引号格式异常：结束引号后出现了非分隔符字符。');
        }
        continue;
      }

      if (char === '"' && cell.length === 0) {
        quoted = true;
      } else if (char === delimiter) {
        pushCell();
      } else if (char === '\n' || char === '\r') {
        if (char === '\r' && text[index + 1] === '\n') index += 1;
        pushRecord();
      } else {
        cell += char;
      }
      if (cell.length > LIMITS.cellChars) throw new RangeError('单元格长度超过限制。');
    }

    if (quoted) throw new TypeError('CSV 引号未闭合。');
    if (cell.length || record.length || afterQuote) pushRecord();
    if (records.length < 2) throw new TypeError('CSV 至少需要一行表头和一行数据。');

    const headers = records[0].map(value => value.trim());
    validateHeaders(headers);
    const rows = records.slice(1).map((values, index) => {
      if (values.length > headers.length) {
        throw new TypeError('第 ' + (index + 2) + ' 行字段数量超过表头列数。');
      }
      return headers.map((_, column) => String(values[column] == null ? '' : values[column]).trim());
    });
    return { headers, rows, delimiter };
  }

  function validateHeaders(headers) {
    if (!Array.isArray(headers) || !headers.length || headers.length > LIMITS.columns) {
      throw new RangeError('数据集必须包含 1 至 50 列。');
    }
    const normalized = headers.map(value => String(value || '').trim().toLocaleLowerCase());
    if (normalized.some(value => !value)) throw new TypeError('表头存在空字段，请先补齐列名。');
    if (headers.some(value => String(value).length > 120)) throw new RangeError('字段名超过 120 个字符。');
    if (new Set(normalized).size !== normalized.length) throw new TypeError('表头存在重复字段名，请先去重。');
  }

  function parseJson(input) {
    const text = String(input == null ? '' : input).replace(/^\uFEFF/, '');
    if (!text.trim()) throw new TypeError('JSON 文件为空。');
    if (text.length > LIMITS.fileBytes) throw new RangeError('文件超过 4 MB 导入上限。');
    let payload;
    try {
      payload = JSON.parse(text);
    } catch (_) {
      throw new TypeError('JSON 语法无效，请检查括号、逗号和引号。');
    }
    const records = Array.isArray(payload) ? payload
      : payload && Array.isArray(payload.records) ? payload.records
      : payload && Array.isArray(payload.data) ? payload.data
      : payload && Array.isArray(payload.rows) ? payload.rows
      : null;
    if (!records || !records.length) throw new TypeError('JSON 需要是对象数组，或包含 records/data/rows 数组。');
    if (records.length > LIMITS.rows) throw new RangeError('JSON 超过 5000 行数据上限。');

    const headers = [];
    records.forEach((record, index) => {
      if (!record || typeof record !== 'object' || Array.isArray(record)) {
        throw new TypeError('JSON 第 ' + (index + 1) + ' 条记录不是对象。');
      }
      Object.keys(record).forEach(key => {
        if (!headers.includes(key)) headers.push(key);
      });
    });
    validateHeaders(headers);
    const rows = records.map(record => headers.map(key => {
      const value = asCell(record[key]);
      if (value.length > LIMITS.cellChars) throw new RangeError('JSON 单元格长度超过限制。');
      return value;
    }));
    return { headers, rows, delimiter: null };
  }

  function median(values) {
    if (!values.length) return null;
    const sorted = values.slice().sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  }

  function analyzeDataset(headers, rows) {
    validateHeaders(headers);
    if (!Array.isArray(rows) || rows.length > LIMITS.rows) throw new RangeError('数据行数无效或超过 5000 行。');
    const safeRows = rows.map((row, index) => {
      if (!Array.isArray(row) || row.length !== headers.length) throw new TypeError('第 ' + (index + 1) + ' 行字段数量与表头不一致。');
      return row.map(asCell);
    });
    let missingCells = 0;
    const columnStats = headers.map((name, columnIndex) => {
      const values = safeRows.map(row => String(row[columnIndex] == null ? '' : row[columnIndex]).trim());
      const nonEmpty = values.filter(value => value !== '');
      const numericValues = nonEmpty.map(value => Number(value)).filter(Number.isFinite);
      const numeric = nonEmpty.length > 0 && numericValues.length / nonEmpty.length >= 0.8;
      const uniqueCount = new Set(nonEmpty).size;
      const missing = values.length - nonEmpty.length;
      missingCells += missing;
      const stat = {
        name,
        index: columnIndex,
        type: numeric ? 'numeric' : 'categorical',
        count: nonEmpty.length,
        missing,
        unique: uniqueCount,
        invalidNumeric: numeric ? nonEmpty.length - numericValues.length : 0
      };
      if (numeric) {
        const mean = numericValues.reduce((sum, value) => sum + value, 0) / numericValues.length;
        const variance = numericValues.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / numericValues.length;
        Object.assign(stat, {
          min: Math.min(...numericValues),
          max: Math.max(...numericValues),
          mean,
          median: median(numericValues),
          standardDeviation: Math.sqrt(variance)
        });
      }
      return stat;
    });
    const distinctRows = new Set(safeRows.map(row => JSON.stringify(row))).size;
    return {
      rowCount: safeRows.length,
      columnCount: headers.length,
      missingCells,
      duplicateRows: safeRows.length - distinctRows,
      columns: columnStats
    };
  }

  function buildHistogram(values, requestedBins) {
    const numbers = (Array.isArray(values) ? values : [])
      .map(value => value === null || value === undefined || String(value).trim() === '' ? NaN : Number(value))
      .filter(Number.isFinite);
    if (!numbers.length) return [];
    const min = Math.min(...numbers);
    const max = Math.max(...numbers);
    if (min === max) return [{ label: String(min), count: numbers.length, min, max }];
    const bins = Math.max(2, Math.min(12, Math.floor(Number(requestedBins) || 6)));
    const width = (max - min) / bins;
    const result = Array.from({ length: bins }, (_, index) => {
      const start = min + index * width;
      const end = index === bins - 1 ? max : min + (index + 1) * width;
      return { label: start.toPrecision(4) + '–' + end.toPrecision(4), count: 0, min: start, max: end };
    });
    numbers.forEach(value => {
      const index = value === max ? bins - 1 : Math.min(bins - 1, Math.floor((value - min) / width));
      result[index].count += 1;
    });
    return result;
  }

  function categoryCounts(values, limit) {
    const counts = new Map();
    (Array.isArray(values) ? values : []).forEach(value => {
      const key = String(value == null ? '' : value).trim();
      if (key) counts.set(key, (counts.get(key) || 0) + 1);
    });
    return Array.from(counts, entry => ({ label: entry[0], count: entry[1] }))
      .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label))
      .slice(0, Math.max(1, Math.min(20, Number(limit) || 10)));
  }

  function normalizeRecords(records) {
    if (!Array.isArray(records) || !records.length) throw new TypeError('数据源没有可导入的记录。');
    if (records.length > LIMITS.rows) throw new RangeError('数据记录超过 5000 行上限。');
    const headers = [];
    records.forEach((record, index) => {
      if (!record || typeof record !== 'object' || Array.isArray(record)) {
        throw new TypeError('第 ' + (index + 1) + ' 条数据不是对象记录。');
      }
      Object.keys(record).forEach(key => {
        if (!headers.includes(key)) headers.push(key);
      });
    });
    validateHeaders(headers);
    const rows = records.map((record, rowIndex) => headers.map(key => {
      const value = asCell(record[key]);
      if (value.length > LIMITS.cellChars) throw new RangeError('第 ' + (rowIndex + 1) + ' 行存在超长字段。');
      return value;
    }));
    return { headers, rows };
  }

  function filterRows(headers, rows, filter) {
    if (!filter) return rows.slice();
    const index = Number(filter.columnIndex);
    if (!Number.isInteger(index) || index < 0 || index >= headers.length) {
      throw new RangeError('筛选字段不存在。');
    }
    const operator = String(filter.operator || 'contains');
    const needle = String(filter.value == null ? '' : filter.value).trim();
    if (operator !== 'empty' && operator !== 'not-empty' && !needle) {
      throw new TypeError('请先输入筛选值。');
    }
    return rows.filter(row => {
      const value = String(row[index] == null ? '' : row[index]).trim();
      if (operator === 'empty') return value === '';
      if (operator === 'not-empty') return value !== '';
      if (operator === 'contains') return value.toLocaleLowerCase().includes(needle.toLocaleLowerCase());
      if (operator === 'equals') return value.toLocaleLowerCase() === needle.toLocaleLowerCase();
      if (['gt', 'gte', 'lt', 'lte'].includes(operator)) {
        const actual = Number(value);
        const target = Number(needle);
        if (!value || !Number.isFinite(actual) || !Number.isFinite(target)) return false;
        if (operator === 'gt') return actual > target;
        if (operator === 'gte') return actual >= target;
        if (operator === 'lt') return actual < target;
        return actual <= target;
      }
      throw new TypeError('不支持的筛选条件。');
    });
  }

  function removeDuplicateRows(rows) {
    const seen = new Set();
    const unique = [];
    (Array.isArray(rows) ? rows : []).forEach(row => {
      const key = JSON.stringify(row);
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(row.slice());
      }
    });
    return { rows: unique, removed: rows.length - unique.length };
  }

  function trimRows(rows) {
    let changedCells = 0;
    const normalized = (Array.isArray(rows) ? rows : []).map(row => row.map(value => {
      if (typeof value !== 'string') return value;
      const next = value.trim();
      if (next !== value) changedCells += 1;
      return next;
    }));
    return { rows: normalized, changedCells };
  }

  function isNumericIdentifier(name) {
    return /(^|\b)(id|key|cid|code|identifier|accession|record\s*(?:id|key|number)|run\s*id)(\b|$)/i.test(String(name || ''));
  }

  function quantile(values, fraction) {
    const sorted = values.filter(Number.isFinite).slice().sort((a, b) => a - b);
    if (!sorted.length) return null;
    const position = (sorted.length - 1) * Math.max(0, Math.min(1, fraction));
    const lower = Math.floor(position);
    const upper = Math.ceil(position);
    return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
  }

  function detectOutliers(headers, rows) {
    const analysis = analyzeDataset(headers, rows);
    const columns = analysis.columns.filter(column =>
      column.type === 'numeric' && !isNumericIdentifier(column.name) && column.count >= 4
    );
    const rowFlags = new Map();
    const fields = columns.map(column => {
      const values = rows.map((row, rowIndex) => ({
        rowIndex,
        value: String(row[column.index] == null ? '' : row[column.index]).trim()
      })).filter(item => item.value !== '' && Number.isFinite(Number(item.value)));
      const numeric = values.map(item => item.value).map(Number);
      const q1 = quantile(numeric, 0.25);
      const q3 = quantile(numeric, 0.75);
      const iqr = q3 - q1;
      const lowerFence = q1 - 1.5 * iqr;
      const upperFence = q3 + 1.5 * iqr;
      const lowerExtreme = q1 - 3 * iqr;
      const upperExtreme = q3 + 3 * iqr;
      let outlierCount = 0;
      let extremeCount = 0;
      values.forEach(item => {
        const value = Number(item.value);
        if (value < lowerFence || value > upperFence) {
          outlierCount += 1;
          const current = rowFlags.get(item.rowIndex) || { rowIndex: item.rowIndex, fields: [] };
          current.fields.push(column.name);
          rowFlags.set(item.rowIndex, current);
        }
        if (value < lowerExtreme || value > upperExtreme) extremeCount += 1;
      });
      return {
        name: column.name,
        count: values.length,
        q1,
        q3,
        iqr,
        lowerFence,
        upperFence,
        outlierCount,
        extremeCount
      };
    });
    return {
      fields,
      flaggedRows: Array.from(rowFlags.values()).sort((a, b) => a.rowIndex - b.rowIndex),
      flaggedRowCount: rowFlags.size,
      method: 'Tukey 1.5×IQR / 3×IQR',
      minimumValues: 4
    };
  }

  function imputeMissingWithMedian(headers, rows) {
    const analysis = analyzeDataset(headers, rows);
    const numericColumns = analysis.columns.filter(column => column.type === 'numeric' && column.count > 0 && !isNumericIdentifier(column.name));
    const medians = new Map();
    numericColumns.forEach(column => {
      const values = rows.map(row => String(row[column.index] == null ? '' : row[column.index]).trim())
        .filter(value => value !== '')
        .map(Number)
        .filter(Number.isFinite);
      if (values.length) medians.set(column.index, median(values));
    });
    let filledCells = 0;
    const filledByField = {};
    const normalized = rows.map(row => row.map((value, index) => {
      if (String(value == null ? '' : value).trim() !== '' || !medians.has(index)) return value;
      filledCells += 1;
      filledByField[headers[index]] = (filledByField[headers[index]] || 0) + 1;
      return String(medians.get(index));
    }));
    return {
      rows: normalized,
      filledCells,
      filledByField,
      untouchedMissing: Math.max(0, analyzeDataset(headers, normalized).missingCells)
    };
  }

  function dropRowsWithMissing(headers, rows) {
    analyzeDataset(headers, rows);
    const kept = rows.filter(row => row.every(value => String(value == null ? '' : value).trim() !== ''));
    return { rows: kept.map(row => row.slice()), removed: rows.length - kept.length };
  }

  function removeOutlierRows(headers, rows) {
    const report = detectOutliers(headers, rows);
    const flagged = new Set(report.flaggedRows.map(item => item.rowIndex));
    const kept = rows.filter((_, index) => !flagged.has(index));
    return {
      rows: kept.map(row => row.slice()),
      removed: flagged.size,
      fields: report.fields.filter(field => field.outlierCount > 0).map(field => field.name),
      report
    };
  }

  function correlationMatrix(headers, rows) {
    const analysis = analyzeDataset(headers, rows);
    const numericCandidates = analysis.columns.filter(column =>
      column.type === 'numeric' && !isNumericIdentifier(column.name)
    );
    const numeric = numericCandidates.slice(0, 8);
    const pairs = [];
    for (let left = 0; left < numeric.length; left += 1) {
      for (let right = left + 1; right < numeric.length; right += 1) {
        const xIndex = numeric[left].index;
        const yIndex = numeric[right].index;
        const aligned = rows.map(row => ({
          x: row[xIndex] === '' ? NaN : Number(row[xIndex]),
          y: row[yIndex] === '' ? NaN : Number(row[yIndex])
        })).filter(pair => Number.isFinite(pair.x) && Number.isFinite(pair.y));
        let coefficient = null;
        if (aligned.length >= 3) {
          const meanX = aligned.reduce((sum, pair) => sum + pair.x, 0) / aligned.length;
          const meanY = aligned.reduce((sum, pair) => sum + pair.y, 0) / aligned.length;
          let covariance = 0;
          let sumSquaresX = 0;
          let sumSquaresY = 0;
          aligned.forEach(pair => {
            const dx = pair.x - meanX;
            const dy = pair.y - meanY;
            covariance += dx * dy;
            sumSquaresX += dx * dx;
            sumSquaresY += dy * dy;
          });
          const denominator = Math.sqrt(sumSquaresX * sumSquaresY);
          if (denominator > 0) coefficient = covariance / denominator;
        }
        pairs.push({
          left: numeric[left].name,
          right: numeric[right].name,
          count: aligned.length,
          coefficient
        });
      }
    }
    return { fields: numeric.map(column => column.name), pairs, truncated: numericCandidates.length > 8 };
  }

  function linearRegression(headers, rows, xField, yField) {
    validateHeaders(headers);
    if (!Array.isArray(rows)) throw new TypeError('回归数据行格式无效。');
    const xIndex = headers.indexOf(xField);
    const yIndex = headers.indexOf(yField);
    if (xIndex < 0 || yIndex < 0 || xIndex === yIndex) throw new TypeError('请选择两个不同且存在的数值字段。');
    const points = rows.map((row, index) => {
      if (!Array.isArray(row) || row.length !== headers.length) throw new TypeError('第 ' + (index + 1) + ' 行字段数量与表头不一致。');
      const x = row[xIndex] === '' ? NaN : Number(row[xIndex]);
      const y = row[yIndex] === '' ? NaN : Number(row[yIndex]);
      return { x, y, rowIndex: index };
    }).filter(point => Number.isFinite(point.x) && Number.isFinite(point.y));
    if (points.length < 3) throw new RangeError('至少需要 3 组完整数值配对才能拟合。');
    const meanX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
    const meanY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
    let sxx = 0, syy = 0, sxy = 0;
    points.forEach(point => {
      const dx = point.x - meanX;
      const dy = point.y - meanY;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    });
    if (sxx <= 0) throw new RangeError('自变量字段没有变化，无法估计斜率。');
    const slope = sxy / sxx;
    const intercept = meanY - slope * meanX;
    let sumSquaredError = 0;
    let sumAbsoluteError = 0;
    const fittedPoints = points.map(point => {
      const predicted = intercept + slope * point.x;
      const residual = point.y - predicted;
      sumSquaredError += residual * residual;
      sumAbsoluteError += Math.abs(residual);
      return Object.freeze({ x: point.x, y: point.y, predicted, residual, rowIndex: point.rowIndex });
    });
    const rSquared = syy > 0 ? Math.max(0, Math.min(1, 1 - sumSquaredError / syy)) : null;
    const correlation = syy > 0 ? Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy))) : null;
    return Object.freeze({
      xField, yField, n: points.length, slope, intercept, correlation, rSquared,
      rmse: Math.sqrt(sumSquaredError / points.length),
      mae: sumAbsoluteError / points.length,
      xMin: Math.min(...points.map(point => point.x)),
      xMax: Math.max(...points.map(point => point.x)),
      yMin: Math.min(...points.map(point => point.y)),
      yMax: Math.max(...points.map(point => point.y)),
      points: Object.freeze(fittedPoints)
    });
  }

  function toCsv(headers, rows, stats) {
    validateHeaders(headers);
    if (!Array.isArray(rows)) throw new TypeError('导出数据必须是二维数组。');
    const numericColumns = new Set((stats && Array.isArray(stats.columns) ? stats.columns : [])
      .filter(column => column.type === 'numeric').map(column => column.index));
    function quote(value, column) {
      let text = asCell(value);
      const trimmed = text.trim();
      const formulaLike = /^[=+\-@]/.test(trimmed) || /^[\t\r\n]/.test(text);
      const numericText = trimmed !== '' && Number.isFinite(Number(trimmed));
      if (typeof value === 'string' && formulaLike && !numericColumns.has(column) && !numericText) text = "'" + text;
      return '"' + text.replace(/"/g, '""') + '"';
    }
    const lines = [headers.map((value, index) => quote(value, index)).join(',')];
    rows.forEach(row => {
      if (!Array.isArray(row) || row.length !== headers.length) throw new TypeError('导出行字段数量与表头不一致。');
      lines.push(row.map((value, index) => quote(value, index)).join(','));
    });
    return '\uFEFF' + lines.join('\r\n');
  }

  root.PennyScienceDataWorkbench = Object.freeze({
    LIMITS,
    detectDelimiter,
    parseCsv,
    parseJson,
    analyzeDataset,
    buildHistogram,
    categoryCounts,
    normalizeRecords,
    filterRows,
    removeDuplicateRows,
    trimRows,
    detectOutliers,
    imputeMissingWithMedian,
    dropRowsWithMissing,
    removeOutlierRows,
    correlationMatrix,
    linearRegression,
    toCsv,
    buildExportBundle
  });

  if (typeof document === 'undefined') return;

  const STORAGE_KEY = 'penny-science-data-workbench-v1';
  let dataset = readSavedDataset();
  let storageMessage = dataset ? '已恢复本机保存的数据集。' : '当前没有导入数据。';
  let selectedChartField = '';
  let selectedRegressionX = '';
  let selectedRegressionY = '';
  let activeFilter = null;

  const PROVENANCE_HOSTS = Object.freeze({
    openalex: { api: ['api.openalex.org'], docs: ['openalex.org'] },
    pubchem: { api: ['pubchem.ncbi.nlm.nih.gov'], docs: ['pubchem.ncbi.nlm.nih.gov'] },
    gbif: { api: ['api.gbif.org'], docs: ['techdocs.gbif.org'] },
    exoplanet: { api: ['exoplanetarchive.ipac.caltech.edu'], docs: ['exoplanetarchive.ipac.caltech.edu'] },
    usgs: { api: ['api.waterdata.usgs.gov'], docs: ['api.waterdata.usgs.gov', 'usgs.gov'] }
  });

  function safeProvenanceHref(value, source, kind) {
    try {
      const url = new URL(String(value || ''));
      const policy = PROVENANCE_HOSTS[source];
      const hosts = policy && policy[kind] ? policy[kind] : [];
      return url.protocol === 'https:' && hosts.includes(url.hostname) ? url.href : '';
    } catch (_) {
      return '';
    }
  }

  function sanitizeProvenance(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const supported = ['openalex', 'pubchem', 'gbif', 'exoplanet', 'usgs', 'file'];
    if (!supported.includes(value.source)) return null;
    const source = value.source;
    return {
      source,
      sourceName: String(value.sourceName || (source === 'file' ? '本地文件' : source)).slice(0, 120),
      query: String(value.query || '').slice(0, 200),
      endpoint: safeProvenanceHref(value.endpoint, source, 'api'),
      docs: safeProvenanceHref(value.docs, source, 'docs'),
      fetchedAt: Number.isFinite(Date.parse(value.fetchedAt)) ? new Date(value.fetchedAt).toISOString() : '',
      cached: value.cached === true,
      recordCount: Number.isFinite(Number(value.recordCount)) ? Math.max(0, Number(value.recordCount)) : null,
      importedAt: Number.isFinite(Date.parse(value.importedAt)) ? new Date(value.importedAt).toISOString() : new Date().toISOString()
    };
  }

  function readSavedDataset() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const saved = JSON.parse(raw);
      if (!saved || !Array.isArray(saved.headers) || !Array.isArray(saved.rows)) return null;
      analyzeDataset(saved.headers, saved.rows);
      const originalRows = Array.isArray(saved.originalRows) ? saved.originalRows : saved.rows;
      analyzeDataset(saved.headers, originalRows);
      return {
        headers: saved.headers,
        rows: saved.rows,
        originalRows: originalRows.map(row => row.slice()),
        filename: String(saved.filename || '本机数据集'),
        importedAt: String(saved.importedAt || new Date().toISOString()),
        provenance: sanitizeProvenance(saved.provenance),
        transformations: Array.isArray(saved.transformations) ? saved.transformations.slice(0, 20) : [],
        demo: saved.demo === true
      };
    } catch (_) {
      return null;
    }
  }

  function cloneRows(rows) {
    return rows.map(row => row.slice());
  }

  function visibleRows() {
    if (!dataset) return [];
    return filterRows(dataset.headers, dataset.rows, activeFilter);
  }

  function buildExportBundle(source, viewRows, filter, exportedAt) {
    if (!source || typeof source !== 'object' || !Array.isArray(source.headers) ||
        !Array.isArray(source.rows) || !Array.isArray(viewRows)) {
      throw new TypeError('导出数据集结构无效。');
    }
    validateHeaders(source.headers);
    const rows = source.rows.map((row, index) => {
      if (!Array.isArray(row) || row.length !== source.headers.length) {
        throw new TypeError('第 ' + (index + 1) + ' 行字段数量与表头不一致。');
      }
      return row.map(asCell);
    });
    const visible = viewRows.map((row, index) => {
      if (!Array.isArray(row) || row.length !== source.headers.length) {
        throw new TypeError('导出视图第 ' + (index + 1) + ' 行字段数量与表头不一致。');
      }
      return row.map(asCell);
    });
    const originalRows = Array.isArray(source.originalRows) ? source.originalRows.map(row => row.slice()) : rows.map(row => row.slice());
    return {
      format: 'penny-science-dataset',
      schemaVersion: 1,
      exportedAt: Number.isFinite(Date.parse(exportedAt)) ? new Date(exportedAt).toISOString() : new Date().toISOString(),
      dataset: {
        filename: String(source.filename || '本机数据集').slice(0, 180),
        importedAt: String(source.importedAt || ''),
        headers: source.headers.slice(),
        rows,
        originalRows,
        provenance: source.provenance && typeof source.provenance === 'object' ? JSON.parse(JSON.stringify(source.provenance)) : null,
        transformations: Array.isArray(source.transformations) ? source.transformations.slice(-20).map(item => ({
          label: String(item && item.label || '').slice(0, 80),
          detail: String(item && item.detail || '').slice(0, 180),
          at: String(item && item.at || '')
        })) : [],
        demo: source.demo === true
      },
      view: {
        filter: filter && typeof filter === 'object' ? {
          columnIndex: Number(filter.columnIndex),
          operator: String(filter.operator || ''),
          value: String(filter.value == null ? '' : filter.value).slice(0, 120)
        } : null,
        rowCount: visible.length,
        rows: visible
      }
    };
  }

  function recordTransformation(label, detail) {
    dataset.transformations = Array.isArray(dataset.transformations) ? dataset.transformations : [];
    dataset.transformations.push({
      label: String(label).slice(0, 80),
      detail: String(detail).slice(0, 180),
      at: new Date().toISOString()
    });
    dataset.transformations = dataset.transformations.slice(-20);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = String(text);
    return node;
  }

  function inject() {
    const view = document.getElementById('view');
    const platform = view && view.querySelector('.science-knowledge-platform');
    const anchor = platform && platform.querySelector('#skp-open-data-lab');
    if (!platform || !anchor || platform.querySelector('#pdw-workbench')) return;
    const section = el('section', 'pdw-workbench');
    section.id = 'pdw-workbench';
    section.setAttribute('aria-labelledby', 'pdw-title');
    section.innerHTML =
      '<header class="pdw-heading pdw-observatory-header"><div class="pdw-observatory-copy"><span class="pdw-kicker"><i></i> PENNY SCIENCE / OBSERVATORY 01</span><h3 id="pdw-title">科学观测舱</h3><p>让开放数据成为可检验、可追溯的科学证据。</p><div class="pdw-observatory-capabilities"><span>LOCAL ONLY / LOCAL COMPUTE</span><span>TRACEABLE DATA</span><span>OFFLINE READY</span></div></div><div class="pdw-observatory-emblem" aria-hidden="true"><span class="pdw-observatory-emblem__orbit"></span><span class="pdw-observatory-emblem__core">P<small>SCIENCE</small></span><i></i><b></b><small class="pdw-observatory-emblem__label">OBSERVATION / CONTROL</small></div></header>' +
      '<div class="pdw-import-row pdw-observatory-intake"><label class="pdw-upload pdw-observatory-upload" for="pdw-file"><input id="pdw-file" type="file" accept=".csv,.json,text/csv,application/json"><span class="pdw-upload-icon">↥</span><span><strong>载入观测数据</strong><small>CSV / JSON · 4 MB · 5,000 行 / 50 列</small></span><span class="pdw-upload-command">SELECT FILE ↗</span></label><div class="pdw-import-hint pdw-observatory-formats"><div><b>DATA INPUT</b><strong>CSV <i>·</i> JSON</strong></div><span>OpenAlex / PubChem / GBIF / USGS</span><span>所有处理在本机浏览器完成，不上传数据</span></div></div>' +
      '<div id="pdw-status" class="pdw-status" role="status" aria-live="polite"><i></i> 当前没有导入数据。</div>' +
      '<div id="pdw-content" class="pdw-content"></div>';
    anchor.after(section);
    renderDataset();
  }

  function saveDataset() {
    if (!dataset) {
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
      return true;
    }
    const serialized = JSON.stringify(dataset);
    if (serialized.length > LIMITS.persistedChars) {
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
      storageMessage = '数据已载入当前会话，但超过本机持久化容量上限；请导出备份，刷新页面后需要重新导入。';
      return false;
    }
    try {
      localStorage.setItem(STORAGE_KEY, serialized);
      storageMessage = '已保存到当前浏览器，不会上传到服务器或同步到其他设备。';
      return true;
    } catch (_) {
      storageMessage = '浏览器存储空间不足：本次数据仅保留在当前页面会话中，请立即导出备份。';
      return false;
    }
  }

  function importFile(file) {
    if (!file) return;
    if (file.size > LIMITS.fileBytes) throw new RangeError('文件大于 4 MB，请先筛选或拆分数据。');
    const extension = String(file.name || '').toLowerCase().split('.').pop();
    if (extension !== 'csv' && extension !== 'json') throw new TypeError('目前只支持 .csv 和 .json 文件。');
    return file.text().then(text => {
      const parsed = extension === 'csv' ? parseCsv(text) : parseJson(text);
      const analysis = analyzeDataset(parsed.headers, parsed.rows);
      const rows = cloneRows(parsed.rows);
      const filename = String(file.name || '导入数据集').slice(0, 180);
      dataset = {
        headers: parsed.headers,
        rows,
        originalRows: cloneRows(rows),
        filename,
        importedAt: new Date().toISOString(),
        provenance: sanitizeProvenance({
          source: 'file',
          sourceName: '本地文件导入',
          query: filename,
          importedAt: new Date().toISOString()
        }),
        transformations: [],
        demo: false
      };
      activeFilter = null;
      selectedChartField = (analysis.columns.find(column => column.type === 'numeric') || analysis.columns[0] || {}).name || '';
      saveDataset();
      renderDataset();
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = '导入成功：' + analysis.rowCount + ' 行、' + analysis.columnCount + ' 列。' + storageMessage;
      return parsed;
    });
  }

  function importExternalDataset(detail) {
    if (!detail || !['openalex', 'pubchem', 'gbif', 'exoplanet', 'usgs'].includes(detail.source)) {
      throw new TypeError('该数据源暂不支持导入工作台。');
    }
    const records = Array.isArray(detail.rows) ? detail.rows : [];
    const parsed = normalizeRecords(records);
    if (JSON.stringify(parsed).length > LIMITS.fileBytes) {
      throw new RangeError('查询结果超过 4 MB 工作台导入上限。');
    }
    const analysis = analyzeDataset(parsed.headers, parsed.rows);
    const importedAt = new Date().toISOString();
    const provenance = sanitizeProvenance({
      source: detail.source,
      sourceName: detail.sourceName,
      query: detail.query,
      endpoint: detail.endpoint,
      docs: detail.docs,
      fetchedAt: detail.fetchedAt,
      cached: detail.cached,
      recordCount: detail.recordCount,
      importedAt
    });
    dataset = {
      headers: parsed.headers,
      rows: cloneRows(parsed.rows),
      originalRows: cloneRows(parsed.rows),
      filename: String((detail.sourceName || detail.source) + ' · ' + (detail.query || '查询结果')).slice(0, 180),
      importedAt,
      provenance,
      transformations: [],
      demo: false
    };
    activeFilter = null;
    selectedChartField = (analysis.columns.find(column => column.type === 'numeric') || analysis.columns[0] || {}).name || '';
    saveDataset();
    renderDataset();
    const status = document.getElementById('pdw-status');
    if (status) {
      const sourceCount = Number.isFinite(Number(detail.recordCount)) ? '；数据源记录数 ' + detail.recordCount : '';
      status.textContent = '已从 ' + (detail.sourceName || detail.source) + ' 导入 ' + analysis.rowCount + ' 条记录、' + analysis.columnCount + ' 个字段' + sourceCount + '。' + storageMessage;
    }
    const section = document.getElementById('pdw-workbench');
    if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return { rowCount: analysis.rowCount, columnCount: analysis.columnCount };
  }

  function renderMetrics(parent, analysis) {
    const metrics = el('div', 'pdw-metrics');
    [
      ['数据行数', analysis.rowCount],
      ['字段数量', analysis.columnCount],
      ['缺失单元格', analysis.missingCells],
      ['重复行', analysis.duplicateRows]
    ].forEach(item => {
      const card = el('article', 'pdw-metric');
      card.append(el('span', '', item[0]), el('strong', '', item[1]));
      metrics.appendChild(card);
    });
    parent.appendChild(metrics);
  }

  function renderProvenance(parent) {
    const provenance = dataset && dataset.provenance;
    if (!provenance) return;
    const panel = el('section', 'pdw-panel pdw-provenance-panel');
    panel.append(el('h4', '', '数据来源与可追溯信息'));
    const rows = [
      ['数据源', provenance.sourceName],
      ['查询关键词', provenance.query || '本地文件'],
      ['查询时间', provenance.fetchedAt ? new Date(provenance.fetchedAt).toLocaleString() : '不适用'],
      ['查询方式', provenance.cached ? '使用 6 小时内的本地 API 缓存' : provenance.source === 'file' ? '本地文件导入' : '实时 API 查询'],
      ['数据源记录数', provenance.recordCount === null ? '未提供' : provenance.recordCount]
    ];
    const list = el('dl', 'pdw-provenance-list');
    rows.forEach(item => {
      list.append(el('dt', '', item[0]), el('dd', '', item[1]));
    });
    panel.appendChild(list);
    const links = el('div', 'pdw-provenance-links');
    if (provenance.endpoint) {
      const link = el('a', '', '查看原始 API 端点 ↗');
      link.href = provenance.endpoint;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      links.appendChild(link);
    }
    if (provenance.docs) {
      const link = el('a', '', '查看官方接口文档 ↗');
      link.href = provenance.docs;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      links.appendChild(link);
    }
    if (links.childNodes.length) panel.appendChild(links);
    if (provenance.source === 'gbif') {
      panel.appendChild(el('p', 'pdw-provenance-note', 'GBIF 的 Record licence 字段已随记录保留；引用和再分发应遵循每条记录对应的许可及数据集要求。'));
    } else if (provenance.source === 'openalex') {
      panel.appendChild(el('p', 'pdw-provenance-note', 'OpenAlex 导入的是学术作品元数据；开放获取标记不等于全文许可，不能据此推定全文可自由再分发。'));
    } else if (provenance.source === 'pubchem') {
      panel.appendChild(el('p', 'pdw-provenance-note', 'PubChem 化学性质按当前接口响应导入；CID 与分子属性字段保留在数据集中。'));
    }
    parent.appendChild(panel);
  }

  function renderFilterAndCleaning(parent, analysis, visibleCount, totalCount) {
    const panel = el('section', 'pdw-panel pdw-controls-panel');
    panel.append(el('h4', '', '筛选与数据清洗'), el('p', 'pdw-panel-note', '筛选只改变当前分析视图；去重和空白修剪会修改工作副本，原始导入数据仍可恢复。'));
    const filterRow = el('div', 'pdw-filter-row');
    const field = el('select', 'pdw-select');
    field.id = 'pdw-filter-field';
    field.setAttribute('aria-label', '筛选字段');
    dataset.headers.forEach((name, index) => {
      const option = el('option', '', name);
      option.value = String(index);
      option.selected = !!activeFilter && activeFilter.columnIndex === index;
      field.appendChild(option);
    });
    const operator = el('select', 'pdw-select');
    operator.id = 'pdw-filter-operator';
    operator.setAttribute('aria-label', '筛选条件');
    [
      ['contains', '包含文字'],
      ['equals', '完全相等'],
      ['not-empty', '非空值'],
      ['empty', '空值'],
      ['gt', '大于'],
      ['gte', '大于等于'],
      ['lt', '小于'],
      ['lte', '小于等于']
    ].forEach(item => {
      const option = el('option', '', item[1]);
      option.value = item[0];
      option.selected = !!activeFilter && activeFilter.operator === item[0];
      operator.appendChild(option);
    });
    const value = el('input', 'pdw-filter-value');
    value.id = 'pdw-filter-value';
    value.type = 'text';
    value.maxLength = 120;
    value.placeholder = '输入关键词或数值';
    value.value = activeFilter ? activeFilter.value : '';
    value.setAttribute('aria-label', '筛选值');
    const apply = el('button', 'pdw-action pdw-action-primary', '应用筛选');
    apply.type = 'button';
    apply.dataset.pdwAction = 'filter-apply';
    const clear = el('button', 'pdw-action', '清除筛选');
    clear.type = 'button';
    clear.dataset.pdwAction = 'filter-clear';
    filterRow.append(field, operator, value, apply, clear);
    panel.appendChild(filterRow);
    const countNote = el('p', 'pdw-filter-count', activeFilter
      ? '当前筛选显示 ' + visibleCount + ' / ' + totalCount + ' 行。'
      : '当前显示全部 ' + totalCount + ' 行。');
    panel.appendChild(countNote);

    const cleaning = el('div', 'pdw-cleaning-row');
    const dedupe = el('button', 'pdw-action', '删除重复行');
    dedupe.type = 'button';
    dedupe.dataset.pdwAction = 'dedupe';
    const trim = el('button', 'pdw-action', '修剪首尾空白');
    trim.type = 'button';
    trim.dataset.pdwAction = 'trim';
    const restore = el('button', 'pdw-action', '恢复原始导入数据');
    restore.type = 'button';
    restore.dataset.pdwAction = 'restore';
    restore.disabled = !dataset.originalRows || JSON.stringify(dataset.originalRows) === JSON.stringify(dataset.rows);
    cleaning.append(dedupe, trim, restore);
    panel.append(el('h5', 'pdw-subheading', '工作副本清洗'));
    panel.appendChild(cleaning);
    if (dataset.transformations && dataset.transformations.length) {
      const history = el('ul', 'pdw-transform-history');
      dataset.transformations.slice(-4).forEach(item => history.appendChild(el('li', '', item.label + '：' + item.detail)));
      panel.appendChild(history);
    }
    parent.appendChild(panel);
  }

  function renderDataDiagnostics(parent, rows) {
    const report = detectOutliers(dataset.headers, rows);
    const analysis = analyzeDataset(dataset.headers, rows);
    const panel = el('section', 'pdw-panel pdw-diagnostics-panel');
    panel.append(
      el('h4', '', '缺失值与异常值诊断'),
      el('p', 'pdw-panel-note', '以下诊断针对完整工作副本，不受上方筛选条件影响。数值缺失可按列中位数填补，或删除含缺失值的整行；异常值采用 Tukey IQR 围栏识别，仅作标记，是否剔除由你决定。')
    );
    const summary = el('div', 'pdw-diagnostic-summary');
    summary.append(
      el('span', '', '当前视图缺失单元格：' + analysis.missingCells),
      el('span', '', 'IQR 标记异常行：' + report.flaggedRowCount),
      el('span', '', '可检测数值字段：' + report.fields.length)
    );
    panel.appendChild(summary);
    if (report.fields.length) {
      const wrap = el('div', 'pdw-table-wrap');
      const table = el('table', 'pdw-table pdw-diagnostic-table');
      const head = el('tr');
      ['测量字段', '有效值 n', 'Q1', 'Q3', 'IQR 下界', 'IQR 上界', '异常值', '极端异常'].forEach(label => head.appendChild(el('th', '', label)));
      const thead = el('thead');
      thead.appendChild(head);
      table.appendChild(thead);
      const body = el('tbody');
      report.fields.forEach(field => {
        const row = el('tr');
        [
          field.name,
          field.count,
          Number(field.q1).toPrecision(5),
          Number(field.q3).toPrecision(5),
          Number(field.lowerFence).toPrecision(5),
          Number(field.upperFence).toPrecision(5),
          field.outlierCount,
          field.extremeCount
        ].forEach(value => row.appendChild(el('td', '', value)));
        body.appendChild(row);
      });
      table.appendChild(body);
      wrap.appendChild(table);
      panel.appendChild(wrap);
    } else {
      panel.appendChild(el('p', 'pdw-empty', '当前视图没有满足至少 4 个有效观测值的非标识符数值字段，暂不执行 IQR 异常值判定。'));
    }
    const actions = el('div', 'pdw-cleaning-row');
    const impute = el('button', 'pdw-action pdw-action-primary', '数值缺失按中位数填补');
    impute.type = 'button';
    impute.dataset.pdwAction = 'impute-median';
    impute.disabled = !analysis.columns.some(column =>
      column.type === 'numeric' && column.count > 0 && column.missing > 0 && !isNumericIdentifier(column.name)
    );
    const drop = el('button', 'pdw-action', '删除含缺失值的行');
    drop.type = 'button';
    drop.dataset.pdwAction = 'drop-missing';
    drop.disabled = analysis.missingCells === 0;
    const removeOutliers = el('button', 'pdw-action', '剔除 IQR 异常行（' + report.flaggedRowCount + '）');
    removeOutliers.type = 'button';
    removeOutliers.dataset.pdwAction = 'remove-outliers';
    removeOutliers.disabled = report.flaggedRowCount === 0;
    actions.append(impute, drop, removeOutliers);
    panel.appendChild(actions);
    panel.appendChild(el('p', 'pdw-provenance-note', 'IQR 规则：低于 Q1−1.5×IQR 或高于 Q3+1.5×IQR 标记为异常；超过 3×IQR 围栏计为极端异常。数字标识符不会参加测量异常分析。异常标记不等于数据错误。'));
    parent.appendChild(panel);
  }

  function renderCorrelation(parent, rows) {
    const matrix = correlationMatrix(dataset.headers, rows);
    const panel = el('section', 'pdw-panel pdw-correlation-panel');
    panel.append(el('h4', '', '多变量相关性分析'), el('p', 'pdw-panel-note', '采用成对完整观测的 Pearson 相关系数；至少需要 3 组有效配对，零方差字段不计算系数；ID、Key、CID 等数字标识符自动排除。相关不代表因果。'));
    if (matrix.fields.length < 2) {
      panel.appendChild(el('p', 'pdw-empty', '当前筛选结果不足以形成两个数值字段；导入包含多个数值变量的数据后，这里会生成成对相关性表。'));
    } else {
      const wrap = el('div', 'pdw-table-wrap');
      const table = el('table', 'pdw-table pdw-correlation-table');
      const head = el('tr');
      ['变量 X', '变量 Y', '有效配对 n', 'Pearson r'].forEach(label => head.appendChild(el('th', '', label)));
      const thead = el('thead');
      thead.appendChild(head);
      table.appendChild(thead);
      const body = el('tbody');
      matrix.pairs.forEach(pair => {
        const row = el('tr');
        [
          pair.left,
          pair.right,
          pair.count,
          pair.coefficient === null ? '样本不足 / 零方差' : pair.coefficient.toFixed(4)
        ].forEach(value => row.appendChild(el('td', '', value)));
        body.appendChild(row);
      });
      table.appendChild(body);
      wrap.appendChild(table);
      panel.appendChild(wrap);
      if (matrix.truncated) panel.appendChild(el('p', 'pdw-provenance-note', '数值字段超过 8 个，本次仅展示前 8 个字段之间的成对相关性。'));
    }
    parent.appendChild(panel);
  }

  function renderRegression(parent, analysis, rows) {
    const candidates = analysis.columns.filter(column => column.type === 'numeric' && !isNumericIdentifier(column.name));
    const panel = el('section', 'pdw-panel pdw-regression-panel');
    panel.append(el('h4', '', '双变量线性拟合'),
      el('p', 'pdw-panel-note', '选择自变量 X 与因变量 Y，检查样本内线性趋势、残差量级和有效配对数。所有统计量都基于当前筛选视图。'));
    if (candidates.length < 2) {
      panel.appendChild(el('p', 'pdw-empty', '至少需要两个非标识符数值字段，才能进行双变量拟合。'));
      parent.appendChild(panel);
      return;
    }
    if (!candidates.some(column => column.name === selectedRegressionX)) selectedRegressionX = candidates[0].name;
    if (!candidates.some(column => column.name === selectedRegressionY) || selectedRegressionY === selectedRegressionX) {
      selectedRegressionY = candidates.find(column => column.name !== selectedRegressionX).name;
    }
    const controls = el('div', 'pdw-regression-controls');
    const xLabel = el('label', '', '自变量 X');
    const xSelect = el('select', 'pdw-select');
    xSelect.id = 'pdw-regression-x';
    xSelect.setAttribute('aria-label', '选择线性拟合自变量 X');
    const yLabel = el('label', '', '因变量 Y');
    const ySelect = el('select', 'pdw-select');
    ySelect.id = 'pdw-regression-y';
    ySelect.setAttribute('aria-label', '选择线性拟合因变量 Y');
    candidates.forEach(column => {
      const xOption = el('option', '', column.name);
      xOption.value = column.name;
      xOption.selected = column.name === selectedRegressionX;
      xSelect.appendChild(xOption);
      const yOption = el('option', '', column.name);
      yOption.value = column.name;
      yOption.selected = column.name === selectedRegressionY;
      ySelect.appendChild(yOption);
    });
    xLabel.appendChild(xSelect);
    yLabel.appendChild(ySelect);
    controls.append(xLabel, yLabel);
    panel.appendChild(controls);
    let model;
    try {
      model = linearRegression(dataset.headers, rows, selectedRegressionX, selectedRegressionY);
    } catch (error) {
      panel.appendChild(el('p', 'pdw-empty', error.message));
      panel.appendChild(el('p', 'pdw-regression-note', '至少需要 3 组完整配对，且 X 字段必须有变化。缺失值只从本次配对计算中排除，不会修改原始数据。'));
      parent.appendChild(panel);
      return;
    }
    const number = value => Number.isFinite(value) ? value.toPrecision(5) : '—';
    const metrics = el('div', 'pdw-regression-metrics');
    [
      ['有效配对 n', model.n],
      ['决定系数 R²', number(model.rSquared)],
      ['Pearson r', number(model.correlation)],
      ['RMSE', number(model.rmse)],
      ['MAE', number(model.mae)]
    ].forEach(item => {
      const card = el('div', 'pdw-regression-metric');
      card.append(el('span', '', item[0]), el('strong', '', item[1]));
      metrics.appendChild(card);
    });
    panel.appendChild(metrics);
    const sign = model.intercept < 0 ? ' − ' : ' + ';
    panel.appendChild(el('div', 'pdw-regression-equation',
      'ŷ = ' + number(model.slope) + ' × ' + model.xField + sign + number(Math.abs(model.intercept))));
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 760 330');
    svg.setAttribute('role', 'img');
    svg.setAttribute('class', 'pdw-regression-svg');
    svg.setAttribute('aria-label', model.xField + ' 与 ' + model.yField + ' 的散点图和线性拟合线');
    const addSvg = (tag, attributes, label) => {
      const node = document.createElementNS(svgNS, tag);
      Object.entries(attributes || {}).forEach(([key, value]) => node.setAttribute(key, String(value)));
      if (label !== undefined) node.textContent = String(label);
      svg.appendChild(node);
      return node;
    };
    addSvg('title', {}, model.xField + ' 对 ' + model.yField + ' 的线性拟合');
    const margin = { left:72, right:24, top:22, bottom:56 };
    const plotWidth = 760 - margin.left - margin.right;
    const plotHeight = 330 - margin.top - margin.bottom;
    const xSpan = model.xMax - model.xMin || 1;
    const fitA = model.intercept + model.slope * model.xMin;
    const fitB = model.intercept + model.slope * model.xMax;
    const yLow = Math.min(model.yMin, fitA, fitB);
    const yHigh = Math.max(model.yMax, fitA, fitB);
    const ySpan = yHigh - yLow || 1;
    const xMin = model.xMin - xSpan * .04, xMax = model.xMax + xSpan * .04;
    const yMin = yLow - ySpan * .08, yMax = yHigh + ySpan * .08;
    const xScale = value => margin.left + (value - xMin) / (xMax - xMin) * plotWidth;
    const yScale = value => margin.top + (yMax - value) / (yMax - yMin) * plotHeight;
    for (let tick = 0; tick <= 4; tick += 1) {
      const x = margin.left + plotWidth * tick / 4;
      const y = margin.top + plotHeight * tick / 4;
      addSvg('line', { x1:x, y1:margin.top, x2:x, y2:margin.top+plotHeight, stroke:'#29455e', 'stroke-width':1 });
      addSvg('line', { x1:margin.left, y1:y, x2:margin.left+plotWidth, y2:y, stroke:'#29455e', 'stroke-width':1 });
      addSvg('text', { x, y:margin.top+plotHeight+18, fill:'#91aec4', 'font-size':10, 'text-anchor':'middle' },
        (xMin+(xMax-xMin)*tick/4).toPrecision(4));
      addSvg('text', { x:margin.left-9, y:y+3, fill:'#91aec4', 'font-size':10, 'text-anchor':'end' },
        (yMax-(yMax-yMin)*tick/4).toPrecision(4));
    }
    addSvg('line', { x1:margin.left, y1:margin.top+plotHeight, x2:margin.left+plotWidth, y2:margin.top+plotHeight, stroke:'#8ba9c2', 'stroke-width':1.4 });
    addSvg('line', { x1:margin.left, y1:margin.top, x2:margin.left, y2:margin.top+plotHeight, stroke:'#8ba9c2', 'stroke-width':1.4 });
    addSvg('line', { x1:xScale(model.xMin), y1:yScale(fitA), x2:xScale(model.xMax), y2:yScale(fitB), stroke:'#f0bd78', 'stroke-width':2.5, 'stroke-linecap':'round' });
    const stride = Math.max(1, Math.ceil(model.points.length / 260));
    model.points.forEach((point, index) => {
      if (index % stride !== 0 && index !== model.points.length - 1) return;
      addSvg('circle', { cx:xScale(point.x), cy:yScale(point.y), r:3.2, fill:'#66d5ca', 'fill-opacity':.78, stroke:'#d7fbf2', 'stroke-width':.5 });
    });
    addSvg('text', { x:margin.left+plotWidth/2, y:318, fill:'#b5cada', 'font-size':11, 'text-anchor':'middle' }, model.xField);
    addSvg('text', { x:17, y:margin.top+plotHeight/2, fill:'#b5cada', 'font-size':11, 'text-anchor':'middle', transform:'rotate(-90 17 '+(margin.top+plotHeight/2)+')' }, model.yField);
    panel.appendChild(svg);
    panel.appendChild(el('p', 'pdw-regression-note',
      '拟合说明：采用普通最小二乘法；RMSE / MAE 与 R² 使用 ' + model.n + ' 组完整数值配对。缺失值未填补。此模型仅描述当前样本内的线性关系，不代表因果，也不应在未经诊断时外推。'));
    parent.appendChild(panel);
  }

  function renderQuality(parent, analysis) {
    const panel = el('section', 'pdw-panel');
    panel.append(el('h4', '', '字段画像与质量检查'), el('p', 'pdw-panel-note', '数值字段按有效数值比例自动识别；缺失值与非数值异常分别统计。'));
    const wrap = el('div', 'pdw-table-wrap');
    const table = el('table', 'pdw-table');
    const head = el('tr');
    ['字段', '识别类型', '有效值', '缺失值', '唯一值', '非数值异常'].forEach(label => head.appendChild(el('th', '', label)));
    const thead = el('thead');
    thead.appendChild(head);
    table.appendChild(thead);
    const body = el('tbody');
    analysis.columns.forEach(column => {
      const row = el('tr');
      [
        column.name,
        column.type === 'numeric' ? '数值' : '分类 / 文本',
        column.count,
        column.missing,
        column.unique,
        column.invalidNumeric
      ].forEach(value => row.appendChild(el('td', '', value)));
      body.appendChild(row);
    });
    table.appendChild(body);
    wrap.appendChild(table);
    panel.appendChild(wrap);
    parent.appendChild(panel);
  }

  function renderChart(parent, analysis, rows) {
    const panel = el('section', 'pdw-panel pdw-chart-panel');
    const header = el('div', 'pdw-chart-header');
    const title = el('div');
    title.append(el('h4', '', '数据分布'), el('p', 'pdw-panel-note', '数值字段显示分箱频数；分类字段显示出现次数最多的类别。'));
    const select = el('select', 'pdw-select');
    select.id = 'pdw-chart-field';
    select.setAttribute('aria-label', '选择用于绘图的字段');
    analysis.columns.forEach(column => {
      const option = el('option', '', column.name + (column.type === 'numeric' ? ' · 数值分布' : ' · 类别频数'));
      option.value = column.name;
      option.selected = column.name === selectedChartField;
      select.appendChild(option);
    });
    if (!analysis.columns.some(column => column.name === selectedChartField)) {
      selectedChartField = analysis.columns[0] ? analysis.columns[0].name : '';
      if (select.options.length) select.options[0].selected = true;
    }
    header.append(title, select);
    panel.appendChild(header);

    const column = analysis.columns.find(item => item.name === selectedChartField) || analysis.columns[0];
    if (!column) {
      panel.appendChild(el('p', 'pdw-empty', '没有可绘制的字段。'));
      parent.appendChild(panel);
      return;
    }
    const values = rows.map(row => row[column.index]);
    let bars;
    let chartCaption;
    if (column.type === 'numeric') {
      bars = buildHistogram(values, 6);
      chartCaption = '统计对象：' + column.name + ' · n=' + column.count + ' · 均值 ' + column.mean.toPrecision(5) + ' · 中位数 ' + column.median.toPrecision(5);
    } else {
      bars = categoryCounts(values, 10);
      chartCaption = '统计对象：' + column.name + ' · 显示前 10 个类别';
    }
    panel.appendChild(el('p', 'pdw-chart-caption', chartCaption));
    const maxCount = Math.max(1, ...bars.map(item => item.count));
    const chart = el('div', 'pdw-bars');
    chart.setAttribute('role', 'img');
    chart.setAttribute('aria-label', column.name + ' 的频数分布图');
    bars.forEach(item => {
      const row = el('div', 'pdw-bar-row');
      const meta = el('div', 'pdw-bar-meta');
      meta.append(el('span', '', item.label), el('strong', '', item.count));
      const track = el('div', 'pdw-bar-track');
      const fill = el('i', 'pdw-bar-fill');
      fill.style.width = Math.max(item.count ? 2 : 0, item.count / maxCount * 100) + '%';
      track.appendChild(fill);
      row.append(meta, track);
      chart.appendChild(row);
    });
    panel.appendChild(chart);
    if (column.type === 'numeric') {
      const stats = el('div', 'pdw-numeric-stats');
      [
        ['最小值', column.min],
        ['最大值', column.max],
        ['标准差', column.standardDeviation]
      ].forEach(item => {
        const card = el('span', '', item[0] + '  ');
        card.appendChild(el('b', '', Number(item[1]).toPrecision(5)));
        stats.appendChild(card);
      });
      panel.appendChild(stats);
    }
    parent.appendChild(panel);
  }

  function renderPreview(parent, rows) {
    const panel = el('section', 'pdw-panel');
    panel.append(el('h4', '', '数据预览'), el('p', 'pdw-panel-note', '仅展示前 8 行、前 8 列；完整数据保留在本机工作区。'));
    const wrap = el('div', 'pdw-table-wrap');
    const table = el('table', 'pdw-table pdw-preview-table');
    const head = el('tr');
    dataset.headers.slice(0, LIMITS.previewColumns).forEach(name => head.appendChild(el('th', '', name)));
    const thead = el('thead');
    thead.appendChild(head);
    table.appendChild(thead);
    const body = el('tbody');
    rows.slice(0, LIMITS.previewRows).forEach(row => {
      const tr = el('tr');
      row.slice(0, LIMITS.previewColumns).forEach(value => tr.appendChild(el('td', '', value === '' ? '—' : value)));
      body.appendChild(tr);
    });
    table.appendChild(body);
    wrap.appendChild(table);
    panel.appendChild(wrap);
    parent.appendChild(panel);
  }

  function renderDataset() {
    const content = document.getElementById('pdw-content');
    if (!content) return;
    content.replaceChildren();
    const status = document.getElementById('pdw-status');
    if (status) status.textContent = storageMessage;
    if (!dataset) {
      const empty = el('div', 'pdw-empty-state');
      empty.append(el('strong', '', '尚未载入数据集'), el('p', '', '从公开科学数据库直接导入、上传 CSV/JSON 文件，或查看明确标注的模拟示例数据。'));
      const sampleButton = el('button', 'pdw-action pdw-action-primary', '加载模拟示例数据，查看分析效果');
      sampleButton.type = 'button';
      sampleButton.dataset.pdwAction = 'sample';
      empty.appendChild(sampleButton);
      const qualitySampleButton = el('button', 'pdw-action', '加载缺失值与异常值诊断示例（模拟）');
      qualitySampleButton.type = 'button';
      qualitySampleButton.dataset.pdwAction = 'quality-sample';
      empty.appendChild(qualitySampleButton);
      content.appendChild(empty);
      return;
    }
    const rows = visibleRows();
    const analysis = analyzeDataset(dataset.headers, rows);
    const fileInfo = el('div', 'pdw-dataset-head');
    const fileName = el('div');
    fileName.append(el('strong', '', dataset.filename), el('small', '', '载入时间：' + new Date(dataset.importedAt).toLocaleString()));
    if (dataset.demo) fileName.appendChild(el('small', 'pdw-demo-warning', '演示数据声明：以下数值为内置模拟数据，不是实测结果，也不是官方数据库记录。'));
    const actions = el('div', 'pdw-actions');
    const exportButton = el('button', 'pdw-action pdw-action-primary', '安全导出当前视图 CSV');
    exportButton.type = 'button';
    exportButton.dataset.pdwAction = 'export';
    const jsonExportButton = el('button', 'pdw-action', '导出可复现 JSON');
    jsonExportButton.type = 'button';
    jsonExportButton.dataset.pdwAction = 'export-json';
    const clearButton = el('button', 'pdw-action', '清除本机数据');
    clearButton.type = 'button';
    clearButton.dataset.pdwAction = 'clear';
    actions.append(exportButton, jsonExportButton, clearButton);
    fileInfo.append(fileName, actions);
    content.appendChild(fileInfo);

    renderProvenance(content);
    renderFilterAndCleaning(content, analysis, rows.length, dataset.rows.length);
    renderDataDiagnostics(content, dataset.rows);
    renderMetrics(content, analysis);
    renderChart(content, analysis, rows);
    renderCorrelation(content, rows);
    renderRegression(content, analysis, rows);
    if (root.PennyScienceTimeSeriesAnalysis && typeof root.PennyScienceTimeSeriesAnalysis.render === 'function') {
      root.PennyScienceTimeSeriesAnalysis.render(content, dataset.headers, rows);
    }
    renderQuality(content, analysis);
    renderPreview(content, rows);
  }

  function downloadJson() {
    if (!dataset) return false;
    const bundle = buildExportBundle(dataset, visibleRows(), activeFilter, new Date().toISOString());
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'penny-science-dataset-' + new Date().toISOString().slice(0, 10) + '.json';
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    return true;
  }

  function downloadCsv() {
    if (!dataset) return false;
    const rows = visibleRows();
    const analysis = analyzeDataset(dataset.headers, rows);
    const csv = toCsv(dataset.headers, rows, analysis);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'penny-science-dataset-' + new Date().toISOString().slice(0, 10) + '.csv';
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    return true;
  }

  document.addEventListener('change', event => {
    if (event.target && event.target.id === 'pdw-file') {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const target = event.target;
      importFile(file).catch(error => {
        const status = document.getElementById('pdw-status');
        if (status) status.textContent = '导入失败：' + error.message + '。当前数据集未被覆盖。';
      }).finally(() => { target.value = ''; });
      return;
    }
    if (event.target && event.target.id === 'pdw-chart-field') {
      selectedChartField = event.target.value;
      renderDataset();
      return;
    }
    if (event.target && event.target.id === 'pdw-regression-x') {
      selectedRegressionX = event.target.value;
      if (selectedRegressionX === selectedRegressionY) selectedRegressionY = '';
      renderDataset();
      return;
    }
    if (event.target && event.target.id === 'pdw-regression-y') {
      selectedRegressionY = event.target.value;
      if (selectedRegressionY === selectedRegressionX) selectedRegressionX = '';
      renderDataset();
    }
  });

  document.addEventListener('click', event => {
    const action = event.target && event.target.closest('[data-pdw-action]');
    if (!action) return;
    if (action.dataset.pdwAction === 'filter-apply') {
      const field = document.getElementById('pdw-filter-field');
      const operator = document.getElementById('pdw-filter-operator');
      const value = document.getElementById('pdw-filter-value');
      if (!field || !operator || !value) return;
      const selectedOperator = operator.value;
      if (!['empty', 'not-empty'].includes(selectedOperator) && !value.value.trim()) {
        const status = document.getElementById('pdw-status');
        if (status) status.textContent = '请先输入筛选关键词或数值。';
        return;
      }
      activeFilter = {
        columnIndex: Number(field.value),
        operator: selectedOperator,
        value: value.value
      };
      renderDataset();
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = '筛选已应用：' + visibleRows().length + ' / ' + dataset.rows.length + ' 行。';
    } else if (action.dataset.pdwAction === 'filter-clear') {
      activeFilter = null;
      renderDataset();
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = '筛选条件已清除。';
    } else if (action.dataset.pdwAction === 'dedupe') {
      const result = removeDuplicateRows(dataset.rows);
      dataset.rows = result.rows;
      recordTransformation('删除重复行', '删除 ' + result.removed + ' 行，保留每组首次出现的记录');
      activeFilter = null;
      saveDataset();
      renderDataset();
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = '去重完成：删除 ' + result.removed + ' 行；原始导入数据仍可恢复。';
    } else if (action.dataset.pdwAction === 'trim') {
      const result = trimRows(dataset.rows);
      dataset.rows = result.rows;
      recordTransformation('修剪首尾空白', '调整 ' + result.changedCells + ' 个文本单元格');
      activeFilter = null;
      saveDataset();
      renderDataset();
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = '空白修剪完成：调整 ' + result.changedCells + ' 个单元格；原始导入数据仍可恢复。';
    } else if (action.dataset.pdwAction === 'impute-median') {
      const result = imputeMissingWithMedian(dataset.headers, dataset.rows);
      dataset.rows = result.rows;
      recordTransformation('数值缺失中位数填补', '填补 ' + result.filledCells + ' 个单元格；仅处理识别为数值的字段');
      activeFilter = null;
      saveDataset();
      renderDataset();
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = result.filledCells
        ? '已按各数值字段中位数填补 ' + result.filledCells + ' 个单元格；分类字段缺失值保持不变。原始数据仍可恢复。'
        : '未填补任何单元格：没有可用的数值字段中位数，或没有数值缺失值。';
    } else if (action.dataset.pdwAction === 'drop-missing') {
      const result = dropRowsWithMissing(dataset.headers, dataset.rows);
      dataset.rows = result.rows;
      recordTransformation('删除含缺失值的行', '删除 ' + result.removed + ' 行；每个保留行均无空白单元格');
      activeFilter = null;
      saveDataset();
      renderDataset();
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = '已删除 ' + result.removed + ' 行含缺失值记录；原始数据仍可恢复。';
    } else if (action.dataset.pdwAction === 'remove-outliers') {
      const result = removeOutlierRows(dataset.headers, dataset.rows);
      dataset.rows = result.rows;
      recordTransformation('剔除 IQR 异常行', '删除 ' + result.removed + ' 行；涉及字段：' + (result.fields.join('、') || '无'));
      activeFilter = null;
      saveDataset();
      renderDataset();
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = '已根据 IQR 围栏剔除 ' + result.removed + ' 行；异常字段：' + (result.fields.join('、') || '无') + '。原始数据仍可恢复。';
    } else if (action.dataset.pdwAction === 'restore') {
      if (!dataset.originalRows) {
        const status = document.getElementById('pdw-status');
        if (status) status.textContent = '找不到原始导入副本，无法安全恢复。';
        return;
      }
      dataset.rows = cloneRows(dataset.originalRows);
      dataset.transformations = [];
      activeFilter = null;
      saveDataset();
      renderDataset();
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = '已从原始导入副本恢复；之前的清洗变更已撤销。';
    } else if (action.dataset.pdwAction === 'quality-sample') {
      dataset = {
        headers: ['Run ID', 'Voltage (V)', 'Current (A)', 'Batch'],
        rows: [
          ['R-001', '9.8', '1.02', 'A'],
          ['R-002', '10.0', '1.05', 'A'],
          ['R-003', '10.1', '1.04', 'A'],
          ['R-004', '9.9', '1.01', 'B'],
          ['R-005', '10.2', '1.06', 'B'],
          ['R-006', '10.0', '1.03', 'B'],
          ['R-007', '', '1.07', 'A'],
          ['R-008', '45.0', '1.05', 'A'],
          ['R-009', '10.1', '1.02', '']
        ],
        originalRows: null,
        filename: '数据质量诊断示例（模拟）',
        importedAt: new Date().toISOString(),
        provenance: null,
        transformations: [],
        demo: true
      };
      dataset.originalRows = cloneRows(dataset.rows);
      activeFilter = null;
      selectedChartField = 'Voltage (V)';
      storageMessage = '已加载质量诊断模拟数据：包含 1 个数值缺失、1 个分类缺失和 1 个明显偏高值；不是实测数据。';
      saveDataset();
      renderDataset();
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = storageMessage + '；可分别试用中位数填补、删除缺失行和 IQR 异常行剔除。原始行可恢复。';
    } else if (action.dataset.pdwAction === 'sample') {
      dataset = {
        headers: ['Run ID', 'Temperature (°C)', 'Resistance (Ω)', 'Batch'],
        rows: [
          ['S-01', '20', '11.8', 'A'], ['S-02', '20', '11.9', 'A'],
          ['S-03', '25', '12.1', 'A'], ['S-04', '25', '12.2', 'B'],
          ['S-05', '30', '12.5', 'B'], ['S-06', '30', '12.4', 'B'],
          ['S-07', '35', '12.9', 'A'], ['S-08', '35', '13.0', 'A'],
          ['S-09', '40', '13.6', 'B'], ['S-10', '40', '13.5', 'B'],
          ['S-11', '45', '14.1', 'A'], ['S-12', '45', '14.3', 'A']
        ],
        originalRows: null,
        filename: '内置演示数据（模拟）',
        importedAt: new Date().toISOString(),
        provenance: null,
        transformations: [],
        demo: true
      };
      dataset.originalRows = cloneRows(dataset.rows);
      activeFilter = null;
      selectedChartField = 'Temperature (°C)';
      storageMessage = '已加载内置模拟示例数据。它不是实测数据或官方数据库记录。';
      renderDataset();
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = storageMessage + '；可切换字段查看分布，或导出 CSV。';
    } else if (action.dataset.pdwAction === 'export') {
      if (!downloadCsv()) {
        const status = document.getElementById('pdw-status');
        if (status) status.textContent = '当前没有可导出的数据。';
      }
    } else if (action.dataset.pdwAction === 'export-json') {
      if (!downloadJson()) {
        const status = document.getElementById('pdw-status');
        if (status) status.textContent = '当前没有可导出的数据。';
      } else {
        const status = document.getElementById('pdw-status');
        if (status) status.textContent = '可复现 JSON 已导出：包含原始数据、清洗后数据、当前筛选视图和来源信息。';
      }
    } else if (action.dataset.pdwAction === 'clear') {
      dataset = null;
      activeFilter = null;
      selectedChartField = '';
      saveDataset();
      renderDataset();
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = '本机数据集已清除。';
    }
  });

  window.addEventListener('penny-science:import-dataset', event => {
    try {
      const result = importExternalDataset(event.detail);
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = '工作台已接收公共数据源结果：' + result.rowCount + ' 行、' + result.columnCount + ' 列。数据保存在当前浏览器。';
    } catch (error) {
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = '导入公共数据失败：' + error.message;
    }
  });

  function installObserver() {
    const view = document.getElementById('view');
    if (!view) return;
    const observer = new MutationObserver(inject);
    observer.observe(view, { childList: true, subtree: true });
    inject();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installObserver, { once: true });
  else installObserver();
})(typeof window !== 'undefined' ? window : globalThis);
