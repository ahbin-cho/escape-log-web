import { brandOf } from "./cafe";
import type { Region } from "./region";

// ─────────────────────────────────────────────────────────────
// 동네(상권) 단위 묶음: "홍대 방탈출"처럼 사람들이 실제로 검색하는 단위(운영자 결정 2026-12-16).
// /region/홍대 페이지·홈 '동네로 찾기'·사이트맵·테마 상세가 함께 쓴다. 순수 함수만 둔다.
// ─────────────────────────────────────────────────────────────

export type Area = {
  key: string; // 주소 값(/region/홍대)
  name: string; // 화면·제목에 쓰는 이름. 다른 지역과 헷갈리는 곳은 시도를 붙인다
  region: Region;
  match: string[]; // 매장 이름에 이 말이 있으면 이 동네
  spotlight?: string; // 이미 색인된 지역 모음(/spotlight/…)이 있으면 그쪽을 동네 페이지로 쓴다(같은 내용 두 장 방지)
};

// 테마가 이보다 적은 동네는 페이지를 만들지 않는다(얇은 페이지 방지)
export const MIN_AREA_THEMES = 15;

export const AREAS: Area[] = [
  { key: "홍대", name: "홍대", region: "서울", match: ["홍대"] },
  { key: "강남", name: "강남", region: "서울", match: ["강남"] },
  { key: "잠실", name: "잠실", region: "서울", match: ["잠실"] },
  { key: "건대", name: "건대", region: "서울", match: ["건대"] },
  { key: "수원", name: "수원", region: "경기", match: ["수원"], spotlight: "suwon" },
  { key: "안양", name: "안양", region: "경기", match: ["안양"] },
  { key: "부천", name: "부천", region: "경기", match: ["부천"] },
  { key: "안산", name: "안산", region: "경기", match: ["안산"] },
  { key: "부평", name: "부평", region: "인천", match: ["부평"], spotlight: "bupyeong" },
  { key: "서면", name: "부산 서면", region: "부산", match: ["서면"] },
  { key: "동성로", name: "대구 동성로", region: "대구", match: ["동성로"], spotlight: "daegu" },
  { key: "둔산", name: "대전 둔산", region: "대전", match: ["둔산"] },
  { key: "은행동", name: "대전 은행동", region: "대전", match: ["은행동", "은행점", "은행직영점"] },
  { key: "전주", name: "전주", region: "전북", match: ["전주"] },
  { key: "천안", name: "천안", region: "충남", match: ["천안"] },
];

// 이름에 동네가 없는 매장. 공식 홈페이지에서 위치를 확인한 곳만 넣는다(2026-12-16 확인).
// 키이스케이프 후즈데어·STATION·LOG_IN·우주라이크·더오름 등은 공식 사이트에 지점 주소가 안 적혀 있어 넣지 않았다.
const CAFE_AREA: Record<string, string> = {
  "딥띵커": "홍대", // deepthinker.co.kr "서울 홍대 · 2개 지점"
  "키이스케이프 무비무드": "강남", // keyescape.com 예약 화면의 지점 선택 "무비무드 강남"
};

export function areaByKey(key: string): Area | null {
  return AREAS.find((a) => a.key === key) ?? null;
}

export function areaOf(cafe: string): Area | null {
  const hit = AREAS.find((a) => a.match.some((m) => cafe.includes(m)));
  if (hit) return hit;
  const known = Object.entries(CAFE_AREA).find(([prefix]) => cafe.startsWith(prefix));
  return known ? areaByKey(known[1]) : null;
}

export function themesInArea<T extends { cafe: string }>(key: string, themes: T[]): T[] {
  return themes.filter((t) => areaOf(t.cafe)?.key === key);
}

// 페이지가 있는 동네(테마 많은 순)
export function listedAreas(themes: { cafe: string }[]): { area: Area; count: number }[] {
  const counts = new Map<string, number>();
  for (const t of themes) {
    const a = areaOf(t.cafe);
    if (a) counts.set(a.key, (counts.get(a.key) ?? 0) + 1);
  }
  return AREAS.map((area) => ({ area, count: counts.get(area.key) ?? 0 }))
    .filter((x) => x.count >= MIN_AREA_THEMES)
    .sort((a, b) => b.count - a.count || a.area.name.localeCompare(b.area.name, "ko"));
}

// 이 동네를 대표하는 주소. spotlightSlugs = 지금 실제로 있는 모음 페이지들
export function areaHref(a: Area, spotlightSlugs: ReadonlySet<string>): string {
  return areaRedirect(a, spotlightSlugs) ?? `/region/${a.key}`;
}

export function areaRedirect(a: Area, spotlightSlugs: ReadonlySet<string>): string | null {
  return a.spotlight && spotlightSlugs.has(a.spotlight) ? `/spotlight/${a.spotlight}` : null;
}

// 순서를 지키면서 한 브랜드가 줄을 다 차지하지 않게 perBrand 개까지만
export function mixBrands<T extends { cafe: string }>(themes: T[], limit: number, perBrand = 2): T[] {
  const used = new Map<string, number>();
  const out: T[] = [];
  for (const t of themes) {
    if (out.length >= limit) break;
    const b = brandOf(t.cafe);
    const n = used.get(b) ?? 0;
    if (n >= perBrand) continue;
    used.set(b, n + 1);
    out.push(t);
  }
  return out;
}
