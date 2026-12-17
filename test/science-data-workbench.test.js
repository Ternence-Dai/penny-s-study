import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/js/science-data-workbench-v1.js';

const wb = globalThis.PennyScienceDataWorkbench;

test('CSV parser handles BOM, quoted commas, escaped quotes and embedded newlines', () => {
  const parsed = wb.parseCsv('\uFEFFname,value,note\r\n"Ada, Lovelace",12,"said ""hello"""\r\nGrace,14,"line one\nline two"\r\n');
  assert.deepEqual(parsed.headers, ['name', 'value', 'note']);
  assert.deepEqual(parsed.rows, [
    ['Ada, Lovelace', '12', 'said "hello"'],
    ['Grace', '14', 'line one\nline two']
  ]);
  assert.equal(parsed.delimiter, ',');
});

test('CSV parser detects semicolon and tab delimiters and rejects malformed headers', () => {
  assert.equal(wb.parseCsv('name;score\nA;2\nB;4').delimiter, ';');
  assert.equal(wb.parseCsv('name\tscore\nA\t2').delimiter, '\t');
  assert.throws(() => wb.parseCsv('name,name\nA,B'), /重复字段/);
  assert.throws(() => wb.parseCsv('name,,other\nA,B,C'), /空字段/);
  assert.throws(() => wb.parseCsv('name,score\n"A,1\nB,2'), /未闭合/);
});

test('CSV parser rejects oversized and inconsistent rows rather than truncating silently', () => {
  assert.throws(() => wb.parseCsv('a,b\n1,2,3'), /超过表头列数/);
  assert.throws(() => wb.parseCsv(''), /为空/);
});

test('JSON parser accepts common row envelopes and unions columns safely', () => {
  const parsed = wb.parseJson(JSON.stringify({ records: [{ name: 'A', value: 3 }, { name: 'B', extra: true }] }));
  assert.deepEqual(parsed.headers, ['name', 'value', 'extra']);
  assert.deepEqual(parsed.rows, [['A', '3', ''], ['B', '', 'true']]);
  assert.throws(() => wb.parseJson('{"records":[1,2]}'), /不是对象/);
  assert.throws(() => wb.parseJson('{"unexpected":true}'), /对象数组/);
});

test('data quality analysis reports missing values, duplicates and numeric statistics', () => {
  const analysis = wb.analyzeDataset(['reading', 'batch'], [
    ['10', 'A'], ['20', 'A'], ['30', 'B'], ['30', 'B'], ['', 'C']
  ]);
  assert.equal(analysis.rowCount, 5);
  assert.equal(analysis.missingCells, 1);
  assert.equal(analysis.duplicateRows, 1);
  assert.equal(analysis.columns[0].type, 'numeric');
  assert.equal(analysis.columns[0].min, 10);
  assert.equal(analysis.columns[0].max, 30);
  assert.equal(analysis.columns[0].mean, 22.5);
  assert.equal(analysis.columns[0].median, 25);
  assert.equal(analysis.columns[1].type, 'categorical');
  assert.equal(analysis.columns[1].unique, 3);
});

test('histograms include the maximum value and handle constant columns', () => {
  const histogram = wb.buildHistogram([0, 1, 2, 3, 4, 5], 3);
  assert.equal(histogram.length, 3);
  assert.equal(histogram.reduce((sum, bin) => sum + bin.count, 0), 6);
  assert.equal(histogram[2].count, 2);
  assert.deepEqual(wb.buildHistogram([4, 4, 4]), [{ label: '4', count: 3, min: 4, max: 4 }]);
  assert.deepEqual(wb.buildHistogram(['x', null]), []);
});

test('category counts are ranked and bounded', () => {
  assert.deepEqual(wb.categoryCounts(['A', 'B', 'A', '', 'C', 'A'], 2), [
    { label: 'A', count: 3 }, { label: 'B', count: 1 }
  ]);
});

test('CSV export quotes content and mitigates spreadsheet formula injection', () => {
  const csv = wb.toCsv(['name', 'value'], [['=HYPERLINK("https://bad")', '-2']]);
  assert.match(csv, /"'=HYPERLINK\(""https:\/\/bad""\)"/);
  assert.match(csv, /"-2"/);
  assert.match(wb.toCsv(['note'], [['\t=1+1']]), /"'\t=1\+1"/);
  assert.match(csv, /^\uFEFF/);
  assert.throws(() => wb.toCsv(['a'], [['one', 'extra']]), /字段数量/);
});

