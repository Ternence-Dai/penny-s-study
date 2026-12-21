/* Penny PEM Fuel-Cell Bench Data Lab v1.
 * Imports user-supplied bench CSV locally; no upload or persistent storage.
 * Derived power density is calculated from the imported current-density and voltage columns.
 */
(function (root) {
  'use strict';

  const MAX_TEXT_LENGTH = 5 * 1024 * 1024;
  const MAX_ROWS = 20000;
  const MIN_POINTS = 3;

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
      '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
    }[character]));
  }

  function countOutsideQuotes(line, delimiter) {
    let count = 0;
    let quoted = false;
    for (let index = 0; index < line.length; index += 1) {
      const character = line[index];
      if (character === '"') {
        if (quoted && line[index + 1] === '"') index += 1;
        else quoted = !quoted;
      } else if (!quoted && character === delimiter) {
        count += 1;
      }
    }
    return count;
  }

  function detectDelimiter(text) {
    const firstLine = String(text).replace(/^\uFEFF/, '').split(/\r\n|\n|\r/).find(line => line.trim()) || '';
    const candidates = [',', '\t', ';'];
    return candidates.map(delimiter => ({ delimiter, count: countOutsideQuotes(firstLine, delimiter) }))
      .sort((left, right) => right.count - left.count)[0].delimiter;
  }

  function parseMatrix(text, delimiter) {
    const matrix = [];
    let row = [];
    let field = '';
    let quoted = false;
    for (let index = 0; index < text.length; index += 1) {
      const character = text[index];
      if (quoted) {
        if (character === '"' && text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else if (character === '"') {
          quoted = false;
        } else {
          field += character;
        }
      } else if (character === '"' && field.length === 0) {
        quoted = true;
      } else if (character === delimiter) {
        row.push(field.trim());
        field = '';
      } else if (character === '\n') {
        row.push(field.trim());
        if (row.some(value => value !== '')) matrix.push(row);
        row = [];
        field = '';
      } else if (character !== '\r') {
        field += character;
      }
    }
    if (quoted) return { error: 'unclosed-quote' };
    row.push(field.trim());
    if (row.some(value => value !== '')) matrix.push(row);
    return { matrix };
  }

  function normalizeHeader(value) {
    return String(value == null ? '' : value).replace(/^\uFEFF/, '').normalize('NFKC').toLowerCase()
      .replace(/[\r\n\t]/g, ' ').trim().slice(0, limit) || fallback;
  }

  function currentDensityScale(header) {
    const compact = normalizeHeader(header).replace(/[^a-z0-9]/g, '');
    if (compact.includes('macm2')) return 0.001;
    if (compact.includes('mam2')) return 0.0000001;
    if (compact.includes('kam2')) return 0.1;
    if (compact.includes('am2') && !compact.includes('acm2')) return 0.0001;
    return 1;
  }

  function voltageScale(header) {
    const compact = normalizeHeader(header).replace(/[^a-z0-9]/g, '');
    return compact.endsWith('mv') ? 0.001 : 1;
  }

  function columnMap(headers) {
    const normalized = headers.map(normalizeHeader);
    const currentDensity = normalized.findIndex(value =>
      value.includes('currentdensity') || value.includes('电流密度') ||
      value === 'j' || value === 'ja/cm2' || value === 'ja/cm²' || value === 'jacm2' || value === 'jacm²' ||
      value === 'jam2' || value === 'jmacm2' || value === 'jmam2'
    );
    const voltage = normalized.findIndex(value =>
      !value.includes('stackvoltage') && !value.includes('堆电压') && !value.includes('堆栈电压') && (
        value.includes('cellvoltage') || value.includes('voltage') ||
        value.includes('单电池电压') || value.includes('电池电压') ||
        value === 'v' || value === '电压' || value === 'vcellv' || value === 'ucellv' || value === 'cellv'
      )
    );
    const temperature = normalized.findIndex(value =>
      value.includes('temperature') || value.includes('temp') ||
      value.includes('温度') || value === 't'
    );
    const temperatureHeader = temperature >= 0 ? String(headers[temperature] || '') : '';
    const temperatureIsKelvin = /kelvin|(?:\(|_|\s)k\)?$/i.test(temperatureHeader) ||
      normalizeHeader(temperatureHeader).endsWith('k');
    return {
      currentDensity,
      voltage,
      temperature,
      temperatureIsKelvin,
      currentDensityScale:currentDensity >= 0 ? currentDensityScale(headers[currentDensity]) : 1,
      voltageScale:voltage >= 0 ? voltageScale(headers[voltage]) : 1
    };
  }

  function numberCell(value) {
    if (value == null || String(value).trim() === '') return null;
    const number = Number(String(value).trim());
    return Number.isFinite(number) ? number : null;
  }

  function temperatureKey(value) {
    return Number(value).toFixed(1);
  }

  function parseCsv(input) {
    const text = String(input == null ? '' : input);
    if (!text.trim()) return { valid:false, error:'empty-file', rows:[], skippedRows:0, errors:[], temperatures:[] };
    if (text.length > MAX_TEXT_LENGTH) return { valid:false, error:'file-too-large', rows:[], skippedRows:0, errors:[], temperatures:[] };

    const delimiter = detectDelimiter(text);
    const parsed = parseMatrix(text.replace(/^\uFEFF/, ''), delimiter);
    if (parsed.error) return { valid:false, error:parsed.error, rows:[], skippedRows:0, errors:[], temperatures:[] };
    const matrix = parsed.matrix || [];
    if (matrix.length < 2) return { valid:false, error:'no-data-rows', rows:[], skippedRows:0, errors:[], temperatures:[] };
    if (matrix.length - 1 > MAX_ROWS) return { valid:false, error:'too-many-rows', rows:[], skippedRows:0, errors:[], temperatures:[] };

    const headers = matrix[0];
    const columns = columnMap(headers);
    if (columns.currentDensity < 0 || columns.voltage < 0) {
      return { valid:false, error:'missing-required-columns', rows:[], skippedRows:0, errors:[], temperatures:[] };
    }

    const rows = [];
    const errors = [];
    let skippedRows = 0;
    for (let index = 1; index < matrix.length; index += 1) {
      const cells = matrix[index];
      const rawCurrentDensity = numberCell(cells[columns.currentDensity]);
      const rawVoltage = numberCell(cells[columns.voltage]);
      const currentDensity = rawCurrentDensity === null ? null : rawCurrentDensity * columns.currentDensityScale;
      const voltage = rawVoltage === null ? null : rawVoltage * columns.voltageScale;
      let temperatureC = columns.temperature >= 0 ? numberCell(cells[columns.temperature]) : null;
      let reason = '';
      if (currentDensity === null || voltage === null) reason = '电流密度或电压不是有效数字';
      else if (currentDensity < 0 || currentDensity > 5) reason = '电流密度超出 0–5 A/cm² 范围';
      else if (voltage <= 0 || voltage > 1.5) reason = '单电池电压超出 0–1.5 V 范围';
      else if (columns.temperature >= 0 && cells[columns.temperature] !== '' && temperatureC === null) reason = '温度不是有效数字';
      if (!reason && temperatureC !== null && columns.temperatureIsKelvin) temperatureC -= 273.15;
      if (!reason && temperatureC !== null && (temperatureC < -40 || temperatureC > 200)) reason = '温度换算后超出 -40–200 °C 范围';
      if (reason) {
        skippedRows += 1;
        if (errors.length < 8) errors.push('第 ' + (index + 1) + ' 行：' + reason);
        continue;
      }
      rows.push({
        currentDensity,
        voltage,
        temperatureC,
        sourceRow: index + 1
      });
    }

    const temperatures = Array.from(new Set(rows
      .filter(row => row.temperatureC !== null)
      .map(row => temperatureKey(row.temperatureC))))
      .sort((left, right) => Number(left) - Number(right));

    if (rows.length < MIN_POINTS) {
      return {
        valid:false, error:'not-enough-valid-points', rows, skippedRows, errors,
        temperatures, delimiter, totalRows:matrix.length - 1
      };
    }
    return {
      valid:true, rows, skippedRows, errors, temperatures, delimiter,
      totalRows:matrix.length - 1,
      columns: {
        currentDensity:headers[columns.currentDensity],
        currentDensityNormalizedUnit:'A/cm²',
        currentDensityScale:columns.currentDensityScale,
        voltage:headers[columns.voltage],
        voltageNormalizedUnit:'V',
        voltageScale:columns.voltageScale,
        temperature:columns.temperature >= 0 ? headers[columns.temperature] : null,
        temperatureUnit:columns.temperature >= 0 ? (columns.temperatureIsKelvin ? 'K' : '°C') : null
      }
    };
  }

  function analyze(rows, selectedTemperature) {
    const sourceRows = Array.isArray(rows) ? rows : [];
    const temperatures = Array.from(new Set(sourceRows
      .filter(row => Number.isFinite(row.temperatureC))
      .map(row => temperatureKey(row.temperatureC))))
      .sort((left, right) => Number(left) - Number(right));
    const selected = selectedTemperature && selectedTemperature !== 'all'
      ? sourceRows.filter(row => Number.isFinite(row.temperatureC) && temperatureKey(row.temperatureC) === selectedTemperature)
      : sourceRows.slice();
    const points = selected.map((row, index) => ({
      currentDensity:Number(row.currentDensity),
      voltage:Number(row.voltage),
      temperatureC:Number.isFinite(row.temperatureC) ? Number(row.temperatureC) : null,
      powerDensity:Number(row.currentDensity) * Number(row.voltage),
      sourceRow:Number.isFinite(row.sourceRow) ? row.sourceRow : index + 1
    })).filter(point =>
      Number.isFinite(point.currentDensity) && point.currentDensity >= 0 &&
      Number.isFinite(point.voltage) && point.voltage > 0 &&
      Number.isFinite(point.powerDensity)
    ).sort((left, right) => left.currentDensity - right.currentDensity || left.sourceRow - right.sourceRow);

    const maxPowerPoint = points.reduce((best, point) =>
      !best || point.powerDensity > best.powerDensity ? point : best, null);
    const first = points[0] || null;
    const last = points[points.length - 1] || null;
    const voltageDrop = first && last ? first.voltage - last.voltage : null;
    const voltageDropPercent = first && first.voltage > 0 ? voltageDrop / first.voltage * 100 : null;

    return {
      points,
      temperatures,
      selectedTemperature:selectedTemperature || 'all',
      maxPowerPoint,
      voltageDrop,
      voltageDropPercent,
      currentRange:first && last ? [first.currentDensity,last.currentDensity] : null
    };
  }


  function boundedNumber(value, fallback, minimum, maximum) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.max(minimum, Math.min(maximum, parsed));
  }

  function median(values) {
    if (!values.length) return null;
    const sorted = values.slice().sort((left,right)=>left-right);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle-1] + sorted[middle]) / 2;
  }

  function diagnose(rows, options = {}) {
    options = options && typeof options === 'object' ? options : {};
    const selectedTemperature = options.selectedTemperature || 'all';
    const currentTolerance = boundedNumber(options.currentTolerance, 0.001, 0, 0.1);
    const voltageRiseThresholdMv = boundedNumber(options.voltageRiseThresholdMv, 5, 0, 200);
    const gapMultiplier = boundedNumber(options.gapMultiplier, 3, 1.5, 10);
    const filtered = (Array.isArray(rows) ? rows : []).filter(row => {
      if (!row || !Number.isFinite(Number(row.currentDensity)) || !Number.isFinite(Number(row.voltage))) return false;
      if (selectedTemperature === 'all') return true;
      return Number.isFinite(row.temperatureC) && temperatureKey(row.temperatureC) === selectedTemperature;
    });
    const grouped = new Map();
    filtered.forEach(row => {
      const key = Number.isFinite(row.temperatureC) ? temperatureKey(row.temperatureC) : 'unreported';
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(row);
    });

    const groups = [];
    const repeatedPointGroups = [];
    const largeSamplingGaps = [];
    const voltageRiseSegments = [];
    grouped.forEach((groupRows, key) => {
      const ordered = groupRows.slice().sort((left,right) =>
        Number(left.currentDensity) - Number(right.currentDensity) ||
        Number(left.sourceRow || 0) - Number(right.sourceRow || 0)
      );
      const clusters = [];
      ordered.forEach(row => {
        const currentDensity = Number(row.currentDensity);
        const last = clusters[clusters.length - 1];
        if (last && Math.abs(currentDensity - last.anchorCurrentDensity) <= currentTolerance) {
          last.currentDensitySum += currentDensity;
          last.voltageSum += Number(row.voltage);
          last.count += 1;
          if (Number.isFinite(row.sourceRow)) last.sourceRows.push(row.sourceRow);
        } else {
          clusters.push({
            anchorCurrentDensity:currentDensity,
            currentDensitySum:currentDensity,
            voltageSum:Number(row.voltage),
            count:1,
            sourceRows:Number.isFinite(row.sourceRow) ? [row.sourceRow] : []
          });
        }
      });
      const points = clusters.map(cluster => ({
        currentDensity:cluster.currentDensitySum / cluster.count,
        voltage:cluster.voltageSum / cluster.count,
        count:cluster.count,
        sourceRows:cluster.sourceRows.slice()
      }));
      const groupLabel = key === 'unreported' ? '未记录温度' : key + ' °C';
      points.forEach(point => {
        if (point.count > 1) {
          repeatedPointGroups.push({
            group:groupLabel,
            temperatureC:key === 'unreported' ? null : Number(key),
            currentDensity:point.currentDensity,
            repeatCount:point.count,
            additionalPoints:point.count - 1,
            sourceRows:point.sourceRows
          });
        }
      });

      const intervals = [];
      for (let index = 1; index < points.length; index += 1) {
        const previous = points[index - 1];
        const current = points[index];
        const gap = current.currentDensity - previous.currentDensity;
        if (gap > 0) intervals.push({from:previous,to:current,gap});
        const voltageRise = current.voltage - previous.voltage;
        if (voltageRise * 1000 > voltageRiseThresholdMv) {
          voltageRiseSegments.push({
            group:groupLabel,
            fromCurrentDensity:previous.currentDensity,
            toCurrentDensity:current.currentDensity,
            voltageRise,
            voltageRiseMv:voltageRise * 1000,
            fromSourceRows:previous.sourceRows,
            toSourceRows:current.sourceRows
          });
        }
      }
      const medianGap = median(intervals.map(item=>item.gap));
      if (medianGap !== null && medianGap > 0) {
        intervals.forEach(item => {
          if (item.gap > medianGap * gapMultiplier) {
            largeSamplingGaps.push({
              group:groupLabel,
              fromCurrentDensity:item.from.currentDensity,
              toCurrentDensity:item.to.currentDensity,
              gap:item.gap,
              medianGap,
              ratio:item.gap / medianGap,
              fromSourceRows:item.from.sourceRows,
              toSourceRows:item.to.sourceRows
            });
          }
        });
      }
      groups.push({
        label:groupLabel,
        temperatureC:key === 'unreported' ? null : Number(key),
        rawPointCount:groupRows.length,
        uniqueOperatingPointCount:points.length,
        medianSamplingGap:medianGap
      });
    });

    return {
      selectedTemperature,
      currentTolerance,
      voltageRiseThresholdMv,
      gapMultiplier,
      pointCount:filtered.length,
      groupCount:groups.length,
      groups,
      repeatedPointGroups,
      repeatedPointCount:repeatedPointGroups.reduce((sum,item)=>sum+item.additionalPoints,0),
      largeSamplingGaps,
      voltageRiseSegments
    };
  }

  function buildDiagnosticReport(payload = {}) {
    payload = payload && typeof payload === 'object' ? payload : {};
    const diagnostics = payload.diagnostics || diagnose([], {});
    const audit = payload.audit && typeof payload.audit === 'object' ? payload.audit : {};
    const safeText = (value, fallback, limit = 240) => String(value == null ? fallback : value)
      .replace(/[\\r\\n\\t\\x00-\\x08\\x0b\\x0c\\x0e-\\x1f\\x7f]/g, ' ').trim().slice(0, limit) || fallback;
    const lines = [
      '# PEM 燃料电池台架数据质量诊断报告',
      '',
      '- 生成时间：' + safeText(payload.generatedAt, new Date().toISOString(), 80),
      '- 来源文件：' + safeText(payload.fileName, '未提供', 240),
      '- 温度筛选：' + (diagnostics.selectedTemperature === 'all' ? '全部工况（各温度分别诊断）' : diagnostics.selectedTemperature + ' °C'),
      '- 有效测量点：' + diagnostics.pointCount,
      '- 原始数据行数：' + (Number.isFinite(audit.totalRows) ? audit.totalRows : '未记录'),
      '- 跳过行数：' + (Number.isFinite(audit.skippedRows) ? audit.skippedRows : 0),
      '',
      '## 诊断参数',
      '',
      '- 重复电流密度容差：' + diagnostics.currentTolerance + ' A/cm²',
      '- 电压回升阈值：' + diagnostics.voltageRiseThresholdMv + ' mV',
      '- 大采样间隔阈值：该温度组中位间隔 × ' + diagnostics.gapMultiplier,
      '',
      '## 汇总',
      '',
      '- 温度/工况分组：' + diagnostics.groupCount,
      '- 重复电流密度工况点组：' + diagnostics.repeatedPointGroups.length,
      '- 重复点额外记录：' + diagnostics.repeatedPointCount,
      '- 超阈值电压回升区段：' + diagnostics.voltageRiseSegments.length,
      '- 疑似采样间隔缺口：' + diagnostics.largeSamplingGaps.length,
      '',
      '## 工况分组'
    ];
    diagnostics.groups.forEach(group => {
      lines.push('- ' + group.label + '：' + group.rawPointCount + ' 条记录，' +
        group.uniqueOperatingPointCount + ' 个不同电流密度点，中位采样间隔 ' +
        (Number.isFinite(group.medianSamplingGap) ? group.medianSamplingGap.toFixed(6) + ' A/cm²' : '不可计算'));
    });
    lines.push('', '## 重复电流密度记录');
    if (!diagnostics.repeatedPointGroups.length) lines.push('- 未发现超过当前容差的重复工况点组。');
    diagnostics.repeatedPointGroups.forEach(item => {
      lines.push('- ' + item.group + '，' + item.currentDensity.toFixed(6) + ' A/cm²：' +
        item.repeatCount + ' 条记录（源文件行 ' + item.sourceRows.join(', ') + '）。');
    });
    lines.push('', '## 电压回升区段');
    if (!diagnostics.voltageRiseSegments.length) lines.push('- 当前阈值下未发现电压回升区段。');
    diagnostics.voltageRiseSegments.forEach(item => {
      lines.push('- ' + item.group + '，' + item.fromCurrentDensity.toFixed(6) + ' → ' +
        item.toCurrentDensity.toFixed(6) + ' A/cm²，平均电压变化 +' +
        item.voltageRiseMv.toFixed(2) + ' mV。源文件行 ' +
        item.fromSourceRows.join(', ') + ' → ' + item.toSourceRows.join(', ') + '。');
    });
    lines.push('', '## 采样间隔缺口');
    if (!diagnostics.largeSamplingGaps.length) lines.push('- 当前阈值下未发现明显偏大的相邻采样间隔。');
    diagnostics.largeSamplingGaps.forEach(item => {
      lines.push('- ' + item.group + '，' + item.fromCurrentDensity.toFixed(6) + ' → ' +
        item.toCurrentDensity.toFixed(6) + ' A/cm²，间隔 ' + item.gap.toFixed(6) +
        ' A/cm²（该组中位间隔的 ' + item.ratio.toFixed(2) + ' 倍）。');
    });
    lines.push(
      '',
      '## 数据来源与处理',
      '',
      '- 电流密度归一化列：' + safeText(audit.columns && audit.columns.currentDensity, '未记录', 120) +
        ' → A/cm²。',
      '- 电压归一化列：' + safeText(audit.columns && audit.columns.voltage, '未记录', 120) + ' → V。',
      '- 温度列：' + safeText(audit.columns && audit.columns.temperature, '未记录', 120) + '。',
      '- 跳过记录说明：' + (Array.isArray(audit.errors) && audit.errors.length
        ? audit.errors.slice(0, 8).map(message => safeText(message, '未记录', 200)).join('；')
        : '无或未记录') + '。',
      '',
      '## 解释边界',
      '',
      '- 重复电流密度仅表示同一温度组内落入当前容差的多条测量记录，不自动等于错误或重复导入；报告保留源文件行号供复核。',
      '- 电压回升是相邻电流密度点之间的观测变化提示，可能与测试顺序、工况切换、稳定时间、测量不确定度或数据处理有关，不自动代表传感器故障。',
      '- 采样间隔缺口是相对该温度组中位间隔的统计提示，不代表该区段一定漏测。',
      '- 曲线区段按归一化电流密度升序比较；重复点先在组内聚合，组内均值仅用于相邻点诊断，原始记录保持不变。',
      '- 本报告不进行活化/欧姆/传质损失的唯一分解，不辨识电化学机理参数，也不替代台架质量体系或工程审核。',
      '- 原始 CSV 不会被修改、上传或写入持久存储；图表与诊断均基于当前页面内存中的导入数据。'
    );
    return lines.join('\n') + '\n';
  }

  function emptyChart(title, xLabel, yLabel) {
    return '<svg class="fcdl-chart" viewBox="0 0 760 320" role="img" aria-label="' + escapeHtml(title) + '">' +
      '<rect width="760" height="320" rx="14" class="fcdl-chart-bg"/>' +
      '<g class="fcdl-chart-grid">' +
      [0,1,2,3,4].map(index => '<path d="M74 ' + (50 + index * 48) + 'H728"/>').join('') +
      [0,1,2,3,4,5].map(index => '<path d="M' + (74 + index * 130) + ' 36V242"/>').join('') +
      '</g><path class="fcdl-chart-axis" d="M74 242H728 M74 242V36"/>' +
      '<g class="fcdl-chart-label"><text x="400" y="292" text-anchor="middle">' + escapeHtml(xLabel) + '</text>' +
      '<text x="20" y="26">' + escapeHtml(yLabel) + '</text></g>' +
      '<text x="400" y="150" text-anchor="middle" class="fcdl-chart-empty">导入台架 CSV 后生成曲线</text></svg>';
  }

  function chartSvg(points, key, title, xLabel, yLabel, lineClass) {
    if (!points.length) return emptyChart(title, xLabel, yLabel);
    const width = 760, height = 320, left = 74, right = 30, top = 36, bottom = 78;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const maxX = Math.max(0.1, ...points.map(point => point.currentDensity)) * 1.06;
    const maxY = Math.max(0.05, ...points.map(point => point[key])) * 1.12;
    const px = value => left + value / maxX * plotWidth;
    const py = value => top + plotHeight - value / maxY * plotHeight;
    const stride = Math.max(1, Math.ceil(points.length / 1000));
    const sampled = points.filter((point, index) => index % stride === 0 || index === points.length - 1);
    const path = sampled.map((point, index) =>
      (index ? 'L' : 'M') + px(point.currentDensity).toFixed(2) + ' ' + py(point[key]).toFixed(2)
    ).join(' ');
    const markers = sampled.filter((point,index) => index % Math.max(1, Math.ceil(sampled.length / 120)) === 0)
      .map(point => '<circle class="fcdl-chart-point" cx="' + px(point.currentDensity).toFixed(2) + '" cy="' + py(point[key]).toFixed(2) + '" r="3.2"/>')
      .join('');
    const grid = [0,1,2,3,4].map(index => {
      const y = top + index * plotHeight / 4;
      const value = maxY * (4 - index) / 4;
      return '<path d="M' + left + ' ' + y.toFixed(1) + 'H' + (width-right) + '"/>' +
        '<text x="' + (left-12) + '" y="' + (y+4).toFixed(1) + '" text-anchor="end">' + value.toFixed(2) + '</text>';
    }).join('');
    const xTicks = [0,1,2,3,4].map(index => {
      const x = left + index * plotWidth / 4;
      return '<path d="M' + x.toFixed(1) + ' ' + top + 'V' + (top+plotHeight) + '"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + (top+plotHeight+24) + '" text-anchor="middle">' + (maxX*index/4).toFixed(2) + '</text>';
    }).join('');
    return '<svg class="fcdl-chart" viewBox="0 0 760 320" role="img" aria-label="' + escapeHtml(title) + '">' +
      '<rect width="760" height="320" rx="14" class="fcdl-chart-bg"/>' +
      '<g class="fcdl-chart-grid">' + grid + xTicks + '</g>' +
      '<path class="fcdl-chart-axis" d="M' + left + ' ' + top + 'V' + (top+plotHeight) + 'H' + (width-right) + '"/>' +
      '<path class="fcdl-chart-line ' + lineClass + '" d="' + path + '"/>' + markers +
      '<g class="fcdl-chart-label"><text x="' + (left+8) + '" y="24">' + escapeHtml(yLabel) + '</text>' +
      '<text x="' + (left+plotWidth/2) + '" y="300" text-anchor="middle">' + escapeHtml(xLabel) + '</text></g></svg>';
  }

  function render() {
    return '<section class="fcdl-lab" data-fuelcell-data-lab aria-label="燃料电池实测数据实验台">' +
      '<header class="fcdl-header"><div><span class="fcdl-eyebrow">PEM BENCH / DATA INGESTION</span>' +
      '<h5>燃料电池实测数据实验台</h5><p>把台架导出的极化测试 CSV 带进课程，用自己的数据观察电压衰减与功率密度变化。</p></div>' +
      '<span class="fcdl-local-badge"><i></i> LOCAL ONLY / 本地浏览器处理</span></header>' +
      '<div class="fcdl-import-strip"><label class="fcdl-file-picker"><span>选择台架 CSV / TSV 文件</span>' +
      '<input type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" data-fuelcell-import></label>' +
      '<button type="button" class="fcdl-action" data-fuelcell-template>下载空白 CSV 模板</button>' +
      '<button type="button" class="fcdl-action" data-fuelcell-export disabled>导出当前分析 CSV</button>' +
      '<button type="button" class="fcdl-action fcdl-action--quiet" data-fuelcell-reset disabled>清空数据</button></div>' +
      '<div class="fcdl-status" data-fuelcell-status role="status" aria-live="polite">等待导入台架数据。必需列：current_density_A_cm2、cell_voltage_V；温度列可选。</div>' +
      '<div class="fcdl-filter-row"><div><span class="fcdl-micro-label">OPERATING CONDITION / 工况筛选</span>' +
      '<strong data-fuelcell-source>尚未载入测量文件</strong></div><label>测试温度<select data-fuelcell-temperature disabled><option value="all">全部工况</option></select></label>' +
      '<span class="fcdl-filter-note" data-fuelcell-row-count>0 条有效记录</span></div>' +
      '<div class="fcdl-chart-grid"><article class="fcdl-chart-card"><div class="fcdl-chart-heading"><span>01 / POLARIZATION</span><strong>极化曲线 · 电压—电流密度</strong><small>实测测量点；横轴已统一为 A/cm²</small></div>' +
      '<div data-fuelcell-voltage-chart>' + emptyChart('极化曲线','电流密度 (A/cm²)','单电池电压 (V)') + '</div></article>' +
      '<article class="fcdl-chart-card"><div class="fcdl-chart-heading"><span>02 / POWER DENSITY</span><strong>功率密度曲线 · P = j × V</strong><small>离散测量点计算；连线仅作视觉引导，不作拟合或插值</small></div>' +
      '<div data-fuelcell-power-chart>' + emptyChart('功率密度曲线','电流密度 (A/cm²)','功率密度 (W/cm²)') + '</div></article></div>' +
      '<div class="fcdl-metrics"><article><span>有效测量点</span><strong data-fuelcell-metric="count">—</strong></article>' +
      '<article><span>采样点最大功率密度</span><strong data-fuelcell-metric="peak-power">—</strong></article>' +
      '<article><span>峰值对应电流密度</span><strong data-fuelcell-metric="peak-current">—</strong></article>' +
      '<article><span>扫描首末点电压差</span><strong data-fuelcell-metric="voltage-drop">—</strong></article></div>' +
      '<section class="fcdl-diagnostics" aria-label="数据质量与工况诊断">' +
      '<div class="fcdl-diagnostics__heading"><div><span>DATA QUALITY / 04</span><strong>采样完整性与异常变化诊断</strong><small>分温度工况检查重复电流密度、采样间隔和电压回升；仅生成复核线索，不自动判错。</small></div>' +
      '<button type="button" class="fcdl-action" data-fuelcell-diagnostic-export disabled>导出诊断报告 Markdown</button></div>' +
      '<div class="fcdl-diagnostic-controls">' +
      '<label>重复点容差 (A/cm²)<input type="number" min="0" max="0.1" step="0.001" value="0.001" data-fuelcell-diagnostic-tolerance></label>' +
      '<label>电压回升阈值 (mV)<input type="number" min="0" max="200" step="1" value="5" data-fuelcell-diagnostic-rise></label>' +
      '<label>采样间隔告警倍数<input type="number" min="1.5" max="10" step="0.5" value="3" data-fuelcell-diagnostic-gap></label>' +
      '</div>' +
      '<div class="fcdl-diagnostic-metrics">' +
      '<article><strong data-fuelcell-diagnostic-metric="repeat-groups">—</strong><span>重复工况点组</span></article>' +
      '<article><strong data-fuelcell-diagnostic-metric="voltage-rises">—</strong><span>电压回升区段</span></article>' +
      '<article><strong data-fuelcell-diagnostic-metric="sampling-gaps">—</strong><span>疑似采样缺口</span></article>' +
      '<article><strong data-fuelcell-diagnostic-metric="conditions">—</strong><span>工况分组</span></article></div>' +
      '<div class="fcdl-diagnostic-findings" data-fuelcell-diagnostic-findings role="status" aria-live="polite">导入至少 3 个有效点后生成诊断线索。</div>' +
      '</section>' +
      '<div class="fcdl-table-wrap"><div class="fcdl-table-heading"><div><span>MEASUREMENT TRACE / 03</span><strong>原始测量点与派生功率</strong></div>' +
      '<small>最多预览 8 行；导出文件包含当前筛选下的全部有效记录。</small></div>' +
      '<table class="fcdl-table"><thead><tr><th>电流密度<br>(A/cm²)</th><th>单电池电压<br>(V)</th><th>温度<br>(°C)</th><th>派生功率密度<br>(W/cm²)</th><th>源文件行号</th></tr></thead>' +
      '<tbody data-fuelcell-table-body><tr><td colspan="5">导入数据后显示测量记录</td></tr></tbody></table></div>' +
      '<footer class="fcdl-footer"><span>DATA BOUNDARY / 数据边界</span><p>文件只在当前浏览器页面内存中处理，不会上传、保存到账号或写入本地存储；刷新页面后数据清空。图表仅反映你导入的记录。</p>' +
      '<small>CSV 限制：最大 5 MiB、最多 20,000 行、至少 3 个有效测量点。支持英文/中文字段名；电流密度自动归一到 A/cm²（A/m²、kA/m²、mA/m²、mA/cm²），电压自动归一到 V（mV）；温度支持 °C/K。堆电压列不会冒充单电池电压。</small></footer>' +
      '</section>';
  }

  function format(value, digits) {
    return Number.isFinite(value) ? value.toFixed(digits === undefined ? 3 : digits) : '—';
  }

  function downloadText(content, filename, mimeType) {
    const blob = new Blob([content], { type:mimeType || 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.hidden = true;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function exportRows(points) {
    const header = 'current_density_A_cm2,cell_voltage_V,temperature_C,power_density_W_cm2,source_row';
    const rows = points.map(point => [
      point.currentDensity.toFixed(6),
      point.voltage.toFixed(6),
      point.temperatureC === null ? '' : point.temperatureC.toFixed(3),
      point.powerDensity.toFixed(6),
      point.sourceRow
    ].join(','));
    return [header].concat(rows).join('\r\n') + '\r\n';
  }

  function mount(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return;
    const labs = [];
    if (typeof container.matches === 'function' && container.matches('[data-fuelcell-data-lab]')) labs.push(container);
    container.querySelectorAll('[data-fuelcell-data-lab]').forEach(lab => labs.push(lab));
    labs.forEach(lab => {
      if (lab.dataset.fcdlBound === 'true') return;
      lab.dataset.fcdlBound = 'true';
      const state = { rows:[], selectedTemperature:'all', fileName:'', audit:null, lastDiagnostics:null };
      const status = lab.querySelector('[data-fuelcell-status]');
      const source = lab.querySelector('[data-fuelcell-source]');
      const temperatureSelect = lab.querySelector('[data-fuelcell-temperature]');
      const importInput = lab.querySelector('[data-fuelcell-import]');
      const exportButton = lab.querySelector('[data-fuelcell-export]');
      const resetButton = lab.querySelector('[data-fuelcell-reset]');

      function updateStatus(message, isError) {
        if (!status) return;
        status.textContent = message;
        status.classList.toggle('is-error', !!isError);
        status.classList.toggle('is-success', !isError);
      }

      function updateAnalysis() {
        const analysis = analyze(state.rows, state.selectedTemperature);
        const points = analysis.points;
        const toleranceInput = lab.querySelector('[data-fuelcell-diagnostic-tolerance]');
        const riseInput = lab.querySelector('[data-fuelcell-diagnostic-rise]');
        const gapInput = lab.querySelector('[data-fuelcell-diagnostic-gap]');
        const diagnostics = diagnose(state.rows, {
          selectedTemperature:state.selectedTemperature,
          currentTolerance:toleranceInput ? toleranceInput.value : 0.001,
          voltageRiseThresholdMv:riseInput ? riseInput.value : 5,
          gapMultiplier:gapInput ? gapInput.value : 3
        });
        state.lastDiagnostics = diagnostics;
        const voltageChart = lab.querySelector('[data-fuelcell-voltage-chart]');
        const powerChart = lab.querySelector('[data-fuelcell-power-chart]');
        const count = lab.querySelector('[data-fuelcell-metric="count"]');
        const peakPower = lab.querySelector('[data-fuelcell-metric="peak-power"]');
        const peakCurrent = lab.querySelector('[data-fuelcell-metric="peak-current"]');
        const voltageDrop = lab.querySelector('[data-fuelcell-metric="voltage-drop"]');
        const tableBody = lab.querySelector('[data-fuelcell-table-body]');
        const rowCount = lab.querySelector('[data-fuelcell-row-count]');
        if (voltageChart) voltageChart.innerHTML = chartSvg(points, 'voltage', '实测极化曲线', '电流密度 (A/cm²)', '单电池电压 (V)', '');
        if (powerChart) powerChart.innerHTML = chartSvg(points, 'powerDensity', '实测数据派生功率密度', '电流密度 (A/cm²)', '功率密度 (W/cm²)', 'fcdl-chart-line--power');
        if (count) count.textContent = String(points.length);
        if (peakPower) peakPower.textContent = analysis.maxPowerPoint ? format(analysis.maxPowerPoint.powerDensity, 3) + ' W/cm²' : '—';
        if (peakCurrent) peakCurrent.textContent = analysis.maxPowerPoint ? format(analysis.maxPowerPoint.currentDensity, 3) + ' A/cm²' : '—';
        if (voltageDrop) voltageDrop.textContent = Number.isFinite(analysis.voltageDrop) ? format(analysis.voltageDrop, 3) + ' V' : '—';
        if (rowCount) rowCount.textContent = points.length + ' 条当前工况记录';
        if (tableBody) {
          tableBody.innerHTML = points.length ? points.slice(0, 8).map(point =>
            '<tr><td>' + format(point.currentDensity, 3) + '</td><td>' + format(point.voltage, 3) + '</td>' +
            '<td>' + (point.temperatureC === null ? '未记录' : format(point.temperatureC, 1)) + '</td>' +
            '<td class="fcdl-derived">' + format(point.powerDensity, 3) + '</td><td>' + point.sourceRow + '</td></tr>'
          ).join('') : '<tr><td colspan="5">当前温度筛选下没有记录</td></tr>';
        }
        if (exportButton) exportButton.disabled = points.length === 0;
        const diagnosticExport = lab.querySelector('[data-fuelcell-diagnostic-export]');
        if (diagnosticExport) diagnosticExport.disabled = points.length === 0;
        const diagnosticMetric = name => lab.querySelector('[data-fuelcell-diagnostic-metric="' + name + '"]');
        const repeatMetric = diagnosticMetric('repeat-groups');
        const riseMetric = diagnosticMetric('voltage-rises');
        const gapMetric = diagnosticMetric('sampling-gaps');
        const conditionMetric = diagnosticMetric('conditions');
        if (repeatMetric) repeatMetric.textContent = String(diagnostics.repeatedPointGroups.length);
        if (riseMetric) riseMetric.textContent = String(diagnostics.voltageRiseSegments.length);
        if (gapMetric) gapMetric.textContent = String(diagnostics.largeSamplingGaps.length);
        if (conditionMetric) conditionMetric.textContent = String(diagnostics.groupCount);
        const findings = lab.querySelector('[data-fuelcell-diagnostic-findings]');
        if (findings) {
          if (!points.length) {
            findings.textContent = '导入至少 3 个有效点后生成诊断线索；不同温度将分组分析，不会混在同一条扫描序列中。';
          } else {
            const notes = [
              '当前筛选：' + (state.selectedTemperature === 'all' ? '全部工况（分温度诊断）' : state.selectedTemperature + ' °C') +
                '；有效点 ' + diagnostics.pointCount + '；工况组 ' + diagnostics.groupCount + '。',
              diagnostics.repeatedPointGroups.length
                ? '重复工况点：' + diagnostics.repeatedPointGroups.slice(0,4).map(item =>
                    item.group + ' · ' + format(item.currentDensity,3) + ' A/cm² × ' + item.repeatCount + ' 条'
                  ).join('；') + '。'
                : '未发现超过当前容差的重复工况点组。',
              diagnostics.voltageRiseSegments.length
                ? '电压回升：' + diagnostics.voltageRiseSegments.slice(0,4).map(item =>
                    item.group + ' · ' + format(item.fromCurrentDensity,3) + ' → ' +
                    format(item.toCurrentDensity,3) + ' A/cm²（+' + format(item.voltageRiseMv,1) + ' mV）'
                  ).join('；') + '。'
                : '当前阈值下未发现电压回升区段。',
              diagnostics.largeSamplingGaps.length
                ? '采样间隔：' + diagnostics.largeSamplingGaps.slice(0,4).map(item =>
                    item.group + ' · ' + format(item.fromCurrentDensity,3) + ' → ' +
                    format(item.toCurrentDensity,3) + ' A/cm²（' + format(item.ratio,1) + '× 中位间隔）'
                  ).join('；') + '。'
                : '当前阈值下未发现明显偏大的相邻采样间隔。',
              '提示：这些是待复核的统计信号，不自动等同于坏数据、故障或某种极化损失机理。'
            ];
            findings.textContent = notes.join('\n');
          }
        }
      }

      function updateTemperatureOptions() {
        if (!temperatureSelect) return;
        const options = ['<option value="all">全部工况</option>'].concat(
          analyze(state.rows).temperatures.map(value =>
            '<option value="' + value + '">' + value + ' °C</option>'
          )
        );
        temperatureSelect.innerHTML = options.join('');
        temperatureSelect.disabled = analyze(state.rows).temperatures.length === 0;
        temperatureSelect.value = 'all';
        state.selectedTemperature = 'all';
      }

      if (importInput) {
        importInput.addEventListener('change', async () => {
          const file = importInput.files && importInput.files[0];
          if (!file) return;
          if (file.size > MAX_TEXT_LENGTH) {
            updateStatus('文件超过 5 MiB 限制；请先在本地裁剪数据后重新导入。', true);
            importInput.value = '';
            return;
          }
          updateStatus('正在本地读取并校验文件…', false);
          try {
            const parsed = parseCsv(await file.text());
            if (!parsed.valid) {
              const messages = {
                'empty-file':'文件为空。',
                'file-too-large':'文件超过 5 MiB 限制。',
                'too-many-rows':'记录超过 20,000 行限制。',
                'missing-required-columns':'缺少必需列。请提供 current density（电流密度）与 cell voltage（单电池电压）。',
                'not-enough-valid-points':'有效数据点不足 3 个，未替换当前数据。',
                'unclosed-quote':'CSV 引号没有闭合，请检查文件格式。',
                'no-data-rows':'文件中没有测量记录。'
              };
              updateStatus((messages[parsed.error] || '文件格式无法识别。') + ' 当前已载入的数据未被覆盖。', true);
              importInput.value = '';
              return;
            }
            state.rows = parsed.rows;
            state.fileName = file.name || 'bench-data.csv';
            state.audit = {
              totalRows:parsed.totalRows,
              skippedRows:parsed.skippedRows,
              errors:Array.isArray(parsed.errors) ? parsed.errors.slice() : [],
              columns:parsed.columns || null
            };
            updateTemperatureOptions();
            if (source) source.textContent = state.fileName;
            if (resetButton) resetButton.disabled = false;
            updateAnalysis();
            const warning = parsed.skippedRows
              ? ' 跳过 ' + parsed.skippedRows + ' 行无效记录：' + parsed.errors.slice(0, 3).join('；')
              : '';
            updateStatus('已导入 ' + parsed.rows.length + ' 个有效点（文件共 ' + parsed.totalRows + ' 行）。单位已归一到 A/cm² 与 V；功率密度由 j × V 计算。' + warning, false);
          } catch (error) {
            updateStatus('读取文件失败：' + (error && error.message ? error.message : '未知错误') + '。原数据保持不变。', true);
          } finally {
            importInput.value = '';
          }
        });
      }

      if (temperatureSelect) temperatureSelect.addEventListener('change', () => {
        state.selectedTemperature = temperatureSelect.value || 'all';
        updateAnalysis();
      });
      ['[data-fuelcell-diagnostic-tolerance]','[data-fuelcell-diagnostic-rise]','[data-fuelcell-diagnostic-gap]']
        .forEach(selector => {
          const input = lab.querySelector(selector);
          if (input) input.addEventListener('input', updateAnalysis);
          if (input) input.addEventListener('change', updateAnalysis);
        });

      lab.addEventListener('click', event => {
        const button = event.target && typeof event.target.closest === 'function'
          ? event.target.closest('[data-fuelcell-template], [data-fuelcell-export], [data-fuelcell-reset], [data-fuelcell-diagnostic-export]')
          : null;
        if (!button || !lab.contains(button)) return;
        if (button.hasAttribute('data-fuelcell-template')) {
          downloadText(
            'current_density_A_cm2,cell_voltage_V,temperature_C\r\n',
            'fuel-cell-bench-template.csv'
          );
        } else if (button.hasAttribute('data-fuelcell-export')) {
          const points = analyze(state.rows, state.selectedTemperature).points;
          if (points.length) downloadText(exportRows(points), 'fuel-cell-bench-analysis.csv');
        } else if (button.hasAttribute('data-fuelcell-diagnostic-export')) {
          const report = buildDiagnosticReport({
            fileName:state.fileName,
            audit:state.audit,
            diagnostics:state.lastDiagnostics || diagnose(state.rows,{selectedTemperature:state.selectedTemperature}),
            generatedAt:new Date().toISOString()
          });
          downloadText(report, 'fuel-cell-diagnostic-report.md', 'text/markdown;charset=utf-8');
        } else if (button.hasAttribute('data-fuelcell-reset')) {
          state.rows = [];
          state.fileName = '';
          state.audit = null;
          state.lastDiagnostics = null;
          state.selectedTemperature = 'all';
          updateTemperatureOptions();
          if (source) source.textContent = '尚未载入测量文件';
          if (resetButton) resetButton.disabled = true;
          updateAnalysis();
          updateStatus('数据已从当前页面内存中清空；没有写入持久存储。', false);
        }
      });
    });
  }

  root.PennyFuelCellDataLab = Object.freeze({
    version:'1.2.0',
    parseCsv,
    analyze,
    diagnose,
    buildDiagnosticReport,
    render,
    mount
  });
})(window);
