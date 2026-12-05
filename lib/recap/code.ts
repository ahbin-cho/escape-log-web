import { GENRES, type Genre } from "../store";
import { decodeShare, encodeShare, type SharedResult } from "../quiz/share";
import type { Draw, Play, TypeId } from "../quiz/slots";
import { COMMON_GRUDGES, DRAW_GRUDGES, PLAY_GRUDGES, ANYWHERE, allGrudges } from "./data";
import { CLUTCHES, PARTIES, PAYOFFS, ROLES, type Persona } from "./persona";
import type { RecapStats } from "./estimate";

// ─────────────────────────────────────────────────────────────
// 영수증 공유 코드. 서버에 저장하지 않고 주소(/recap/r/<코드>)에 담는다.
//
//   <진단 7자><영수증 25자><별명 base64url>[~<단골 브랜드 base64url>]
//
// 진단 7자 = 취향 찾기 공유 코드(lib/quiz/share)의 앞 7자 그대로(유형·장르·공포·난이도·힌트·인원·시간).
//   → "앞 7자 + 별명"이 곧 진단 코드라 /match·/team 이 바로 돌아간다(quizCodeOf).
// 영수증 25자(전부 base36 소문자):
//   판(1)=1 · 출처(1) r 기록/q 문답 · 방 수(2) · 지출 천원 단위(3) · 갇힌 분(3) · 서식지(2) · 최애 장르(1)
//   · 썰 비트(6) · 단골 브랜드 방 수(2) · 성공률(2) · 노힌트(2)   (성공률·노힌트 "zz" = 없음)
//   판 2(29자)는 끝에 2단 문답 4자: 본업·최애 포인트·인원·남은 10분(각 0 = 없음, 1~ = 목록 순서+1)
//   판 1(25자) 주소도 계속 읽는다(2단 문답 없이).
// 누구나 주소를 고칠 수 있으므로 읽을 때 전부 다시 검증하고, 깨지면 null.
// 총평·칭호·쫄보도는 주소에 담지 않고 받는 쪽에서 다시 계산한다(같은 입력 = 같은 문장).
// ─────────────────────────────────────────────────────────────

const VERSION = "2";
const BODY_LEN: Record<string, number> = { "1": 25, "2": 29 };
const NONE2 = 36 * 36 - 1; // "zz"

// 서식지 목록. ★ 뒤에 추가만 하고 순서를 바꾸지 않는다(이미 공유한 주소가 깨진다).
// 0 = 기타(전국구). 8방향 자물쇠 8곳을 앞에, 나머지는 lib/region 의 상권 키워드.
export const RECAP_PLACES = [
  ANYWHERE,
  "홍대", "건대", "잠실", "수원", "강남", "전주", "동성로", "서면",
  "연남", "신촌", "성수", "강북", "노원", "종로", "을지로", "명동", "이태원", "신림", "사당", "목동", "왕십리", "수유", "혜화", "대학로", "구로", "영등포",
  "성남", "분당", "판교", "일산", "고양", "부천", "안양", "평촌", "안산", "용인", "의정부", "김포", "광명", "하남", "화성", "동탄", "남양주", "파주", "시흥",
  "부평", "송도", "구월", "계양", "주안",
  "해운대", "남포", "광안", "사상", "센텀",
  "반월당", "수성",
  "둔산", "유성", "은행동",
  "충장로", "상무", "첨단",
  "삼산", "성남동",
  "춘천", "원주", "강릉", "속초",
  "청주", "충주",
  "천안", "아산", "서산",
  "익산", "군산",
  "여수", "순천", "목포",
  "포항", "경주", "구미", "안동",
  "창원", "김해", "진주", "양산", "거제",
  "서귀포",
] as const;

// 썰 비트 자리: 묶음마다 자리를 잡아 두고(공통 0~7 · 끌림 8~15 · 방식 16~21 · 동네 22~25 · 공통 추가 26~29),
// 묶음 안에서는 배열 순서. 자리는 고정이라 뒤에 추가만 한다.
const SLOT = { common: 0, draw: 8, play: 16, local: 22, common2: 26 } as const;
const LOCAL_IDS = ["g1", "g2", "g3", "g4", "g5"];
const LOCAL_SLOT: Record<string, number> = { g1: 0, g2: 1, g3: 2, g4: 0, g5: 1 }; // 동네(g1~3)·전국구(g4~5)는 같이 안 나온다

function grudgeBit(id: string, draw: Draw, play: Play): number | null {
  const c = COMMON_GRUDGES.findIndex((g) => g.id === id);
  if (c >= 0 && c < 8) return SLOT.common + c;
  if (c >= 8 && c < 12) return SLOT.common2 + (c - 8);
  const d = DRAW_GRUDGES[draw].findIndex((g) => g.id === id);
  if (d >= 0) return SLOT.draw + d;
  const p = PLAY_GRUDGES[play].findIndex((g) => g.id === id);
  if (p >= 0) return SLOT.play + p;
  if (LOCAL_IDS.includes(id)) return SLOT.local + LOCAL_SLOT[id];
  return null;
}

const b36 = (n: number, len: number) => Math.max(0, Math.min(36 ** len - 1, Math.round(n))).toString(36).padStart(len, "0");
const n36 = (s: string) => parseInt(s, 36);

