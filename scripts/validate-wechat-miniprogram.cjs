const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..", "miniprogram");
const required = [
  "app.json", "app.js", "app.wxss", "sitemap.json", "utils/content.js", "utils/progress.js", "utils/review.js", "utils/practice-route.js", "utils/visual-lessons.js", "utils/daily-recommendation.cjs",
  "pages/home/index.js", "pages/home/index.wxml", "pages/home/index.wxss",
  "pages/subjects/index.js", "pages/subjects/index.wxml", "pages/subjects/index.wxss",
  "pages/lesson/index.js", "pages/lesson/index.wxml", "pages/lesson/index.wxss",
  "pages/practice/index.js", "pages/practice/index.wxml", "pages/practice/index.wxss",
  "pages/profile/index.js", "pages/profile/index.wxml", "pages/profile/index.wxss"
];
const errors = [];
for (const file of required) {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) errors.push("missing:" + file);
  else if (fs.statSync(full).size === 0) errors.push("empty:" + file);
}

let config;
try {
  config = JSON.parse(fs.readFileSync(path.join(root, "app.json"), "utf8"));
} catch (error) {
  errors.push("app-json-invalid:" + error.message);
}
if (config) {
  if (!Array.isArray(config.pages) || config.pages.length !== 5) errors.push("page-list-invalid");
  for (const page of config.pages || []) {
    for (const ext of [".js", ".wxml", ".wxss"]) {
      if (!fs.existsSync(path.join(root, page + ext))) errors.push("page-asset-missing:" + page + ext);
    }
  }
}

let project;
try {
  project = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "project.config.json"), "utf8"));
  if (project.compileType !== "miniprogram" || project.miniprogramRoot !== "miniprogram/") errors.push("project-config-invalid");
  if (!/^wx[0-9a-f]{16}$/.test(project.appid)) errors.push("appid-format-invalid");
} catch (error) {
  errors.push("project-config-invalid:" + error.message);
}


let reviewModule;
try {
  const moduleRecord = { exports: {} };
  vm.runInNewContext(
    fs.readFileSync(path.join(root, "utils/review.js"), "utf8"),
    { module: moduleRecord, exports: moduleRecord.exports, Set, Number, Date, Math },
    { filename: "miniprogram/utils/review.js", timeout: 1000 }
  );
  reviewModule = moduleRecord.exports;
} catch (error) {
  errors.push("review-module-load-failed:" + error.message);
}

