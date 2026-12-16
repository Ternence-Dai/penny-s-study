/* Penny Science wrong-answer review aggregation.
 * Pure local-data transformation; it never uploads or mutates learner attempts.
 */
(function (root) {
  'use strict';

  function collect(attempts, topics, getQuestion) {
    if (!Array.isArray(attempts) || !Array.isArray(topics) || typeof getQuestion !== 'function') {
      throw new TypeError('Wrong-answer review requires attempts, topics and a question lookup.');
    }

    const topicById = new Map(topics
      .filter(topic => topic && typeof topic.id === 'string')
      .map(topic => [topic.id, topic]));
    const grouped = new Map();

    attempts.forEach(row => {
      if (!row || typeof row.topicId !== 'string' || typeof row.questionId !== 'string' ||
          typeof row.correct !== 'boolean' || typeof row.selectedOptionId !== 'string' ||
          typeof row.at !== 'string' || !Number.isFinite(Date.parse(row.at))) return;
      const topic = topicById.get(row.topicId);
      if (!topic) return;
      let question = null;
      try { question = getQuestion(row.topicId, row.questionId); } catch (_) { return; }
      if (!question || !Array.isArray(question.options) ||
          !question.options.some(option => option && option.id === row.selectedOptionId)) return;
      const key = row.topicId + '\u0000' + row.questionId;
      if (!grouped.has(key)) grouped.set(key, { topic, question, attempts: [] });
      grouped.get(key).attempts.push(row);
    });

    const items = [];
    let wrongAttemptCount = 0;
    grouped.forEach(group => {
      const history = group.attempts.slice().sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
      const wrongHistory = history.filter(row => !row.correct);
      if (!wrongHistory.length) return;
      wrongAttemptCount += wrongHistory.length;
      const lastAttempt = history[history.length - 1];
      const lastWrong = wrongHistory[wrongHistory.length - 1];
      const selectedOption = group.question.options.find(option => option.id === lastWrong.selectedOptionId);
      const correctOption = group.question.options.find(option => option.id === group.question.answerId);
      items.push({
        topic: group.topic,
        question: group.question,
        wrongCount: wrongHistory.length,
        lastWrongAt: lastWrong.at,
        firstWrongAt: wrongHistory[0].at,
        lastWrongOptionLabel: selectedOption ? selectedOption.label : '选项记录不可用',
        correctOptionLabel: correctOption ? correctOption.label : '标准答案记录不可用',
        resolved: lastAttempt.correct === true,
        lastAttemptAt: lastAttempt.at
      });
    });

    items.sort((a, b) => Date.parse(b.lastWrongAt) - Date.parse(a.lastWrongAt));
    return {
      items,
      wrongAttemptCount,
      unresolvedCount: items.filter(item => !item.resolved).length,
      correctedCount: items.filter(item => item.resolved).length
    };
  }

  root.PennyScienceWrongAnswerReview = Object.freeze({ collect });
})(window);
