"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import ThemeRail, { type RailTheme } from "@/components/ThemeRail";
import { CHIP, CHIP_ON } from "@/lib/ui";

export type HomeArea = {
  key: string;
  name: string;
  count: number;
  href: string;
  collection: boolean; // 전체 목록이 아니라 골라 둔 모음 페이지로 가는 동네
  themes: RailTheme[];
};

// 칩은 동네 페이지로 가는 진짜 링크다(검색엔진이 따라가고 새 탭으로도 열린다). 그냥 누르면 아래 포스터 줄만 바뀐다.
export default function HomeAreasClient({ areas, regionCount }: { areas: HomeArea[]; regionCount: number }) {
  const [key, setKey] = useState(areas[0].key);
  const now = areas.find((a) => a.key === key) ?? areas[0];
  const pick = (e: MouseEvent, k: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setKey(k);
  };

  return (
    <section aria-labelledby="home-areas" className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 id="home-areas" className="text-xl">
          📍 동네로 찾기
        </h2>
        <Link href="/region" className="text-xs font-bold text-candy">
          전체 지역 {regionCount}곳 →
        </Link>
      </div>
      <ul className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
        {areas.map((a) => (
          <li key={a.key} className="shrink-0">
            <a
              href={a.href}
              onClick={(e) => pick(e, a.key)}
              aria-current={a.key === now.key ? "true" : undefined}
              className={a.key === now.key ? CHIP_ON : CHIP}
            >
              {a.name} <span className={a.key === now.key ? "" : "text-cream/50"}>{a.count}</span>
            </a>
          </li>
        ))}
      </ul>
      <ThemeRail key={now.key} themes={now.themes} from="home-area" />
      <Link
        href={`${now.href}#from=home-area`}
        className="block rounded-xl border-2 border-edge/20 bg-panel px-4 py-2.5 text-center text-sm font-extrabold transition hover:border-edge active:scale-[0.99]"
      >
        {now.collection ? `${now.name} 방탈출 모아 보기 →` : `${now.name} 방탈출 ${now.count}개 전체 보기 →`}
      </Link>
    </section>
  );
}
