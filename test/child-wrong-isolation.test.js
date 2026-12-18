// 孩子模式错题隔离（2026-12-18 终检）：legacy 错题归纳（renderWrong）与
// 毕业抽检（graduatedRecheckSection）此前不做 childMode 过滤，通用模式下
// 积累的未核验/非小学错题题干、答案、解析会进入孩子模式 DOM。
// 用真实 legacy-app.js 函数段在 vm 里跑，不复制实现自证。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const src = fs.readFileSync(new URL("../assets/js/legacy-app.js", import.meta.url), "utf8");
function extract(name) {
  const start = src.indexOf("function " + name + "(");
  assert.ok(start >= 0, name + " must exist");
  let depth = 0;
  for (let j = src.indexOf("{", start); j < src.length; j++) {
    if (src[j] === "{") depth++;
    else if (src[j] === "}") { depth--; if (depth === 0) return src.slice(start, j + 1); }
  }
  throw new Error("unbalanced " + name);
}
const code = ["esc","answerText","isRejectedQuestion","isVerifiedQuestion","isChildSafeQuestion",
  "typeLabel","typeBadge","getKnowledge","graduatedRecheckSection","renderWrong"]
  .map(extract).join("\n");

function makeContext(childMode) {
  const sandbox = {
    console,
    LETTERS: ["A","B","C","D"],
    KNOWLEDGE: [],
    questionEvidenceLoadState: "ready",
    questionEvidenceById: {good1:{status:"verified"},bad1:{status:"review-needed"},mid1:{status:"verified"}},
    Q: [
      {id:"good1",level:"小学",category:"行星",type:"single",stem:"GOOD-STEM",options:["a","b"],answer:0,explanation:"GOOD-EXP"},
      {id:"bad1",level:"小学",category:"行星",type:"single",stem:"BAD-UNVERIFIED-STEM",options:["x","y"],answer:1,explanation:"BAD-EXP"},
      {id:"mid1",level:"初中",category:"恒星",type:"single",stem:"MID-STEM",options:["p","q"],answer:0,explanation:"MID-EXP"}
    ],
    state: {childMode, level:"小学", expanded:{"小学|行星":true,"初中|恒星":true}},
    Store: {
      getWrong: () => [
        {id:"bad1",count:2,nextReviewAt:0,correctStreak:0},
        {id:"mid1",count:1,nextReviewAt:0,correctStreak:0},
        {id:"good1",count:1,nextReviewAt:0,correctStreak:0}],
      getGraduated: () => [{id:"bad1",nextReviewAt:0,recheckStage:1,graduatedAt:Date.now()}]
    }
  };
  vm.runInNewContext(code, sandbox);
  return sandbox;
}

test("child mode: renderWrong exposes only child-safe questions", () => {
  const html = makeContext(true).renderWrong();
  assert.match(html, /GOOD-STEM/);
  assert.doesNotMatch(html, /BAD-UNVERIFIED-STEM|BAD-EXP|MID-STEM|MID-EXP/);
  assert.match(html, /共 1 道待掌握题/);
});

test("child mode: graduated recheck exposes no unverified stem", () => {
  const html = makeContext(true).graduatedRecheckSection();
  assert.doesNotMatch(html, /BAD-UNVERIFIED-STEM/);
});

test("general mode: renderWrong still shows every wrong question", () => {
  const html = makeContext(false).renderWrong();
  assert.match(html, /BAD-UNVERIFIED-STEM/);
  assert.match(html, /MID-STEM/);
  assert.match(html, /共 3 道待掌握题/);
});
