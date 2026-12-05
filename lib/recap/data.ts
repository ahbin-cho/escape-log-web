import type { CandidateTheme } from "../store";
import type { Draw, Play, TypeId } from "../quiz/slots";
import { districtFromText, REGION_KEYWORDS, REGIONS } from "../region";
import { brandOf } from "../cafe";

// ─────────────────────────────────────────────────────────────
// 방탈출 영수증 뽑기(/recap) 고정 데이터. 연말결산이 아니라 언제든 재미로 뽑는 영수증. 문구는 운영자가 고칠 수 있게 여기 모아 둔다.
//  · 방향 자물쇠(8방향 서식지) · 버튼 자물쇠(겪은 썰) · 유형별 종이 16종
// 썰 id 는 나중에 공유 코드에 들어가므로 바꾸지 말고 뒤에 추가만 한다.
// 매장·브랜드 성격을 단정하는 문구는 쓰지 않는다(사실 숫자만).
// ─────────────────────────────────────────────────────────────

export const ANYWHERE = "기타"; // 여기저기·전국구

// ── 방향 자물쇠: 8방향 = DB 에 테마가 많은 상권 8곳(2026-12 기준, 대략 지도 방향) ──
export type Direction = "nw" | "n" | "ne" | "w" | "e" | "sw" | "s" | "se";
export const DIRECTION_ORDER: (Direction | "center")[] = ["nw", "n", "ne", "w", "center", "e", "sw", "s", "se"];
export const DIRECTION_PLACE: Record<Direction, string> = {
  nw: "홍대",
  n: "건대",
  ne: "잠실",
  w: "수원",
  e: "강남",
  sw: "전주",
  s: "동성로",
  se: "서면",
};
export const DIRECTION_ARROW: Record<Direction, string> = {
  nw: "↖",
  n: "↑",
  ne: "↗",
  w: "←",
  e: "→",
  sw: "↙",
  s: "↓",
  se: "↘",
};

// "다른 동네": 시/도별 상권 중 테마가 있는 곳만, 많은 순
export function otherPlaces(catalog: CandidateTheme[]): { region: string; places: { name: string; count: number }[] }[] {
  const counts = new Map<string, number>();
  for (const c of catalog) {
    const d = districtFromText(c.cafe);
    if (d) counts.set(d, (counts.get(d) ?? 0) + 1);
  }
  const main = new Set(Object.values(DIRECTION_PLACE));
  return REGIONS.map((region) => ({
    region,
    places: [...new Set(REGION_KEYWORDS[region].map((k) => (k === "홍익" ? "홍대" : k)))]
      .filter((k) => k !== region && counts.has(k) && !main.has(k))
      .map((name) => ({ name, count: counts.get(name)! }))
      .sort((a, b) => b.count - a.count),
  })).filter((g) => g.places.length > 0);
}

// ── 서식지 한 줄: DB 에서 센 사실만 ──
export interface PlaceFacts {
  place: string;
  themes: number;
  brands: number;
  topGenre: string | null;
  topShare: number; // %
}

export function placeFacts(catalog: CandidateTheme[], place: string): PlaceFacts | null {
  if (place === ANYWHERE) return null;
  const pool = catalog.filter((c) => districtFromText(c.cafe) === place);
  if (pool.length < 3) return null;
  const genres = new Map<string, number>();
  const brands = new Set<string>();
  for (const c of pool) {
    genres.set(c.genre, (genres.get(c.genre) ?? 0) + 1);
    brands.add(brandOf(c.cafe));
  }
  const [topGenre, n] = [...genres.entries()].sort((a, b) => b[1] - a[1])[0];
  return { place, themes: pool.length, brands: brands.size, topGenre, topShare: Math.round((n / pool.length) * 100) };
}

export function placeLine(f: PlaceFacts | null): string | null {
  if (!f) return null;
  const lean = f.topShare >= 30 ? ` · ${f.topGenre} ${f.topShare}%로 제일 많은 동네` : "";
  return `${f.place}: 테마 ${f.themes}개${lean}`;
}

