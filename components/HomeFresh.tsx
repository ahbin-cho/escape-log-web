import HomeSlot from "@/components/HomeSlot";
import HomeSpotlight, { activeSpotlight } from "@/components/HomeSpotlight";
import Link from "next/link";
import { getAllThemes, popularThemes } from "@/lib/catalog-server";
import { cleanTeaser, dailyMystery, teaserPreview } from "@/lib/home-picks";
import { regionFromText } from "@/lib/region";
import Poster from "@/components/Poster";
import { posterSrc } from "@/lib/ui";

// 홈의 "궁금증" 영역(서버 컴포넌트, 검색엔진 HTML 에도 실림).
// - 오늘의 미스터리 방: 줄거리만 보여 주고 이름은 가려 둔다
// - 이번 주 많이 찾는 방: 실제 예약 페이지 이동 집계(적으면 숨김)
// - 새로 들어온 테마: 최신 등록 묶음에서 브랜드를 섞어 고른다

const HOT_MIN_THEMES = 3; // 클릭이 2회 이상인 테마가 이만큼은 있어야 "인기" 영역을 보여 줌

export async function HomeMystery() {
  const now = new Date();
  const t = dailyMystery(await getAllThemes(), now);
  if (!t) return null;
  const region = regionFromText(t.cafe);

  // 한 줄로 접어 두고, 누르면 정체가 열린다(자바스크립트 없이 동작)
  return (
    <section
      aria-labelledby="home-mystery"
      className="rough rounded-2xl border-2 border-edge bg-ink px-4 py-3 shadow-cute"
    >
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
          <span className="text-2xl leading-none" aria-hidden>
            👻
          </span>
          <span className="min-w-0 flex-1">
            <h2 id="home-mystery" className="text-sm font-extrabold">
              오늘의 미스터리 방
              <span className="font-bold text-cream/50">
                {" "}
                · {t.genre}
                {region ? ` · ${region}` : ""}
              </span>
            </h2>
            <span className="block truncate text-sm text-cream/70">
              “{teaserPreview(cleanTeaser(t.teaser ?? ""), 80)}”
            </span>
          </span>
          <span className="shrink-0 rounded-xl border-2 border-edge bg-candy px-3 py-1.5 text-xs font-extrabold text-white transition active:scale-[0.97] group-open:hidden">
            정체 공개 👀
          </span>
        </summary>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-edge bg-panel p-4">
          <div className="min-w-0">
            <p className="text-lg font-extrabold">{t.name}</p>
            <p className="text-sm text-cream/60">
              {t.cafe} · 난이도 {t.difficulty}/5 · 공포 {t.fear_level}/5
            </p>
          </div>
          <Link
            href={`/theme/${t.id}?from=home`}
            className="shrink-0 text-sm font-extrabold text-candy underline underline-offset-4"
          >
            자세히 보기 →
          </Link>
        </div>
      </details>
    </section>
  );
}

export async function HomeNewAndHot() {
  const [themes, hot] = await Promise.all([getAllThemes(), popularThemes(30, 12)]); // 이번 달(최근 30일, 운영자 결정 2026-12-08)
  const byId = new Map(themes.map((t) => [t.id, t]));

  const hotList = hot
    .filter((h) => h.clicks >= 2 && byId.has(h.themeId))
    .slice(0, 8)
    .map((h) => ({ theme: byId.get(h.themeId)!, clicks: h.clicks }));
  // 구좌(운영자 요청 2026-12-08): 기간이 남은 스포트라이트 모음이 있으면 메이플 때 같은 잡지 지면을
  // '많이 찾는 방' 바로 아래 전체 폭으로. 없으면 관리자 배너 카드(HomeSlot)를 옆에 작게.
  const spot = await activeSpotlight();
  if (hotList.length < HOT_MIN_THEMES) return spot ? <HomeSpotlight /> : <HomeSlot className="md:max-w-sm" />;

  // 포스터 가로 줄(운영자 요청 2026-11-26: 포스터와 함께, 홈 위쪽으로)
  return (
    <div
      className={
        spot
          ? "space-y-6"
          : "grid gap-5 md:grid-cols-[minmax(0,1fr)_280px] md:items-start md:gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8"
      }
    >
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
            <Link href={`/theme/${t.id}?from=home-hot`} className="group block">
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
    {spot ? <HomeSpotlight /> : <HomeSlot className="md:pt-[52px]" />}
    </div>
  );
}