test('reproducible JSON export preserves provenance, original rows, transformations and filtered view', () => {
  const source = {
    filename: 'GBIF · Panthera leo',
    importedAt: '2026-12-15T10:00:00.000Z',
    headers: ['species', 'count'],
    rows: [['Panthera leo', '2'], ['Panthera tigris', '1']],
    originalRows: [['Panthera leo', '2'], ['Panthera tigris', '1'], ['Panthera leo', '3']],
    provenance: { source: 'gbif', endpoint: 'https://api.gbif.org/v1/occurrence/search', query: 'Panthera leo' },
    transformations: [{ label: '去重', detail: '删除 1 行', at: '2026-12-15T10:05:00.000Z' }],
    demo: false
  };
  const bundle = wb.buildExportBundle(source, [['Panthera leo', '2']], {
    columnIndex: 0, operator: 'equals', value: 'Panthera leo'
  }, '2026-12-15T10:10:00.000Z');
  assert.equal(bundle.format, 'penny-science-dataset');
  assert.equal(bundle.schemaVersion, 1);
  assert.equal(bundle.exportedAt, '2026-12-15T10:10:00.000Z');
  assert.equal(bundle.dataset.provenance.source, 'gbif');
  assert.equal(bundle.dataset.originalRows.length, 3);
  assert.equal(bundle.dataset.transformations[0].label, '去重');
  assert.equal(bundle.view.rowCount, 1);
  assert.deepEqual(bundle.view.rows, [['Panthera leo', '2']]);
  assert.throws(() => wb.buildExportBundle(source, [['bad']], null), /字段数量/);
});

test('dataset limits and shape validation fail closed', () => {
  assert.throws(() => wb.analyzeDataset(['a'], [['1', '2']]), /字段数量/);
  assert.throws(() => wb.analyzeDataset(['a', 'a'], [['1', '2']]), /重复字段/);
  assert.equal(wb.LIMITS.rows, 5000);
  assert.equal(wb.LIMITS.columns, 50);
});


test('public API records are normalized into a stable local table without losing source fields', () => {
  const parsed = wb.normalizeRecords([
    { 'Scientific name': 'Panthera leo', 'Record licence': 'CC_BY_4_0', 'Latitude': 1.2 },
    { 'Scientific name': 'Panthera leo', 'Record licence': 'CC0_1_0', 'Longitude': 2.4 }
  ]);
  assert.deepEqual(parsed.headers, ['Scientific name', 'Record licence', 'Latitude', 'Longitude']);
  assert.deepEqual(parsed.rows[0], ['Panthera leo', 'CC_BY_4_0', '1.2', '']);
  assert.deepEqual(parsed.rows[1], ['Panthera leo', 'CC0_1_0', '', '2.4']);
  assert.throws(() => wb.normalizeRecords([]), /没有可导入/);
  assert.throws(() => wb.normalizeRecords([{ a: 1 }, null]), /不是对象记录/);
});

test('filters operate on a view and support text, empty and numeric comparisons', () => {
  const headers = ['name', 'temperature', 'note'];
  const rows = [
    ['alpha', '10', ''],
    ['beta', '20', 'ok'],
    ['alphabet', '30', 'ok']
  ];
  assert.deepEqual(wb.filterRows(headers, rows, { columnIndex: 0, operator: 'contains', value: 'alpha' }), [
    ['alpha', '10', ''], ['alphabet', '30', 'ok']
  ]);
  assert.deepEqual(wb.filterRows(headers, rows, { columnIndex: 1, operator: 'gte', value: '20' }), [
    ['beta', '20', 'ok'], ['alphabet', '30', 'ok']
  ]);
  assert.deepEqual(wb.filterRows(headers, rows, { columnIndex: 2, operator: 'empty', value: '' }), [
    ['alpha', '10', '']
  ]);
  assert.equal(rows.length, 3, 'filtering must not mutate the original row set');
  assert.throws(() => wb.filterRows(headers, rows, { columnIndex: 1, operator: 'gt', value: '' }), /输入筛选值/);
});

test('deduplication and whitespace trimming return reversible transformation results', () => {
  const source = [[' A ', '1'], [' A ', '1'], ['B', ' 2 ']];
  const unique = wb.removeDuplicateRows(source);
  assert.equal(unique.removed, 1);
  assert.deepEqual(unique.rows, [[' A ', '1'], ['B', ' 2 ']]);
  const trimmed = wb.trimRows(unique.rows);
  assert.equal(trimmed.changedCells, 2);
  assert.deepEqual(trimmed.rows, [['A', '1'], ['B', '2']]);
  assert.deepEqual(source, [[' A ', '1'], [' A ', '1'], ['B', ' 2 ']], 'cleaning helpers must preserve the imported source rows');
});

test('pairwise Pearson correlation uses aligned complete observations and rejects underpowered pairs', () => {
  const matrix = wb.correlationMatrix(
    ['voltage', 'current', 'constant', 'batch'],
    [
      ['1', '2', '5', 'A'],
      ['2', '4', '5', 'A'],
      ['3', '6', '5', 'B'],
      ['4', '8', '5', 'B']
    ]
  );
  assert.deepEqual(matrix.fields, ['voltage', 'current', 'constant']);
  const voltageCurrent = matrix.pairs.find(pair => pair.left === 'voltage' && pair.right === 'current');
  const voltageConstant = matrix.pairs.find(pair => pair.left === 'voltage' && pair.right === 'constant');
  assert.equal(voltageCurrent.count, 4);
  assert.equal(voltageCurrent.coefficient, 1);
  assert.equal(voltageConstant.coefficient, null, 'zero-variance variables must not produce a fabricated coefficient');

  const sparse = wb.correlationMatrix(['x', 'y'], [['1', '2'], ['2', '4'], ['', '6']]);
  assert.equal(sparse.pairs[0].count, 2);
  assert.equal(sparse.pairs[0].coefficient, null, 'fewer than three complete pairs are insufficient');
});