let progressModule;
try {
  const moduleRecord = { exports: {} };
  vm.runInNewContext(
    fs.readFileSync(path.join(root, "utils/progress.js"), "utf8"),
    {
      module: moduleRecord,
      exports: moduleRecord.exports,
      Set,
      Number,
      require: name => {
        if (name === "./review" && reviewModule) return reviewModule;
        throw new Error("Unsupported progress dependency: " + name);
      }
    },
    { filename: "miniprogram/utils/progress.js", timeout: 1000 }
  );
  progressModule = moduleRecord.exports;
} catch (error) {
  errors.push("progress-module-load-failed:" + error.message);
}
if (progressModule) {
  const validIds = new Set(["functions", "motion"]);
  const validQuestionIds = new Set(["functions:0", "motion:0"]);
  const normalized = progressModule.normalizeProgressState({
    completedTopics: ["functions", "unknown", "functions", 7, "motion"],
    attempts: 3,
    lastQuiz: { score: 2 },
    questionReviews: {
      "functions:0": {
        reviewedAt: "2026-12-24T08:00:00.000Z",
        dueAt: "2026-12-25T08:00:00.000Z",
        intervalDays: 1,
        reviewCount: 1,
        lastQuality: 4,
        lastCorrect: true
      },
      "unknown:0": {
        reviewedAt: "2026-12-24T08:00:00.000Z",
        dueAt: "2026-12-25T08:00:00.000Z",
        intervalDays: 1,
        reviewCount: 1,
        lastQuality: 4,
        lastCorrect: true
      }
    }
  }, validIds, validQuestionIds);
  if (JSON.stringify(normalized.completedTopics) !== JSON.stringify(["functions", "motion"])) {
    errors.push("progress-normalization-must-filter-unknown-and-duplicate-topic-ids");
  }
  if (normalized.attempts !== 3 || !normalized.lastQuiz || normalized.lastQuiz.score !== 2) {
    errors.push("progress-normalization-must-preserve-valid-attempt-and-quiz-history");
  }
  if (!normalized.questionReviews["functions:0"] || normalized.questionReviews["unknown:0"]) {
    errors.push("progress-normalization-must-keep-only-valid-question-review-records");
  }
  const visited = progressModule.markLessonVisited(normalized, "motion", "2026-12-25T09:30:00-08:00", validIds, validQuestionIds);
  if (visited.lastLessonId !== "motion" || visited.lastLessonVisitedAt !== "2026-12-25T17:30:00.000Z") {
    errors.push("progress-must-normalize-and-save-last-visited-lesson");
  }
  const invalidVisit = progressModule.normalizeProgressState({
    lastLessonId: "not-a-course",
    lastLessonVisitedAt: "not-a-date"
  }, validIds, validQuestionIds);
  if (invalidVisit.lastLessonId !== "" || invalidVisit.lastLessonVisitedAt !== "") {
    errors.push("progress-must-discard-invalid-recent-lesson-metadata");
  }
  let invalidVisitRejected = false;
  try { progressModule.markLessonVisited(normalized, "unknown", "2026-12-25T17:30:00Z", validIds, validQuestionIds); }
  catch { invalidVisitRejected = true; }
  if (!invalidVisitRejected) errors.push("progress-must-reject-unknown-last-visited-course");
  for (const bad of [null, [], { completedTopics: "functions", attempts: -1 }, { completedTopics: ["unknown"], attempts: 1.5 }]) {
    const result = progressModule.normalizeProgressState(bad, validIds);
    if (result.completedTopics.length !== 0 || result.attempts !== 0) {
      errors.push("progress-normalization-must-recover-malformed-local-state");
      break;
    }
  }
  const homeSource = fs.readFileSync(path.join(root, "pages/home/index.js"), "utf8");
  const profileSource = fs.readFileSync(path.join(root, "pages/profile/index.js"), "utf8");
  if (!homeSource.includes("normalizeProgressState") || !profileSource.includes("normalizeProgressState")) {
    errors.push("home-and-profile-must-share-progress-normalization");
  }
  if (!homeSource.includes("getDueQuestionReviews") || !homeSource.includes("openDueReview") ||
      !profileSource.includes("questionReviews")) {
    errors.push("home-and-profile-must-expose-local-spaced-review-state");
  }
  if (!homeSource.includes("getLesson(state.lastLessonId)") ||
      !homeSource.includes("continueLesson") ||
      !homeSource.includes("continueLabel") ||
      !homeSource.includes("encodeURIComponent(lessonId)")) {
    errors.push("home-must-restore-and-open-the-last-visited-course");
  }
  const homeMarkup = fs.readFileSync(path.join(root, "pages/home/index.wxml"), "utf8");
  if (!homeMarkup.includes("continueLesson.title") ||
      !homeMarkup.includes("resume-card") ||
      !homeMarkup.includes("lastLessonVisitedAt") ||
      !homeMarkup.includes('bindtap="openLesson"')) {
    errors.push("home-must-render-separate-resume-card-with-recent-course-and-visit-time");
  }
  let dailyModule;
  try {
    const moduleRecord = { exports: {} };
    vm.runInNewContext(
      fs.readFileSync(path.join(root, "utils/daily-recommendation.cjs"), "utf8"),
      { module: moduleRecord, exports: moduleRecord.exports, Set, Date, Number, Math, String },
      { filename: "miniprogram/utils/daily-recommendation.cjs", timeout: 1000 }
    );
    dailyModule = moduleRecord.exports;
  } catch (error) {
    errors.push("daily-recommendation-module-load-failed:" + error.message);
  }
  if (!homeSource.includes("selectDailyLesson") || !homeSource.includes("openDailyLesson") ||
      !homeSource.includes("dailyCycleLabel") || !dailyModule ||
      typeof dailyModule.selectDailyLesson !== "function") {
    errors.push("home-must-use-local-daily-course-recommendation-contract");
  } else {
    const dailyFixture = [
      { id: "functions" }, { id: "energy" }, { id: "galvanic" }, { id: "exoplanets" }
    ];
    const first = dailyModule.selectDailyLesson(dailyFixture, ["functions"], "2026-12-25");
    const next = dailyModule.selectDailyLesson(dailyFixture, ["functions"], "2026-12-26");
    if (!first.lesson || !next.lesson || first.lesson.id === "functions" ||
        next.lesson.id === "functions" || first.lesson.id === next.lesson.id ||
        first.mode !== "discover" || first.pendingCount !== 3) {
      errors.push("daily-recommendation-must-rotate-through-incomplete-courses");
    }
    const review = dailyModule.selectDailyLesson(dailyFixture, dailyFixture.map(item => item.id), "2026-12-25");
    if (review.mode !== "review" || review.pendingCount !== 0) {
      errors.push("daily-recommendation-must-fall-back-to-review-after-all-courses-complete");
    }
  }
  if (!homeMarkup.includes("dailyLesson.visualAsset") ||
      !homeMarkup.includes("dailyLesson.objectivePreview") ||
      !homeMarkup.includes("dailyLesson.modeLabel") ||
      !homeMarkup.includes('bindtap="openDailyLesson"')) {
    errors.push("home-must-render-daily-course-image-objective-and-entry");
  }
  if (!reviewModule || typeof reviewModule.nextReviewDate !== "function" ||
      typeof reviewModule.recordQuestionReviews !== "function" ||
      typeof reviewModule.getDueQuestionReviews !== "function") {
    errors.push("review-module-public-contract-incomplete");
  }
}

