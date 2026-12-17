import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const runtimePath = path.resolve(here, '../assets/js/science-news-brief-v1.js');
const source = fs.existsSync(runtimePath) ? fs.readFileSync(runtimePath, 'utf8') : '';
const sandbox = { window: {} };
vm.runInNewContext(source || 'window.PennyScienceNewsBrief = undefined;', sandbox, {
  filename: 'science-news-brief-v1.js'
});
const api = sandbox.window.PennyScienceNewsBrief;

test('news brief contains three current, dated and source-attributed astronomy stories', () => {
  assert.ok(api, 'science news brief module must be available');
  assert.equal(api.items.length, 3);
  assert.deepEqual(Array.from(api.items, item => item.publishedAt), [
    '2026-12-05', '2026-12-10', '2026-12-08'
  ]);
  for (const item of api.items) {
    assert.ok(item.title.length > 8);
    assert.ok(item.summary.length > 24);
    assert.ok(item.body.length > 80);
    assert.ok(item.sourceName.length > 1);
    assert.match(item.sourceUrl, /^https:\/\//);
    assert.ok(item.sourcePublishedAt);
  }
});

test('one fixed Mandarin documentary narrator is used for the whole issue', () => {
  assert.ok(api, 'science news brief module must be available');
  assert.match(api.audioUrl, /^https:\/\/resource2\.heygen\.ai\/text_to_speech\//);
  assert.match(api.audioUrl, /\.mp3(?:$|\?)/);
  assert.equal(api.narrator.name, 'Jianguo - Smooth & Measured');
  assert.equal(api.narrator.locale, 'zh-CN');
  assert.equal(api.narrationDurationSeconds, 97.54800453514733);
});

test('news page presents one issue player and does not ask the reader to record or use system TTS', () => {
  assert.ok(api, 'science news brief module must be available');
  const html = api.renderPage('全部');
  assert.match(html, /<audio[^>]+controls/);
  assert.match(html, /data-news-digest-player/);
  assert.match(html, /播放本期播报/);
  assert.match(html, /AI 合成的专业中文男声/);
  assert.equal((html.match(/data-news-digest-player/g) || []).length, 1);
  assert.doesNotMatch(html, /speechSynthesis|SpeechSynthesisUtterance/);
  assert.doesNotMatch(html, /data-human-audio|data-human-audio-start|麦克风录制|上传真人录音/);
});

test('every news card exposes its source and full-text link, not a separate generated clip', () => {
  assert.ok(api, 'science news brief module must be available');
  const html = api.renderPage('全部');
  for (const item of api.items) {
    assert.ok(html.includes(item.sourceName));
    assert.ok(html.includes(item.sourceUrl));
    assert.ok(html.includes(item.title));
  }
  assert.equal((html.match(/data-news-digest-player/g) || []).length, 1);
  assert.match(html, /原始来源/);
  assert.match(html, /阅读全文/);
  assert.doesNotMatch(html, /每条新闻单独生成语音|单条语音生成/);
});

test('news detail shows provenance and can return to the one fixed issue player', () => {
  assert.ok(api, 'science news brief module must be available');
  const html = api.renderDetail(api.items[0].id);
  assert.match(html, /国家航天局/);
  assert.match(html, /2026-12-05/);
  assert.match(html, /原始来源/);
  assert.match(html, /播放本期播报/);
  assert.doesNotMatch(html, /data-human-audio|speechSynthesis/);
});
