import type { Metadata } from "next";
import { padDescription, padTitle, themeEntityLd } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cleanTeaser, teaserPreview } from "@/lib/home-picks";
import { ageLimit, isSoftOpen } from "@/lib/age";
import { publicClient } from "@/lib/supabase/public";
import { regionFromText } from "@/lib/region";
import { areaHref, areaOf, listedAreas } from "@/lib/area";
import { getSpotlights } from "@/lib/spotlight-server";
import { isEnded, untilLabel } from "@/lib/immersive";
import { brandOf } from "@/lib/cafe";
import BookingOpen from "@/components/BookingOpen";
import ReserveLink from "@/components/ReserveLink";
import OwnerCTA from "@/components/OwnerCTA";
import ThemeReviews from "@/components/ThemeReviews";
import Poster from "@/components/Poster";
import QuizRow from "@/components/QuizRow";
import ThemeScroller from "@/components/ThemeScroller";
import { BTN_LINE, BTN_PRIMARY, CHIP, CRUMB, H2, posterSrc } from "@/lib/ui";
import {
  getAllThemes,
  listedBrands,
  listedRegions,
  type ThemeRow,
} from "@/lib/catalog-server";
import { SITE_URL, SITE_NAME, DEFAULT_OG_IMAGE } from "@/lib/site";
import { listedConditions } from "@/lib/best";

// 배포 시 전 테마를 미리 굽고, DB 를 고치면 10분 안에 다시 굽는다(재배포 불필요).
// dynamicParams(기본 true): 배포 후 새로 추가된 테마도 첫 요청 때 생성되어 캐시됨.
export const revalidate = 86400;
export const dynamicParams = true;

type ThemeDetail = ThemeRow & {
  poster_url?: string | null;
  booking_open?: string | null;
  price?: number | null;
};

// DB 에 확인된 값만으로 만드는 "자주 묻는 것". 화면과 구조화 데이터(FAQPage)가 같은 내용을 쓴다.
// 값이 없는 항목은 질문 자체를 만들지 않는다(추측 금지).
function themeFaq(t: ThemeDetail): { q: string; a: string }[] {
  const faq: { q: string; a: string }[] = [];
  if (t.booking_open) {
    faq.push({
      q: `${t.name} 예약은 언제 열리나요?`,
      a: t.booking_open.startsWith("매주")
        ? `${t.booking_open}에 열려요. 바뀔 수 있으니 예약 페이지에서 한 번 더 확인하세요.`
        : `방문일 ${t.booking_open}부터 예약할 수 있어요. 바뀔 수 있으니 예약 페이지에서 한 번 더 확인하세요.`,
    });
  }
  if (t.players) {
    faq.push({ q: `${t.name}, 몇 명이서 할 수 있나요?`, a: `${t.players}인이 할 수 있어요.` });
  }
  if (t.time_limit) {
    faq.push({ q: `${t.name} 플레이 시간은 얼마나 되나요?`, a: `제한 시간은 ${t.time_limit}분이에요.` });
  }
  if (t.price) {
    faq.push({
      q: `${t.name} 가격은 얼마인가요?`,
      a: `1인 ${t.price.toLocaleString("ko-KR")}원이에요. 인원·요일에 따라 달라질 수 있어요.`,
    });
  }
  return faq.length >= 2 ? faq : [];
}

const THEME_COLUMNS =
  "id,name,cafe,genre,difficulty,fear_level,tags,teaser,time_limit,players,reservation_url,poster_url,price";

async function getTheme(id: string): Promise<ThemeDetail | null> {
  try {
    const first = await publicClient()
      .from("catalog")
      .select(`${THEME_COLUMNS},booking_open,price,created_at,run_until`)
      .eq("id", id)
      .maybeSingle();
    if (!first.error) return (first.data as ThemeDetail | null) ?? null;
    // booking_open 같은 칸이 아직 DB 에 없을 때(SQL 실행 전)도 테마 페이지는 떠야 한다.
    const { data } = await publicClient()
      .from("catalog")
      .select(THEME_COLUMNS)
      .eq("id", id)
      .maybeSingle();
    return (data as ThemeDetail | null) ?? null;
  } catch {
    return null;
  }
}

