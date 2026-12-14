import { isEnded } from "@/lib/immersive";
import { cache } from "react";
import { publicClient } from "@/lib/supabase/public";
import { brandOf } from "@/lib/cafe";
import { normalizeGenre } from "@/lib/genre";
import { regionFromText, REGIONS, type Region } from "@/lib/region";
import type { Genre } from "@/lib/store";
import type { Popularity } from "@/lib/popularity";

// ─────────────────────────────────────────────────────────────
// 서버 전용 카탈로그 읽기 + 지역/브랜드 묶음.
// 목록 페이지(/region/[region], /cafe/[brand])·테마 상세·사이트맵이 공유한다.
// 카탈로그를 한 번만 읽고 메모리에서 묶는다(지역은 DB 컬럼이 아니라 코드 추론값).
// ─────────────────────────────────────────────────────────────

export type ThemeRow = {
  id: string;
  name: string;
  cafe: string;
  genre: Genre;
  difficulty: number;
  fear_level: number;
  tags: string[] | null;
  teaser: string | null;
  time_limit: number | null;
  players: string | null;
  reservation_url: string | null;
  poster_url?: string | null; // 공식 포스터 주소(없으면 장르 색 표지)
  booking_open?: string | null; // 예약 오픈 규칙(예: "7일 전 자정")
  price?: number | null; // 1인 가격(원, 0 = 모름)
  created_at?: string | null; // 새로 들어온 테마 정렬용(목록 조회에만 있음)
  run_until?: string | null; // 기간 한정 공연의 마지막 날(지나면 목록·검색·사이트맵에서 빠짐)
};

// 이보다 테마가 적은 지역·브랜드는 페이지를 만들지 않는다(얇은 페이지 방지).
export const MIN_THEMES = 3;
// 브랜드는 작은 매장(테마 1~2개)도 찾을 수 있어야 해서 1개부터 보여 준다.
export const MIN_BRAND_THEMES = 1;

// DB 못 읽으면 빈 배열 → 목록 페이지가 생성되지 않을 뿐 빌드는 통과.
export const getAllThemes = cache(async (): Promise<ThemeRow[]> => {
  try {
    const { data } = await publicClient()
      .from("catalog")
      .select(
        "id,name,cafe,genre,difficulty,fear_level,tags,teaser,time_limit,players,reservation_url,poster_url,booking_open,price,created_at,run_until"
      )
      .order("created_at", { ascending: true });
    // 크롤링한 장르를 앱 장르로 묶는다(목록 페이지·테마 상세가 같은 기준을 쓰도록)
    // 끝난 기간 한정 공연(run_until 이 지난 것)은 목록·검색·추천·사이트맵에서 뺀다. 테마 페이지는 남기고 '끝났어요' 표시.
    const now = new Date();
    return ((data as ThemeRow[]) ?? [])
      .filter((t) => !isEnded(t.run_until, now))
      .map((t) => ({ ...t, genre: normalizeGenre(t.genre, t.tags) }));
  } catch {
    return [];
  }
});

function groupBy<K>(rows: ThemeRow[], keyOf: (t: ThemeRow) => K | null) {
  const map = new Map<K, ThemeRow[]>();
  for (const t of rows) {
    const key = keyOf(t);
    if (key === null) continue;
    const list = map.get(key);
    if (list) list.push(t);
    else map.set(key, [t]);
  }
  return map;
}

export async function themesByRegion(): Promise<Map<Region, ThemeRow[]>> {
  return groupBy(await getAllThemes(), (t) => regionFromText(t.cafe));
}

export async function themesByBrand(): Promise<Map<string, ThemeRow[]>> {
  return groupBy(await getAllThemes(), (t) => brandOf(t.cafe) || null);
}

export type Listed<K> = { key: K; count: number };

// 페이지가 실제로 존재하는 지역 (REGIONS 순서 유지)
export async function listedRegions(): Promise<Listed<Region>[]> {
  const map = await themesByRegion();
  return REGIONS.map((key) => ({ key, count: map.get(key)?.length ?? 0 })).filter(
    (r) => r.count >= MIN_THEMES
  );
}

// 페이지가 실제로 존재하는 브랜드 (테마 많은 순)
export async function listedBrands(): Promise<Listed<string>[]> {
  const map = await themesByBrand();
  return [...map.entries()]
    .map(([key, list]) => ({ key, count: list.length }))
    .filter((b) => b.count >= MIN_BRAND_THEMES)
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key, "ko"));
}

// generateStaticParams 용 경로 값. dev 서버는 dynamicParams = false 일 때
// 요청 경로를 인코딩된 채로 비교해서, 한글 값을 그대로 주면 전부 404 가 된다.
// 빌드(프로덕션)는 원래 값 그대로 써야 하므로 dev 에서만 인코딩한다.
export function staticParam(value: string): string {
  return process.env.NODE_ENV === "development"
    ? encodeURIComponent(value)
    : value;
}

// 한글 경로 파라미터 복원. 잘못 인코딩된 값은 null → 호출부에서 404.
export function decodeParam(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

// 최근 N일 예약 페이지 이동이 많은 테마(id·횟수). 함수가 아직 없거나 실패하면 빈 배열.
export async function popularThemes(
  days = 7,
  maxRows = 10
): Promise<{ themeId: string; clicks: number }[]> {
  try {
    const { data, error } = await publicClient().rpc("popular_themes", {
      days,
      max_rows: maxRows,
    });
    if (error || !data) return [];
    return (data as { theme_id: string; clicks: number }[]).map((r) => ({
      themeId: r.theme_id,
      clicks: Number(r.clicks),
    }));
  } catch {
    return [];
  }
}

// 테마별 인기 지표(리스트 인기순 정렬용). theme_popularity() 가 있으면 그걸, 없으면 popular_themes(30일·상위 20) 로 대신한다.
// 실패하면 빈 맵 → 정렬은 포스터·난이도·이름 순으로만 된다.
export const getPopularity = cache(async (): Promise<Popularity> => {
  const map: Popularity = new Map();
  try {
    const { data, error } = await publicClient().rpc("theme_popularity");
    if (!error && data) {
      for (const r of data as { theme_id: string; clicks_30: number; clicks_all: number; records: number }[]) {
        map.set(r.theme_id, { clicks30: Number(r.clicks_30) || 0, clicksAll: Number(r.clicks_all) || 0, records: Number(r.records) || 0 });
      }
      return map;
    }
  } catch {
    // 아래 대체로
  }
  for (const p of await popularThemes(30, 20)) map.set(p.themeId, { clicks30: p.clicks, clicksAll: p.clicks, records: 0 });
  return map;
});
