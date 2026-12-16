import HomeSlot from "@/components/HomeSlot";
import HomeSpotlight, { activeSpotlight } from "@/components/HomeSpotlight";
import Link from "next/link";
import { getAllThemes, popularThemes } from "@/lib/catalog-server";
import Poster from "@/components/Poster";
import { posterSrc } from "@/lib/ui";

// 홈 위쪽(서버 컴포넌트, 검색엔진 HTML 에도 실림).
// - HomeHot: 이번 달 많이 찾는 방. 실제 예약 페이지 이동 집계(적으면 숨김)
// - HomeSeason: 기간이 남은 모음(연말 등)이 있으면 어두운 지면, 없으면 관리자 배너

const HOT_MIN_THEMES = 3; // 클릭이 2회 이상인 테마가 이만큼은 있어야 "인기" 영역을 보여 줌

export async function HomeHot() {
  const [themes, hot] = await Promise.all([getAllThemes(), popularThemes(30, 12)]); // 이번 달(최근 30일, 운영자 결정 2026-12-08)
  const byId = new Map(themes.map((t) => [t.id, t]));

  const hotList = hot
    .filter((h) => h.clicks >= 2 && byId.has(h.themeId))
    .slice(0, 8)
    .map((h) => ({ theme: byId.get(h.themeId)!, clicks: h.clicks }));
  if (hotList.length < HOT_MIN_THEMES) return null;

  // 포스터 가로 줄(운영자 요청 2026-11-26: 포스터와 함께, 홈 위쪽으로)
  return (
    <section aria-labelledby="home-hot" className="min-w-0 space-y-3">
      <div>
        <h2 id="home-hot" className="text-xl">
          🔥 이번 달 많이 찾는 방
        </h2>
        <p className="mt-0.5 text-xs font-bold text-cream/50">최근 30일 예약 페이지 이동 기준</p>
      </div>
      <ol className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
        {hotList.map(({ theme: t, clicks }, i) => (
          <li key={t.id} className="w-[118px] shrink-0 sm:w-[136px]">
            <Link href={`/theme/${t.id}#from=home-hot`} className="group block">
              <span className="relative block transition duration-300 group-hover:-translate-y-0.5">
                <Poster src={posterSrc(t.poster_url)} name={t.name} genre={t.genre} rounded="rounded-lg" />
                <span
                  className={`absolute left-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-edge font-display text-sm ${
                    i < 3 ? "bg-candy text-white" : "bg-panel text-cream"
                  }`}
                >
                  {i + 1}
                </span>
              </span>
              <span className="mt-2 block truncate text-[13px] font-extrabold">{t.name}</span>
              <span className="block truncate text-[11px] font-bold text-cream/55">{t.cafe}</span>
              <span className="block text-[11px] font-extrabold text-[#D9772B]">{clicks}회 찾음</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export async function HomeSeason() {
  return (await activeSpotlight()) ? <HomeSpotlight /> : <HomeSlot className="md:max-w-sm" />;
}