// 빌드타임에 현재 카탈로그 전 테마를 정적 생성 (새 테마는 요청 시 ISR 로 생성)
export async function generateStaticParams() {
  try {
    const { data } = await publicClient().from("catalog").select("id");
    return (data ?? []).map((r: { id: string }) => ({ id: r.id }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  const t = await getTheme(params.id);
  // 없는(지워진) 테마는 진짜 404 로. 본문에서만 notFound() 하면 app/loading.tsx 때문에 스트리밍이 먼저 시작돼
  // 상태 코드가 200(가짜 404)이 된다 → 구글이 'noindex 로 제외됨'에 계속 남김. 메타데이터는 스트리밍 전에 처리된다.
  if (!t) notFound();
  const region = regionFromText(t.cafe);
  const bits = [
    `장르 ${t.genre}`,
    `난이도 ${t.difficulty}/5`,
    t.time_limit ? `${t.time_limit}분` : null,
    t.players ? `${t.players}` : null,
  ].filter(Boolean);
  // 검색 결과 요약: 사람들이 찾는 값(시간·인원·가격·예약 오픈)을 앞에, 줄거리를 뒤에 둔다.
  const facts = [
    `난이도 ${t.difficulty}/5`,
    t.time_limit ? `${t.time_limit}분` : null,
    t.players ? `${t.players}인` : null,
    t.price ? `1인 ${t.price.toLocaleString("ko-KR")}원` : null,
    t.booking_open ? `예약 오픈 ${t.booking_open}` : null,
  ].filter(Boolean);
  // 크롤링 원문의 예약·이용 안내를 걷어낸 줄거리
  const story = teaserPreview(cleanTeaser(t.teaser || ""), 90);
  const description = padDescription(
    story
      ? `${t.cafe} · ${facts.join(" · ")}. ${story}`
    : `${t.cafe}의 방탈출 테마 '${t.name}'. ${bits.join(
        " · "
      )}. 방탈깍노트에서 취향 진단과 맞춤 추천을 받아보세요.`,
    `${region ? `${region} ` : ""}방탈출 ${t.cafe}의 줄거리·난이도·예약 오픈일을 방탈깍노트에서 한눈에 확인하세요.`
  );

  return {
    // "○○ 예매 오픈 시간"으로 많이 찾는다(Bing 키워드 리포트 2026-11-27) → 오픈 규칙이 있는 테마는 그 말을 제목에
    title: padTitle(
      `${t.name} | ${t.cafe} 방탈출${region ? ` (${region})` : ""}`,
      t.booking_open ? "예약 오픈 시간·난이도" : "난이도·예약 정보",
      36
    ),
    description,
    alternates: { canonical: `/theme/${t.id}` },
    // 끝난 기간 한정 공연은 페이지는 남기되(다녀온 사람 기록용) 검색 결과에서는 빠지게
    ...(isEnded(t.run_until) ? { robots: { index: false } } : {}),
    openGraph: {
      title: `${t.name} | ${SITE_NAME}`,
      description,
      url: `${SITE_URL}/theme/${t.id}`,
      images: [posterSrc(t.poster_url) ? { url: posterSrc(t.poster_url)! } : DEFAULT_OG_IMAGE],
    },
  };
}

const NEW_DAYS = 14;

export default async function ThemePage({
  params,
}: {
  params: { id: string };
}) {
  const t = await getTheme(params.id);
  if (!t) notFound();

  const region = regionFromText(t.cafe);
  const age = ageLimit(t.tags);
  const softOpen = isSoftOpen(t.tags);
  // 나이 제한 태그는 아래에서 따로 눈에 띄게 보여 주므로 일반 태그에서는 뺀다
  const tags = (t.tags ?? []).filter((x) => x !== t.genre && !/미만.*불가|19\s*금|가\s*오픈/.test(x));

  // 목록 페이지(지역·브랜드)가 실제로 있을 때만 그쪽으로 링크
  const [regions, brands, all, spots] = await Promise.all([
    listedRegions(),
    listedBrands(),
    getAllThemes(),
    getSpotlights(),
  ]);
  const regionHref =
    region && regions.some((r) => r.key === region)
      ? `/region/${region}`
      : "/region";
  // 동네(홍대·강남…) 페이지가 있으면 경로에 한 칸 더
  const areaHit = areaOf(t.cafe);
  const area =
    areaHit && listedAreas(all).some((x) => x.area.key === areaHit.key)
      ? { name: `${areaHit.name} 방탈출`, href: areaHref(areaHit, new Set(spots.map((s) => s.slug))) }
      : null;
  const brand = brandOf(t.cafe);
  const brandHref = brands.some((b) => b.key === brand)
    ? `/cafe/${brand}`
    : null;
  // 목록과 같은 기준으로 묶은 장르(크롤링 원문 장르는 제각각이라)
  const genre = all.find((x) => x.id === t.id)?.genre ?? t.genre;
  const siblings = all
    .filter((x) => x.cafe === t.cafe && x.id !== t.id)
    .slice(0, 12);
  // 비슷한 방: 같은 장르의 다른 매장 테마. 같은 지역 → 난이도가 가까운 순.
  const similar = all
    .filter((x) => x.id !== t.id && x.cafe !== t.cafe && x.genre === genre)
    .map((x) => ({
      x,
      score:
        (region && regionFromText(x.cafe) === region ? 0 : 10) +
        Math.abs(x.difficulty - t.difficulty) * 2 +
        Math.abs(x.fear_level - t.fear_level) +
        (posterSrc(x.poster_url) ? 0 : 1),
    }))
    .sort((a, b) => a.score - b.score)
    .map(({ x }) => x)
    // 한 브랜드가 줄을 다 차지하지 않게 브랜드마다 2개까지
    .filter((x, i, arr) => arr.slice(0, i).filter((y) => brandOf(y.cafe) === brandOf(x.cafe)).length < 2)
    .slice(0, 10);
  // 이 테마가 들어가는 조건별 목록 (페이지가 실제로 있는 것만)
  const conditions = listedConditions(all)
    .map((x) => x.condition)
    .filter((c) => c.match(t));

  // 들어온 지 2주 안이면 '새로 들어옴' (페이지를 만든 시점 기준)
  const isNew =
    !!t.created_at &&
    Date.now() - Date.parse(t.created_at) < NEW_DAYS * 86400000;

  const facts = [
    t.difficulty ? { label: "난이도", value: `${t.difficulty}/5` } : null,
    // 공포도 0 은 '정보 없음'과 구분이 안 돼 칸을 만들지 않는다
    t.fear_level ? { label: "공포", value: `${t.fear_level}/5` } : null,
    t.time_limit ? { label: "시간", value: `${t.time_limit}분` } : null,
    t.players ? { label: "인원", value: t.players } : null,
  ].filter((f): f is { label: string; value: string } => f !== null);

  // 빵부스러기(BreadcrumbList) 구조화 데이터 — 검색결과 경로 표시
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: `${region ?? "지역별"} 방탈출`,
        item: `${SITE_URL}${regionHref}`,
      },
      ...(area ? [{ "@type": "ListItem", position: 3, name: area.name, item: `${SITE_URL}${encodeURI(area.href)}` }] : []),
      { "@type": "ListItem", position: area ? 4 : 3, name: t.name },
    ],
  };

  const faq = themeFaq(t);
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((x) => ({
      "@type": "Question",
      name: x.q,
      acceptedAnswer: { "@type": "Answer", text: x.a },
    })),
  };

  return (
    <article className="mx-auto max-w-2xl">
      <script
        hidden type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {faq.length > 0 && (
        <script
          hidden type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      )}
      {/* 이 테마 자체를 가리키는 구조화 데이터(이름·장르·인원·시간·매장). 검색·AI 답변이 테마를 하나의 대상으로 알아보게 */}
      <script
        hidden type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            themeEntityLd(t, {
              url: `${SITE_URL}/theme/${t.id}`,
              genre,
              region,
              image: ((p) => (p && p.startsWith("/") ? `${SITE_URL}${p}` : p))(posterSrc(t.poster_url)),
              description: cleanTeaser(t.teaser ?? "").slice(0, 300) || undefined,
            })
          ),
        }}
      />

      {/* 빵부스러기 내비 (내부 링크 + 사용자 경로) */}
      <nav aria-label="경로" className={CRUMB}>
        <Link href="/" className="hover:text-cream">
          방탈깍노트
        </Link>
        <span aria-hidden>·</span>
        <Link href={regionHref} className="hover:text-cream">
          {region ? `${region} 방탈출` : "지역별 방탈출"}
        </Link>
        {area && (
          <>
            <span aria-hidden>·</span>
            <Link href={area.href} className="hover:text-cream">
              {area.name}
            </Link>
          </>
        )}
        {brandHref && (
          <>
            <span aria-hidden>·</span>
            <Link href={brandHref} className="hover:text-cream">
              {brand}
            </Link>
          </>
        )}
      </nav>

      <header className="mt-4 flex gap-4">
        <div className="w-[132px] shrink-0">
          <Poster src={posterSrc(t.poster_url)} name={t.name} genre={genre} rounded="rounded-xl" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-[22px] font-extrabold leading-tight [word-break:keep-all]">
            {t.name}
          </h1>
          <p className="mt-1.5 text-[13px] text-cream/60">
            {brandHref ? (
              <Link href={brandHref} className="hover:text-cream hover:underline">
                {t.cafe}
              </Link>
            ) : (
              t.cafe
            )}
          </p>
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            <li className="rounded-md bg-ink px-2 py-1 text-xs font-extrabold text-cream/75">
              {genre}
            </li>
            {softOpen && (
              <li className="rounded-md bg-[#FFE9A8] px-2 py-1 text-xs font-extrabold text-[#6B4A00]">
                🚧 가오픈 중
              </li>
            )}
            {age && (
              <li className="rounded-md bg-[#FBE3DF] px-2 py-1 text-xs font-extrabold text-[#A32A1C]">
                {age.adultOnly ? "🔞 " : "⚠️ "}
                {age.label}
              </li>
            )}
            {tags.map((tag) => (
              <li
                key={tag}
                className="rounded-md bg-ink px-2 py-1 text-xs font-extrabold text-cream/75"
              >
                {tag}
              </li>
            ))}
            {isNew && (
              <li className="rounded-md bg-[#FFF3E6] px-2 py-1 text-xs font-extrabold text-[#A85A14]">
                새로 들어옴
              </li>
            )}
          </ul>
        </div>
      </header>

      {facts.length > 0 && (
        <dl className="mt-5 flex divide-x divide-line border-y border-line">
          {facts.map((f) => (
            <div key={f.label} className="flex-1 py-3 text-center">
              <dt className="text-[13px] text-cream/60">{f.label}</dt>
              <dd className="mt-0.5 font-extrabold">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {/* 행동 유도 */}
      <div className="mt-4 flex gap-2">
        {/* 검색 봇이 테마마다 이 주소를 따라가지 않게 nofollow + 미리 불러오기 끔(robots 에서도 /new 차단) */}
        <Link rel="nofollow" prefetch={false} href={`/new?theme=${t.id}`} className={`flex-1 ${BTN_PRIMARY}`}>
          다녀왔어요
        </Link>
        {t.reservation_url && (
          <ReserveLink
            href={t.reservation_url}
            themeId={t.id}
            themeName={t.name}
            cafe={t.cafe}
            source="theme"
            rel="noopener nofollow"
            className={`flex-1 ${BTN_LINE}`}
          >
            예약 페이지
          </ReserveLink>
        )}
      </div>

      <div className="mt-3">
        {isEnded(t.run_until) ? (
          <div className="rounded-2xl border-2 border-edge bg-ink px-4 py-3.5">
            <p className="text-[15px] font-extrabold">이 공연은 {untilLabel(t.run_until)?.replace(/^~|까지$/g, "")}에 끝났어요</p>
            <p className="mt-0.5 text-[13px] text-cream/70">다녀왔다면 기록은 그대로 남길 수 있어요. 앵콜·연장 소식은 공식 페이지에서 확인해 주세요.</p>
          </div>
        ) : (
          <BookingOpen rule={t.booking_open} />
        )}
      </div>

      {faq.length > 0 && (
        <section className="mt-8">
          <h2 className={H2}>자주 묻는 것</h2>
          <dl className="mt-2.5 space-y-3 text-[15px]">
            {faq.map((x) => (
              <div key={x.q}>
                <dt className="font-extrabold">{x.q}</dt>
                <dd className="mt-0.5 leading-relaxed text-cream/80">{x.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <QuizRow
        className="mt-4"
        title="내 취향과 얼마나 맞을까?"
        sub="질문 몇 개로 내 방탈출 유형과 맞는 방을 찾아 줘요"
      />

      {softOpen && (
        <p className="rounded-xl border-2 border-[#C99700]/40 bg-[#FFF4CC] px-4 py-3 text-sm font-bold text-[#5A3F00]">
          🚧 <b className="font-extrabold">가오픈(시범 운영) 중</b>인 테마예요. 난이도·인원·가격·운영 시간이 정식 오픈 때
          바뀔 수 있어요. 방문 전에 매장 공지를 꼭 확인하세요.
        </p>
      )}
      {age && (
        <p className="rounded-xl border-2 border-[#A32A1C]/40 bg-[#FBE3DF] px-4 py-3 text-sm font-bold text-[#7A1F14]">
          {age.adultOnly ? "🔞" : "⚠️"} 매장 안내: <b className="font-extrabold">{age.label}</b>. 예약 전에 매장
          예약 페이지의 안내를 꼭 확인하세요.
        </p>
      )}
      {t.teaser && (
        <section className="mt-8">
          <h2 className={H2}>줄거리</h2>
          <p className="mt-2.5 whitespace-pre-line text-[15px] leading-[1.65] text-cream/85">
            {t.teaser}
          </p>
        </section>
      )}

      <section className="mt-8">
        <h2 className={H2}>이용 정보</h2>
        <dl className="mt-2.5 space-y-1 text-[15px] leading-[1.65] text-cream/85">
          <div>
            <dt className="inline text-cream/60">매장 </dt>
            <dd className="inline">{t.cafe}</dd>
          </div>
          {t.price ? (
            <div>
              <dt className="inline text-cream/60">가격 </dt>
              <dd className="inline">{t.price.toLocaleString("ko-KR")}원</dd>
            </div>
          ) : null}
        </dl>
        <p className="mt-2 text-[13px] text-cream/60">
          가기 전에 예약 페이지에서 한 번 더 확인해 주세요. 매장 사정에 따라 바뀔 수 있어요.
        </p>
      </section>

      <div className="mt-8">
        <ThemeReviews themeId={t.id} themeName={t.name} cafe={t.cafe} />
      </div>

      {siblings.length > 0 && (
        <section className="mt-8">
          <div className="flex items-baseline justify-between">
            <h2 className={H2}>같은 매장의 다른 테마</h2>
            {brandHref && (
              <Link href={brandHref} className="text-[13px] text-cream/60 hover:text-cream">
                {brand} 전체
              </Link>
            )}
          </div>
          <div className="mt-3">
            <ThemeScroller themes={siblings} sub="meta" />
          </div>
        </section>
      )}

      {(similar.length > 0 || conditions.length > 0) && (
        <section className="mt-8">
          <h2 className={H2}>비슷한 방</h2>
          {similar.length > 0 && (
            <div className="mt-3">
              <ThemeScroller themes={similar} sub="cafe" />
            </div>
          )}
          {conditions.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {conditions.map((c) => (
                <li key={c.slug}>
                  <Link href={`/best/${c.slug}`} className={CHIP}>
                    {c.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="mt-10">
        <OwnerCTA cafe={t.cafe} />
      </div>
    </article>
  );
}
