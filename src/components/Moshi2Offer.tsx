"use client";

/**
 * 第1回模試の結果画面で「次にやること」を2つ並べるカード。
 *   1. 低かった分野を無料の練習問題で復習する
 *   2. 第1回と重複しない第2回(有料)で確かめる
 *
 * 【2026-12-24 改修】それまでは判定の直後、科目別・分野別の結果より先に有料の案内だけを
 *   出していたので、なぜ第2回が要るのかが伝わる前に選ばせていた(28日間で消防甲4は
 *   表示168人→クリック7人)。合格基準と分野別の結果を見せたあとに置き、無料で続ける道も
 *   同じカードに並べる。不合格のときは無料の復習を先に、合格圏のときは第2回を先に出す。
 *   出題数が少ない分野は「目安」と断り、弱点だと決めつけない。
 *
 * 3サイト(設備・筋トレ・衛生)で同じファイル。
 *
 * 【計測】moshi2_offer_impression / moshi2_offer_click は名前も条件も変えていない。
 *   無料の復習を選んだ数は moshi_review_click で数える。
 *   moshi2_offer_click は「内容を見る」と「サンプルを見る」の両方で送る。分けて人数を出すため、
 *   どちらを押したかを moshi2_offer_detail_click / moshi2_offer_sample_click でも送る。
 */

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { CertId } from "@/data/certs";
import { certById } from "@/data/certs";
import { moshi2ProductOf } from "@/data/products";
import {
  daysToNextExam,
  moshi2Verdict,
  trackMoshi2,
  type Moshi2ResultSummary,
} from "@/lib/moshi2-funnel";
import { SMALL_SAMPLE, type MoshiReviewTarget } from "@/lib/moshi-review";

export default function Moshi2Offer({
  certId,
  placement,
  result,
  review,
  scopeNotice,
  className = "",
}: {
  certId: CertId;
  /** GA4 で設置場所を区別する(moshi_result など) */
  placement: string;
  /** 第1回の結果。無ければ判定なしの共通文面になる */
  result: Moshi2ResultSummary;
  /** 先に復習する分野。全問正解なら undefined */
  review?: MoshiReviewTarget & { name: string; href: string };
  /** 第2回に収録していない範囲。あれば有料側の説明に出す */
  scopeNotice?: string;
  className?: string;
}) {
  const product = moshi2ProductOf(certId);
  const cert = certById(certId);
  const ref = useRef<HTMLElement | null>(null);
  const fired = useRef(false);

  const verdict = moshi2Verdict(result);
  const days = daysToNextExam(product?.examDates);
  const params = { cert: certId, placement, verdict, days_to_exam: days ?? undefined };

  useEffect(() => {
    const el = ref.current;
    if (!el || fired.current || !product || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (fired.current || !entries.some((e) => e.isIntersecting)) return;
        fired.current = true;
        trackMoshi2("moshi2_offer_impression", params);
        io.disconnect();
      },
      { threshold: 0.5 }
    );
    io.observe(el);
    return () => io.disconnect();
    // params は毎レンダー新しいオブジェクトになるが、中身は certId/placement/result で決まる
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [certId, placement, product, verdict, days]);

  if (!product || !cert) return null;

  const reviewStep = (
    <div key="review" className="border-t border-line pt-4 mt-4">
      <p className="text-[11px] text-ink-faint tracked mb-1">無料</p>
      <h4 className="text-[14px] font-medium text-ink mb-1.5">
        {review ? `「${review.name}」を復習する` : `${cert.name}の練習問題を続ける`}
      </h4>
      <p className="text-[13px] text-ink-soft leading-relaxed mb-3">
        {result.passed
          ? "練習問題を解き直して、取りこぼしを減らします。"
          : "第1回で間違えた問題をまだ見直していないなら、いまはこちらで十分です。"}
      </p>
      <Link
        href={review?.href ?? `/${certId}/`}
        onClick={() => trackMoshi2("moshi_review_click", params)}
        className="flex sm:inline-flex min-h-11 items-center justify-center border border-ink text-ink rounded-[8px] px-4 py-2 text-[13px] text-center no-underline hover:bg-accent-wash transition-colors"
      >
        無料で復習を続ける →
      </Link>
    </div>
  );

  const paidStep = (
    <div key="paid" className="border-t border-line pt-4 mt-4">
      <p className="text-[11px] text-ink-faint tracked mb-1">
        有料 ¥{product.priceJpy.toLocaleString()}(税込・買い切り)
      </p>
      <h4 className="text-[14px] font-medium text-ink mb-1.5">第2回模擬試験で確かめる</h4>
      <p className="text-[13px] text-ink-soft leading-relaxed mb-3">
        第1回をもう一度受けると、同じ{result.scale}問が出ます。第2回は第1回と1問も重複しない
        {product.questionCount}問です。
        {result.passed
          ? "初めて見る問題でも合格基準に届くかを確かめられます。"
          : "復習したあとに、初めて見る問題でも解けるかを確かめられます。"}
        {scopeNotice}
      </p>
      <div className="flex flex-col sm:flex-row sm:items-center gap-x-4 gap-y-1">
        <Link
          href={`/${certId}/moshi2/?src=result`}
          onClick={() => {
            trackMoshi2("moshi2_offer_click", params);
            trackMoshi2("moshi2_offer_detail_click", params);
          }}
          className="flex sm:inline-flex min-h-11 items-center justify-center bg-ink text-paper rounded-[8px] px-4 py-2 text-[13px] text-center no-underline hover:bg-accent transition-colors"
        >
          第2回模試の内容を見る →
        </Link>
        <Link
          href={`/${certId}/moshi2/#sample`}
          onClick={() => {
            trackMoshi2("moshi2_offer_click", { ...params, target: "sample" });
            trackMoshi2("moshi2_offer_sample_click", params);
          }}
          className="inline-flex min-h-11 items-center justify-center text-[13px] text-ink-soft underline underline-offset-2 hover:text-ink"
        >
          サンプル2問を解説つきで見る
        </Link>
      </div>
    </div>
  );

  return (
    <section
      ref={ref}
      className={`bg-surface border border-accent/40 rounded-[10px] p-5 mb-5 ${className}`}
    >
      {days != null && (
        <p className="text-[12px] text-accent-ink tabular mb-1.5">
          {cert.name} 本試験まで あと{days}日
        </p>
      )}
      <h3 className="font-serif text-[17px] font-medium text-ink mb-2 leading-snug">次にやること</h3>
      {review && (
        <p className="text-[13px] text-ink-soft leading-relaxed">
          {review.section &&
            `「${review.section.label}」が基準に届いていません(${review.section.correct}/${review.section.count}問、基準${review.section.passCount}問)。`}
          {review.section &&
            !review.inSection &&
            "この科目は練習問題が無いので、下の全問詳解で見直してください。"}
          {!(review.inSection && review.section?.count === review.total) &&
            `${review.inSection ? "その中で" : review.section ? "練習問題で" : ""}先に復習するなら「${review.name}」(${review.correct}/${review.total}問正解)です。`}
          {review.total < SMALL_SAMPLE && `${review.total}問だけの結果なので、目安として見てください。`}
        </p>
      )}
      {result.passed ? [paidStep, reviewStep] : [reviewStep, paidStep]}
    </section>
  );
}