// ── 버튼 자물쇠 한 칸 = 영수증 품목 한 줄 ──
export interface Grudge {
  id: string;
  button: string; // 버튼에 쓰는 짧은 말
  item: string; // 영수증 품목 이름
  price: string; // 영수증 금액 칸(농담). 실제 금액이 아니다
}

// 누구에게나 나오는 칸
export const COMMON_GRUDGES: Grudge[] = [
  { id: "c1", button: "1분 남기고 실패", item: "1분 모자람", price: "-₩59,999" },
  { id: "c2", button: "자물쇠 방향 착각", item: "방향 자물쇠 역주행", price: "-자존심" },
  { id: "c3", button: "힌트 썼는데 더 헷갈림", item: "힌트 역효과", price: "+혼란 1" },
  { id: "c4", button: "정답인데 안 열려서 다 의심", item: "자물쇠 불신", price: "-₩0" },
  { id: "c5", button: "예약 오픈 자정에 광클", item: "자정 광클 수당", price: "+손가락" },
  { id: "c6", button: "입장 5분 전 헐레벌떡 도착", item: "지각 직전 질주", price: "+심박수" },
  { id: "c7", button: "힌트 무전 3연타", item: "무전 3연타", price: "자존심 -10" },
  { id: "c8", button: "보드판에 낙서만 하다 나옴", item: "보드판 낙서 작품", price: "무료 서비스" },
  { id: "c9", button: "직원 설명 하나도 기억 안 남", item: "오리엔테이션 증발", price: "-설명 전부" },
  { id: "c10", button: "같은 자물쇠 세 명이 동시에 잡음", item: "자물쇠 쟁탈전", price: "+5분 지연" },
];

// 끌리는 것(draw)별 칸. 매장 탓으로 읽히는 문구(“장치 고장” 단정 등)는 쓰지 않는다.
export const DRAW_GRUDGES: Record<Draw, Grudge[]> = {
  thrill: [
    { id: "t1", button: "입구에서 이미 비명", item: "선(先)비명", price: "+데시벨" },
    { id: "t2", button: "배우랑 눈 마주침", item: "눈맞춤 위로금", price: "₩0" },
    { id: "t3", button: "귀신 피하다 팀원 밀침", item: "팀원 방패 사용료", price: "-우정" },
    { id: "t4", button: "눈 감고 진행", item: "청각 플레이", price: "+상상력" },
    { id: "t5", button: "나가서 다리 풀림", item: "퇴장 후 후들거림", price: "+10분" },
    { id: "t6", button: "제일 무서운 방에 내가 끌고 감", item: "공포 가이드비", price: "+원망" },
  ],
  brain: [
    { id: "b1", button: "노힌트 고집하다 실패", item: "자존심 수수료", price: "-₩1분" },
    { id: "b2", button: "문제보다 장치 구경", item: "장치 관람료", price: "+감탄" },
    { id: "b3", button: "숫자 하나 틀려서 10분 날림", item: "오타 벌금", price: "-10분" },
    { id: "b4", button: "혼자 다 풀고 팀원 심심", item: "독주 수당", price: "+고독" },
    { id: "b5", button: "답 맞는데 순서 틀림", item: "순서 재정렬비", price: "-5분" },
    { id: "b6", button: "끝나고 해설 다시 품", item: "복습 연장근무", price: "+30분" },
  ],
  story: [
    { id: "s1", button: "엔딩에서 울었음", item: "눈물 세탁비", price: "₩티슈" },
    { id: "s2", button: "몰입해서 문제 까먹음", item: "과몰입 지연료", price: "-15분" },
    { id: "s3", button: "끝나고 해석 토론 1시간", item: "뒤풀이 연장", price: "+1시간" },
    { id: "s4", button: "NPC한테 진심으로 대답함", item: "대사 출연료", price: "₩0" },
    { id: "s5", button: "편지 읽다 시간 다 씀", item: "정독 수수료", price: "-10분" },
    { id: "s6", button: "엔딩 보려고 같은 방 또 감", item: "N회차 관람료", price: "×2" },
  ],
  explore: [
    { id: "e1", button: "숨은 방 발견하고 소리 지름", item: "개척 함성", price: "+데시벨" },
    { id: "e2", button: "소품 다 만져 봄", item: "촉감 탐사비", price: "+손때" },
    { id: "e3", button: "지도 그리다 시간 다 씀", item: "측량 수수료", price: "-20분" },
    { id: "e4", button: "나갈 문 두고 다른 데 구경", item: "관광 연장", price: "+5분" },
    { id: "e5", button: "엄청 큰 방에서 길 잃음", item: "실내 조난", price: "-방향감각" },
    { id: "e6", button: "세계관 굿즈 사고 싶어짐", item: "기념품 충동", price: "₩???" },
  ],
};

