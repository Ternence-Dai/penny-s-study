import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = fs.readFileSync(path.resolve(here, '../assets/js/science-human-audio-v1.js'), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(source, sandbox, { filename: 'science-human-audio-v1.js' });
const api = sandbox.window.PennyScienceHumanAudio;

test('human audio module exposes per-section rendering and stable recording IDs', () => {
  assert.ok(api, 'human narration API must be available');
  assert.equal(api.version, '1.0.0');
  assert.equal(api.recordingId('mechanics', 0), 'mechanics:0');
  assert.notEqual(api.recordingId('mechanics', 0), api.recordingId('mechanics', 1));
  assert.notEqual(api.recordingId('mechanics', 0), api.recordingId('energy', 0));
});

test('each lesson section exposes recording, authorized upload, playback and local-delete controls', () => {
  const html = api.render('mechanics', 1, '恒加速度运动方程');
  assert.match(html, /data-human-audio-id="mechanics:1"/);
  assert.match(html, /data-human-audio-player/);
  assert.match(html, /data-human-audio-start/);
  assert.match(html, /data-human-audio-stop/);
  assert.match(html, /data-human-audio-upload/);
  assert.match(html, /data-human-audio-delete/);
  assert.match(html, /data-human-audio-speaker/);
  assert.match(html, /data-human-audio-rights/);
  assert.match(html, /非 AI 合成的真人录音/);
  assert.match(html, /拥有在本学习平台使用的权利/);
  assert.match(html, /真人讲解尚未录制/);
  assert.match(html, /当前浏览器设备/);
});

test('one course voice workspace switches across all chapters without duplicating record forms', () => {
  const chapters = [
    { heading: '第一章：观察现象' },
    { heading: '第二章：建立模型' },
    { heading: '第三章：检验结论' }
  ];
  const html = api.renderCourse('mechanics', chapters);
  assert.match(html, /data-human-audio-course/);
  assert.match(html, /data-human-audio-section-select/);
  assert.match(html, /data-human-audio-id="mechanics:0"/);
  assert.equal((html.match(/<option /g) || []).length, 3);
  assert.match(html, /一次录制入口，按章节分别保存/);
  assert.match(source, /data-human-audio-jump/);
  assert.match(source, /请先停止当前章节录音，再切换学习单元/);
});

test('human narration is not implemented with browser speech synthesis or generated voices', () => {
  assert.doesNotMatch(source, /speechSynthesis|SpeechSynthesisUtterance/);
  assert.match(source, /microphone-human-recording/);
  assert.match(source, /user-uploaded-human-recording/);
  assert.match(source, /indexedDB/);
});

test('upload size limit is explicit and audio storage is local-only', () => {
  assert.equal(api.limits.maxFileBytes, 80 * 1024 * 1024);
  assert.equal(api.limits.storage, 'IndexedDB only');
  assert.match(source, /does not upload|不会上传|not uploaded/i);
});
