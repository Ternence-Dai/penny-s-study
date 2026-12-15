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

  function correlationMatrix(headers, rows) {
    const analysis = analyzeDataset(headers, rows);
    const numeric = analysis.columns.filter(column => column.type === 'numeric').slice(0, 8);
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
    return { fields: numeric.map(column => column.name), pairs, truncated: analysis.columns.filter(column => column.type === 'numeric').length > 8 };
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
    correlationMatrix,
    toCsv
  });

  if (typeof document === 'undefined') return;

  const STORAGE_KEY = 'penny-science-data-workbench-v1';
  let dataset = readSavedDataset();
  let storageMessage = dataset ? '已恢复本机保存的数据集。' : '当前没有导入数据。';
  let selectedChartField = '';
  let activeFilter = null;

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
      '<div class="pdw-heading"><div><span class="pdw-kicker">05 / LOCAL DATA STUDIO</span><h3 id="pdw-title">本地数据分析工作台</h3><p>把公开数据库导出的 CSV，或你自己的实验数据，导入后完成字段检查、数据质量诊断与统计可视化。</p></div><span class="pdw-local-mark">LOCAL ONLY · NO UPLOAD</span></div>' +
      '<div class="pdw-import-row"><label class="pdw-upload" for="pdw-file"><input id="pdw-file" type="file" accept=".csv,.json,text/csv,application/json"><span class="pdw-upload-icon">＋</span><span><strong>导入 CSV / JSON</strong><small>最大 4 MB · 最多 5,000 行 · 50 列</small></span></label><div class="pdw-import-hint"><b>支持的数据格式</b><span>CSV（逗号、分号或制表符分隔）</span><span>JSON 对象数组 / records / data / rows</span><span>所有解析和分析均在当前浏览器本地完成</span></div></div>' +
      '<div id="pdw-status" class="pdw-status" role="status" aria-live="polite">当前没有导入数据。</div>' +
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
      dataset = {
        headers: parsed.headers,
        rows: parsed.rows,
        filename: String(file.name || '导入数据集').slice(0, 180),
        importedAt: new Date().toISOString()
      };
      selectedChartField = (analysis.columns.find(column => column.type === 'numeric') || analysis.columns[0] || {}).name || '';
      const persisted = saveDataset();
      renderDataset();
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = '导入成功：' + analysis.rowCount + ' 行、' + analysis.columnCount + ' 列。' + storageMessage;
      return parsed;
    });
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

  function renderChart(parent, analysis) {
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
    const values = dataset.rows.map(row => row[column.index]);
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

  function renderPreview(parent) {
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
    dataset.rows.slice(0, LIMITS.previewRows).forEach(row => {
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
      empty.append(el('strong', '', '尚未载入数据集'), el('p', '', '从上方导入公开数据库导出文件或实验测量数据，工作台会自动建立字段画像并生成分布图。'));
      const sampleButton = el('button', 'pdw-action pdw-action-primary', '加载模拟示例数据，查看分析效果');
      sampleButton.type = 'button';
      sampleButton.dataset.pdwAction = 'sample';
      empty.appendChild(sampleButton);
      content.appendChild(empty);
      return;
    }
    const analysis = analyzeDataset(dataset.headers, dataset.rows);
    const fileInfo = el('div', 'pdw-dataset-head');
    const fileName = el('div');
    fileName.append(el('strong', '', dataset.filename), el('small', '', '载入时间：' + new Date(dataset.importedAt).toLocaleString()));
    if (dataset.demo) fileName.appendChild(el('small', 'pdw-demo-warning', '演示数据声明：以下数值为内置模拟数据，不是实测结果，也不是官方数据库记录。'));
    const actions = el('div', 'pdw-actions');
    const exportButton = el('button', 'pdw-action pdw-action-primary', '安全导出 CSV');
    exportButton.type = 'button';
    exportButton.dataset.pdwAction = 'export';
    const clearButton = el('button', 'pdw-action', '清除本机数据');
    clearButton.type = 'button';
    clearButton.dataset.pdwAction = 'clear';
    actions.append(exportButton, clearButton);
    fileInfo.append(fileName, actions);
    content.appendChild(fileInfo);
    renderMetrics(content, analysis);
    renderChart(content, analysis);
    renderQuality(content, analysis);
    renderPreview(content);
  }

  function downloadCsv() {
    if (!dataset) return false;
    const analysis = analyzeDataset(dataset.headers, dataset.rows);
    const csv = toCsv(dataset.headers, dataset.rows, analysis);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'penny-science-cleaned-data-' + new Date().toISOString().slice(0, 10) + '.csv';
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
    }
  });

  document.addEventListener('click', event => {
    const action = event.target && event.target.closest('[data-pdw-action]');
    if (!action) return;
    if (action.dataset.pdwAction === 'sample') {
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
        filename: '内置演示数据（模拟）',
        importedAt: new Date().toISOString(),
        demo: true
      };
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
    } else if (action.dataset.pdwAction === 'clear') {
      dataset = null;
      selectedChartField = '';
      saveDataset();
      renderDataset();
      const status = document.getElementById('pdw-status');
      if (status) status.textContent = '本机数据集已清除。';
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
