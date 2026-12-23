// =============================================================================
// 模試結果の「科目別の判定」と「先に復習する分野」の判定テスト。
//
//   node scripts/test-moshi-review.mjs
// =============================================================================

import assert from "node:assert/strict";
import { moshiReviewTarget, moshiSectionStats } from "../src/lib/moshi-review.ts";

// 正解はすべて 0。correct で渡した数だけ先頭から正解にする
function paper(parts) {
  const questions = [];
  const answers = [];
  for (const [category, total, correct] of parts) {
    for (let i = 0; i < total; i++) {
      questions.push({ category, answer: 0 });
      answers.push(i < correct ? 0 : 1);
    }
  }
  return { questions, answers };
}
const sections = [
  { label: "法令", start: 0, count: 10, passCount: 4 },
  { label: "基礎", start: 10, count: 5, passCount: 2 },
  { label: "構造", start: 15, count: 15, passCount: 6 },
  { label: "鑑別", start: 30, count: 5, passCount: 3 },
];
const written = { label: "筆記の合計", start: 0, count: 30, passCount: 18 };
const canPractice = (c) => c !== "kanbetsu";
const run = ({ questions, answers }, secs = sections) => {
  const stats = moshiSectionStats(questions, answers, secs);
  return { stats, target: moshiReviewTarget(questions, answers, stats, canPractice) };
};

// 総合21問・科目別もすべて基準以上でも、筆記の合計が17/30なら届いていない
{
  const p = paper([["hourei", 10, 6], ["kiso", 5, 3], ["kouzou", 9, 5], ["tenken", 6, 3], ["kanbetsu", 5, 4]]);
  assert.equal(p.answers.filter((a) => a === 0).length, 21);
  assert.ok(run(p).stats.every((s) => s.ok));
  assert.deepEqual(run(p, [...sections, written]).stats.map((s) => s.ok), [true, true, true, true, false]);
}

// 全体でいちばん低い分野ではなく、基準に届いていない科目の中から選ぶ
{
  const p = paper([["hourei", 10, 10], ["kiso", 5, 1], ["kouzou", 9, 9], ["tenken", 6, 0], ["kanbetsu", 5, 5]]);
  const { target } = run(p);
  assert.equal(target.category, "kiso");
  assert.equal(target.section.label, "基礎");
}

// 練習ページの無い分野は選ばない
{
  const p = paper([["hourei", 10, 8], ["kiso", 5, 5], ["kouzou", 9, 9], ["tenken", 6, 6], ["kanbetsu", 5, 0]]);
  const { target } = run(p);
  assert.equal(target.category, "hourei");
  assert.equal(target.section.label, "鑑別");
  assert.equal(target.inSection, false);
}

// 科目別の基準が無い試験 / 全問正解
{
  const p = paper([["a", 4, 3], ["b", 4, 1]]);
  assert.equal(run(p, []).target.category, "b");
  assert.equal(run(paper([["a", 4, 4]]), []).target, undefined);
}

console.log("OK: 模試結果の判定");
