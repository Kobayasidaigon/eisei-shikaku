/**
 * ユーキャン (A8 プログラムID s00000018254001) の広告掲載ルールのうち、
 * コードで機械的に守れるものをまとめたもの。2026-12-11 追加。
 * シカクモン本体(siken リポジトリ src/lib/ucan-policy.ts)と同じ判定。
 *
 *   ◆合格者数や合格率を用いた表記
 *     「資格講座の紹介内容について、合格者数や合格率を用いることを禁止いたします。」
 *
 * 当サイトの合格率は安全衛生技術試験協会の公表値(=試験そのものの実績)で、講座の実績ではない。
 * それでも合格率の数値の直下に講座広告を置けば「合格率を訴求材料にして講座へ送客している」
 * 構図になりうるので、その面にだけユーキャンを出さない(記事は検索の資産なので消さない)。
 *
 *   - タイトル / ディスクリプション / 見出しに合格率系の語がある = 主題が合格率 → 出さない
 *   - 本文で合格率系の語の直後(20字以内)に数値(%・割・ポイント・人)が続く  → 出さない
 *   - 「合格率は年度によって変わる」のような数値を伴わない言及だけ            → 出してよい
 *
 * 判定はスラッグの手書きリストではなく内容で行う。記事を足したときの更新漏れで違反が
 * 復活しないようにするため。
 *
 * 【無料オファーを足すときの注意】
 * ユーキャンの成果は「WEBからの通信講座申込」だけで、資料請求は対象外(否認条件に明記)。
 * data/affiliate.ts の ucanHref に資料請求ページを指定してはならない。
 */

/** 合格率・合格者数に類する語。 */
const PASS_RATE_TERM = "(?:合格率|合格者数|合格実績)";

/** 割合・人数の数値表現 (全角数字・桁区切りを含む)。 */
const RATE_VALUE = "[0-9０-９][0-9０-９,，.．]*\\s*(?:%|％|割|ポイント|人)";

/** 本文用: 合格率系の語の直後(20字以内)に数値が続く = 数値を伴う訴求。 */
const NUMERIC_CLAIM = new RegExp(`${PASS_RATE_TERM}[^。\\n]{0,20}${RATE_VALUE}`);

/** 見出し用: 語が出てくるだけで主題とみなす。 */
const ANY_TERM = new RegExp(PASS_RATE_TERM);

/** HTML タグを落として素のテキストにする。 */
function stripTags(s: string): string {
  return s.replace(/<[^>]*>/g, "");
}

/**
 * ユーキャンの講座広告をこの面に出してよいか。
 * title / description(見出し類)に合格率系の語がある面、または
 * content に数値を伴う合格率・合格者数の表記がある面には出さない。
 */
export function canShowUcanAd(source: {
  title?: string;
  description?: string;
  content?: string;
}): boolean {
  const heading = `${source.title ?? ""}\n${source.description ?? ""}`;
  if (ANY_TERM.test(heading)) return false;
  return !NUMERIC_CLAIM.test(stripTags(source.content ?? ""));
}
