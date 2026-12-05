import { listedConditions, type BestCondition } from "./best";
import { brandOf } from "./cafe";
import type { ThemeRow } from "./catalog-server";
import { regionFromText } from "./region";

// 페이지끼리 서로 이어 주는 "같이 찾아볼 곳"(운영자 요청 2026-12-05).
// 전부 나열하지 않고 지금 보는 페이지와 겹치는 정도로 골라 앞에 둔다.

type Ranked = { key: string; count: number };

function rank(map: Map<string, number>, min: number, limit: number): Ranked[] {
  return [...map.entries()]
    .filter(([, n]) => n >= min)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko"))
    .slice(0, limit)
    .map(([key, count]) => ({ key, count }));
}

// 조건 페이지 → 이 조건에 맞는 테마가 많은 브랜드
export function brandsForThemes(themes: ThemeRow[], limit = 10, min = 2): Ranked[] {
  const m = new Map<string, number>();
  for (const t of themes) {
    const b = brandOf(t.cafe);
    if (b) m.set(b, (m.get(b) ?? 0) + 1);
  }
  return rank(m, min, limit);
}

// 브랜드 페이지 → 이 브랜드 테마가 걸리는 조건(조건 페이지가 실제로 있는 것만)
export function conditionsForThemes(
  themes: ThemeRow[],
  all: ThemeRow[],
  limit = 8
): { condition: BestCondition; count: number }[] {
  return listedConditions(all)
    .map(({ condition }) => ({ condition, count: themes.filter(condition.match).length }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

// 브랜드 페이지 → 같은 지역에 매장이 있는 다른 브랜드(겹치는 지역의 테마 수 순)
export function neighborBrands(brand: string, all: ThemeRow[], limit = 12): Ranked[] {
  const mine = new Set<string>();
  for (const t of all) {
    if (brandOf(t.cafe) !== brand) continue;
    const r = regionFromText(t.cafe);
    if (r) mine.add(r);
  }
  const m = new Map<string, number>();
  for (const t of all) {
    const b = brandOf(t.cafe);
    if (!b || b === brand) continue;
    const r = regionFromText(t.cafe);
    if (r && mine.has(r)) m.set(b, (m.get(b) ?? 0) + 1);
  }
  return rank(m, 1, limit);
}
