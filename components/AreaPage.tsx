import type { Metadata } from "next";
import Link from "next/link";
import ThemeList from "@/components/ThemeList";
import ThemeRail from "@/components/ThemeRail";
import QuizRow from "@/components/QuizRow";
import ExploreNav from "@/components/ExploreNav";
import { areaHref, listedAreas, mixBrands, themesInArea, type Area } from "@/lib/area";
import { conditionBySlug } from "@/lib/best";
import { brandOf } from "@/lib/cafe";
import { getAllThemes, getPopularity } from "@/lib/catalog-server";
import { popularityScore, sortByPopularity } from "@/lib/popularity";
import { faqLd, padDescription, regionFaq } from "@/lib/seo";
import { getSpotlights } from "@/lib/spotlight-server";
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";
import { CHIP, CRUMB, H2 } from "@/lib/ui";

// 동네 페이지(/region/홍대). 시도 페이지와 같은 주소 아래에서 app/region/[region]/page.tsx 가 나눠 준다.
// 조건별 주소(/홍대-공포)는 따로 만들지 않고 이 페이지 안에서 건너뛴다(운영자 결정 2026-12-16: 색인 반응을 먼저 본다).
const RAIL = 12;
const MIN_RAIL = 4; // 이보다 적으면 그 줄은 만들지 않는다

const RAILS = [
  { id: "horror", slug: "공포-방탈출", chip: "공포", title: (n: string) => `${n} 공포 방탈출` },
  { id: "first", slug: "입문-방탈출", chip: "입문", title: () => "처음이라면 여기부터" },
  { id: "hard", slug: "고난도-방탈출", chip: "고난도", title: (n: string) => `${n} 어려운 방탈출` },
];

