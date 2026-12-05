"use client";

import { useMemo } from "react";
import Link from "next/link";
import Poster from "@/components/Poster";
import { posterSrc } from "@/lib/ui";
import type { CandidateTheme } from "@/lib/store";
import { recommendForQuiz, type QuizRec, type QuizValues } from "@/lib/quiz";
import { districtFromText, regionFromText } from "@/lib/region";
import { openStatus, shortRule } from "@/lib/booking-open";
import { CHIP } from "@/lib/ui";
import { brandOf } from "@/lib/cafe";
import { ANYWHERE } from "@/lib/recap/data";
import s from "./recap.module.css";

// 영수증 아래 추천. 결과 화면을 길게 늘이지 않게 한 줄짜리 카드로 3개 + 단골 브랜드 2개.
// 누르면 테마 상세(?from=recap) → 예약 클릭이 'recap' 으로 집계된다.
// 카드마다 다음 예약 오픈(있으면), 맨 아래는 테마 찾기(지역·브랜드·조건)로 잇는 칩.
export default function RecapRecs({
  catalog,
  values,
  played,
  place,
  brand,
  nick,
  typeTitle,
}: {
  catalog: CandidateTheme[];
  values: QuizValues;
  played: string[];
  place: string;
  brand: string | null;
  nick: string; // 쫄보도 별칭
  typeTitle: string;
}) {
  const { title, recs, brandRecs } = useMemo(() => {
    const local = place === ANYWHERE ? catalog : catalog.filter((c) => districtFromText(c.cafe) === place);
    let list: QuizRec[] = spread(recommendForQuiz(local, values, played, { limit: 12 }).recs);
    let where = place === ANYWHERE ? "" : `${place} 출몰 `;
    if (list.length < 3 && place !== ANYWHERE) {
      list = spread(recommendForQuiz(catalog, values, played, { limit: 12 }).recs);
      where = "";
    }
    const shown = new Set(list.map((r) => r.id));
    const mine = brand ? catalog.filter((c) => brandOf(c.cafe) === brand) : [];
    const brandRecs = mine.length
      ? recommendForQuiz(mine, values, played, { limit: 4 }).recs.filter((r) => !shown.has(r.id)).slice(0, 2)
      : [];
    return { title: `${where}${nick} ${typeTitle}에게 딱 맞는 안 해본 방`, recs: list, brandRecs };
  }, [catalog, values, played, place, brand, nick, typeTitle]);

  if (!recs.length) return null;
  return (
    <section className={`mx-auto max-w-[400px] ${s.fadeUp}`} style={{ animationDelay: "1.9s" }}>
      <p className="text-[12px] font-extrabold text-candy">영수증 뒷면 · 다음 방 처방전</p>
      <h2 className="mt-1 font-display text-[19px] leading-snug [word-break:keep-all]">{title}</h2>
      <ul className="mt-3 space-y-2.5">
        {recs.map((r, i) => (
          <Row key={r.id} rec={r} rank={i + 1} reason={reasonFor(recs, i)} />
        ))}
      </ul>
      {brandRecs.length > 0 && (
        <>
          <h3 className="mt-6 font-display text-[16px]">단골 {brand}에서 아직 안 해본 방</h3>
          <ul className="mt-2 space-y-2.5">
            {brandRecs.map((r, i) => (
              <Row key={r.id} rec={r} reason={reasonFor(brandRecs, i)} />
            ))}
          </ul>
        </>
      )}
      <ExploreMore place={place} brand={brand} />
    </section>
  );
}

// 테마 찾기로 이어 가기: 서식지의 시/도 → 지역 페이지, 단골 브랜드 → 브랜드 페이지, 그리고 조건·취향
function ExploreMore({ place, brand }: { place: string; brand: string | null }) {
  const region = place === ANYWHERE ? null : regionFromText(place);
  const links = [
    region && { href: `/region/${encodeURIComponent(region)}`, label: `📍 ${region} 테마 전체` },
    brand && { href: `/cafe/${encodeURIComponent(brand)}`, label: `🏠 ${brand} 테마 전체` },
    { href: "/best", label: "🎯 조건·취향으로 더 찾기" },
  ].filter(Boolean) as { href: string; label: string }[];
  return (
    <div className="mt-5">
      <p className="mb-2 text-[12px] font-bold text-cream/55">더 둘러보기</p>
      <ul className="flex flex-wrap gap-1.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className={CHIP}>
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// 다음 예약 오픈 한 줄(공식 확인된 booking_open 이 있을 때만). 홈 "오늘 예약 열리는 방"과 같은 규칙.
function OpenLine({ raw }: { raw?: string }) {
  if (!raw) return null;
  const st = openStatus(raw, new Date());
  if (!st) return null;
  const text = st.next ? `🔓 다음 오픈 ${st.next.when}${st.approx ? "쯤" : ""}` : st.wide ? "🔓 예약 넉넉" : `🔓 ${shortRule(raw)}`;
  return <p className="mt-0.5 truncate text-[12px] font-bold text-candy">{text}</p>;
}

// 같은 브랜드만 줄줄이 나오지 않게: 브랜드마다 1개씩 먼저, 모자라면 나머지로 3개
function spread(list: QuizRec[], n = 3): QuizRec[] {
  const seen = new Set<string>();
  const first = list.filter((r) => {
    const b = brandOf(r.cafe);
    if (seen.has(b)) return false;
    seen.add(b);
    return true;
  });
  return [...first, ...list.filter((r) => !first.includes(r))].slice(0, n);
}

// 카드마다 같은 이유가 반복되지 않게, 앞 카드에서 안 쓴 이유부터
function reasonFor(list: QuizRec[], i: number): string | undefined {
  const used = new Set<string>();
  for (let k = 0; k < i; k++) {
    const r = list[k].reasons?.find((x) => !used.has(x));
    if (r) used.add(r);
  }
  return list[i].reasons?.find((x) => !used.has(x)) ?? list[i].reasons?.[0];
}

function Row({ rec, rank, reason }: { rec: QuizRec; rank?: number; reason?: string }) {
  const meta = [rec.genre, rec.timeLimit ? `${rec.timeLimit}분` : "", rec.price ? `${rec.price.toLocaleString()}원` : ""].filter(Boolean).join(" · ");
  return (
    <li>
      <Link
        href={`/theme/${rec.id}?from=recap`}
        className="rough flex items-center gap-3 rounded-2xl border-[2px] border-edge bg-panel p-2.5 shadow-[3px_3px_0_0_#1D1D1D] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_#1D1D1D]"
      >
        <div className="relative w-[62px] shrink-0">
          <Poster src={posterSrc(rec.posterUrl)} name={rec.name} genre={rec.genre} />
          {rank && (
            <span className="absolute -left-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border-[2px] border-edge bg-candy font-display text-[12px]">
              {rank}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-extrabold">{rec.name}</p>
          <p className="truncate text-[12px] text-cream/60">{rec.cafe}</p>
          {meta && <p className="truncate text-[12px] text-cream/60">{meta}</p>}
          {reason && <p className="mt-0.5 truncate text-[12.5px] font-bold text-cream/85">✓ {reason}</p>}
          <OpenLine raw={rec.bookingOpen} />
        </div>
        <span className="shrink-0 pr-1 text-[13px] font-extrabold text-cream/50" aria-hidden>
          ›
        </span>
      </Link>
    </li>
  );
}
