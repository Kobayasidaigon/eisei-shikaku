// 無料の第1回模試へ、どの結果画面から来たか。URL の ?src= と GA4 の placement で同じ値を使う。
export const FREE_MOSHI_PLACEMENTS = ["quiz_result", "ichimon_result"] as const;
export type FreeMoshiPlacement = (typeof FREE_MOSHI_PLACEMENTS)[number];

/** location.search から読む。知らない値は計測に載せない */
export function freeMoshiPlacementOf(search: string): FreeMoshiPlacement | undefined {
  const src = new URLSearchParams(search).get("src");
  return FREE_MOSHI_PLACEMENTS.find((p) => p === src);
}
