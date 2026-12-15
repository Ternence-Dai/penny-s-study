import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../assets/js/science-topic-evidence-v1.js', import.meta.url), 'utf8');
const sandbox = { window: {}, URL };
vm.runInNewContext(source, sandbox, { filename: 'science-topic-evidence-v1.js' });
const registry = sandbox.window.PennyScienceEvidence;

test('all 16 introductory topics have HTTPS source metadata and a concrete learning goal', () => {
  const result = registry.validate();
  assert.equal(result.valid, true, result.errors.join(', '));
  assert.equal(result.count, 16);
  assert.equal(registry.entries.length, 16);
  registry.entries.forEach(entry => {
    assert.equal(entry.reviewStatus, 'review-needed');
    assert.equal(entry.reviewedAt, null);
    assert.equal(entry.reviewer, null);
    assert.match(entry.learningGoal, /.+/);
    assert.match(entry.sourceUrl, /^https:\/\//);
  });
});

test('known topics return evidence records and unknown topics do not invent sources', () => {
  assert.equal(registry.get('mechanics').publisher, 'OpenStax');
  assert.equal(registry.get('materials').publisher, 'University of Cambridge DoITPoMS');
  assert.equal(registry.get('unknown-topic'), null);
});

test('unreviewed content cannot carry reviewer identity or reviewed date', () => {
  const invalid = registry.entries.map(entry => ({ ...entry }));
  invalid[0].reviewer = 'invented reviewer';
  const result = registry.validate(invalid);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes('unreviewed-entry-has-review-identity')));
});

test('reviewed status requires both reviewer and a valid review date', () => {
  const invalid = registry.entries.map(entry => ({ ...entry }));
  invalid[0].reviewStatus = 'reviewed';
  const result = registry.validate(invalid);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes('reviewer-required')));
  assert.ok(result.errors.some(error => error.includes('reviewed-at-required')));
});

test('registry rejects insecure, unknown-host and duplicate-topic sources', () => {
  const insecure = registry.entries.map(entry => ({ ...entry }));
  insecure[0].sourceUrl = 'http://openstax.org/';
  assert.equal(registry.validate(insecure).valid, false);
  const unknownHost = registry.entries.map(entry => ({ ...entry }));
  unknownHost[0].sourceUrl = 'https://example.org/lesson';
  assert.equal(registry.validate(unknownHost).valid, false);
  const duplicate = registry.entries.concat(registry.entries[0]);
  assert.ok(registry.validate(duplicate).errors.some(error => error.includes('topic-id-duplicate')));
});
