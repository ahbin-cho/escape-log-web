import Link from "next/link";
import { listedConditions } from "@/lib/best";
import { getAllThemes, listedBrands, listedRegions } from "@/lib/catalog-server";
import { CHIP, CHIP_ON } from "@/lib/ui";

// 테마 찾기 페이지(조건·브랜드·지역) 위쪽 공통 바(운영자 요청 2026-12-05).
// 지역 보다가 브랜드, 브랜드 보다가 조건으로 한 번에 넘어가게: 위는 축 탭, 아래는 그 축의 칩(지금 보는 것 강조).
export type ExploreAxis = "best" | "cafe" | "region";

const TABS: { axis: ExploreAxis; href: string; label: string }[] = [
  { axis: "best", href: "/best", label: "🎯 조건·취향" },
  { axis: "cafe", href: "/cafe", label: "🏠 브랜드" },
  { axis: "region", href: "/region", label: "📍 지역" },
];

const BRAND_CHIPS = 20;

export default async function ExploreNav({ axis, current }: { axis: ExploreAxis; current?: string }) {
  const all = await getAllThemes();
  let chips: { href: string; label: string; count: number; key: string }[] = [];
  if (axis === "best") {
    chips = listedConditions(all).map(({ condition: c, count }) => ({
      key: c.slug,
      href: `/best/${c.slug}`,
      label: `${c.emoji} ${c.label}`,
      count,
    }));
  } else if (axis === "cafe") {
    const brands = await listedBrands();
    const top = brands.slice(0, BRAND_CHIPS);
    // 지금 보는 브랜드가 상위 밖이면 맨 앞에 붙인다
    const cur = current && !top.some((b) => b.key === current) ? brands.find((b) => b.key === current) : undefined;
    chips = [...(cur ? [cur] : []), ...top].map((b) => ({ key: b.key, href: `/cafe/${b.key}`, label: b.key, count: b.count }));
  } else {
    chips = [...(await listedRegions())]
      .sort((a, b) => b.count - a.count)
      .map((r) => ({ key: r.key, href: `/region/${r.key}`, label: r.key, count: r.count }));
  }

  return (
    <nav aria-label="테마 찾기" className="space-y-2.5">
      <ul className="flex gap-1 rounded-2xl border-2 border-edge bg-panel p-1">
        {TABS.map((t) => {
          const on = t.axis === axis;
          return (
            <li key={t.axis} className="flex-1">
              <Link
                href={t.href}
                aria-current={on && !current ? "page" : undefined}
                className={`block rounded-xl px-2 py-2 text-center text-sm font-extrabold transition ${
                  on ? "bg-candy text-white" : "text-cream/70 hover:bg-edge/5 hover:text-cream"
                }`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
      {chips.length > 0 && (
        <ul className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {chips.map((c) => {
            const on = c.key === current;
            return (
              <li key={c.key} className="shrink-0">
                <Link href={c.href} aria-current={on ? "page" : undefined} className={on ? CHIP_ON : CHIP}>
                  {c.label} <span className={on ? "" : "text-cream/50"}>{c.count}</span>
                </Link>
              </li>
            );
          })}
          {axis === "cafe" && (
            <li className="shrink-0">
              <Link href="/cafe" className={CHIP}>
                전체 브랜드 →
              </Link>
            </li>
          )}
        </ul>
      )}
    </nav>
  );
}