// 푸는 방식(play)별 칸
export const PLAY_GRUDGES: Record<Play, Grudge[]> = {
  rush: [
    { id: "pr1", button: "설명 끝나기 전에 자물쇠 돌림", item: "선(先)조작", price: "+속도" },
    { id: "pr2", button: "되는 번호 나올 때까지 다 넣어 봄", item: "무차별 대입", price: "-양심" },
    { id: "pr3", button: "30분 남기고 탈출", item: "잔여시간 반납", price: "+30분" },
    { id: "pr4", button: "엔딩 보고 “어? 끝?”", item: "급결말 쇼크", price: "?!" },
  ],
  analyze: [
    { id: "pa1", button: "메모지 앞뒤로 꽉 채움", item: "필기 노트값", price: "+종이" },
    { id: "pa2", button: "답 알면서 팀원 기다려 줌", item: "인내 수당", price: "+참을성" },
    { id: "pa3", button: "힌트폰 쳐다만 보고 안 씀", item: "힌트 유혹 저항", price: "₩0" },
    { id: "pa4", button: "나와서 “역시 그거였네”", item: "정답 확인 만족", price: "+뿌듯" },
  ],
  savor: [
    { id: "pv1", button: "인테리어 보다 문제 놓침", item: "인테리어 관람료", price: "+감탄" },
    { id: "pv2", button: "배경음악 아직도 귀에 맴돎", item: "OST 무한 재생", price: "♪" },
    { id: "pv3", button: "나오기 싫어서 천천히 나옴", item: "퇴실 미련", price: "+1분" },
    { id: "pv4", button: "후기 길게 씀", item: "후기 원고료", price: "+800자" },
  ],
  team: [
    { id: "pt1", button: "역할 분담 회의만 5분", item: "작전 회의비", price: "-5분" },
    { id: "pt2", button: "동시에 “찾았다!” 외침", item: "합창 수당", price: "+데시벨" },
    { id: "pt3", button: "끝나고 단톡방 불남", item: "뒤풀이 단톡", price: "+999" },
    { id: "pt4", button: "친구를 방탈출에 입문시킴", item: "전도 수당", price: "+1명" },
  ],
};

// 서식지 칸({place} 자리에 동네 이름)
const PLACE_GRUDGES: Grudge[] = [
  { id: "g1", button: "{place}에서 하루 연방 뜀", item: "{place} 연방 피로", price: "+다리" },
  { id: "g2", button: "{place}에서 밥집 고르다 늦을 뻔", item: "{place} 맛집 탐색비", price: "+1끼" },
  { id: "g3", button: "{place} 골목에서 입구 찾아 헤맴", item: "{place} 골목 탐험", price: "-5분" },
];
const ANYWHERE_GRUDGES: Grudge[] = [
  { id: "g4", button: "방탈출 하러 KTX 탐", item: "원정 교통비", price: "+KTX" },
  { id: "g5", button: "여행 일정에 방탈출 끼워 넣음", item: "여행 겸 탈출", price: "+1방" },
];

const fill = (g: Grudge, place: string): Grudge => ({
  ...g,
  button: g.button.replaceAll("{place}", place),
  item: g.item.replaceAll("{place}", place),
});

