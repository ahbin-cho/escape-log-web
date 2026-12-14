import { posterSrc } from "./ui";

// ─────────────────────────────────────────────────────────────
// 테마 리스트 인기순 정렬(운영자 요청 2026-12-14). 순수 함수.
// 1) 포스터 있는 테마 먼저 2) 인기 점수 높은 순 3) 동률이면 난이도 높은 순(또는 tie) → 이름 가나다순.
// 인기 점수 = 최근 30일 예약 클릭 ×3 + 전체 예약 클릭 + 다녀왔어요 기록 ×2.
// 데이터는 theme_popularity() (없으면 popular_themes) 에서 온다 → lib/catalog-server.ts getPopularity().
// ─────────────────────────────────────────────────────────────

export type PopularityStat = { clicks30: number; clicksAll: number; records: number };
export type Popularity = Map<string, PopularityStat>;

export function popularityScore(s: PopularityStat | undefined): number {
  if (!s) return 0;
  return s.clicks30 * 3 + s.clicksAll + s.records * 2;
}

type Sortable = { id: string; name: string; difficulty: number; poster_url?: string | null };

export function sortByPopularity<T extends Sortable>(list: T[], pop: Popularity, tie?: (t: T) => number): T[] {
  const score = new Map(list.map((t) => [t.id, popularityScore(pop.get(t.id))]));
  const has = (t: T) => (posterSrc(t.poster_url) ? 1 : 0);
  return [...list].sort(
    (a, b) =>
      has(b) - has(a) ||
      score.get(b.id)! - score.get(a.id)! ||
      (tie ? tie(a) - tie(b) : b.difficulty - a.difficulty) ||
      a.name.localeCompare(b.name, "ko")
  );
}

// 묶음(브랜드 섹션 등)의 인기: 안에 든 테마 점수의 합
export function groupScore(list: { id: string }[], pop: Popularity): number {
  return list.reduce((n, t) => n + popularityScore(pop.get(t.id)), 0);
}

// 묶음 정렬(지역 페이지의 브랜드 섹션): 포스터가 절반도 안 되는 묶음은 아래로(sortGroupsPosterFirst 규칙 유지),
// 그 안에서 인기 합이 큰 묶음 먼저, 같으면 원래 순서(테마 많은 순). 묶음 안 테마는 sortByPopularity.
export function sortGroupsByPopularity<K, T extends Sortable>(groups: [K, T[]][], pop: Popularity): [K, T[]][] {
  const full = (list: T[]) => (list.filter((t) => posterSrc(t.poster_url)).length * 2 >= list.length ? 1 : 0);
  return groups
    .map(([k, list]) => [k, sortByPopularity(list, pop)] as [K, T[]])
    .sort((a, b) => full(b[1]) - full(a[1]) || groupScore(b[1], pop) - groupScore(a[1], pop));
}
