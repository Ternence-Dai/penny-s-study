import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/science-evidence-files-v1.js', import.meta.url), 'utf8');
const sandbox = {window:{crypto:{randomUUID:()=> 'test-id'}}};
vm.runInNewContext(source, sandbox, {filename:'science-evidence-files-v1.js'});
const api = sandbox.window.PennyScienceEvidenceFiles;

test('evidence files expose bounded local-only attachment policy', () => {
  assert.equal(api.version, '1.1.0');
  assert.equal(api.limits.maxFileBytes, 8 * 1024 * 1024);
  assert.equal(api.limits.maxFilesPerTopic, 5);
  assert.equal(api.limits.maxTopicBytes, 25 * 1024 * 1024);
  assert.deepEqual(Array.from(api.allowedTypes), ['.png','.jpg','.jpeg','.webp','.pdf','.txt','.csv']);
});

test('evidence file validation accepts supported files and sanitizes names', () => {
  const result = api.inspectFile('mechanics', {
    name:'raw' + String.fromCharCode(0) + '-position-data.csv', type:'text/csv', size:128
  });
  assert.equal(result.valid, true);
  assert.equal(result.metadata.name, 'raw-position-data.csv');
  assert.equal(result.metadata.type, 'text/csv');
  assert.equal(api.inspectFile('energy', {
    name:'thermal-image.PNG', type:'image/png', size:1024
  }).valid, true);
  assert.equal(api.inspectFile('calculus', {
    name:'derivative-curve.csv', type:'text/csv', size:64
  }).valid, true, 'new curriculum courses must accept local evidence attachments');
  assert.equal(api.sanitizeFilename('../../unsafe' + String.fromCharCode(10) + 'name.pdf'), '.._.._unsafename.pdf');
});

test('evidence file validation rejects unknown topics, unsupported types and MIME mismatches', () => {
  assert.match(api.inspectFile('unknown', {name:'proof.pdf',type:'application/pdf',size:32}).error, /主题标识无效/);
  assert.match(api.inspectFile('mechanics', {name:'program.exe',type:'application/octet-stream',size:32}).error, /格式不支持/);
  assert.match(api.inspectFile('mechanics', {name:'proof.pdf',type:'image/png',size:32}).error, /MIME 类型不一致/);
  assert.match(api.inspectFile('mechanics', {name:'empty.txt',type:'text/plain',size:0}).error, /空文件/);
});

test('evidence file validation enforces the single-file size boundary', () => {
  assert.equal(api.inspectFile('mechanics', {
    name:'within-limit.pdf',type:'application/pdf',size:8 * 1024 * 1024
  }).valid, true);
  assert.match(api.inspectFile('mechanics', {
    name:'too-large.pdf',type:'application/pdf',size:8 * 1024 * 1024 + 1
  }).error, /8 MiB/);
});
