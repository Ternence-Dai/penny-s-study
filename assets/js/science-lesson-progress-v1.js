/* Penny Science lesson progress v1.
 * Local-first chapter completion. "Completed" records a learner action, not mastery.
 * Corrupt or unavailable storage is write-protected to prevent silent data loss.
 */
(function (root) {
  'use strict';
  const STORE_KEY = 'penny-science-lesson-progress-v1';
  const MAX_TOPICS = 64;
  const MAX_SECTIONS = 32;
  const TOPIC_KEY = /^[a-z0-9][a-z0-9-]{0,63}$/;

  function storageFor(storage) {
    if (storage) return storage;
    try { return typeof localStorage !== 'undefined' ? localStorage : null; }
    catch (_) { return null; }
  }
  function emptyState(locked, reason) {
    return { completedSections: [], lastSection: 0, complete: false, updatedAt: null, contentRevision: null, revisionChanged: false, locked: !!locked, reason: reason || '' };
  }
  function readStore(storage) {
    const target = storageFor(storage);
    if (!target) return { value: Object.create(null), locked: true, reason: '当前环境不可用本地存储。' };
    let raw;
    try { raw = target.getItem(STORE_KEY); }
    catch (_) { return { value: Object.create(null), locked: true, reason: '无法读取本机章节进度；原始记录未修改。' }; }
    if (raw === null || raw === '') return { value: Object.create(null), locked: false, reason: '' };
    try {
      const value = JSON.parse(raw);
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('章节进度必须是对象。');
      const keys = Object.keys(value);
      if (keys.length > MAX_TOPICS) throw new RangeError('章节进度主题数量超过安全上限。');
      keys.forEach(function (topicId) {
        const row = value[topicId];
        if (!TOPIC_KEY.test(topicId) || !row || typeof row !== 'object' || Array.isArray(row)) {
          throw new TypeError('章节进度记录结构无效。');
        }
        if (row.completedSections !== undefined && !Array.isArray(row.completedSections)) {
          throw new TypeError('章节完成列表结构无效。');
        }
        if (row.contentRevision !== undefined &&
            (typeof row.contentRevision !== 'string' || row.contentRevision.length < 1 || row.contentRevision.length > 80)) {
          throw new TypeError('课程内容版本标识无效。');
        }
      });
      return { value: value, locked: false, reason: '' };
    } catch (_) {
      return {
        value: Object.create(null),
        locked: true,
        reason: '检测到损坏或不兼容的章节进度；为保护原始记录，已暂停写入。请先导出或恢复浏览器数据。'
      };
    }
  }
  function writeStore(store, storage) {
    const target = storageFor(storage);
    if (!target) return false;
    try { target.setItem(STORE_KEY, JSON.stringify(store)); return true; }
    catch (_) { return false; }
  }
  function normalize(topicId, totalSections, entry, contentRevision) {
    if (typeof topicId !== 'string' || !TOPIC_KEY.test(topicId)) return emptyState(false, '');
    const total = Number.isSafeInteger(totalSections) && totalSections > 0 && totalSections <= MAX_SECTIONS ? totalSections : 0;
    if (!total) return emptyState(false, '');
    const raw = entry && typeof entry === 'object' && !Array.isArray(entry) ? entry : {};
    const hasLegacyCompletion = Array.isArray(raw.completedSections) && raw.completedSections.length > 0;
    const revisionChanged = typeof contentRevision === 'string' && hasLegacyCompletion &&
      raw.contentRevision !== contentRevision;
    const indexes = !revisionChanged && Array.isArray(raw.completedSections)
      ? raw.completedSections.filter(function (index) { return Number.isSafeInteger(index) && index >= 0 && index < total; })
      : [];
    const completedSections = Array.from(new Set(indexes)).sort(function (a, b) { return a - b; });
    const complete = completedSections.length === total;
    const firstIncomplete = Array.from({ length: total }, function (_, index) { return index; })
      .find(function (index) { return !completedSections.includes(index); });
    const lastSection = Number.isSafeInteger(raw.lastSection) && raw.lastSection >= 0 && raw.lastSection < total
      ? raw.lastSection : (firstIncomplete === undefined ? total - 1 : firstIncomplete);
    const normalized = {
      completedSections: completedSections, lastSection: lastSection, complete: complete,
      updatedAt: !revisionChanged && typeof raw.updatedAt === 'string' && Number.isFinite(Date.parse(raw.updatedAt)) ? raw.updatedAt : null,
      revisionChanged: revisionChanged,
      locked: false,
      reason: revisionChanged
        ? (typeof raw.contentRevision === 'string'
          ? '课程内容已更新；旧版章节标记不再计入新版课程，请重新学习。'
          : '历史章节进度没有课程版本记录；为避免误计为新版已完成，请重新标记。原始记录未删除。')
        : ''
    };
    // Keep legacy/unversioned records truly unversioned. Writing null is not
    // equivalent to omitting the field: strict readers correctly reject null.
    const revision = typeof contentRevision === 'string'
      ? contentRevision
      : (typeof raw.contentRevision === 'string' ? raw.contentRevision : null);
    if (revision !== null) normalized.contentRevision = revision;
    return normalized;
  }
  function get(topicId, totalSections, storage, contentRevision) {
    const state = readStore(storage);
    const record = normalize(topicId, totalSections, state.value[topicId], contentRevision);
    return Object.freeze(Object.assign({}, record, {
      locked: state.locked,
      reason: state.locked ? state.reason : record.reason
    }));
  }
  function toggle(topicId, sectionIndex, totalSections, storage, contentRevision) {
    if (typeof topicId !== 'string' || !TOPIC_KEY.test(topicId) || !Number.isSafeInteger(sectionIndex)) {
      throw new TypeError('课程进度参数无效。');
    }
    if (!Number.isSafeInteger(totalSections) || totalSections < 1 || totalSections > MAX_SECTIONS ||
        sectionIndex < 0 || sectionIndex >= totalSections) throw new RangeError('课程进度参数无效。');
    const state = readStore(storage);
    if (state.locked) throw new Error(state.reason || '章节进度处于保护锁定状态，未覆盖原始记录。');
    if (contentRevision !== undefined && (typeof contentRevision !== 'string' || !/^[a-z0-9._:-]{1,80}$/i.test(contentRevision))) {
      throw new TypeError('课程内容版本标识无效。');
    }
    const current = normalize(topicId, totalSections, state.value[topicId], contentRevision);
    const nextIndexes = current.completedSections.includes(sectionIndex)
      ? current.completedSections.filter(function (index) { return index !== sectionIndex; })
      : current.completedSections.concat(sectionIndex);
    const record = normalize(topicId, totalSections, {
      completedSections: nextIndexes, lastSection: sectionIndex, updatedAt: new Date().toISOString(),
      ...(typeof contentRevision === 'string' ? { contentRevision } :
        (typeof current.contentRevision === 'string' ? { contentRevision: current.contentRevision } : {}))
    });
    const nextStore = Object.create(null);
    Object.keys(state.value).forEach(function (key) { nextStore[key] = state.value[key]; });
    delete nextStore[topicId];
    nextStore[topicId] = record;
    while (Object.keys(nextStore).length > MAX_TOPICS) delete nextStore[Object.keys(nextStore)[0]];
    if (!writeStore(nextStore, storage)) throw new Error('课程进度无法保存到当前设备；原有进度未主动清除。');
    return record;
  }
  function clear(topicId, storage) {
    if (typeof topicId !== 'string' || !TOPIC_KEY.test(topicId)) return false;
    const state = readStore(storage);
    if (state.locked) return false;
    if (!Object.prototype.hasOwnProperty.call(state.value, topicId)) return true;
    const nextStore = Object.create(null);
    Object.keys(state.value).forEach(function (key) { if (key !== topicId) nextStore[key] = state.value[key]; });
    return writeStore(nextStore, storage);
  }
  root.PennyScienceLessonProgress = Object.freeze({
    version: '1.0.0', storeKey: STORE_KEY, maxTopics: MAX_TOPICS, maxSections: MAX_SECTIONS,
    get: get, toggle: toggle, clear: clear, normalize: normalize
  });
})(window);