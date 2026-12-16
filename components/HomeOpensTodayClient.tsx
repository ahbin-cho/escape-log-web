"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { md, todayOpening, type TodayOpening } from "@/lib/booking-open";
import Poster from "@/components/Poster";
import ReserveLink from "@/components/ReserveLink";
import { posterSrc } from "@/lib/ui";

export type OpenCafe = {
  cafe: string;
  brand: string;
  area: string; // 동네(강남·홍대·수원…) 없으면 시도
  rule: string;
  count: number;
  themes: { id: string; name: string; genre: string; poster: string | null }[];
  reserve: { url: string; themeId: string; themeName: string } | null;
};

const SHOWN = 3;

type Item = { c: OpenCafe; o: TodayOpening };
type Slot = { minutes: number; label: string; opened: boolean; items: Item[] };

// 한국 시간 지금 몇 분(0~1439)
function kstMinutes(now: Date): number {
  const t = new Date(now.getTime() + 9 * 3600_000);
  return t.getUTCHours() * 60 + t.getUTCMinutes();
}

function left(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}시간 ${m}분` : `${m}분`;
}

// 홈 "오늘 예약 열리는 방": 오픈 시각별로 묶어 칩으로 고르고, 매장은 포스터 카드로 가로 스크롤.
export default function HomeOpensTodayClient({ cafes }: { cafes: OpenCafe[] }) {
  const [now, setNow] = useState<Date | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [area, setArea] = useState<string | null>(null);
  const [all, setAll] = useState(false); // 처음엔 곧 열리는 3곳만, "모두 보기"를 누르면 동네·시각으로 고르기
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  // 오늘 열리는 매장 전체(지역 칩 숫자용)
  const today = useMemo<Item[]>(() => {
    if (!now) return [];
    return cafes
      .map((c) => ({ c, o: todayOpening(c.rule, now) }))
      .filter((x): x is Item => x.o !== null);
  }, [cafes, now]);

  const areas = useMemo(() => {
    const m = new Map<string, number>();
    for (const { c } of today) m.set(c.area, (m.get(c.area) ?? 0) + 1);
    return [...m.entries()].filter(([k]) => k !== "기타").sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko"));
  }, [today]);

  const slots = useMemo<Slot[]>(() => {
    const map = new Map<string, Slot>();
    for (const { c, o } of today) {
      if (area && c.area !== area) continue;
      const key = `${o.minutes}-${o.opened}`;
      const s = map.get(key) ?? { minutes: o.minutes, label: o.label.replace("오늘 ", ""), opened: o.opened, items: [] };
      s.items.push({ c, o });
      map.set(key, s);
    }
    // 곧 열리는 순 → 시각 미정 → 이미 열린 곳(최근 순)
    const rank = (x: Slot) => (x.opened ? 2 : x.minutes < 0 ? 1 : 0);
    return [...map.values()].sort((a, b) =>
      rank(a) !== rank(b) ? rank(a) - rank(b) : a.opened ? b.minutes - a.minutes : a.minutes - b.minutes
    );
  }, [today, area]);

  if (!now || today.length === 0) return null;
  // 처음엔 곧 열리는 시각 중 매장이 가장 많은 곳(앞쪽 우선)
  const upcoming = slots.filter((s) => !s.opened && s.minutes >= 0);
  const pool = upcoming.length ? upcoming : slots;
  const busiest = pool.length ? pool.reduce((a, b) => (b.items.length > a.items.length ? b : a)) : null;
  const active = slots.find((s) => s.minutes === pick) ?? busiest;
  const next = upcoming[0];
  const nowMin = kstMinutes(now);
  const soonest = slots.flatMap((s) => s.items).slice(0, SHOWN);

  return (
    <section aria-labelledby="home-opens" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <h2 id="home-opens" className="text-xl">
          ⏰ 오늘 예약 열리는 방
        </h2>
        {next && (
          <p className="text-xs font-extrabold text-[#D9772B]">
            다음 오픈 {next.label} · {left(next.minutes - nowMin)} 남음
          </p>
        )}
      </div>

      {!all && (
        <>
          <ul className="divide-y divide-line border-y border-line">
            {soonest.map(({ c, o }) => {
              const t = c.themes[0];
              return (
                <li key={c.cafe} className="flex items-center gap-3 py-2.5">
                  <Link href={`/cafe/${c.brand}#from=home-opens`} className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="block w-11 shrink-0">
                      {t && <Poster src={posterSrc(t.poster)} name={t.name} genre={t.genre} rounded="rounded-md" compact />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-extrabold text-[#D9772B]">
                        {o.label}
                        {o.opened ? " 열림" : ""}
                      </span>
                      <span className="block truncate text-sm font-extrabold">{c.cafe}</span>
                      <span className="block truncate text-xs font-bold text-cream/55">
                        {md(o.date)} 예약분 오픈 · 테마 {c.count}개
                      </span>
                    </span>
                  </Link>
                  {c.reserve && (
                    <ReserveLink
                      href={c.reserve.url}
                      themeId={c.reserve.themeId}
                      themeName={c.reserve.themeName}
                      cafe={c.cafe}
                      source="home-opens"
                      className="shrink-0 rounded-lg border-2 border-edge bg-panel px-3 py-1.5 text-[13px] font-extrabold transition hover:bg-candy"
                    >
                      예약 ↗
                    </ReserveLink>
                  )}
                </li>
              );
            })}
          </ul>
          {today.length > SHOWN && (
            <button
              type="button"
              onClick={() => setAll(true)}
              className="block w-full rounded-xl border-2 border-edge/20 bg-panel px-4 py-2.5 text-center text-sm font-extrabold transition hover:border-edge active:scale-[0.99]"
            >
              오늘 열리는 {today.length}곳 모두 보기 →
            </button>
          )}
        </>
      )}

      {all && (
        <>
      {areas.length > 1 && (
        <ul className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1" aria-label="지역">
          {[["전체", today.length] as const, ...areas].map(([k, n]) => {
            const on = (k === "전체" && !area) || k === area;
            return (
              <li key={k} className="shrink-0">
                <button
                  onClick={() => {
                    setArea(k === "전체" ? null : k);
                    setPick(null);
                  }}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-[13px] font-extrabold transition ${
                    on ? "bg-edge text-ink" : "text-cream/60 hover:text-cream"
                  }`}
                >
                  {k} <span className={on ? "opacity-70" : "text-cream/40"}>{n}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <ul className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5" role="tablist">
        {slots.map((s) => {
          const on = s === active;
          return (
            <li key={`${s.minutes}-${s.opened}`} className="shrink-0">
              <button
                role="tab"
                aria-selected={on}
                onClick={() => setPick(s.minutes)}
                className={`rough-sm whitespace-nowrap rounded-full border-2 px-3 py-1.5 text-sm font-extrabold transition ${
                  on
                    ? "border-edge bg-candy text-white"
                    : s.opened
                      ? "border-edge/20 bg-panel text-cream/45 hover:text-cream"
                      : "border-edge/30 bg-panel hover:border-candy hover:text-candy"
                }`}
              >
                {s.label}
                {s.opened ? " 열림" : ""} <span className={on ? "text-white/80" : "text-cream/45"}>{s.items.length}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <ul className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
        {(active?.items ?? []).map(({ c, o }) => {
          const t = c.themes[0];
          return (
            <li key={c.cafe} className="w-[124px] shrink-0 sm:w-[140px]">
              <Link href={`/cafe/${c.brand}#from=home-opens`} className="group block">
                <span className="relative block transition duration-300 group-hover:-translate-y-0.5">
                  {t && <Poster src={posterSrc(t.poster)} name={t.name} genre={t.genre} rounded="rounded-lg" />}
                  <span className="absolute left-1.5 top-1.5 rounded-md border-2 border-edge bg-panel px-1.5 py-0.5 text-[11px] font-extrabold">
                    {md(o.date)} 오픈
                  </span>
                </span>
                <span className="mt-2 block text-[13px] font-extrabold leading-snug line-clamp-2 [word-break:keep-all]">
                  {c.cafe}
                </span>
                <span className="block text-[11px] font-bold text-cream/55">테마 {c.count}개</span>
              </Link>
              {c.reserve && (
                <ReserveLink
                  href={c.reserve.url}
                  themeId={c.reserve.themeId}
                  themeName={c.reserve.themeName}
                  cafe={c.cafe}
                  source="home-opens"
                  className="mt-0.5 inline-block text-[11px] font-extrabold text-[#D9772B] hover:underline"
                >
                  예약 페이지 ↗
                </ReserveLink>
              )}
            </li>
          );
        })}
      </ul>

      {active && active.minutes < 0 && (
        <p className="text-[12px] font-bold text-cream/60">이 매장들은 며칠 전에 열리는지만 알고, 몇 시에 열리는지는 매장 공지에서 확인해야 해요.</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-dashed border-edge/30 px-3 py-2.5">
        <p className="text-[12px] font-bold leading-relaxed text-cream/65 [word-break:keep-all]">
          오픈 규칙을 확인한 매장만 보여요. 여기 없는 매장도 오늘 열릴 수 있어요. 가려는 테마를 찾아서
          매장 공식 홈페이지·예약 페이지에서 꼭 확인해 주세요.
        </p>
        <Link href="/best" className="shrink-0 text-[12px] font-extrabold text-candy hover:underline">
          테마 찾기 →
        </Link>
      </div>
        </>
      )}
    </section>
  );
}