let catalog;
try {
  const moduleRecord = { exports: {} };
  const source = fs.readFileSync(path.join(root, "utils/content.js"), "utf8");
  vm.runInNewContext(source, { module: moduleRecord, exports: moduleRecord.exports, URL }, {
    filename: "miniprogram/utils/content.js",
    timeout: 1000
  });
  catalog = moduleRecord.exports;
} catch (error) {
  errors.push("lesson-catalog-load-failed:" + error.message);
}
if (catalog) {
  const { domains, lessons, getLesson, getLessonsForDomain, getQuestionCardIds } = catalog;
  if (!Array.isArray(domains) || domains.length !== 8) errors.push("domain-count-must-equal-eight");
  if (!lessons || Object.keys(lessons).length !== 25) errors.push("expected-25-structured-lessons");
  const questionCardIds = typeof getQuestionCardIds === "function" ? getQuestionCardIds() : [];
  if (questionCardIds.length !== 100 || new Set(questionCardIds).size !== 100) {
    errors.push("question-card-ids-must-cover-100-unique-native-questions");
  }

  const expectedDomainLessonCounts = { math:3, physics:3, chemistry:4, life:3, computing:3, earth:3, engineering:3, astronomy:3 };
  for (const [domainId, expectedCount] of Object.entries(expectedDomainLessonCounts)) {
    const actualCount = getLessonsForDomain(domainId).length;
    if (actualCount !== expectedCount) errors.push("domain-lesson-count-mismatch:" + domainId + ":" + actualCount);
  }
  const requiredExpandedIds = ["calculus","energy","circuits","kinetics","ecosystem","evolution","ml","data-structures","remote","hydrology","materials","fuelcell","stars","exoplanets"];
  for (const id of requiredExpandedIds) if (!lessons || !lessons[id]) errors.push("expanded-lesson-missing:" + id);
  const domainIds = new Set();
  for (const domain of domains || []) {
    if (!domain || typeof domain.id !== "string" || !domain.id) {
      errors.push("domain-id-invalid");
      continue;
    }
    if (domainIds.has(domain.id)) errors.push("domain-id-duplicate:" + domain.id);
    domainIds.add(domain.id);
    if (domain.available !== true) errors.push("domain-not-available:" + domain.id);
    if (!Array.isArray(domain.topics) || domain.topics.length === 0) errors.push("domain-topics-missing:" + domain.id);
    if (Array.isArray(domain.topics) && new Set(domain.topics).size !== domain.topics.length) errors.push("domain-topics-duplicate:" + domain.id);
    if (Array.isArray(domain.topics) && domain.topics.length !== getLessonsForDomain(domain.id).length) errors.push("domain-topic-course-count-mismatch:" + domain.id);
    if (typeof domain.topicSummary !== "string" || !domain.topicSummary.trim()) errors.push("domain-summary-missing:" + domain.id);
    if (typeof getLessonsForDomain !== "function" || getLessonsForDomain(domain.id).length === 0) {
      errors.push("domain-has-no-native-lesson:" + domain.id);
    }
  }

  const allowedHosts = new Set([
    "openstax.org",
    "opendsa-server.cs.vt.edu",
    "science.nasa.gov",
    "ocw.mit.edu",
    "scikit-learn.org",
    "opendsa.cs.vt.edu",
    "worldview.earthdata.nasa.gov",
    "www.usgs.gov",
    "www.doitpoms.ac.uk",
    "www.energy.gov"
  ]);
  for (const [key, lesson] of Object.entries(lessons || {})) {
    if (!lesson || lesson.id !== key) errors.push("lesson-id-mismatch:" + key);
    if (!domainIds.has(lesson.domainId)) errors.push("lesson-domain-unknown:" + key);
    if (lesson.reviewStatus !== "review-needed") errors.push("lesson-review-state-must-remain-pending:" + key);
    if (!Array.isArray(lesson.objectives) || lesson.objectives.length < 3 || lesson.objectives.some(value => typeof value !== "string" || value.length < 8)) {
      errors.push("lesson-objectives-incomplete:" + key);
    }
    if (!Array.isArray(lesson.sections) || lesson.sections.length < 3 || lesson.sections.some(section => !section || !section.title || !section.body || section.body.length < 40)) {
      errors.push("lesson-sections-incomplete:" + key);
    }
    if (typeof lesson.example !== "string" || lesson.example.length < 40) errors.push("lesson-example-missing:" + key);
    if (typeof lesson.activity !== "string" || lesson.activity.length < 40) errors.push("lesson-activity-missing:" + key);
    if (!lesson.visual || typeof lesson.visual.title !== "string" || !lesson.visual.title ||
        typeof lesson.visual.caption !== "string" || !lesson.visual.caption ||
        !Array.isArray(lesson.visual.steps) || lesson.visual.steps.length < 3) {
      errors.push("lesson-visual-flow-incomplete:" + key);
    }
    if (!lesson.source || typeof lesson.source.title !== "string" || !lesson.source.title ||
        typeof lesson.source.publisher !== "string" || !lesson.source.publisher ||
        typeof lesson.source.checkedAt !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(lesson.source.checkedAt)) {
      errors.push("lesson-source-metadata-incomplete:" + key);
    } else {
      try {
        const sourceUrl = new URL(lesson.source.url);
        if (sourceUrl.protocol !== "https:" || !allowedHosts.has(sourceUrl.hostname.toLowerCase())) {
          errors.push("lesson-source-not-allowlisted-https:" + key);
        }
      } catch (error) {
        errors.push("lesson-source-url-invalid:" + key);
      }
    }
    if (!lesson.quiz || typeof lesson.quiz.prompt !== "string" || !lesson.quiz.prompt ||
        !Array.isArray(lesson.quiz.options) || lesson.quiz.options.length !== 4 ||
        !Number.isInteger(lesson.quiz.answer) || lesson.quiz.answer < 0 || lesson.quiz.answer >= lesson.quiz.options.length ||
        typeof lesson.quiz.feedback !== "string" || lesson.quiz.feedback.length < 20) {
      errors.push("lesson-formative-quiz-incomplete:" + key);
    }
    const questions = lesson.quiz && Array.isArray(lesson.quiz.questions) ? lesson.quiz.questions : [];
    if (questions.length !== 4) errors.push("lesson-must-have-four-practice-questions:" + key);
    const questionPrompts = new Set();
    for (const [index, question] of questions.entries()) {
      if (!question || typeof question.prompt !== "string" || question.prompt.length < 8 ||
          questionPrompts.has(question.prompt) ||
          !Array.isArray(question.options) || question.options.length !== 4 ||
          question.options.some(option => typeof option !== "string" || !option.trim()) ||
          !Number.isInteger(question.answer) || question.answer < 0 || question.answer >= question.options.length ||
          typeof question.feedback !== "string" || question.feedback.length < 20) {
        errors.push("lesson-practice-question-invalid:" + key + ":" + index);
      }
      if (question && typeof question.prompt === "string") questionPrompts.add(question.prompt);
    }
    if (questions[0] && (lesson.quiz.prompt !== questions[0].prompt ||
        lesson.quiz.answer !== questions[0].answer ||
        JSON.stringify(lesson.quiz.options) !== JSON.stringify(questions[0].options) ||
        lesson.quiz.feedback !== questions[0].feedback)) {
      errors.push("lesson-first-practice-question-compatibility-mismatch:" + key);
    }
  }
  if (typeof getLesson !== "function" || getLesson("unknown-mini-program-course") !== null) {
    errors.push("unknown-lesson-must-not-fall-back-to-an-unrelated-course");
  }
  let visualModule;
  try {
    const visualRecord = { exports: {} };
    const visualSource = fs.readFileSync(path.join(root, "utils/visual-lessons.js"), "utf8");
    vm.runInNewContext(visualSource, {
      module: visualRecord,
      exports: visualRecord.exports,
      Object
    }, { filename: "miniprogram/utils/visual-lessons.js", timeout: 1000 });
    visualModule = visualRecord.exports;
  } catch (error) {
    errors.push("visual-lesson-module-load-failed:" + error.message);
  }
  if (visualModule) {
    const visualIds = visualModule.getVisualLessonIds();
    if (visualIds.length !== Object.keys(lessons).length) errors.push("visual-lesson-count-must-match-course-count");
    for (const lessonId of Object.keys(lessons)) {
      const visual = visualModule.getVisualLesson(lessonId);
      if (!visual || !Array.isArray(visual.steps) || visual.steps.length !== 3) {
        errors.push("course-visual-lesson-missing-or-not-three-stage:" + lessonId);
        continue;
      }
      const assetPath = path.resolve(root, "pages/lesson", visual.asset);
      const expectedPath = path.resolve(root, "assets/visuals", lessonId + ".svg");
      if (assetPath !== expectedPath || !fs.existsSync(assetPath)) {
        errors.push("course-visual-svg-asset-missing-or-invalid:" + lessonId);
        continue;
      }
      const svg = fs.readFileSync(assetPath, "utf8");
      if (!svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="760" height="340"') ||
          !svg.includes('viewBox="0 0 760 340"') ||
          /<style\b|<script\b|<foreignObject\b|(?:href|src)\s*=\s*["']https?:\/\//i.test(svg) ||
          !svg.includes("<title>") || !svg.includes("<desc>")) {
        errors.push("course-visual-svg-must-be-self-contained-and-accessible:" + lessonId);
      }
      if (!visual.title || !visual.alt || !visual.caption || !visual.relation ||
          visual.steps.some(step => !step.title || !step.note)) {
        errors.push("course-visual-metadata-incomplete:" + lessonId);
      }
    }
    if (visualModule.getVisualLesson("not-a-course") !== null) errors.push("unknown-visual-course-must-return-null");
  }
}

const subjectsWxml = fs.existsSync(path.join(root, "pages/subjects/index.wxml"))
  ? fs.readFileSync(path.join(root, "pages/subjects/index.wxml"), "utf8") : "";
const subjectsJs = fs.existsSync(path.join(root, "pages/subjects/index.js"))
  ? fs.readFileSync(path.join(root, "pages/subjects/index.js"), "utf8") : "";
if (!subjectsWxml.includes('wx:for="{{domain.lessons}}"') ||
    !subjectsWxml.includes("lesson.objectivePreview") ||
    !subjectsWxml.includes("lesson.visualTitle") ||
    !subjectsWxml.includes("lesson.sourcePublisher") ||
    !subjectsWxml.includes('bindtap="openLesson"') ||
    subjectsJs.includes("showActionSheet")) {
  errors.push("subjects-page-must-browse-real-course-cards-without-hiding-lessons-in-action-sheet");
}
let subjectDefinition;
const subjectToasts = [];
const navigations = [];
try {
  const subjectsSource = fs.readFileSync(path.join(root, "pages/subjects/index.js"), "utf8");
  vm.runInNewContext(subjectsSource, {
    Page: definition => { subjectDefinition = definition; },
    require: name => {
      if (name === "../../utils/content" && catalog) return catalog;
      if (name === "../../utils/progress" && progressModule) return progressModule;
      throw new Error("Unsupported subjects-page dependency: " + name);
    },
    wx: {
      getStorageSync: key => key === "penny_mini_progress_v1" ? { completedTopics: ["functions"] } : null,
      showToast: value => subjectToasts.push(value),
      navigateTo: value => navigations.push(value)
    },
    Date,
    Set
  }, { filename: "miniprogram/pages/subjects/index.js", timeout: 1000 });
  if (!subjectDefinition) throw new Error("subjects page was not registered");
  const subjectPage = {
    ...subjectDefinition,
    data: { ...subjectDefinition.data },
    setData(patch) { this.data = { ...this.data, ...patch }; }
  };
  subjectPage.onShow();
  const displayedLessons = (subjectPage.data.domains || []).reduce((sum, domain) => sum + domain.lessons.length, 0);
  if (subjectPage.data.domains.length !== 8 || displayedLessons !== 25 ||
      subjectPage.data.lessonTotal !== 25 || subjectPage.data.questionTotal !== 100) {
    errors.push("subjects-page-must-render-all-eight-domains-and-25-lessons");
  }
  const math = subjectPage.data.domains.find(domain => domain.id === "math");
  if (!math || math.completedCount !== 1 ||
      !math.lessons.some(lesson => lesson.id === "functions" && lesson.completed) ||
      !math.lessons.some(lesson => lesson.id === "statistics" && lesson.objectivePreview && lesson.visualTitle && lesson.questionCount === 4 && lesson.sourcePublisher)) {
    errors.push("subjects-page-must-render-content-previews-and-current-device-progress");
  }
  subjectPage.onSearchInput({ detail: { value: "functions" } });
  if (subjectPage.data.visibleLessonCount !== 1 ||
      subjectPage.data.domains.length !== 1 ||
      subjectPage.data.domains[0].lessons[0].id !== "functions") {
    errors.push("subjects-page-search-must-match-course-identifiers-and-return-one-course");
  }
  subjectPage.clearFilters();
  subjectPage.selectProgressFilter({ currentTarget: { dataset: { id: "completed" } } });
  if (subjectPage.data.visibleLessonCount !== 1 ||
      !subjectPage.data.domains[0].lessons.every(lesson => lesson.completed)) {
    errors.push("subjects-page-progress-filter-must-show-only-completed-courses");
  }
  subjectPage.selectProgressFilter({ currentTarget: { dataset: { id: "incomplete" } } });
  if (subjectPage.data.visibleLessonCount !== 24 ||
      subjectPage.data.domains.some(domain => domain.lessons.some(lesson => lesson.completed))) {
    errors.push("subjects-page-progress-filter-must-exclude-completed-courses");
  }
  subjectPage.clearFilters();
  subjectPage.selectDomain({ currentTarget: { dataset: { id: "physics" } } });
  if (subjectPage.data.visibleLessonCount !== 3 ||
      subjectPage.data.domains.length !== 1 ||
      subjectPage.data.domains[0].id !== "physics") {
    errors.push("subjects-page-domain-filter-must-isolate-selected-domain");
  }
  subjectPage.onSearchInput({ detail: { value: "no-such-course-2026" } });
  if (subjectPage.data.visibleLessonCount !== 0 || subjectPage.data.hasResults !== false) {
    errors.push("subjects-page-empty-search-must-show-empty-state");
  }
  subjectPage.clearFilters();
  if (subjectPage.data.visibleLessonCount !== 25 ||
      subjectPage.data.hasResults !== true ||
      subjectPage.data.hasActiveFilters !== false) {
    errors.push("subjects-page-clear-filters-must-restore-all-25-courses");
  }
  const subjectsUpdatedWxml = fs.readFileSync(path.join(root, "pages/subjects/index.wxml"), "utf8");
  if (!subjectsUpdatedWxml.includes('bindinput="onSearchInput"') ||
      !subjectsUpdatedWxml.includes('bindtap="selectDomain"') ||
      !subjectsUpdatedWxml.includes('bindtap="selectProgressFilter"') ||
      !subjectsUpdatedWxml.includes("empty-state")) {
    errors.push("subjects-page-must-render-search-domain-progress-and-empty-state-controls");
  }
  subjectPage.openLesson({ currentTarget: { dataset: { id: "fuelcell" } } });
  if (navigations.length !== 1 || navigations[0].url !== "/pages/lesson/index?id=fuelcell") {
    errors.push("subjects-page-must-open-the-selected-course");
  }
  subjectPage.openLesson({ currentTarget: { dataset: { id: "unknown" } } });
  if (subjectToasts.length !== 1) errors.push("subjects-page-must-reject-unknown-course-ids");
} catch (error) {
  errors.push("subjects-page-catalog-runtime-failed:" + error.message);
}

const lessonPageSource = fs.readFileSync(path.join(root, "pages/lesson/index.js"), "utf8");
if (lessonPageSource.includes('getLesson(options.id || "functions")')) {
  errors.push("lesson-page-must-not-fallback-missing-route-IDs-to-an-unrelated-course");
}
let lessonPageDefinition;
const lessonRouteCalls = { writes: [], toasts: [] };
const lessonRouteFixture = {
  id: "functions",
  quiz: { questions: [{ prompt: "fixture" }] },
  source: { url: "https://openstax.org/books/precalculus-2e/pages/preface" }
};
try {
  vm.runInNewContext(lessonPageSource, {
    Page(value) { lessonPageDefinition = value; },
    require(name) {
      if (name === "../../utils/content") {
        return {
          lessons: { functions: lessonRouteFixture },
          getLesson(id) { return id === "functions" ? lessonRouteFixture : null; },
          getQuestionCardIds() { return ["functions:0"]; }
        };
      }
      if (name === "../../utils/progress") {
        return {
          normalizeProgressState() { return { completedTopics: [] }; },
          markLessonVisited(state, id, visitedAt) { return { ...state, lastLessonId: id, lastLessonVisitedAt: visitedAt }; }
        };
      }
      if (name === "../../utils/visual-lessons") {
        return { getVisualLesson(id) { return id === "functions" ? { steps: [{ title: "stage 1" }, { title: "stage 2" }, { title: "stage 3" }] } : null; } };
      }
      throw new Error("Unexpected lesson route dependency: " + name);
    },
    wx: {
      getStorageSync() { return null; },
      setStorageSync(key, value) { lessonRouteCalls.writes.push({ key, value }); },
      showToast(value) { lessonRouteCalls.toasts.push(value); },
      navigateTo() {},
      setClipboardData() {}
    },
    Date,
    Set,
    Number,
    String,
    encodeURIComponent
  }, { filename: "pages/lesson/index.js", timeout: 1000 });
  const lessonPage = {
    ...lessonPageDefinition,
    data: { ...lessonPageDefinition.data },
    setData(patch) { this.data = { ...this.data, ...patch }; }
  };
  lessonPage.onLoad(undefined);
  if (lessonPage.data.lesson !== null || lessonRouteCalls.writes.length !== 0) {
    errors.push("missing-lesson-route-ID-must-not-record-or-open-a-default-course");
  }
  lessonPage.onLoad({ id: "unknown" });
  if (lessonPage.data.lesson !== null || lessonRouteCalls.writes.length !== 0) {
    errors.push("unknown-lesson-route-ID-must-not-record-a-recent-visit");
  }
  lessonPage.onLoad({ id: "functions" });
  if (lessonPage.data.lesson?.id !== "functions" || lessonRouteCalls.writes.length !== 1) {
    errors.push("valid-lesson-route-ID-must-still-open-and-record-the-visit");
  }
} catch (error) {
  errors.push("lesson-page-route-runtime-failed:" + error.message);
}

const lessonWxml = fs.existsSync(path.join(root, "pages/lesson/index.wxml"))
  ? fs.readFileSync(path.join(root, "pages/lesson/index.wxml"), "utf8") : "";
if (!lessonWxml.includes("visual-lesson-card") || !lessonWxml.includes("visualLesson.asset") ||
    !lessonWxml.includes('bindtap="selectVisualStep"') || !lessonWxml.includes("visualStep.note") ||
    !lessonWxml.includes("source.url") || !lessonWxml.includes("copySource")) {
  errors.push("lesson-page-must-render-visual-flow-and-source-attribution");
}

const practiceRouteSource = fs.readFileSync(path.join(root, "utils/practice-route.js"), "utf8");
let practiceRouteModule;
try {
  const moduleRecord = { exports: {} };
  vm.runInNewContext(practiceRouteSource, {
    module: moduleRecord,
    exports: moduleRecord.exports,
    String,
    Number
  }, { filename: "miniprogram/utils/practice-route.js", timeout: 1000 });
  practiceRouteModule = moduleRecord.exports;
} catch (error) {
  errors.push("practice-route-module-load-failed:" + error.message);
}
const practiceRouteJs = fs.readFileSync(path.join(root, "pages/practice/index.js"), "utf8");
if (!practiceRouteJs.includes("resolvePracticeRoute(options, getLesson)") ||
    practiceRouteJs.includes('options && options.id ? options.id : "functions"')) {
  errors.push("practice-page-must-use-explicit-route-resolution-without-default-course-fallback");
}
if (!practiceRouteModule || typeof practiceRouteModule.resolvePracticeRoute !== "function") {
  errors.push("practice-route-resolver-public-contract-incomplete");
} else {
  const { resolvePracticeRoute } = practiceRouteModule;
  const fixture = { id: "functions", quiz: { questions: [{ prompt: "fixture" }] } };
  const noQuiz = { id: "no-quiz" };
  const resolver = id => id === "functions" ? fixture : id === "no-quiz" ? noQuiz : null;
  if (resolvePracticeRoute({ mode: "due" }, resolver).mode !== "due") {
    errors.push("practice-route-must-preserve-explicit-due-review-mode");
  }
  for (const invalidOptions of [undefined, null, {}, { id: "" }, { id: "   " }, { id: 7 }, "functions"]) {
    const result = resolvePracticeRoute(invalidOptions, resolver);
    if (result.mode !== "invalid" || result.reason !== "missing-id") {
      errors.push("practice-route-must-reject-missing-empty-or-non-string-course-IDs");
      break;
    }
  }
  if (resolvePracticeRoute({ id: "missing-course" }, resolver).reason !== "unknown-lesson") {
    errors.push("practice-route-must-reject-unknown-course-IDs");
  }
  if (resolvePracticeRoute({ id: "no-quiz" }, resolver).reason !== "quiz-unavailable") {
    errors.push("practice-route-must-reject-courses-without-a-quiz");
  }
  const valid = resolvePracticeRoute({ id: " functions " }, resolver);
  if (valid.mode !== "lesson" || valid.lesson.id !== "functions") {
    errors.push("practice-route-must-resolve-valid-trimmed-course-IDs");
  }
}

const practiceWxml = fs.existsSync(path.join(root, "pages/practice/index.wxml"))
  ? fs.readFileSync(path.join(root, "pages/practice/index.wxml"), "utf8") : "";
const practiceJs = fs.existsSync(path.join(root, "pages/practice/index.js"))
  ? fs.readFileSync(path.join(root, "pages/practice/index.js"), "utf8") : "";
if (!practiceWxml.includes("questionIndex") || !practiceWxml.includes("questionCount") ||
    !practiceWxml.includes("nextQuestion") || !practiceWxml.includes("scorePercent") ||
    !practiceWxml.includes("finished")) {
  errors.push("practice-page-must-render-question-progress-and-final-score");
}
if (!practiceJs.includes("nextQuestion()") || !practiceJs.includes("finishPractice(score)") ||
    !practiceJs.includes("attempts: (Number(state.attempts) || 0) + 1")) {
  errors.push("practice-page-must-advance-questions-and-persist-one-session-result");
}
if (!practiceJs.includes("this.sessionResults[this.data.questionIndex] =") ||
    !practiceJs.includes("const reviewItems = (this.sessionResults || [])") ||
    !practiceJs.includes("missedQuestionIndexes: reviewItems.map") ||
    !practiceWxml.includes("本轮错题复盘") ||
    !practiceWxml.includes("你的选择") ||
    !practiceWxml.includes("正确答案") ||
    !practiceWxml.includes("解析") ||
    !practiceWxml.includes("wx:for=\"{{reviewItems}}\"")) {
  errors.push("practice-page-must-render-and-save-wrong-answer-review");
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(
  "WeChat Mini Program verified: " + required.length + " required assets; " +
  catalog.domains.length + " subject domains; " + Object.keys(catalog.lessons).length +
  " structured lessons; source, visual-flow and four-question practice metadata valid."
);
