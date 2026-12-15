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

test('dataset limits and shape validation fail closed', () => {
  assert.throws(() => wb.analyzeDataset(['a'], [['1', '2']]), /字段数量/);
  assert.throws(() => wb.analyzeDataset(['a', 'a'], [['1', '2']]), /重复字段/);
  assert.equal(wb.LIMITS.rows, 5000);
  assert.equal(wb.LIMITS.columns, 50);
});