export function allGrudges(typeId: TypeId, place: string): Grudge[] {
  const [draw, play] = typeId.split("-") as [Draw, Play];
  const local = place === ANYWHERE ? ANYWHERE_GRUDGES : PLACE_GRUDGES.map((g) => fill(g, place));
  return [...COMMON_GRUDGES, ...DRAW_GRUDGES[draw], ...PLAY_GRUDGES[play], ...local];
}

// 버튼 자물쇠에 보여 줄 12칸: 공통 4 + 끌리는 것 4 + 푸는 방식 2 + 서식지 2 (매번 섞는다)
// 고른 건 전부 영수증 품목으로 찍힌다(많이 고를수록 영수증이 길어진다).
export function pickGrudges(typeId: TypeId, place: string, rand: () => number = Math.random): Grudge[] {
  const [draw, play] = typeId.split("-") as [Draw, Play];
  const shuffle = <T,>(xs: T[]) => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const local = place === ANYWHERE ? ANYWHERE_GRUDGES : PLACE_GRUDGES.map((g) => fill(g, place));
  return shuffle([
    ...shuffle(COMMON_GRUDGES).slice(0, 4),
    ...shuffle(DRAW_GRUDGES[draw]).slice(0, 4),
    ...shuffle(PLAY_GRUDGES[play]).slice(0, 2),
    ...shuffle(local).slice(0, 2),
  ]);
}

// ── 종이 16종. 틀(frame)은 끌리는 것 4가지, 이름·항목·도장·색은 유형마다 ──
export interface Paper {
  typeId: TypeId;
  frame: Draw; // thrill=부적 영수증 · brain=조서 · story=티켓 · explore=탑승권
  kind: string; // 종이 이름
  title: string; // 머리글
  guestLabel: string;
  countLabel: string;
  spendLabel: string;
  timeLabel: string;
  placeLabel: string;
  brandLabel: string;
  totalLabel: string;
  stamp: string;
  bg: string; // 종이색
  ink: string; // 글자색
  accent: string; // 강조·도장색
}

// 유형 16개마다 종이색·글자색·강조색이 다르다(같은 틀끼리도 한눈에 구분되게)
const TYPE_COLORS: Record<TypeId, { bg: string; ink: string; accent: string }> = {
  "thrill-rush": { bg: "#FFE1D4", ink: "#3A1410", accent: "#D2362A" }, // 다홍
  "thrill-analyze": { bg: "#F3E2B0", ink: "#3A1F16", accent: "#A3271E" }, // 부적 노랑
  "thrill-savor": { bg: "#E8DCF3", ink: "#2E1838", accent: "#6E2C93" }, // 보라
  "thrill-team": { bg: "#FFD8E4", ink: "#3D1426", accent: "#C2185B" }, // 분홍
  "brain-rush": { bg: "#E1E9CF", ink: "#26301A", accent: "#4F6B22" }, // 카키
  "brain-analyze": { bg: "#FBFBF7", ink: "#1D2A3A", accent: "#2E4A66" }, // 조서 흰 종이
  "brain-savor": { bg: "#F5E4C6", ink: "#3A2A12", accent: "#A9701A" }, // 황동
  "brain-team": { bg: "#D9E5F7", ink: "#142640", accent: "#1F5FBF" }, // 파랑
  "story-rush": { bg: "#FFE5BD", ink: "#3A2410", accent: "#D96A12" }, // 팝콘 주황
  "story-analyze": { bg: "#E1DFF6", ink: "#1F1D45", accent: "#4A43A8" }, // 남보라
  "story-savor": { bg: "#F7DDE4", ink: "#3B1F2A", accent: "#9C3858" }, // 장미
  "story-team": { bg: "#FFF0AE", ink: "#3A3210", accent: "#B88A00" }, // 레몬
  "explore-rush": { bg: "#D5F0DC", ink: "#133322", accent: "#1E8A4C" }, // 민트
  "explore-analyze": { bg: "#D3EDED", ink: "#0F3333", accent: "#167777" }, // 청록
  "explore-savor": { bg: "#DAE9FA", ink: "#142B45", accent: "#2F6FB0" }, // 하늘
  "explore-team": { bg: "#EDE3CB", ink: "#2F2A14", accent: "#7A671A" }, // 모래
};

