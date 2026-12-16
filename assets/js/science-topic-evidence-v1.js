/* Penny Science topic evidence registry v1.
 * Reference links are discovery aids, not a claim that this platform's own
 * explanations or exercises have passed editorial review.
 */
(function (root) {
  'use strict';
  const SOURCE_CHECKED_AT = '2026-12-16';
  const CONTENT_VERSION = '1.0.0';
  const entries = [
    { topicId:'functions', learningGoal:'识别自变量、因变量、定义域和值域；比较线性与非线性模型的适用条件。', sourceTitle:'Precalculus 2e — Preface and learning objectives', publisher:'OpenStax', sourceType:'开放教材', sourceUrl:'https://openstax.org/books/precalculus-2e/pages/preface' },
    { topicId:'statistics', learningGoal:'区分描述统计与推断统计；报告样本量、抽样方式和不确定性。', sourceTitle:'1.1 Definitions of Statistics, Probability, and Key Terms', publisher:'OpenStax', sourceType:'开放教材章节', sourceUrl:'https://openstax.org/books/introductory-statistics-2e/pages/1-1-definitions-of-statistics-probability-and-key-terms' },
    { topicId:'mechanics', learningGoal:'区分运动学与动力学；使用受力图和牛顿定律描述运动。', sourceTitle:'5.2 Newton’s First Law', publisher:'OpenStax', sourceType:'开放教材章节', sourceUrl:'https://openstax.org/books/university-physics-volume-1/pages/5-2-newtons-first-law' },
    { topicId:'energy', learningGoal:'界定系统与环境；区分热、功、内能并解释能量守恒与热力学过程。', sourceTitle:'3.3 First Law of Thermodynamics', publisher:'OpenStax', sourceType:'开放教材章节', sourceUrl:'https://openstax.org/books/university-physics-volume-2/pages/3-3-first-law-of-thermodynamics' },
    { topicId:'reactions', learningGoal:'配平化学反应式，使用摩尔关系和限量试剂计算理论产量。', sourceTitle:'4.3 Reaction Stoichiometry', publisher:'OpenStax', sourceType:'开放教材章节', sourceUrl:'https://openstax.org/books/chemistry-2e/pages/4-3-reaction-stoichiometry' },
    { topicId:'electrochem', learningGoal:'区分原电池与电解池；标注阳极、阴极、电子流与离子迁移。', sourceTitle:'17.2 Galvanic Cells', publisher:'OpenStax', sourceType:'开放教材章节', sourceUrl:'https://openstax.org/books/chemistry-2e/pages/17-2-galvanic-cells' },
    { topicId:'cell', learningGoal:'概述细胞基本结构与遗传信息流；区分 DNA 复制、转录和翻译。', sourceTitle:'15.1 The Genetic Code', publisher:'OpenStax', sourceType:'开放教材章节', sourceUrl:'https://openstax.org/books/biology-2e/pages/15-1-the-genetic-code' },
    { topicId:'ecosystem', learningGoal:'解释食物网中的能量传递，并区分能量流动与物质循环。', sourceTitle:'46.2 Energy Flow through Ecosystems', publisher:'OpenStax', sourceType:'开放教材章节', sourceUrl:'https://openstax.org/books/biology-2e/pages/46-2-energy-flow-through-ecosystems' },
    { topicId:'algorithms', learningGoal:'分析时间与空间复杂度；解释输入规模、数据结构和算法成本的关系。', sourceTitle:'Data and Algorithm Analysis — OpenDSA', publisher:'Virginia Tech OpenDSA', sourceType:'开放交互教材', sourceUrl:'https://opendsa-server.cs.vt.edu/OpenDSA/Books/Catalog/html/AAIntro.html' },
    { topicId:'ml', learningGoal:'区分训练集、验证集和测试集；识别数据泄漏、过拟合与模型评估风险。', sourceTitle:'Getting Started — scikit-learn', publisher:'scikit-learn project', sourceType:'官方软件文档', sourceUrl:'https://scikit-learn.org/stable/getting_started' },
    { topicId:'climate', learningGoal:'区分天气与气候统计特征；解释基准期、自然变率、长期趋势和不确定性。', sourceTitle:'Climate Change — NASA Science', publisher:'NASA', sourceType:'政府科学资料', sourceUrl:'https://science.nasa.gov/climate-change/' },
    { topicId:'remote', learningGoal:'说明遥感数据的空间、光谱和时间信息；识别观测时间与影像质量限制。', sourceTitle:'NASA Worldview — satellite imagery discovery', publisher:'NASA Earthdata', sourceType:'地球观测数据平台', sourceUrl:'https://worldview.earthdata.nasa.gov/' },
    { topicId:'materials', learningGoal:'解释材料成分、原子结构、微观组织与宏观性能的关联。', sourceTitle:'Atomic Scale Structure of Materials', publisher:'University of Cambridge DoITPoMS', sourceType:'大学教学资源', sourceUrl:'https://www.doitpoms.ac.uk/tlplib/atomic-scale-structure/index.php' },
    { topicId:'systems', learningGoal:'定义系统输入、状态、输出和扰动；理解反馈、动态响应与稳定性。', sourceTitle:'Systems and Controls — Course Home, Lecture Notes and Assignments', publisher:'MIT OpenCourseWare', sourceType:'大学开放课程', sourceUrl:'https://ocw.mit.edu/courses/2-04a-systems-and-controls-spring-2013/' },
    { topicId:'solar', learningGoal:'解释行星系统的结构与观测证据；记录动态天体数据的参考日期和来源。', sourceTitle:'About the Planets — NASA Science', publisher:'NASA', sourceType:'政府科学资料', sourceUrl:'https://science.nasa.gov/solar-system/planets/' },
    { topicId:'stars', learningGoal:'解释恒星质量与演化路径的关系；识别恒星生命周期阶段及模型限制。', sourceTitle:'Stars — NASA Science', publisher:'NASA', sourceType:'政府科学资料', sourceUrl:'https://science.nasa.gov/universe/stars/' }
  ].map(item => Object.freeze(Object.assign({}, item, {
    sourceCheckedAt: SOURCE_CHECKED_AT,
    contentVersion: CONTENT_VERSION,
    reviewStatus: 'review-needed',
    reviewedAt: null,
    reviewer: null,
    reviewNote: '已登记参考来源，但本平台正文、例题和练习尚未完成逐项人工审校。来源链接不等于内容已核验。'
  })));
  const allowedHosts = new Set([
    'openstax.org','opendsa-server.cs.vt.edu','scikit-learn.org',
    'science.nasa.gov','worldview.earthdata.nasa.gov',
    'www.doitpoms.ac.uk','ocw.mit.edu'
  ]);
  const byId = new Map(entries.map(entry => [entry.topicId, entry]));
  function validate(records) {
    const items = records === undefined ? entries : records;
    if (!Array.isArray(items)) return { valid:false, errors:['records-not-array'] };
    const errors = [];
    const ids = new Set();
    items.forEach((item,index) => {
      const prefix = 'entry-' + index + ':';
      if (!item || typeof item !== 'object') { errors.push(prefix+'not-object'); return; }
      if (typeof item.topicId !== 'string' || !/^[a-z0-9-]{2,40}$/.test(item.topicId)) errors.push(prefix+'topic-id-invalid');
      else if (ids.has(item.topicId)) errors.push(prefix+'topic-id-duplicate');
      else ids.add(item.topicId);
      ['learningGoal','sourceTitle','publisher','sourceType','contentVersion'].forEach(key => {
        if (typeof item[key] !== 'string' || !item[key].trim()) errors.push(prefix+key+'-missing');
      });
      if (item.sourceCheckedAt !== SOURCE_CHECKED_AT) errors.push(prefix+'source-check-date-invalid');
      try {
        const url = new URL(item.sourceUrl);
        if (url.protocol !== 'https:' || !allowedHosts.has(url.hostname)) errors.push(prefix+'source-url-not-allowlisted-https');
      } catch (_) { errors.push(prefix+'source-url-invalid'); }
      if (!['review-needed','reviewed'].includes(item.reviewStatus)) errors.push(prefix+'review-status-invalid');
      if (item.reviewStatus === 'reviewed') {
        if (typeof item.reviewer !== 'string' || !item.reviewer.trim()) errors.push(prefix+'reviewer-required');
        if (!item.reviewedAt || !Number.isFinite(Date.parse(item.reviewedAt))) errors.push(prefix+'reviewed-at-required');
      } else if (item.reviewer !== null || item.reviewedAt !== null) {
        errors.push(prefix+'unreviewed-entry-has-review-identity');
      }
    });
    return { valid:errors.length===0, errors, count:items.length };
  }
  root.PennyScienceEvidence = Object.freeze({
    sourceCheckedAt:SOURCE_CHECKED_AT,
    contentVersion:CONTENT_VERSION,
    entries:Object.freeze(entries),
    get:topicId => byId.get(topicId) || null,
    validate
  });
})(typeof window !== 'undefined' ? window : globalThis);
