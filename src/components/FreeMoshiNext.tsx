"use client";

/**
 * 練習問題・一問一答の結果画面に置く、無料の第1回模試への案内。
 *
 * 【2026-12-26】検索から来た人の28日間(11/25〜12/22)では、練習問題を最後まで解いた人が111人、
 *   一問一答が74人いたが、どちらの結果画面にも無料模試へのリンクが無かった。
 *
 * 【計測】free_moshi_impression / free_moshi_click を placement 付きで送る。
 *   遷移先に ?src=<placement> を付け、MoshiExam が moshi_start に placement として載せる
 *   (GA4 のカスタム定義に登録済みの名前が placement なので、そろえる)。
 */

import Link from "next/link";
import { useEffect, useRef } from "react";
import { moshiDefFor } from "@/data/moshi";
import type { CertId } from "@/data/certs";
import type { FreeMoshiPlacement } from "@/lib/free-moshi-src";

function track(name: string, params: Record<string, unknown>) {
  const w = window as unknown as { gtag?: (...args: unknown[]) => void };
  w.gtag?.("event", name, params);
}

export default function FreeMoshiNext({
  certId,
  placement,
  className = "",
}: {
  certId: CertId;
  placement: FreeMoshiPlacement;
  className?: string;
}) {
  const def = moshiDefFor(certId);
  const hasMoshi = !!def;
  const ref = useRef<HTMLElement | null>(null);
  const fired = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || fired.current || !hasMoshi || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (fired.current || !entries.some((e) => e.isIntersecting)) return;
        fired.current = true;
        track("free_moshi_impression", { cert: certId, placement });
        io.disconnect();
      },
      { threshold: 0.5 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [certId, placement, hasMoshi]);

  if (!def) return null;

  return (
    <section ref={ref} className={`rounded-[10px] border border-line bg-surface p-4 text-left ${className}`}>
      <h2 className="text-[14px] font-medium text-ink">本番と同じように、時間を計って試す</h2>
      <p className="mt-1 text-[13px] text-ink-soft leading-relaxed">
        無料の模擬試験 第1回は{def.questionIds.length}問・{def.timeLimitMin}分。終了後に合否
        {def.sections ? "と科目別の判定" : "の判定"}が出ます。途中で閉じても、制限時間内なら続きから再開できます。
      </p>
      <Link
        href={`/${certId}/moshi/?src=${placement}`}
        onClick={() => track("free_moshi_click", { cert: certId, placement })}
        className="mt-3 flex sm:inline-flex min-h-11 items-center justify-center rounded-[8px] border border-ink px-4 py-2 text-[13px] text-ink no-underline transition-colors hover:bg-accent-wash"
      >
        無料の模擬試験を見る →
      </Link>
    </section>
  );
}