type PaperText = Omit<Paper, "typeId" | "frame" | "bg" | "ink" | "accent">;
const P = (kind: string, title: string, l: string[], stamp: string): PaperText => ({
  kind,
  title,
  guestLabel: l[0],
  countLabel: l[1],
  spendLabel: l[2],
  timeLabel: l[3],
  placeLabel: l[4],
  brandLabel: l[5],
  totalLabel: l[6],
  stamp,
});

const PAPER_TEXT: Record<TypeId, PaperText> = {
  "thrill-rush": P("돌격 출동 일지", "돌격 출동 일지", ["대장", "돌격 횟수", "돌격 경비", "최전선 체류", "주 전장", "단골 전장", "총 돌격 경비"], "돌격 완료"),
  "thrill-analyze": P("퇴마 정산서", "퇴마 정산서", ["의뢰인", "퇴마 출동", "퇴마비", "귀신과 동거", "주 출몰지", "단골 흉가", "합계 퇴마비"], "퇴마 완료"),
  "thrill-savor": P("공포 수집 목록", "공포 수집 목록", ["수집가", "수집한 공포", "수집비", "소름 감상", "주 사냥터", "단골 흉가", "총 수집비"], "수집 완료"),
  "thrill-team": P("합창단 공연 정산서", "비명 합창 공연", ["단장", "공연 횟수", "공연비", "합창 시간", "주 공연장", "단골 무대", "총 공연비"], "앙코르"),
  "brain-rush": P("폭격 작전 보고서", "폭격 작전 보고서", ["폭격수", "폭격 횟수", "탄약비", "작전 시간", "작전 지역", "주 표적", "총 탄약비"], "작전 종료"),
  "brain-analyze": P("사건 조서", "사건 조서", ["수사관", "해결 사건", "수사비", "잠복 시간", "관할 구역", "단골 현장", "총 수사비"], "수사 종결"),
  "brain-savor": P("장치 감정서", "장치 감정서", ["감정사", "감정 건수", "감정료", "관찰 시간", "감정 구역", "단골 공방", "총 감정료"], "감정 완료"),
  "brain-team": P("작전 회의록", "작전 회의록", ["참모", "작전 수", "작전비", "작전 시간", "주둔지", "단골 기지", "총 작전비"], "작전 성공"),
  "story-rush": P("배속 시사회 티켓", "1.5배속 상영관", ["관객", "관람 편수", "관람료", "총 상영 시간", "단골 극장가", "최애 상영관", "총 관람료"], "결말 직행"),
  "story-analyze": P("GV 시사회 티켓", "복선 회수 GV", ["해석가", "분석한 작품", "관람료", "해석 시간", "단골 극장가", "최애 상영관", "총 관람료"], "떡밥 회수"),
  "story-savor": P("주연 출연 확인증", "주연 출연작", ["주연", "출연작", "출연비", "촬영 시간", "주 촬영지", "단골 세트장", "총 출연비"], "크랭크업"),
  "story-team": P("단체 관람 티켓", "단체 관람석", ["관객 대표", "단체 관람", "관람료", "같이 본 시간", "단골 극장가", "최애 상영관", "총 관람료"], "같이 울었음"),
  "explore-rush": P("개척 원정 탑승권", "FRONTIER PASS", ["개척자", "개척한 방", "원정비", "탐험 시간", "개척지", "단골 기지", "총 원정비"], "개척 완료"),
  "explore-analyze": P("측량 허가증", "SURVEY PASS", ["측량사", "측량한 방", "측량비", "측량 시간", "측량 구역", "단골 기지", "총 측량비"], "지도 완성"),
  "explore-savor": P("세계 여행 탑승권", "BOARDING PASS", ["탑승객", "운항 횟수", "운임", "총 비행 시간", "주 노선", "단골 항공사", "총 운임"], "탑승 완료"),
  "explore-team": P("원정대 단체 승선권", "EXPEDITION", ["대장", "원정 횟수", "원정비", "원정 시간", "주 원정지", "단골 캠프", "총 원정비"], "원정 성공"),
};

