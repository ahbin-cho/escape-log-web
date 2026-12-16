// 예약 페이지 이동이 "어디서 시작됐나". 순수 함수(테스트 대상).
// 링크에는 #from=home-hot 처럼 # 뒤에 붙인다: 구글은 # 뒤를 무시해서 같은 페이지가 주소 여러 개로 쌓이지 않는다
// (?from= 을 쓰던 때 Search Console 에 대체 페이지 76개가 잡혔다, 2026-12-16). 예전 ?from= 링크도 계속 읽는다.

// DB 체크 제약(reservation_clicks.source)에 처음부터 있던 값
const BASE = ["theme", "card", "recommend", "home", "recap"] as const;
// 새 값 → DB 에 새 값이 아직 없을 때 대신 넣을 예전 값
const FALLBACK = {
  "home-hot": "home",
  "home-area": "home",
  "home-condition": "home",
  "home-spotlight": "home",
  "home-opens": "home",
  "home-new": "home",
  "home-brand": "home",
  area: "theme",
  spotlight: "theme",
  immersive: "theme",
} as const;

export type ReserveSource = (typeof BASE)[number] | keyof typeof FALLBACK;

export const SOURCE_LABEL: Record<ReserveSource, string> = {
  theme: "테마 상세 페이지",
  card: "추천·목록 카드",
  recommend: "취향 맞춤 추천",
  home: "홈 화면(구역 모름)",
  recap: "영수증 추천",
  "home-hot": "홈 · 이번 달 많이 찾는 방",
  "home-area": "홈 · 동네로 찾기",
  "home-condition": "홈 · 어떤 방 찾아?",
  "home-spotlight": "홈 · 기간 모음(연말 등)",
  "home-opens": "홈 · 오늘 예약 열리는 방",
  "home-new": "홈 · 최근 새로 담은 방",
  "home-brand": "홈 · 많이 찾는 브랜드",
  area: "동네 페이지",
  spotlight: "모음 페이지",
  immersive: "이머시브 페이지",
};

function known(v: string | null | undefined): ReserveSource | null {
  return v && Object.prototype.hasOwnProperty.call(SOURCE_LABEL, v) ? (v as ReserveSource) : null;
}

export function parseFrom(search: string, hash: string): ReserveSource | null {
  return (
    known(new URLSearchParams(hash.replace(/^#/, "")).get("from")) ??
    known(new URLSearchParams(search).get("from"))
  );
}

export function sourceFromLocation(search: string, hash: string, fallback: ReserveSource): ReserveSource {
  return parseFrom(search, hash) ?? fallback;
}

// 홈의 브랜드·조건·동네 구역은 목록 페이지를 한 번 거친다. 그 목록에서 누른 테마에만 홈 구역을 이어 준다.
export type Carried = { path: string; from: string };
export function carriedSource(saved: Carried | null, path: string): ReserveSource | null {
  return saved && saved.path === path ? known(saved.from) : null;
}

// 큰 묶음(홈·테마…)으로 되돌린 값. 매장에 주는 리포트는 홈 안의 구역까지 나누지 않는다
export function baseSource(source: string): ReserveSource {
  return source in FALLBACK ? FALLBACK[source as keyof typeof FALLBACK] : (source as ReserveSource);
}

// 넣어 볼 순서. DB 제약·열이 아직 옛날 것이어도 클릭은 잃지 않게 한다.
export function clickAttempts(
  source: ReserveSource,
  typeId: string | null
): { source: ReserveSource; type_id?: string }[] {
  const old = baseSource(source);
  const out: { source: ReserveSource; type_id?: string }[] = [];
  if (typeId) out.push({ source, type_id: typeId });
  else out.push({ source });
  if (old !== source) out.push(typeId ? { source: old, type_id: typeId } : { source: old });
  if (typeId) out.push({ source: old });
  return out;
}
