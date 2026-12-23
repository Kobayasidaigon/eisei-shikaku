/**
 * 模試の採点結果を、ページを離れても見直せるように残す。3サイト(設備・筋トレ・衛生)で同じファイル。
 *
 * 結果は MoshiExam の state にしか無かったので、「無料で復習を続ける」などで離れて
 * ブラウザの「戻る」で戻ると消え、開始画面になっていた(2026-12-24 修正)。
 *
 * - 解答(選んだ番号)と採点時刻だけを localStorage に置く。問題文・正解・解説は置かない。
 * - 結果を出した履歴エントリに印を付ける。「戻る」・再読み込みなら印があるので結果をそのまま出し、
 *   別の経路で来たときは開始画面に「前回の結果」として出す。
 */

import type { Question } from "@/data/certs";

export interface SavedResult {
  answers: (number | null)[];
  finishedAt: number;
  elapsedMin: number;
  timeout: boolean;
  /** 紙面の指紋。問題が差し替わったら、古い解答を新しい紙面に当てはめない */
  paper: string;
}

/** 結果を出している履歴エントリの印。y は離れる直前のスクロール位置 */
interface ResultMark {
  at: number;
  y: number;
}

export function paperFingerprint(questions: readonly Question[]): string {
  let h = 5381;
  const s = JSON.stringify(questions.map((q) => [q.id, q.choices, q.answer]));
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function saveResult(key: string, r: SavedResult) {
  try {
    localStorage.setItem(key, JSON.stringify(r));
  } catch {
    /* ignore */
  }
}

export function loadResult(key: string, questions: readonly Question[]): SavedResult | null {
  try {
    const r = JSON.parse(localStorage.getItem(key) ?? "null") as SavedResult | null;
    if (!r || !Array.isArray(r.answers) || r.answers.length !== questions.length) return null;
    if (typeof r.finishedAt !== "number" || typeof r.elapsedMin !== "number") return null;
    return r.paper === paperFingerprint(questions) ? r : null;
  } catch {
    return null;
  }
}

export function readResultMark(): ResultMark | null {
  return (window.history.state as { moshiResult?: ResultMark } | null)?.moshiResult ?? null;
}

/** 今の履歴エントリに印を付ける(null で外す)。URL は変えない */
export function writeResultMark(mark: ResultMark | null) {
  window.history.replaceState({ ...window.history.state, moshiResult: mark ?? undefined }, "");
}
