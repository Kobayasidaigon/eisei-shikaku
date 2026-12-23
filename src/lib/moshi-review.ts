/**
 * 模試の結果から「先に復習する分野」を選ぶ。3サイト(設備・筋トレ・衛生)で同じファイル。
 *
 * 合格基準は総合点だけでなく科目別にもあるので、まず基準に届いていない科目の中から選び、
 * すべて届いていれば全体で正答率がいちばん低い分野を選ぶ。
 * 練習ページが無い分野(消防乙6の鑑別等など模試専用のもの)は、リンク先が無いので選ばない。
 */

export type MoshiSectionStat = {
  label: string;
  start: number;
  count: number;
  passCount: number;
  correct: number;
  ok: boolean;
};

export type MoshiReviewTarget = {
  category: string;
  correct: number;
  total: number;
  /** 基準に届いていない科目。無ければ全科目が基準以上 */
  section?: MoshiSectionStat;
  /** section の中から選べたか。練習ページの無い科目だけが未達なら false */
  inSection: boolean;
};

/** 1分野の出題がこれより少ないときは「目安」と断る */
export const SMALL_SAMPLE = 10;

export function moshiSectionStats(
  questions: readonly { answer: number }[],
  answers: readonly (number | null)[],
  sections: readonly { label: string; start: number; count: number; passCount: number }[] = [],
): MoshiSectionStat[] {
  return sections.map((sec) => {
    let correct = 0;
    for (let i = sec.start; i < sec.start + sec.count; i++) {
      if (answers[i] === questions[i].answer) correct++;
    }
    return { ...sec, correct, ok: correct >= sec.passCount };
  });
}

export function moshiReviewTarget(
  questions: readonly { category: string; answer: number }[],
  answers: readonly (number | null)[],
  sectionStats: readonly MoshiSectionStat[],
  canPractice: (category: string) => boolean,
): MoshiReviewTarget | undefined {
  const weakestIn = (start: number, end: number) => {
    const stats = new Map<string, { correct: number; total: number }>();
    for (let i = start; i < end; i++) {
      const s = stats.get(questions[i].category) ?? { correct: 0, total: 0 };
      s.total++;
      if (answers[i] === questions[i].answer) s.correct++;
      stats.set(questions[i].category, s);
    }
    return [...stats]
      .filter(([category, s]) => s.correct < s.total && canPractice(category))
      .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)[0];
  };

  const unmet = sectionStats
    .filter((s) => !s.ok)
    .sort((a, b) => a.correct / a.passCount - b.correct / b.passCount);
  for (const section of unmet) {
    const hit = weakestIn(section.start, section.start + section.count);
    if (hit) return { category: hit[0], ...hit[1], section, inSection: true };
  }
  const hit = weakestIn(0, questions.length);
  return hit && { category: hit[0], ...hit[1], section: unmet[0], inSection: false };
}
