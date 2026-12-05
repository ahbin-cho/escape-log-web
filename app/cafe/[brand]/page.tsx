import type { Metadata } from "next";
import { brandFaq, faqLd } from "@/lib/seo";
import Link from "next/link";
import ExploreNav from "@/components/ExploreNav";
import { notFound } from "next/navigation";
import ThemeList from "@/components/ThemeList";
import CompareTable from "@/components/CompareTable";
import OwnerCTA from "@/components/OwnerCTA";
import QuizRow from "@/components/QuizRow";
import { CHIP, CRUMB, posterFirst } from "@/lib/ui";
import { branchOf } from "@/lib/cafe";
import {
  decodeParam,
  listedBrands,
  listedRegions,
  staticParam,
  getAllThemes,
  themesByBrand,
  type ThemeRow,
} from "@/lib/catalog-server";
import { regionFromText } from "@/lib/region";
import { conditionsForThemes, neighborBrands } from "@/lib/related";
import { SITE_NAME, SITE_URL, DEFAULT_OG_IMAGE } from "@/lib/site";

// DB(catalog)를 고치면 10분 안에 화면에 반영된다(재배포 불필요). 새 브랜드·지역도 첫 방문 때 페이지가 생긴다.
export const revalidate = 86400;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await listedBrands()).map((b) => ({ brand: staticParam(b.key) }));
}

type Props = { params: { brand: string } };

async function load(param: string) {
  const brand = decodeParam(param);
  if (!brand) return null;
  const themes = (await themesByBrand()).get(brand) ?? [];
  if (themes.length === 0) return null;

  // 지점별 섹션 (등록 순서 유지). 지점명이 없는 데이터는 "" 한 묶음.
  const byBranch = new Map<string, ThemeRow[]>();
  for (const t of themes) {
    const branch = branchOf(t.cafe);
    byBranch.set(branch, [...(byBranch.get(branch) ?? []), t]);
  }
  return { brand, themes, sections: [...byBranch.entries()] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params.brand);
  if (!data) return { title: "브랜드를 찾을 수 없어요", robots: { index: false } };
  const { brand, themes, sections } = data;
  const branches = sections.map(([b]) => b).filter(Boolean);
  const title =
    branches.length > 1
      ? `${brand} 방탈출 테마 ${themes.length}개 | 지점별 난이도·예약 오픈 시간`
      : `${brand} 방탈출 테마 ${themes.length}개 · 난이도·가격 비교`;
  const description = `${brand} 방탈출 테마 ${themes.length}개의 장르·난이도·플레이 시간을 정리했어요.${
    branches.length ? ` ${branches.slice(0, 5).join(", ")} 등 지점별로 비교해 보세요.` : ""
  } 테마마다 공식 줄거리·예약 오픈 시간·인원도 확인할 수 있어요. ${themes
    .slice(0, 4)
    .map((t) => t.name)
    .join(", ")} 등.`;

  return {
    title,
    description,
    alternates: { canonical: `/cafe/${brand}` },
    openGraph: {
      images: [DEFAULT_OG_IMAGE],
      title: `${title} | ${SITE_NAME}`,
      description,
      url: `${SITE_URL}/cafe/${brand}`,
    },
  };
}

export default async function BrandPage({ params }: Props) {
  const data = await load(params.brand);
  if (!data) notFound();
  const { brand, themes, sections } = data;

  const [regions, brands, all] = await Promise.all([listedRegions(), listedBrands(), getAllThemes()]);
  const regionPages = new Set<string>(regions.map((r) => r.key));
  // 서로 이어 보기(2026-12-05): 이 브랜드 테마가 걸리는 조건, 같은 지역의 다른 브랜드(없으면 테마 많은 순)
  const conds = conditionsForThemes(themes, all);
  const near = neighborBrands(brand, all);
  const otherBrands = near.length > 0 ? near : brands.filter((b) => b.key !== brand).slice(0, 12);

  const faq = brandFaq(brand, themes); // 숫자로 바로 답하는 문답(검색·AI 답변용)

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
        {
          "@type": "ListItem",
          position: 2,
          name: "브랜드별 방탈출",
          item: `${SITE_URL}/cafe`,
        },
        { "@type": "ListItem", position: 3, name: brand },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `${brand} 방탈출 테마`,
      numberOfItems: themes.length,
      itemListElement: themes.slice(0, 100).map((t, i) => ({ // 앞의 100개만 싣는다(전체 개수는 numberOfItems)
        "@type": "ListItem",
        position: i + 1,
        name: t.name,
        url: `${SITE_URL}/theme/${t.id}`,
      })),
    },
    ...(faq.length ? [faqLd(faq)] : []),
  ];

  return (
    <article className="space-y-8">
      <script
        hidden type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav aria-label="경로" className={CRUMB}>
        <Link href="/" className="hover:text-cream">
          방탈깍노트
        </Link>
        <span aria-hidden>·</span>
        <Link href="/cafe" className="hover:text-cream">
          브랜드별 방탈출
        </Link>
        <span aria-hidden>·</span>
        <span className="text-cream/80">{brand}</span>
      </nav>

      <ExploreNav axis="cafe" current={brand} />

      <header className="space-y-1">
        <h1 className="text-[22px] font-extrabold leading-tight">
          {brand} 방탈출 테마 {themes.length}개
        </h1>
        <p className="text-sm text-cream/60">
          {brand}의 테마를 지점별로 모았어요. 테마를 누르면 줄거리와 예약
          정보를 볼 수 있어요.
        </p>
        <CompareTable themes={themes} title={`${brand} 방탈출 테마 비교표`} />
      </header>

      {sections.map(([branch, list]) => {
        const region = regionFromText(list[0].cafe);
        return (
          <section key={branch || brand} className="space-y-3">
            {branch && (
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-lg font-extrabold">
                  {brand} {branch}{" "}
                  <span className="text-sm font-normal text-cream/60">
                    {list.length}개
                  </span>
                </h2>
                {region && regionPages.has(region) && (
                  <Link
                    href={`/region/${region}`}
                    className="shrink-0 text-[13px] text-cream/60 hover:text-cream"
                  >
                    {region} 방탈출 더보기
                  </Link>
                )}
              </div>
            )}
            <ThemeList themes={posterFirst(list)} limit={10} />
          </section>
        );
      })}

      {conds.length > 0 && (
        <nav className="space-y-3 border-t border-line pt-6">
          <h2 className="text-lg font-extrabold">{brand}에서 이런 방 찾기</h2>
          <ul className="flex flex-wrap gap-1.5">
            {conds.map(({ condition: c, count }) => (
              <li key={c.slug}>
                <Link href={`/best/${c.slug}`} className={CHIP}>
                  {c.label} <span className="text-cream/60">{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <nav className="space-y-3 border-t border-line pt-6">
        <h2 className="text-lg font-extrabold">{near.length > 0 ? "같은 지역의 다른 브랜드" : "다른 브랜드"}</h2>
        <ul className="flex flex-wrap gap-1.5">
          {otherBrands
            .map((b) => (
              <li key={b.key}>
                <Link
                  href={`/cafe/${b.key}`}
                  className={CHIP}
                >
                  {b.key} <span className="text-cream/60">{b.count}</span>
                </Link>
              </li>
            ))}
        </ul>
      </nav>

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

      <QuizRow title="어떤 테마가 내 취향일까?" sub="질문 몇 개로 방탈출 취향을 진단하고 맞는 방을 추천받아요" />

      <OwnerCTA cafe={brand} />
    </article>
  );
}