test('numeric identifier fields are excluded from correlation candidates', () => {
  const matrix = wb.correlationMatrix(
    ['Latitude', 'Longitude', 'GBIF record key', 'PubChem CID', 'Run ID'],
    [
      ['1', '2', '1001', '2244', '1'],
      ['2', '4', '1002', '2245', '2'],
      ['3', '6', '1003', '2246', '3']
    ]
  );
  assert.deepEqual(matrix.fields, ['Latitude', 'Longitude']);
  assert.equal(matrix.pairs.length, 1);
  assert.equal(matrix.pairs[0].coefficient, 1);
});


test('IQR diagnostics flag isolated measurement outliers but ignore numeric record identifiers', () => {
  const rows = [
    ['1', '1001'], ['2', '1002'], ['2', '1003'],
    ['3', '1004'], ['3', '1005'], ['4', '1006'], ['100', '1007']
  ];
  const report = wb.detectOutliers(['reading', 'GBIF record key'], rows);
  assert.deepEqual(report.fields.map(field => field.name), ['reading']);
  assert.equal(report.fields[0].outlierCount, 1);
  assert.equal(report.fields[0].extremeCount, 1);
  assert.deepEqual(report.flaggedRows, [{ rowIndex: 6, fields: ['reading'] }]);
  assert.equal(report.flaggedRowCount, 1);
  const cleaned = wb.removeOutlierRows(['reading', 'GBIF record key'], rows);
  assert.equal(cleaned.removed, 1);
  assert.equal(cleaned.rows.length, 6);
  assert.deepEqual(rows[6], ['100', '1007'], 'outlier removal must not mutate original source rows');
});

test('median imputation only fills missing measurement values and never fabricates identifiers', () => {
  const headers = ['voltage', 'batch', 'PubChem CID'];
  const rows = [
    ['10', 'A', '2244'],
    ['', '', '2245'],
    ['20', 'B', '2246'],
    ['30', 'C', '2247']
  ];
  const result = wb.imputeMissingWithMedian(headers, rows);
  assert.equal(result.filledCells, 1);
  assert.deepEqual(result.rows[1], ['20', '', '2245']);
  assert.equal(result.untouchedMissing, 1, 'categorical missing values remain explicit');
  assert.deepEqual(rows[1], ['', '', '2245'], 'imputation must preserve source rows');
});

test('drop-missing policy removes any row with one or more blank cells', () => {
  const headers = ['reading', 'batch'];
  const rows = [['1', 'A'], ['2', ''], ['', 'B'], ['4', 'D']];
  const result = wb.dropRowsWithMissing(headers, rows);
  assert.equal(result.removed, 2);
  assert.deepEqual(result.rows, [['1', 'A'], ['4', 'D']]);
  assert.equal(rows.length, 4, 'drop-missing must not mutate source rows');
});

test('ordinary least squares returns slope, intercept, fit quality and residuals for complete pairs',()=>{
  const model=wb.linearRegression(
    ['Temperature (°C)','Resistance (Ω)'],
    [['20','11'],['25','12'],['30','13'],['35','14']],
    'Temperature (°C)','Resistance (Ω)'
  );
  assert.equal(model.n,4);
  assert.equal(model.slope,0.2);
  assert.equal(model.intercept,7);
  assert.equal(model.rSquared,1);
  assert.equal(model.correlation,1);
  assert.ok(model.rmse<1e-12);
  assert.ok(model.mae<1e-12);
  assert.equal(model.points[0].residual,0);
});

test('linear regression uses pairwise complete observations and retains original row indices',()=>{
  const model=wb.linearRegression(
    ['x','y'],
    [['1','3'],['2','5'],['','7'],['4','9'],['5','']],
    'x','y'
  );
  assert.equal(model.n,3);
  assert.deepEqual(model.points.map(point=>point.rowIndex),[0,1,3]);
  assert.equal(model.slope,2);
  assert.equal(model.intercept,1);
});

test('linear regression refuses underpowered, constant-X and same-field fits',()=>{
  assert.throws(()=>wb.linearRegression(['x','y'],[['1','2'],['2','4']], 'x','y'),/至少需要 3 组/);
  assert.throws(()=>wb.linearRegression(['x','y'],[['1','2'],['1','3'],['1','4']], 'x','y'),/没有变化/);
  assert.throws(()=>wb.linearRegression(['x','y'],[['1','2'],['2','3'],['3','4']], 'x','x'),/两个不同/);
});