export async function areaData(area: Area) {
  const [all, pop] = await Promise.all([getAllThemes(), getPopularity()]);
  if (!listedAreas(all).some((x) => x.area.key === area.key)) return null;
  const themes = sortByPopularity(themesInArea(area.key, all), pop);
  const rails = RAILS.map((r) => ({ ...r, themes: themes.filter(conditionBySlug(r.slug)!.match) })).filter(
    (r) => r.themes.length >= MIN_RAIL
  );
  const hot = themes.filter((t) => popularityScore(pop.get(t.id)) > 0);
  const byBrand = new Map<string, number>();
  for (const t of themes) byBrand.set(brandOf(t.cafe), (byBrand.get(brandOf(t.cafe)) ?? 0) + 1);
  return {
    all,
    themes,
    rails,
    hot,
    cafes: new Set(themes.map((t) => t.cafe)).size,
    brandCounts: [...byBrand.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko")),
  };
}

export async function areaMetadata(area: Area): Promise<Metadata | null> {
  const data = await areaData(area);
  if (!data) return null;
  const { themes, rails, cafes, brandCounts } = data;
  const kinds = rails.map((r) => r.chip).join("·");
  const title = `${area.name} 방탈출 추천 ${themes.length}개${kinds ? ` | ${kinds} 테마 모음` : ""}`;
  const brands = brandCounts.slice(0, 4).map(([b]) => b).join(", ");
  const description = padDescription(
    `${area.name} 방탈출 매장 ${cafes}곳의 테마 ${themes.length}개를 난이도·공포도·예약 오픈일과 함께 모았어요. ${brands} 등 매장별로 비교해 보세요.`,
    "테마마다 공식 줄거리·인원·예약 페이지도 확인할 수 있어요."
  );
  return {
    title: { absolute: `${title} · ${SITE_NAME}` },
    description,
    alternates: { canonical: `/region/${area.key}` },
    openGraph: { images: [DEFAULT_OG_IMAGE], title: `${title} · ${SITE_NAME}`, description, url: `${SITE_URL}/region/${encodeURIComponent(area.key)}` },
  };
}

export default async function AreaPage({ area }: { area: Area }) {
  const [data, spots] = await Promise.all([areaData(area), getSpotlights()]);
  if (!data) return null;
  const { all, themes, rails, hot, cafes, brandCounts } = data;
  const slugs = new Set(spots.map((s) => s.slug));
  // 같은 시도의 동네 먼저, 그다음 테마 많은 동네
  const others = listedAreas(all).filter((x) => x.area.key !== area.key);
  const near = [...others.filter((x) => x.area.region === area.region), ...others.filter((x) => x.area.region !== area.region)];
  const faq = regionFaq(area.name, themes);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
        { "@type": "ListItem", position: 2, name: `${area.region} 방탈출`, item: `${SITE_URL}/region/${encodeURIComponent(area.region)}` },
        { "@type": "ListItem", position: 3, name: `${area.name} 방탈출` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `${area.name} 방탈출 테마`,
      numberOfItems: themes.length,
      itemListElement: themes.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, url: `${SITE_URL}/theme/${t.id}` })),
    },
    ...(faq.length ? [faqLd(faq)] : []),
  ];

  return (
    <article className="space-y-8">
      <script hidden type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="경로" className={CRUMB}>
        <Link href="/" className="hover:text-cream">
          {SITE_NAME}
        </Link>
        <span aria-hidden>·</span>
        <Link href={`/region/${area.region}`} className="hover:text-cream">
          {area.region} 방탈출
        </Link>
        <span aria-hidden>·</span>
        <span className="text-cream/80">{area.name}</span>
      </nav>

      <header className="space-y-3">
        <div className="space-y-1">
          <h1 className="text-[26px] leading-tight sm:text-4xl">{area.name} 방탈출 추천</h1>
          <p className="text-sm text-cream/65 [word-break:keep-all]">
            매장 {cafes}곳의 테마 {themes.length}개를 난이도·공포도·예약 오픈일과 함께 모았어요.
          </p>
        </div>
        <ul className="flex flex-wrap gap-1.5">
          <li>
            <a href="#all" className={CHIP}>
              전체 <span className="text-cream/50">{themes.length}</span>
            </a>
          </li>
          {rails.map((r) => (
            <li key={r.id}>
              <a href={`#${r.id}`} className={CHIP}>
                {r.chip} <span className="text-cream/50">{r.themes.length}</span>
              </a>
            </li>
          ))}
        </ul>
      </header>

      {hot.length >= MIN_RAIL && (
        <section className="space-y-3">
          <div>
            <h2 className={H2}>{area.name}에서 많이 찾는 방</h2>
            <p className="mt-0.5 text-xs font-bold text-cream/50">예약 페이지 이동·다녀온 기록 기준</p>
          </div>
          <ThemeRail themes={mixBrands(hot, RAIL, 3)} from="area" />
        </section>
      )}

      {rails.map((r) => (
        <section key={r.id} id={r.id} className="scroll-mt-20 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className={H2}>{r.title(area.name)}</h2>
            <span className="shrink-0 text-xs font-bold text-cream/50">{r.themes.length}개</span>
          </div>
          {/* 줄에는 앞의 것만. 나머지는 아래 전체 목록에 있다 */}
          <ThemeRail themes={mixBrands(r.themes, RAIL, 3)} from="area" />
        </section>
      ))}

      <section id="all" className="scroll-mt-20 space-y-4 border-t border-line pt-6">
        <h2 className={H2}>
          {area.name} 방탈출 전체 {themes.length}개
        </h2>
        <ul aria-label={`${area.name} 브랜드`} className="flex flex-wrap gap-1.5">
          {brandCounts.map(([brand, n]) => (
            <li key={brand}>
              <Link href={`/cafe/${brand}`} className={CHIP}>
                {brand} <span className="text-cream/50">{n}</span>
              </Link>
            </li>
          ))}
        </ul>
        {/* 인기순 20개는 포스터로, 나머지는 접힌 글 목록으로(링크는 HTML 에 전부 실린다) */}
        <ThemeList themes={themes} limit={20} from="area" />
      </section>

      {near.length > 0 && (
        <nav className="space-y-3 border-t border-line pt-6">
          <h2 className="text-lg font-extrabold">다른 동네 방탈출</h2>
          <ul className="flex flex-wrap gap-1.5">
            {near.map(({ area: a, count }) => (
              <li key={a.key}>
                <Link href={areaHref(a, slugs)} className={CHIP}>
                  {a.name} <span className="text-cream/60">{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {faq.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-extrabold">자주 묻는 질문</h2>
          <dl className="divide-y divide-line border-y border-line">
            {faq.map((f) => (
              <div key={f.q} className="py-3.5">
                <dt className="text-[15px] font-extrabold">{f.q}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-cream/70">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <ExploreNav axis="region" />
      <QuizRow title="어떤 테마가 내 취향일까?" sub="질문 몇 개로 방탈출 취향을 진단하고 맞는 방을 추천받아요" />
    </article>
  );
}
