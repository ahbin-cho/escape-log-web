import Link from "next/link";
import { activeSpotlights, type Spotlight } from "@/lib/spotlight";
import { getSpotlights, spotlightThemes, type SpotlightTheme } from "@/lib/spotlight-server";
import { kstDate } from "@/lib/home-picks";
import { brandOf, branchOf } from "@/lib/cafe";
import Poster from "@/components/Poster";
import { posterSrc } from "@/lib/ui";

// 홈 구좌(메이플 때 '지금 화제인 방'과 같은 잡지 지면, '새로 들어온 방'과 같은 모양).
// 관리자 → 스포트라이트에서 기간(until)이 남은 모음 중 가장 최근 것을 보여 준다(운영자 요청 2026-12-08).
// 포스터 꼬리표: 모음의 '항목'(facts) 이름에 그 테마 이름이 적혀 있으면 그 항목 이름(예: 🙋 혼자), 없으면 순번.
function badgeFor(s: Spotlight, t: SpotlightTheme, i: number): string {
  const base = t.name.replace(/\(.*?\)/g, "").trim();
  const hit = s.facts.find((f) => f.value.includes(base) || (base.length > 4 && f.value.includes(base.slice(0, 5))));
  return hit ? hit.label : String(i + 1).padStart(2, "0");
}

export async function activeSpotlight(): Promise<{ s: Spotlight; themes: SpotlightTheme[] } | null> {
  for (const s of activeSpotlights(await getSpotlights(), kstDate(new Date()))) {
    const themes = await spotlightThemes(s.cafeIncludes, s.sortMode);
    if (themes.length >= 3) return { s, themes };
  }
  return null;
}

export default async function HomeSpotlight() {
  const hit = await activeSpotlight();
  if (!hit) return null;
  const { s, themes } = hit;
  const others = activeSpotlights(await getSpotlights(), kstDate(new Date())).filter((x) => x.slug !== s.slug);
  const list = [...themes.filter((t) => t.poster_url), ...themes.filter((t) => !t.poster_url)];

  return (
    <section aria-labelledby="home-spotlight" className="overflow-hidden rounded-2xl bg-edge text-ink">
      <div className="px-5 pb-4 pt-5 sm:px-7 sm:pt-7">
        <p className="flex items-center gap-2 text-[11px] font-extrabold tracking-[0.22em] text-candy">
          <span className="h-px w-6 bg-candy" />
          {s.label} · {s.name}
        </p>
        <h2 id="home-spotlight" className="mt-3 text-2xl leading-snug sm:text-3xl [word-break:keep-all]">
          {s.title}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/60 [word-break:keep-all]">{s.lead}</p>
      </div>

      <ul className="no-scrollbar flex gap-3 overflow-x-auto px-5 pb-1 sm:px-7">
        {list.map((t, i) => (
          <li key={t.id} className="w-[132px] shrink-0 sm:w-[150px]">
            <Link href={`/theme/${t.id}#from=home-spotlight`} className="group block">
              <span className="relative block transition duration-300 group-hover:-translate-y-0.5">
                <Poster src={posterSrc(t.poster_url)} name={t.name} genre={t.genre} rounded="rounded-lg" />
                <span className="absolute left-2 top-2 rounded bg-candy px-1.5 py-0.5 text-[10px] font-extrabold text-edge">
                  {badgeFor(s, t, i)}
                </span>
              </span>
              <span className="mt-2 block truncate text-[13px] font-extrabold">{t.name}</span>
              <span className="block truncate text-[11px] font-bold text-ink/50">
                {brandOf(t.cafe)}
                {branchOf(t.cafe) ? ` ${branchOf(t.cafe)}` : ""}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-ink/15 px-5 py-3.5 sm:px-7">
        <span className="text-[11px] font-bold text-ink/45">공식 정보 기준 · {s.checkedAt.replaceAll("-", ".")} 확인</span>
        <Link
          href={`/spotlight/${s.slug}`}
          className="shrink-0 rounded-full border border-ink/25 px-3 py-1 text-[13px] font-extrabold transition hover:border-candy hover:text-candy"
        >
          {s.name} 모아 보기 →
        </Link>
      </div>
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-ink/15 px-5 py-3.5 sm:px-7">
        <span className="shrink-0 text-[11px] font-extrabold tracking-wider text-ink/45">지금 화제</span>
        {[...others.map((x) => ({ href: `/spotlight/${x.slug}`, label: x.name })), { href: "/immersive", label: "🎭 배우가 있는 방" }].map((x) => (
          <Link
            key={x.href}
            href={x.href}
            className="shrink-0 rounded-full border border-ink/25 px-3 py-1 text-[13px] font-extrabold transition hover:border-candy hover:text-candy"
          >
            {x.label} →
          </Link>
        ))}
      </div>
    </section>
  );
}
