/* Penny Science Motion Lab v1
 * Local-first kinematics workbench. Input measurements are never uploaded.
 * Quadratic least-squares fit: x(t) = c0 + v_c (t - t_c) + 0.5 a (t - t_c)^2.
 */
(function (root) {
  'use strict';

  const VERSION = '1.0.0';
  const MAX_ROWS = 30;
  const SAMPLE = Object.freeze([
    { time: 0, position: 0.1 },
    { time: 1, position: 0.9 },
    { time: 2, position: 3.0 },
    { time: 3, position: 6.8 },
    { time: 4, position: 12.2 },
    { time: 5, position: 18.6 }
  ]);

  function normalizeRows(input) {
    if (!Array.isArray(input)) throw new TypeError('测量数据必须是数组。');
    if (input.length < 3) throw new RangeError('至少需要 3 个测量点才能拟合二次运动模型。');
    if (input.length > MAX_ROWS) throw new RangeError('最多允许 ' + MAX_ROWS + ' 个测量点。');
    const rows = input.map(function (row, index) {
      if (!row || typeof row !== 'object') throw new TypeError('第 ' + (index + 1) + ' 行测量记录无效。');
      const timeText = row.time === undefined || row.time === null ? '' : String(row.time).trim();
      const positionText = row.position === undefined || row.position === null ? '' : String(row.position).trim();
      if (!timeText || !positionText) throw new TypeError('第 ' + (index + 1) + ' 行的时间和位置不能为空。');
      const time = typeof row.time === 'number' ? row.time : Number(timeText);
      const position = typeof row.position === 'number' ? row.position : Number(positionText);
      if (!Number.isFinite(time) || !Number.isFinite(position)) {
        throw new TypeError('第 ' + (index + 1) + ' 行的时间和位置必须是有效数字。');
      }
      if (time < 0 || time > 1000000 || Math.abs(position) > 10000000) {
        throw new RangeError('测量值超出允许范围：时间需为 0–1,000,000 s，位置绝对值不得超过 10,000,000 m。');
      }
      return { time: time, position: position };
    });
    for (let index = 1; index < rows.length; index += 1) {
      if (rows[index].time <= rows[index - 1].time) {
        throw new RangeError('时间必须严格递增且不能重复；请按测量时间排序。');
      }
    }
    return rows;
  }

  function solve3(matrix, vector) {
    const augmented = matrix.map(function (row, index) { return row.slice().concat(vector[index]); });
    for (let column = 0; column < 3; column += 1) {
      let pivot = column;
      for (let row = column + 1; row < 3; row += 1) {
        if (Math.abs(augmented[row][column]) > Math.abs(augmented[pivot][column])) pivot = row;
      }
      if (Math.abs(augmented[pivot][column]) < 1e-12) {
        throw new RangeError('时间点分布不足以稳定拟合二次模型；请增加不同时间的测量点。');
      }
      const swap = augmented[column];
      augmented[column] = augmented[pivot];
      augmented[pivot] = swap;
      const divisor = augmented[column][column];
      for (let item = column; item < 4; item += 1) augmented[column][item] /= divisor;
      for (let row = 0; row < 3; row += 1) {
        if (row === column) continue;
        const factor = augmented[row][column];
        for (let item = column; item < 4; item += 1) {
          augmented[row][item] -= factor * augmented[column][item];
        }
      }
    }
    return augmented.map(function (row) { return row[3]; });
  }

  function analyze(input) {
    const rows = normalizeRows(input);
    const times = rows.map(function (row) { return row.time; });
    const positions = rows.map(function (row) { return row.position; });
    const centerTime = times.reduce(function (sum, value) { return sum + value; }, 0) / rows.length;
    const halfRange = (times[times.length - 1] - times[0]) / 2;
    if (!(halfRange > 0)) throw new RangeError('时间跨度必须大于零。');

    const z = times.map(function (time) { return (time - centerTime) / halfRange; });
    const sums = [0, 0, 0, 0, 0];
    let sumPosition = 0;
    let sumZPosition = 0;
    let sumZ2Position = 0;
    z.forEach(function (value, index) {
      const z2 = value * value;
      sums[0] += 1;
      sums[1] += value;
      sums[2] += z2;
      sums[3] += z2 * value;
      sums[4] += z2 * z2;
      sumPosition += positions[index];
      sumZPosition += value * positions[index];
      sumZ2Position += z2 * positions[index];
    });

    const coefficients = solve3([
      [sums[0], sums[1], sums[2]],
      [sums[1], sums[2], sums[3]],
      [sums[2], sums[3], sums[4]]
    ], [sumPosition, sumZPosition, sumZ2Position]);
    const centerPosition = coefficients[0];
    const velocityAtCenter = coefficients[1] / halfRange;
    const acceleration = 2 * coefficients[2] / (halfRange * halfRange);
    if (![centerPosition, velocityAtCenter, acceleration].every(Number.isFinite)) {
      throw new RangeError('拟合结果超出数值稳定范围。');
    }

    const fittedRows = rows.map(function (row, index) {
      const predicted = centerPosition + coefficients[1] * z[index] + coefficients[2] * z[index] * z[index];
      return {
        time: row.time,
        position: row.position,
        fittedPosition: predicted,
        residual: row.position - predicted
      };
    });
    const residualSumSquares = fittedRows.reduce(function (sum, row) {
      return sum + row.residual * row.residual;
    }, 0);
    const meanPosition = sumPosition / rows.length;
    const totalSumSquares = positions.reduce(function (sum, value) {
      return sum + Math.pow(value - meanPosition, 2);
    }, 0);
    const rSquared = totalSumSquares > 1e-12 ? 1 - residualSumSquares / totalSumSquares : null;
    const velocities = [];
    for (let index = 1; index < rows.length; index += 1) {
      const deltaTime = rows[index].time - rows[index - 1].time;
      velocities.push({
        time: (rows[index].time + rows[index - 1].time) / 2,
        velocity: (rows[index].position - rows[index - 1].position) / deltaTime
      });
    }
    const intervalAccelerations = [];
    for (let index = 1; index < velocities.length; index += 1) {
      const deltaTime = velocities[index].time - velocities[index - 1].time;
      intervalAccelerations.push({
        time: (velocities[index].time + velocities[index - 1].time) / 2,
        acceleration: (velocities[index].velocity - velocities[index - 1].velocity) / deltaTime
      });
    }

    return {
      rows: rows,
      fittedRows: fittedRows,
      centerTime: centerTime,
      centerPosition: centerPosition,
      velocityAtCenter: velocityAtCenter,
      acceleration: acceleration,
      rmse: Math.sqrt(residualSumSquares / rows.length),
      rSquared: rSquared,
      velocities: velocities,
      intervalAccelerations: intervalAccelerations
    };
  }

  function parseCsv(content) {
    if (typeof content !== 'string' || content.length > 200000) {
      throw new RangeError('CSV 文件为空或超过 200 KB。');
    }
    const text = content.replace(/^\uFEFF/, '');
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
      } else if (character === ',') {
        row.push(field.trim());
        field = '';
      } else if (character === '\n' || character === '\r') {
        row.push(field.trim());
        field = '';
        if (row.some(function (cell) { return cell !== ''; })) matrix.push(row);
        row = [];
        if (character === '\r' && text[index + 1] === '\n') index += 1;
      } else {
        field += character;
      }
    }
    if (quoted) throw new TypeError('CSV 引号没有闭合。');
    row.push(field.trim());
    if (row.some(function (cell) { return cell !== ''; })) matrix.push(row);
    if (!matrix.length) throw new TypeError('CSV 中没有可读取的数据。');

    let start = 0;
    if (matrix[0].length >= 2 &&
        (!Number.isFinite(Number(matrix[0][0])) || !Number.isFinite(Number(matrix[0][1])))) start = 1;
    const rows = matrix.slice(start).map(function (cells, index) {
      if (cells.length !== 2) throw new TypeError('CSV 第 ' + (index + start + 1) + ' 行必须恰好包含两列：时间和位置。');
      return { time: cells[0], position: cells[1] };
    });
    return normalizeRows(rows);
  }

  function formatNumber(value, digits) {
    if (!Number.isFinite(value)) return '—';
    const places = digits === undefined ? 3 : digits;
    return String(Number(value.toFixed(places)));
  }

  function toCsv(result) {
    if (!result || !Array.isArray(result.fittedRows)) throw new TypeError('没有可导出的拟合结果。');
    const lines = ['time_s,measured_position_m,fitted_position_m,residual_m'];
    result.fittedRows.forEach(function (row) {
      lines.push([
        formatNumber(row.time, 6),
        formatNumber(row.position, 6),
        formatNumber(row.fittedPosition, 6),
        formatNumber(row.residual, 6)
      ].join(','));
    });
    return '\uFEFF' + lines.join('\r\n') + '\r\n';
  }

  function renderRows(rows) {
    return rows.map(function (row, index) {
      const time = row.time === '' || row.time === undefined ? '' : formatNumber(Number(row.time), 6);
      const position = row.position === '' || row.position === undefined ? '' : formatNumber(Number(row.position), 6);
      return '<tr data-motion-row="' + index + '">' +
        '<th scope="row">' + (index + 1) + '</th>' +
        '<td><label class="skp-motion-sr-only" for="motion-time-' + index + '">第 ' + (index + 1) + ' 个测量点时间（秒）</label>' +
        '<input id="motion-time-' + index + '" data-motion-field="time" type="number" min="0" max="1000000" step="any" value="' + time + '" placeholder="例如 1.5"></td>' +
        '<td><label class="skp-motion-sr-only" for="motion-position-' + index + '">第 ' + (index + 1) + ' 个测量点位置（米）</label>' +
        '<input id="motion-position-' + index + '" data-motion-field="position" type="number" min="-10000000" max="10000000" step="any" value="' + position + '" placeholder="例如 0.82"></td>' +
        '<td><button type="button" class="skp-motion-remove" data-motion-remove="' + index + '" aria-label="删除第 ' + (index + 1) + ' 个测量点">删除</button></td>' +
        '</tr>';
    }).join('');
  }

  function render() {
    const blank = [{ time: '', position: '' }, { time: '', position: '' }, { time: '', position: '' }];
    return '<section class="skp-motion-lab" data-motion-lab aria-labelledby="skp-motion-title">' +
      '<header class="skp-motion-head"><div><span class="skp-eyebrow">INTERACTIVE LAB / KINEMATICS</span><h5 id="skp-motion-title">运动学数据实验台</h5>' +
      '<p>输入实测时间与位置，计算区间速度、加速度，并拟合恒加速度模型。所有数据仅在当前浏览器中处理。</p></div><span class="skp-motion-tag">本地计算</span></header>' +
      '<div class="skp-motion-toolbar"><button type="button" data-motion-action="sample">载入合成示例</button><button type="button" data-motion-action="add">＋ 添加测量点</button><button type="button" class="skp-motion-primary" data-motion-action="calculate">计算与绘图</button>' +
      '<label class="skp-motion-import">导入 CSV<input type="file" accept=".csv,text/csv" data-motion-import></label><button type="button" data-motion-action="export">导出结果 CSV</button></div>' +
      '<p class="skp-motion-hint">数据格式：第一列时间（s），第二列位置（m）；允许有表头。至少 3 个点，时间必须严格递增，最多 30 个点。</p>' +
      '<div class="skp-motion-table-wrap"><table class="skp-motion-table"><caption>输入测量数据</caption><thead><tr><th scope="col">点</th><th scope="col">时间 t（s）</th><th scope="col">位置 x（m）</th><th scope="col">操作</th></tr></thead><tbody data-motion-rows>' + renderRows(blank) + '</tbody></table></div>' +
      '<p class="skp-motion-status" data-motion-status role="status" aria-live="polite">尚未计算。输入自己的测量值，或载入明确标记为合成的示例数据。</p>' +
      '<div class="skp-motion-output" data-motion-output aria-live="polite"><div class="skp-motion-empty">计算后将在这里显示位置—时间图、拟合参数、残差和逐区间速度。</div></div>' +
      '<small class="skp-motion-disclaimer">模型假设：观测区间内加速度近似恒定。拟合结果是数据模型估计，不会自动证明实验装置满足该假设。请将原始数据、测量条件和误差来源一并记录。</small>' +
      '</section>';
  }

  function renderChart(result) {
    const width = 640;
    const height = 270;
    const left = 56;
    const right = 18;
    const top = 18;
    const bottom = 44;
    const allY = result.fittedRows.map(function (row) { return [row.position, row.fittedPosition]; }).flat();
    let minY = Math.min.apply(null, allY);
    let maxY = Math.max.apply(null, allY);
    const rangeY = maxY - minY;
    const padY = rangeY > 0 ? rangeY * 0.12 : Math.max(0.1, Math.abs(maxY) * 0.12);
    minY -= padY;
    maxY += padY;
    const minT = result.rows[0].time;
    const maxT = result.rows[result.rows.length - 1].time;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const x = function (time) { return left + (time - minT) / (maxT - minT) * plotWidth; };
    const y = function (position) { return top + (maxY - position) / (maxY - minY) * plotHeight; };
    const curve = [];
    for (let step = 0; step <= 48; step += 1) {
      const time = minT + (maxT - minT) * step / 48;
      const delta = time - result.centerTime;
      const position = result.centerPosition + result.velocityAtCenter * delta + 0.5 * result.acceleration * delta * delta;
      curve.push((step ? 'L' : 'M') + formatNumber(x(time), 2) + ' ' + formatNumber(y(position), 2));
    }
    const points = result.fittedRows.map(function (row) {
      return '<circle cx="' + formatNumber(x(row.time), 2) + '" cy="' + formatNumber(y(row.position), 2) + '" r="4.5"><title>实测：t=' + formatNumber(row.time, 3) + ' s，x=' + formatNumber(row.position, 3) + ' m</title></circle>';
    }).join('');
    const yTicks = [0, 1, 2, 3].map(function (index) {
      const value = minY + (maxY - minY) * index / 3;
      const py = y(value);
      return '<line x1="' + left + '" y1="' + formatNumber(py, 2) + '" x2="' + (width - right) + '" y2="' + formatNumber(py, 2) + '" class="skp-motion-gridline"/>' +
        '<text x="' + (left - 8) + '" y="' + formatNumber(py + 4, 2) + '" text-anchor="end">' + formatNumber(value, 2) + '</text>';
    }).join('');
    return '<svg class="skp-motion-chart" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-labelledby="skp-motion-chart-title skp-motion-chart-desc">' +
      '<title id="skp-motion-chart-title">位置与时间的实测数据及恒加速度拟合曲线</title><desc id="skp-motion-chart-desc">圆点为实测位置，曲线为二次最小二乘拟合。横轴为秒，纵轴为米。</desc>' +
      yTicks + '<line x1="' + left + '" y1="' + top + '" x2="' + left + '" y2="' + (height - bottom) + '" class="skp-motion-axis"/>' +
      '<line x1="' + left + '" y1="' + (height - bottom) + '" x2="' + (width - right) + '" y2="' + (height - bottom) + '" class="skp-motion-axis"/>' +
      '<path d="' + curve.join(' ') + '" class="skp-motion-fit"/>' + points +
      '<text x="' + left + '" y="' + (height - 14) + '">时间 t（s）</text><text x="' + (width - right) + '" y="' + (height - 14) + '" text-anchor="end">' + formatNumber(minT, 2) + '–' + formatNumber(maxT, 2) + '</text>' +
      '<text x="13" y="' + (top + 4) + '">位置 x（m）</text></svg>';
  }

  function renderResult(result) {
    const r2 = result.rSquared === null ? '样本位置无变化，R² 不定义' : formatNumber(result.rSquared, 4);
    const velocityRows = result.velocities.map(function (item, index) {
      return '<tr><td>' + (index + 1) + '</td><td>' + formatNumber(item.time, 3) + '</td><td>' + formatNumber(item.velocity, 4) + '</td></tr>';
    }).join('');
    const accelerationRows = result.intervalAccelerations.map(function (item, index) {
      return '<tr><td>' + (index + 1) + '</td><td>' + formatNumber(item.time, 3) + '</td><td>' + formatNumber(item.acceleration, 4) + '</td></tr>';
    }).join('');
    const residualRows = result.fittedRows.map(function (item, index) {
      return '<tr><td>' + (index + 1) + '</td><td>' + formatNumber(item.position, 4) + '</td><td>' + formatNumber(item.fittedPosition, 4) + '</td><td>' + formatNumber(item.residual, 4) + '</td></tr>';
    }).join('');
    return '<section class="skp-motion-result"><div class="skp-motion-result-heading"><h6>拟合与测量结果</h6><span>二次最小二乘模型</span></div>' +
      '<div class="skp-motion-metrics"><article><span>拟合加速度</span><strong>' + formatNumber(result.acceleration, 4) + '</strong><small>m/s²</small></article>' +
      '<article><span>中心时刻速度</span><strong>' + formatNumber(result.velocityAtCenter, 4) + '</strong><small>m/s</small></article>' +
      '<article><span>拟合 RMSE</span><strong>' + formatNumber(result.rmse, 4) + '</strong><small>m</small></article>' +
      '<article><span>决定系数 R²</span><strong>' + r2 + '</strong><small>拟合优度指标</small></article></div>' +
      '<p class="skp-motion-equation">拟合形式：x(t) = ' + formatNumber(result.centerPosition, 4) + ' + ' + formatNumber(result.velocityAtCenter, 4) + '·(t − ' + formatNumber(result.centerTime, 4) + ') + 0.5·' + formatNumber(result.acceleration, 4) + '·(t − ' + formatNumber(result.centerTime, 4) + ')²</p>' +
      renderChart(result) +
      '<div class="skp-motion-result-grid"><section><h6>逐区间平均速度</h6><div class="skp-motion-table-wrap"><table class="skp-motion-data-table"><thead><tr><th>区间</th><th>中点时间（s）</th><th>平均速度（m/s）</th></tr></thead><tbody>' + velocityRows + '</tbody></table></div></section>' +
      '<section><h6>相邻区间速度差分估计加速度</h6><div class="skp-motion-table-wrap"><table class="skp-motion-data-table"><thead><tr><th>序号</th><th>中间时刻（s）</th><th>估计加速度（m/s²）</th></tr></thead><tbody>' + accelerationRows + '</tbody></table></div></section></div>' +
      '<details class="skp-motion-residuals"><summary>展开逐点残差表</summary><div class="skp-motion-table-wrap"><table class="skp-motion-data-table"><thead><tr><th>点</th><th>实测位置（m）</th><th>拟合位置（m）</th><th>残差（m）</th></tr></thead><tbody>' + residualRows + '</tbody></table></div></details>' +
      '<p class="skp-motion-interpretation">解读边界：R² 和 RMSE 描述本组数据与拟合曲线的贴合程度；不能单独证明因果关系、测量准确性或恒加速度机制成立。应结合装置、采样频率和测量不确定度判断。</p></section>';
  }

  function mount(container) {
    const rootElement = container && container.querySelector ? container.querySelector('[data-motion-lab]') : null;
    if (!rootElement || rootElement.dataset.motionMounted === 'true') return false;
    rootElement.dataset.motionMounted = 'true';
    const body = rootElement.querySelector('[data-motion-rows]');
    const status = rootElement.querySelector('[data-motion-status]');
    const output = rootElement.querySelector('[data-motion-output]');
    let lastResult = null;

    function readRows() {
      return Array.from(body.querySelectorAll('tr')).map(function (row) {
        return {
          time: row.querySelector('[data-motion-field="time"]').value,
          position: row.querySelector('[data-motion-field="position"]').value
        };
      });
    }
    function setRows(rows) {
      body.innerHTML = renderRows(rows);
      lastResult = null;
      output.innerHTML = '<div class="skp-motion-empty">数据已更新。重新计算后显示图表与分析结果。</div>';
    }
    function calculate() {
      try {
        const result = analyze(readRows());
        lastResult = result;
        output.innerHTML = renderResult(result);
        status.textContent = '已计算 ' + result.rows.length + ' 个测量点。曲线为最小二乘拟合；请结合残差和实验误差判断模型适用性。';
        return result;
      } catch (error) {
        lastResult = null;
        output.innerHTML = '<div class="skp-motion-error" role="alert">' + String(error.message || '数据计算失败。').replace(/[&<>"]/g, function (character) {
          return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character];
        }) + '</div>';
        status.textContent = '尚未得到有效结果，请修正测量数据。';
        return null;
      }
    }

    rootElement.addEventListener('input', function (event) {
      if (event.target && event.target.matches('[data-motion-field]')) {
        lastResult = null;
        status.textContent = '测量值已修改；请重新计算。';
      }
    });

    rootElement.addEventListener('click', function (event) {
      const removeButton = event.target.closest('[data-motion-remove]');
      if (removeButton) {
        const rows = readRows();
        if (rows.length <= 3) {
          status.textContent = '至少保留 3 个测量点；如需重录，请清空各单元格。';
          return;
        }
        rows.splice(Number(removeButton.dataset.motionRemove), 1);
        setRows(rows);
        status.textContent = '已删除测量点。';
        return;
      }
      const button = event.target.closest('[data-motion-action]');
      if (!button) return;
      const action = button.dataset.motionAction;
      if (action === 'sample') {
        setRows(SAMPLE.map(function (row) { return { time: row.time, position: row.position }; }));
        status.textContent = '已载入合成演示数据（非真实实验测量）。';
      } else if (action === 'add') {
        const rows = readRows();
        if (rows.length >= MAX_ROWS) {
          status.textContent = '已达到 ' + MAX_ROWS + ' 个测量点上限。';
          return;
        }
        const last = rows[rows.length - 1];
        const nextTime = last && last.time !== '' && Number.isFinite(Number(last.time)) ? Number(last.time) + 1 : rows.length;
        rows.push({ time: nextTime, position: '' });
        setRows(rows);
        status.textContent = '已添加测量点，请填写位置。';
      } else if (action === 'calculate') {
        calculate();
      } else if (action === 'export') {
        const result = calculate();
        if (!result) return;
        try {
          const blob = new Blob([toCsv(result)], { type: 'text/csv;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = 'penny-motion-lab-results.csv';
          link.hidden = true;
          rootElement.appendChild(link);
          link.click();
          link.remove();
          window.setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
          status.textContent = '结果 CSV 已生成并下载。';
        } catch (_) {
          status.textContent = '浏览器无法生成下载文件；请检查下载权限。';
        }
      }
    });

    rootElement.addEventListener('change', function (event) {
      const fileInput = event.target.closest('[data-motion-import]');
      if (!fileInput || !fileInput.files || !fileInput.files[0]) return;
      const file = fileInput.files[0];
      fileInput.value = '';
      if (file.size > 200000) {
        status.textContent = 'CSV 文件超过 200 KB，未导入。';
        return;
      }
      file.text().then(function (content) {
        const rows = parseCsv(content);
        setRows(rows);
        status.textContent = '已从本机 CSV 导入 ' + rows.length + ' 个测量点；文件未上传。';
      }).catch(function (error) {
        status.textContent = 'CSV 导入失败：' + String(error.message || '文件格式无效。');
      });
    });
    return true;
  }

  root.PennyMotionLab = Object.freeze({
    version: VERSION,
    maxRows: MAX_ROWS,
    sampleIsSynthetic: true,
    analyze: analyze,
    normalizeRows: normalizeRows,
    parseCsv: parseCsv,
    toCsv: toCsv,
    render: render,
    mount: mount
  });
})(window);
