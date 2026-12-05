"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { md, todayOpening, type TodayOpening } from "@/lib/booking-open";
import Poster from "@/components/Poster";
import ReserveLink from "@/components/ReserveLink";
import { posterSrc } from "@/lib/ui";

export type OpenCafe = {
  cafe: string;
  brand: string;
  rule: string;
  count: number;
  themes: { id: string; name: string; genre: string; poster: string | null }[];
  reserve: { url: string; themeId: string; themeName: string } | null;
};

const SHOW = 6;

export default function HomeOpensTodayClient({ cafes }: { cafes: OpenCafe[] }) {
  const [now, setNow] = useState<Date | null>(null);
  const [all, setAll] = useState(false);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  if (!now) return null;

  const list = cafes
    .map((c) => ({ c, o: todayOpening(c.rule, now) }))
    .filter((x): x is { c: OpenCafe; o: TodayOpening } => x.o !== null)
    // 곧 열리는 순 → 이미 열린 곳(최근에 열린 순)
    .sort((a, b) =>
      a.o.opened !== b.o.opened ? (a.o.opened ? 1 : -1) : a.o.opened ? b.o.minutes - a.o.minutes : a.o.minutes - b.o.minutes
    );
  if (list.length === 0) return null;
  const shown = all ? list : list.slice(0, SHOW);

  return (
    <section aria-labelledby="home-opens" className="space-y-3">
      <div>
        <h2 id="home-opens" className="text-xl">
          ⏰ 오늘 예약 열리는 방
        </h2>
        <p className="mt-0.5 text-xs font-bold text-cream/50">
          매장 공지의 오픈 규칙으로 계산했어요. 정확한 일정은 각 매장 공식 홈페이지·예약 페이지에서 꼭 확인해 주세요.
        </p>
      </div>

      <ul className="grid gap-2 sm:grid-cols-2">
        {shown.map(({ c, o }) => (
          <li
            key={c.cafe}
            className={`rough flex items-center gap-3 rounded-2xl border-2 border-edge bg-panel p-2.5 sm:p-3 ${o.opened ? "opacity-70" : ""}`}
          >
            <span
              className={`flex w-[68px] shrink-0 flex-col items-center justify-center rounded-xl border-2 border-edge px-1 py-2 text-center ${
                o.opened ? "bg-ink" : "bg-candy text-white"
              }`}
            >
              <span className="text-[11px] font-extrabold leading-none">{o.opened ? "열렸어요" : "오픈"}</span>
              <span className="mt-1 text-[13px] font-extrabold leading-tight [word-break:keep-all]">
                {o.label.replace("오늘 ", "")}
              </span>
            </span>

            <span className="min-w-0 flex-1">
              <Link href={`/cafe/${c.brand}?from=home-opens`} className="block truncate text-[15px] font-extrabold hover:text-candy">
                {c.cafe}
              </Link>
              <span className="block truncate text-[12px] font-bold text-cream/60">
                <b className="text-[#D9772B]">{md(o.date)}</b> 예약 오픈 · 테마 {c.count}개
              </span>
              <span className="mt-1.5 flex gap-1.5">
                {c.themes.map((t) => (
                  <Link key={t.id} href={`/theme/${t.id}?from=home-opens`} className="w-[30px] shrink-0" title={t.name}>
                    <Poster src={posterSrc(t.poster)} name={t.name} genre={t.genre} rounded="rounded" />
                  </Link>
                ))}
              </span>
            </span>

            {c.reserve && (
              <ReserveLink
                href={c.reserve.url}
                themeId={c.reserve.themeId}
                themeName={c.reserve.themeName}
                cafe={c.cafe}
                source="home"
                className="shrink-0 rounded-xl border-2 border-edge px-2.5 py-1.5 text-[12px] font-extrabold transition hover:border-candy hover:text-candy"
              >
                예약 페이지 ↗
              </ReserveLink>
            )}
          </li>
        ))}
      </ul>

      {list.length > SHOW && (
        <button
          onClick={() => setAll((v) => !v)}
          className="w-full rounded-xl py-2 text-sm font-bold text-candy hover:bg-edge/5"
        >
          {all ? "접기" : `${list.length - SHOW}곳 더 보기`}
        </button>
      )}
    </section>
  );
}
