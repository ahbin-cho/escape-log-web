import Link from "next/link";
import { popularThemes, themesByBrand } from "@/lib/catalog-server";
import Poster from "@/components/Poster";
import { posterSrc } from "@/lib/ui";

// 홈 "브랜드로 찾기"(운영자 요청 2026-12-05: '지금 화제인 방' 자리를 클릭·탐색이 많을 요소로).
// 브랜드마다 포스터 3장을 겹쳐 보여 주고, 최근 30일 예약 페이지 이동(실제 집계)이 많은 브랜드를 앞에 둔다.
// 집계가 없으면 테마 수 순서. 숫자는 실제 값만 쓴다.
const LIMIT = 8;

export default async function HomeBrands() {
  const [byBrand, hot] = await Promise.all([themesByBrand(), popularThemes(30, 300)]);
  if (byBrand.size === 0) return null;

  const themeBrand = new Map<string, string>();
  for (const [brand, list] of byBrand) for (const t of list) themeBrand.set(t.id, brand);
  const clicks = new Map<string, number>();
  for (const h of hot) {
    const b = themeBrand.get(h.themeId);
    if (b) clicks.set(b, (clicks.get(b) ?? 0) + h.clicks);
  }

  const brands = [...byBrand.entries()]
    .map(([key, list]) => ({
      key,
      list: [...list.filter((t) => t.poster_url), ...list.filter((t) => !t.poster_url)],
      clicks: clicks.get(key) ?? 0,
    }))
    .sort((a, b) => b.clicks - a.clicks || b.list.length - a.list.length || a.key.localeCompare(b.key, "ko"))
    .slice(0, LIMIT);
  const anyClicks = brands.some((b) => b.clicks > 0);

  return (
    <section aria-labelledby="home-brands" className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <h2 id="home-brands" className="text-xl">
            🏠 {anyClicks ? "요즘 많이 찾는 브랜드" : "브랜드로 찾기"}
          </h2>
          {anyClicks && (
            <p className="mt-0.5 text-xs font-bold text-cream/50">최근 30일 예약 페이지 이동 기준</p>
          )}
        </div>
        <Link href="/cafe" className="shrink-0 text-xs font-bold text-candy">
          전체 브랜드 {byBrand.size}개 →
        </Link>
      </div>

      <ul className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1">
        {brands.map((b) => {
          const shown = b.list.slice(0, 3);
          return (
            <li key={b.key} className="w-[152px] shrink-0">
              <Link
                href={`/cafe/${b.key}#from=home-brand`}
                className="group block h-full rounded-2xl bg-panel p-3 transition hover:bg-candy/10 active:scale-[0.98]"
              >
                <span className="relative block h-[92px]" aria-hidden>
                  {shown.map((t, i) => (
                    <span
                      key={t.id}
                      className="absolute top-0 w-[58px] transition duration-300 group-hover:-translate-y-1"
                      style={{ left: `${i * 34}px`, zIndex: 3 - i }}
                    >
                      <span className="block" style={{ transform: `rotate(${(i - 1) * 4}deg)` }}>
                        <Poster src={posterSrc(t.poster_url)} name={t.name} genre={t.genre} rounded="rounded-md" />
                      </span>
                    </span>
                  ))}
                </span>
                <span className="mt-2 block truncate text-[15px] font-extrabold">{b.key}</span>
                <span className="block truncate text-[11px] font-bold text-cream/55">
                  테마 {b.list.length}개
                  {b.clicks > 0 && <span className="text-[#D9772B]"> · {b.clicks}회 찾음</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
