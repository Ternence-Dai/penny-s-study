import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url));
const source = fs.readFileSync(path.resolve(here, '../assets/js/science-visual-lessons-v1.js'), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { filename: 'science-visual-lessons-v1.js' });
const api = sandbox.window.PennyScienceVisualLessons;
assert.ok(api, 'visual lesson module must publish its API');
const expectedTopics = ['functions','statistics','calculus','mechanics','energy','circuits','reactions','electrochem','kinetics','cell','ecosystem','evolution','algorithms','ml','data-structures','climate','remote','hydrology','materials','systems','fuelcell','solar','stars','exoplanets'];

test('every course topic has its own original, accessible SVG lesson figure', () => {
  assert.deepEqual(Array.from(api.topicIds), expectedTopics);
  for (const topicId of expectedTopics) {
    assert.equal(api.has(topicId), true, topicId + ' must have a figure');
    const figure = api.get(topicId);
    const html = api.render(topicId, {get: () => ({sourceUrl:'https://example.org/reference',publisher:'Reference Institute',sourceTitle:'Reference section'})});
    assert.ok(figure.title.length > 5, topicId + ' must have a meaningful title');
    assert.ok(figure.alt.length > 20, topicId + ' must have alternative text');
    assert.ok(figure.guide.length > 20, topicId + ' must explain how to read the diagram');
    assert.ok(figure.relation.length > 5, topicId + ' must expose a core relationship');
    assert.match(html, /<figure class="skp-visual-lesson"/);
    assert.match(html, /<svg[^>]+viewBox="0 0 760 340"/);
    assert.match(html, /<title id="skp-visual-title-/);
    assert.match(html, /<desc id="skp-visual-desc-/);
    assert.match(html, /如何读图/);
    assert.match(html, /关键关系/);
    assert.match(html, /Reference Institute/);
  }
});

test('multiple renders of one topic receive unique accessible SVG and marker IDs', () => {
  const first = api.render('mechanics', null, {interactive:true});
  const second = api.render('mechanics', null, {interactive:true});
  const firstTitle = first.match(/<title id="([^"]+)"/)[1];
  const secondTitle = second.match(/<title id="([^"]+)"/)[1];
  const firstDesc = first.match(/<desc id="([^"]+)"/)[1];
  const secondDesc = second.match(/<desc id="([^"]+)"/)[1];
  const firstArrow = first.match(/<marker id="([^"]+)"/)[1];
  const secondArrow = second.match(/<marker id="([^"]+)"/)[1];
  assert.notEqual(firstTitle, secondTitle);
  assert.notEqual(firstDesc, secondDesc);
  assert.notEqual(firstArrow, secondArrow);
  assert.match(first, new RegExp('aria-labelledby="' + firstTitle + ' ' + firstDesc + '"'));
  assert.match(second, new RegExp('aria-labelledby="' + secondTitle + ' ' + secondDesc + '"'));
});

test('unknown topics and unsafe source records never create fabricated citations', () => {
  assert.equal(api.has('not-a-topic'), false);
  assert.equal(api.render('not-a-topic'), '');
  const html = api.render('functions', {get: () => ({sourceUrl:'javascript:alert(1)',publisher:'Bad',sourceTitle:'Bad'})});
  assert.doesNotMatch(html, /javascript:/);
  assert.match(html, /来源登记暂不可用/);
});

test('figures state that they are original schematics rather than measurements or copied textbook images', () => {
  for (const topicId of expectedTopics) {
    assert.match(api.render(topicId), /原创概念示意/);
    assert.match(api.render(topicId), /不是实测数据或教材原图/);
  }
});


test('all 24 course figures expose three guided visual stages with grounded SVG focus targets', () => {
  assert.deepEqual(Array.from(api.guidedTopicIds), expectedTopics);
  for (const topicId of expectedTopics) {
    const figure = api.get(topicId);
    const steps = api.getGuidedSteps(topicId);
    assert.equal(steps.length, 3, topicId + ' must have three guided visual stages');
    steps.forEach((step,index) => {
      assert.ok(step.title.length > 1, topicId + ' stage ' + index + ' needs a short action label');
      assert.ok(step.note.length > 15, topicId + ' stage ' + index + ' needs a useful explanation');
      assert.ok(step.focus.length > 0, topicId + ' stage ' + index + ' needs one or more visual focus targets');
      for (const target of step.focus) {
        assert.ok(figure.svg.includes('class="' + target) || figure.svg.includes(' ' + target + '"'),
          topicId + ' stage ' + index + ' target ' + target + ' must exist in its actual SVG');
      }
    });
    const html = api.render(topicId, null, {interactive:true});
    assert.match(html, /data-visual-stage="0"/);
    assert.match(html, /class="skp-visual-lesson__stepper"/);
    assert.match(html, /data-skp-visual-step="0"[^>]+aria-pressed="true"/);
    assert.match(html, /data-skp-visual-step="1"/);
    assert.match(html, /data-skp-visual-step="2"/);
    assert.match(html, /data-skp-visual-step-note aria-live="polite"/);
    assert.match(html, /is-visual-focus/);
    assert.doesNotMatch(api.render(topicId), /skp-visual-lesson__stepper/,
      'homepage diagram cards stay compact; guided stages appear inside full lessons');
  }
});

test('guided diagram interaction is mounted by event delegation and keeps accessible button state', () => {
  assert.match(source, /container\.addEventListener\('click'/);
  assert.match(source, /control\.setAttribute\('aria-pressed', active \? 'true' : 'false'\)/);
  assert.match(source, /step\.focus\.forEach/);
  assert.match(source, /data-skp-visual-step-note/);
});