function toBase64Url(text: string): string {
  let bin = "";
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64Url(code: string): string {
  const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
}

export interface RecapShare {
  quiz: SharedResult; // 유형·장르·공포… + 별명(없으면 "친구")
  stats: RecapStats;
  grudges: string[]; // 고른 썰 id
  persona?: Persona; // 2단 문답(판 1 주소에는 없음)
}

const enc = <T extends string>(list: readonly T[], v: T | undefined) => b36(v ? list.indexOf(v) + 1 : 0, 1);
const dec = <T extends string>(list: readonly T[], ch: string): T | undefined | null => {
  const i = n36(ch);
  if (Number.isNaN(i) || i > list.length) return null; // 깨짐
  return i ? list[i - 1] : undefined;
};

export function encodeRecap(r: RecapShare): string {
  const [draw, play] = r.quiz.typeId.split("-") as [Draw, Play];
  const full = encodeShare(r.quiz);
  const head = full.slice(0, 7);
  const name = full.slice(7);
  const s = r.stats;
  let bits = 0;
  for (const id of r.grudges) {
    const b = grudgeBit(id, draw, play);
    if (b !== null) bits += 2 ** b;
  }
  const place = Math.max(0, (RECAP_PLACES as readonly string[]).indexOf(s.place));
  const genre = s.topGenre ? GENRES.indexOf(s.topGenre) + 1 : 0;
  const body = [
    VERSION,
    s.fromRecords ? "r" : "q",
    b36(Math.min(999, s.count), 2),
    b36(s.spend / 1000, 3),
    b36(s.minutes, 3),
    b36(place, 2),
    b36(genre, 1),
    b36(bits, 6),
    b36(s.brand ? s.brandCount : 0, 2),
    b36(s.successRate ?? NONE2, 2),
    b36(s.noHint ?? NONE2, 2),
    enc(ROLES, r.persona?.role),
    enc(PAYOFFS, r.persona?.payoff),
    enc(PARTIES, r.persona?.party),
    enc(CLUTCHES, r.persona?.clutch),
  ].join("");
  const brand = s.brand ? `~${toBase64Url(Array.from(s.brand.trim()).slice(0, 20).join(""))}` : "";
  return `${head}${body}${name}${brand}`;
}

export function decodeRecap(raw: string): RecapShare | null {
  try {
    // 메신저가 공유 문구를 주소 뒤에 이어 붙이는 일이 있다("…코드%20내 방탈출 영수증…").
    // 코드에 쓰는 글자(영숫자·-·_·~)가 끝나는 데서 자른다.
    const code = (decodeURIComponent(raw).match(/^[0-9A-Za-z_~-]+/) ?? [""])[0];
    const [main, brandPart, ...more] = code.split("~");
    const len = BODY_LEN[main[7]];
    if (more.length || !len || !new RegExp(`^[0-9a-z]{${7 + len}}[A-Za-z0-9_-]*$`).test(main)) return null;
    const head = main.slice(0, 7);
    const body = main.slice(7, 7 + len);
    const name = main.slice(7 + len);
    const quiz = decodeShare(head + name);
    if (!quiz) return null;
    if (!/^[rq]$/.test(body[1])) return null;
    const [draw, play] = quiz.typeId.split("-") as [Draw, Play];

    const count = n36(body.slice(2, 4));
    const spend = n36(body.slice(4, 7)) * 1000;
    const minutes = n36(body.slice(7, 10));
    const placeIdx = n36(body.slice(10, 12));
    const genreIdx = n36(body.slice(12, 13));
    const bits = n36(body.slice(13, 19));
    const brandCount = n36(body.slice(19, 21));
    const rate = n36(body.slice(21, 23));
    const noHint = n36(body.slice(23, 25));
    if (count < 1 || count > 999) return null;
    if (placeIdx >= RECAP_PLACES.length || genreIdx > GENRES.length) return null;
    if (rate !== NONE2 && rate > 100) return null;

    const place = RECAP_PLACES[placeIdx];
    // 비트 → 썰 id (그 유형·동네에서 실제로 나올 수 있는 것만)
    const ids: string[] = [];
    for (const g of allGrudges(quiz.typeId as TypeId, place)) {
      const b = grudgeBit(g.id, draw, play);
      if (b !== null && Math.floor(bits / 2 ** b) % 2 === 1) ids.push(g.id);
    }
    let brand: string | null = null;
    if (brandPart !== undefined) {
      if (!/^[A-Za-z0-9_-]+$/.test(brandPart)) return null;
      brand = Array.from(fromBase64Url(brandPart).replace(/[\u0000-\u001f\u007f]/g, "").trim()).slice(0, 20).join("") || null;
    }
    const stats: RecapStats = {
      fromRecords: body[1] === "r",
      count,
      spend,
      minutes,
      place,
      brand,
      brandCount: brand ? brandCount : 0,
      successRate: rate === NONE2 ? null : rate,
      noHint: noHint === NONE2 ? null : noHint,
      topGenre: genreIdx ? (GENRES[genreIdx - 1] as Genre) : null,
    };
    let persona: Persona | undefined;
    if (body[0] === "2") {
      const role = dec(ROLES, body[25]);
      const payoff = dec(PAYOFFS, body[26]);
      const party = dec(PARTIES, body[27]);
      const clutch = dec(CLUTCHES, body[28]);
      if (role === null || payoff === null || party === null || clutch === null) return null;
      if (role || payoff || party || clutch) persona = { role, payoff, party, clutch };
    }
    return { quiz, stats, grudges: ids, ...(persona ? { persona } : {}) };
  } catch {
    return null; // 깨진 퍼센트 인코딩·base64·UTF-8
  }
}

// 친구 궁합·팀 조합에 쓰는 진단 코드 = 앞 7자 + 별명
export function quizCodeOf(recapCode: string): string {
  const main = (decodeURIComponent(recapCode).match(/^[0-9A-Za-z_~-]+/) ?? [""])[0].split("~")[0];
  return main.slice(0, 7) + main.slice(7 + (BODY_LEN[main[7]] ?? 25));
}

export function recapPath(code: string): string {
  return `/recap/r/${code}`;
}

