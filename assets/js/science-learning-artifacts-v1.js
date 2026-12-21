/* Penny Science Learning Artifacts v1
 * Local-first portfolio records for practical learning tasks.
 * Submission is a learner action; it never implies expert review.
 */
(function (root) {
  'use strict';

  const VERSION = '1.0.0';
  // The curriculum contains 24 topics. Keep headroom for future modules while
  // allowing one current portfolio record per topic without silent eviction.
  const MAX_RECORDS = 32;
  const MAX_WORK = 5000;
  const MAX_EVIDENCE = 2000;
  const MAX_REFLECTION = 1500;
  const SCORE_KEYS = ['accuracy', 'method', 'evidence', 'limitations'];
  const CRITERIA = Object.freeze([
    {id:'accuracy',label:'知识准确性',description:'结论、公式、单位与核心概念是否准确？'},
    {id:'method',label:'方法与步骤',description:'步骤、假设和计算过程是否清晰、可复现？'},
    {id:'evidence',label:'证据与来源',description:'原始数据、来源链接和测量条件是否明确？'},
    {id:'limitations',label:'局限与安全',description:'误差、不确定性、适用范围和安全边界是否说明？'}
  ]);

  function validDate(value) {
    return typeof value === 'string' && Number.isFinite(Date.parse(value));
  }

  function validate(records, validTopicIds) {
    const errors = [];
    const allowed = validTopicIds ? new Set(validTopicIds) : null;
    if (!Array.isArray(records)) return {valid:false,errors:['records-must-be-array']};
    if (records.length > MAX_RECORDS) errors.push('record-limit-exceeded');
    const topics = new Set();
    records.forEach((record, index) => {
      const prefix = 'record-' + index + ':';
      if (!record || typeof record !== 'object' || Array.isArray(record)) {
        errors.push(prefix + 'record-must-be-object');
        return;
      }
      if (typeof record.topicId !== 'string' || !record.topicId.trim()) errors.push(prefix + 'topic-id-required');
      if (allowed && !allowed.has(record.topicId)) errors.push(prefix + 'unknown-topic');
      if (topics.has(record.topicId)) errors.push(prefix + 'duplicate-topic');
      topics.add(record.topicId);
      if (record.schemaVersion !== 1) errors.push(prefix + 'unsupported-schema-version');
      if (typeof record.id !== 'string' || !record.id.trim() || record.id.length > 100) errors.push(prefix + 'invalid-id');
      if (typeof record.lessonVersion !== 'string' || !record.lessonVersion.trim() || record.lessonVersion.length > 40) errors.push(prefix + 'invalid-lesson-version');
      if (typeof record.title !== 'string' || !record.title.trim() || record.title.length > 180) errors.push(prefix + 'invalid-title');
      if (typeof record.workSummary !== 'string' || record.workSummary.length > MAX_WORK) errors.push(prefix + 'invalid-work-summary');
      if (typeof record.evidence !== 'string' || record.evidence.length > MAX_EVIDENCE) errors.push(prefix + 'invalid-evidence');
      if (typeof record.reflection !== 'string' || record.reflection.length > MAX_REFLECTION) errors.push(prefix + 'invalid-reflection');
      if (!['draft','submitted'].includes(record.status)) errors.push(prefix + 'invalid-status');
      if (!validDate(record.createdAt) || !validDate(record.updatedAt)) errors.push(prefix + 'invalid-timestamps');
      if (record.submittedAt !== null && !validDate(record.submittedAt)) errors.push(prefix + 'invalid-submitted-at');
      if (record.reviewerStatus !== 'not-reviewed') errors.push(prefix + 'reviewer-status-must-remain-unreviewed');
      const scores = record.selfAssessment;
      if (!scores || typeof scores !== 'object' || Array.isArray(scores) ||
          !SCORE_KEYS.every(key => Number.isInteger(scores[key]) && scores[key] >= 0 && scores[key] <= 2) ||
          Object.keys(scores).some(key => !SCORE_KEYS.includes(key))) {
        errors.push(prefix + 'invalid-self-assessment');
      }
      if (record.status === 'draft' && record.submittedAt !== null) errors.push(prefix + 'draft-cannot-have-submitted-at');
      if (record.status === 'submitted') {
        if (typeof record.workSummary !== 'string' || record.workSummary.trim().length < 30) errors.push(prefix + 'submission-work-summary-too-short');
        if (typeof record.evidence !== 'string' || record.evidence.trim().length < 10) errors.push(prefix + 'submission-evidence-too-short');
        if (typeof record.reflection !== 'string' || record.reflection.trim().length < 10) errors.push(prefix + 'submission-reflection-too-short');
        if (!record.submittedAt) errors.push(prefix + 'submission-timestamp-required');
        if (!scores || !SCORE_KEYS.every(key => Number.isInteger(scores[key]) && scores[key] >= 1 && scores[key] <= 2)) {
          errors.push(prefix + 'submission-self-assessment-incomplete');
        }
      }
    });
    return {valid:errors.length===0,errors};
  }

  function normalize(input, metadata) {
    const source = input && typeof input === 'object' ? input : {};
    const meta = metadata || {};
    const previous = meta.previous || null;
    const now = meta.now;
    if (!validDate(now)) throw new TypeError('记录时间无效。');
    const scores = {};
    SCORE_KEYS.forEach(key => {
      const raw = source['score_' + key] !== undefined
        ? source['score_' + key]
        : (source.selfAssessment && source.selfAssessment[key]);
      const value = Number(raw);
      scores[key] = Number.isInteger(value) && value >= 0 && value <= 2 ? value : 0;
    });
    const submitted = meta.submit === true;
    const record = {
      schemaVersion:1,
      id:previous ? previous.id : 'portfolio-' + meta.topicId,
      topicId:meta.topicId,
      lessonVersion:meta.lessonVersion,
      title:String(source.title || meta.title || '实践学习成果').trim().slice(0,180),
      workSummary:String(source.workSummary || '').trim(),
      evidence:String(source.evidence || '').trim(),
      reflection:String(source.reflection || '').trim(),
      selfAssessment:scores,
      status:submitted ? 'submitted' : 'draft',
      createdAt:previous ? previous.createdAt : now,
      updatedAt:now,
      submittedAt:submitted ? now : null,
      reviewerStatus:'not-reviewed'
    };
    if (record.workSummary.length > MAX_WORK || record.evidence.length > MAX_EVIDENCE || record.reflection.length > MAX_REFLECTION) {
      throw new RangeError('学习成果内容超过字段长度限制。');
    }
    const result = validate([record], [meta.topicId]);
    if (!result.valid) {
      const substantive = result.errors.filter(error => !error.endsWith('invalid-status') && !error.endsWith('submission-work-summary-too-short') &&
        !error.endsWith('submission-evidence-too-short') && !error.endsWith('submission-reflection-too-short') &&
        !error.endsWith('submission-timestamp-required') && !error.endsWith('submission-self-assessment-incomplete'));
      if (substantive.length) throw new TypeError('学习成果记录结构无效：' + substantive.join('、'));
      if (submitted) throw new TypeError('提交前请补齐：成果说明至少 30 字、证据/来源至少 10 字、反思至少 10 字，并完成四项自评。');
    }
    return record;
  }

  root.PennyScienceArtifacts = Object.freeze({
    version:VERSION,
    maxRecords:MAX_RECORDS,
    criteria:CRITERIA,
    validate,
    normalize
  });
})(typeof window !== 'undefined' ? window : globalThis);