export function paperFor(typeId: TypeId): Paper {
  const frame = typeId.split("-")[0] as Draw;
  return { typeId, frame, ...TYPE_COLORS[typeId], ...PAPER_TEXT[typeId] };
}

export const TYPE_IDS = Object.keys(PAPER_TEXT) as TypeId[];

// ── 방 수 등급: 13단계(몇백 방 하는 사람까지). 이름은 종이 틀(끌리는 것)마다 다르다 ──
export const TIER_MIN = [1, 4, 10, 20, 30, 50, 80, 100, 150, 200, 300, 500, 800] as const;

const TIER_NAMES: Record<Draw, string[]> = {
  thrill: ["귀신 구경꾼", "견습 퇴마사", "소금 뿌리는 자", "흉가 단골", "부적 장인", "귀신 동네 이장", "원혼 상담사", "백귀야행 단장", "무당도 인정한 자", "귀신 건물주", "저승 VIP", "살아있는 괴담", "공포의 신"],
  brain: ["견습 탐정", "동네 순경", "형사 2년 차", "강력반 에이스", "수사반장", "미제 사건 해결사", "프로파일러", "백 건 해결 명탐정", "자물쇠 감식관", "수사본부장", "탐정 사무소 대표", "살아있는 추리소설", "추리의 신"],
  story: ["예고편 관객", "조조 관객", "단골 관객", "VIP 관객", "영화제 관객", "평론가 지망생", "씨네필", "백 편 평론가", "영화제 심사위원", "극장 건물주", "영화제 집행위원장", "살아있는 시네마", "서사의 신"],
  explore: ["첫 탑승객", "이코노미 승객", "창가석 단골", "비즈니스 승객", "퍼스트 클래스", "마일리지 부자", "라운지 단골", "백 번 탄 기장", "명예 기장", "전용기 보유자", "우주정거장 승객", "살아있는 지도", "탐험의 신"],
};

export function tierLevel(n: number): number {
  let lv = 0;
  TIER_MIN.forEach((m, i) => {
    if (n >= m) lv = i;
  });
  return lv;
}

export function countTier(n: number, frame: Draw = "thrill"): string {
  return TIER_NAMES[frame][tierLevel(n)];
}

// 다이얼 돌릴 때 탈출귀 한마디(등급마다)
export const TIER_SAY = [
  "아직 맛보기구나. 첫 방의 설렘은 못 이겨.",
  "슬슬 재미 붙을 때지? 딱 좋은 속도야.",
  "두 자릿수 입성! 이제 방탈출러라고 불러도 돼.",
  "20방 넘으면 예약 오픈 시간 외우기 시작하지.",
  "30방… 동네 매장 직원이 얼굴 알아볼 때 됐다.",
  "50방 넘겼어? 주말이 전부 방탈출이었겠네.",
  "80방이면 웬만한 동네 테마는 다 깼겠는데?",
  "세 자릿수다. 백방 클럽에 온 걸 환영해.",
  "150방… 이제 테마 이름만 들어도 매장이 떠오르지?",
  "200방 넘김. 이 정도면 방탈출이 생활이야.",
  "300방?! 방탈깍노트 등록 테마 셋 중 하나는 했겠다.",
  "500방은 사람이 아니야. 존경합니다.",
  "800방 넘으면 그냥 전설로 모실게.",
] as const;

// 조합형 칭호: "{동네} 출몰 {쫄보도} {유형}" → "성수 출몰 쫄보 비명 합창단장"
// 방 수 등급("Lv.8 백귀야행 단장")은 칭호 위에 따로 붙인다(이름이 두 번 겹치지 않게).
export function comboTitle(o: { place: string; scaredNick: string; typeTitle: string }): string {
  const where = o.place === ANYWHERE ? "전국구" : `${o.place} 출몰`;
  return `${where} ${o.scaredNick} ${o.typeTitle}`;
}
