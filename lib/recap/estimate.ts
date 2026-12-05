import type { CandidateTheme, EscapeRecord, Genre } from "../store";
import { brandOf } from "../cafe";
import { districtFromText } from "../region";
import { recordDate } from "../diary";
import { minutesLeft } from "../record-type";

// ─────────────────────────────────────────────────────────────
// 영수증 숫자(방 수·추정 지출·갇혀 있던 시간·서식지·단골집). 순수 함수.
// 지출·시간은 테마 DB 의 1인 가격·제한시간으로 낸 "추정"이다.
// 모르는 값은 DB 중앙값으로 채우고, DB 를 못 읽으면 아래 상수를 쓴다.
// ─────────────────────────────────────────────────────────────

const FALLBACK_PRICE = 25000; // 카탈로그를 못 읽을 때만
const FALLBACK_MINUTES = 70; // 카탈로그를 못 읽을 때만

export interface RecapStats {
  fromRecords: boolean;
  count: number;
  spend: number; // 원(1인·추정), 1,000원 단위
  minutes: number; // 갇혀 있던 시간(분)
  place: string; // 서식지(상권) 또는 "기타"
  brand: string | null; // 단골 브랜드
  brandCount: number; // 단골 브랜드에서 한 방 수(기록 유저만)
  successRate: number | null; // 기록 유저만
  noHint: number | null;
  topGenre: Genre | null;
}

function median(xs: number[]): number | null {
  const a = xs.filter((x) => x > 0).sort((p, q) => p - q);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
}

export function catalogAverages(catalog: CandidateTheme[]): { price: number; minutes: number } {
  return {
    price: median(catalog.map((c) => c.price ?? 0)) ?? FALLBACK_PRICE,
    minutes: median(catalog.map((c) => c.timeLimit ?? 0)) ?? FALLBACK_MINUTES,
  };
}

const squash = (s: string) => (s || "").replace(/\s+/g, "");

// 기록 → 카탈로그 테마. 이름이 같고, 여럿이면 브랜드가 같은 쪽.
export function matchTheme(r: EscapeRecord, catalog: CandidateTheme[]): CandidateTheme | null {
  const name = squash(r.themeName);
  if (!name) return null;
  const same = catalog.filter((c) => squash(c.name) === name);
  if (same.length <= 1) return same[0] ?? null;
  const brand = brandOf(r.cafeName);
  return same.find((c) => brandOf(c.cafe) === brand) ?? same[0];
}

const round1000 = (n: number) => Math.round(n / 1000) * 1000;

function topOf<K>(items: K[]): [K, number] | null {
  const m = new Map<K, number>();
  for (const k of items) m.set(k, (m.get(k) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;
}

export function yearRecords(records: EscapeRecord[], year: number): EscapeRecord[] {
  return records.filter((r) => recordDate(r).startsWith(`${year}-`));
}

export function statsFromRecords(list: EscapeRecord[], catalog: CandidateTheme[]): RecapStats {
  const avg = catalogAverages(catalog);
  let spend = 0;
  let minutes = 0;
  for (const r of list) {
    const t = matchTheme(r, catalog);
    spend += t?.price || avg.price;
    const limit = t?.timeLimit || avg.minutes;
    const left = r.success ? minutesLeft(r.remainingTime) : null;
    minutes += left != null && left < limit ? limit - left : limit;
  }
  const district = topOf(list.map((r) => districtFromText(r.cafeName)).filter((d): d is string => !!d));
  const brand = topOf(list.map((r) => brandOf(r.cafeName)).filter(Boolean));
  const genre = topOf(list.map((r) => r.genre));
  const success = list.filter((r) => r.success).length;
  return {
    fromRecords: true,
    count: list.length,
    spend: round1000(spend),
    minutes,
    place: district?.[0] ?? "기타",
    brand: brand?.[0] ?? null,
    brandCount: brand?.[1] ?? 0,
    successRate: list.length ? Math.round((success / list.length) * 100) : 0,
    noHint: list.filter((r) => r.success && r.hintCount === 0).length,
    topGenre: genre?.[0] ?? null,
  };
}

export function statsFromAnswers(
  count: number,
  place: string,
  brand: string | null,
  genre: Genre | null,
  catalog: CandidateTheme[]
): RecapStats {
  const avg = catalogAverages(catalog);
  return {
    fromRecords: false,
    count,
    spend: round1000(count * avg.price),
    minutes: count * avg.minutes,
    place,
    brand,
    brandCount: 0,
    successRate: null,
    noHint: null,
    topGenre: genre,
  };
}

// 열쇠 꾸러미 보기: 그 상권(없으면 전국)에 테마가 많은 브랜드 순
export function brandOptions(catalog: CandidateTheme[], place: string, max = 5): { name: string; count: number }[] {
  const pool = place === "기타" ? catalog : catalog.filter((c) => districtFromText(c.cafe) === place);
  const counts = new Map<string, number>();
  for (const c of pool) {
    const b = brandOf(c.cafe);
    if (b) counts.set(b, (counts.get(b) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko"))
    .slice(0, max)
    .map(([name, count]) => ({ name, count }));
}

// 실감 나는 단위로 바꾸기(크기에 맞는 것 2개). 금액은 대략값이라 화면에 "≈" 로 보여 준다.
const SPEND_UNITS: [number, string, string][] = [
  [23000, "치킨", "마리"],
  [15000, "영화 관람", "편"],
  [60000, "KTX 서울↔부산 편도", "번"],
  [1300000, "최신 휴대폰", "대"],
];
const TIME_UNITS: [number, string, string][] = [
  [120, "영화", "편"],
  [60, "드라마", "편 정주행"],
  [160, "KTX 서울→부산", "번"],
  [1440, "꼬박", "일"],
];
export function equivalents(s: Pick<RecapStats, "spend" | "minutes">): string[] {
  const out: string[] = [];
  const money = s.spend >= 2600000 ? SPEND_UNITS[3] : s.spend >= 600000 ? SPEND_UNITS[2] : s.spend >= 100000 ? SPEND_UNITS[0] : SPEND_UNITS[1];
  const m = Math.floor(s.spend / money[0]);
  if (m >= 1) out.push(`${money[1]} ${m}${money[2]}`);
  const time = s.minutes >= 2880 ? TIME_UNITS[3] : s.minutes >= 960 ? TIME_UNITS[2] : s.minutes >= 300 ? TIME_UNITS[1] : TIME_UNITS[0];
  const t = Math.floor(s.minutes / time[0]);
  if (t >= 1) out.push(time[1] === "꼬박" ? `꼬박 ${t}일` : `${time[1]} ${t}${time[2]}`);
  return out;
}

// DB 에 있는 테마 중 몇 %만큼 했나(재미용 비교. 같은 방을 다시 한 것도 센다)
export function catalogShare(count: number, catalogSize: number): number | null {
  if (catalogSize < 100 || count < 30) return null;
  return Math.min(100, Math.round((count / catalogSize) * 100));
}

export function formatWon(n: number): string {
  return `₩${n.toLocaleString("ko-KR")}`;
}

export function formatDuration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m}분`;
  return m ? `${h}시간 ${m}분` : `${h}시간`;
}
