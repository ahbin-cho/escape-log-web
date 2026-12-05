import type { Draw, Play } from "../quiz/slots";

// ─────────────────────────────────────────────────────────────
// 영수증 안에서 바로 하는 페르소나 문답. 취향 찾기를 안 해도 된다.
//  · 끌리는 것(draw) → 종이 틀 4가지
//  · 푸는 방식(play) → 같은 틀 안의 종이 4가지  ⇒ 종이 16종
//  · 공포 반응(fear 1~5) → 쫄보도
// 축마다 상황 3가지 중 하나를 그때그때 골라 묻는다(매번 같은 질문이 아니게).
// 보기 순서도 섞는다(늘 첫 번째가 같은 답이 되지 않게).
// ─────────────────────────────────────────────────────────────

export interface Choice<V> {
  emoji: string;
  label: string;
  value: V;
}

export interface PersonaQuestion<V> {
  id: string;
  kind: string; // 자물쇠 이름
  question: string;
  hint: string; // 탈출귀 한마디(고르기 전)
  choices: Choice<V>[];
}

export const DRAW_QUESTIONS: PersonaQuestion<Draw>[] = [
  {
    id: "d1",
    kind: "그림 자물쇠",
    question: "방에 들어서자마자 제일 먼저 눈에 들어오는 건?",
    hint: "생각하지 말고 제일 먼저 끌리는 그림.",
    choices: [
      { emoji: "🧸", label: "구석의 수상한 인형", value: "thrill" },
      { emoji: "🔢", label: "벽에 걸린 암호표", value: "brain" },
      { emoji: "✉️", label: "책상 위 편지 한 장", value: "story" },
      { emoji: "🚪", label: "커튼 뒤 숨은 통로", value: "explore" },
    ],
  },
  {
    id: "d2",
    kind: "그림 자물쇠",
    question: "테마 고를 때 제일 먼저 꽂히는 단어는?",
    hint: "예약 페이지 열었을 때를 떠올려 봐.",
    choices: [
      { emoji: "👻", label: "공포 · 호러", value: "thrill" },
      { emoji: "⚙️", label: "추리 · 장치", value: "brain" },
      { emoji: "🎬", label: "감성 · 스토리", value: "story" },
      { emoji: "🗺️", label: "모험 · 대형 세트", value: "explore" },
    ],
  },
  {
    id: "d3",
    kind: "그림 자물쇠",
    question: "탈출하고 나와서 제일 먼저 하는 말은?",
    hint: "문 열리고 복도로 나온 그 순간.",
    choices: [
      { emoji: "💓", label: "심장 아직도 뛰어…", value: "thrill" },
      { emoji: "🤔", label: "그 장치 어떻게 만든 거야?", value: "brain" },
      { emoji: "😭", label: "엔딩 미쳤다…", value: "story" },
      { emoji: "🏰", label: "방 몇 개였지? 엄청 넓더라", value: "explore" },
    ],
  },
];

export const PLAY_QUESTIONS: PersonaQuestion<Play>[] = [
  {
    id: "p1",
    kind: "상황 자물쇠",
    question: "문 닫히고 타이머 시작! 너는?",
    hint: "제일 먼저 움직이는 손이 네 스타일이야.",
    choices: [
      { emoji: "🏃", label: "보이는 자물쇠부터 돌린다", value: "rush" },
      { emoji: "📝", label: "방 전체를 훑고 단서 정리", value: "analyze" },
      { emoji: "👀", label: "분위기랑 소품부터 감상", value: "savor" },
      { emoji: "📣", label: "팀원한테 구역 나눠 준다", value: "team" },
    ],
  },
  {
    id: "p2",
    kind: "상황 자물쇠",
    question: "10분째 진전이 없다. 이럴 때 너는?",
    hint: "막혔을 때 나오는 게 진짜 성격이지.",
    choices: [
      { emoji: "🎰", label: "되는 번호 나올 때까지 넣어 봄", value: "rush" },
      { emoji: "🔁", label: "처음부터 단서를 다시 맞춤", value: "analyze" },
      { emoji: "🕯️", label: "그래도 이 방 분위기 좋다…", value: "savor" },
      { emoji: "🤝", label: "다 모여서 아는 거 공유", value: "team" },
    ],
  },
  {
    id: "p3",
    kind: "상황 자물쇠",
    question: "힌트 쓸까 말까 고민될 때 너는?",
    hint: "정답은 없어. 솔직하게.",
    choices: [
      { emoji: "⚡", label: "고민할 시간에 쓴다", value: "rush" },
      { emoji: "🙅", label: "끝까지 안 쓴다", value: "analyze" },
      { emoji: "📖", label: "스토리 놓칠까 봐 쓴다", value: "savor" },
      { emoji: "🗳️", label: "팀 투표로 정한다", value: "team" },
    ],
  },
];

// 공포 내성 1(무서운 거 싫음) ~ 5(찐 탱)
export const FEAR_QUESTIONS: PersonaQuestion<number>[] = [
  {
    id: "f1",
    kind: "공포 레버",
    question: "어두운 복도 끝에서 발소리가 들린다",
    hint: "레버를 솔직한 쪽으로 당겨.",
    choices: [
      { emoji: "🦸", label: "내가 제일 먼저 간다", value: 5 },
      { emoji: "🔦", label: "궁금해서 가 본다", value: 4 },
      { emoji: "🚶", label: "누가 앞장서면 따라간다", value: 3 },
      { emoji: "🫣", label: "팀원 옷자락 꼭 잡는다", value: 2 },
      { emoji: "🙉", label: "눈 감고 귀 막는다", value: 1 },
    ],
  },
  {
    id: "f2",
    kind: "공포 레버",
    question: "친구가 공포 테마 하자고 하면?",
    hint: "레버를 솔직한 쪽으로 당겨.",
    choices: [
      { emoji: "🔥", label: "공포도 제일 높은 걸로!", value: 5 },
      { emoji: "👍", label: "좋지, 가자", value: 4 },
      { emoji: "🤏", label: "공포도 낮은 거면…", value: 3 },
      { emoji: "😰", label: "맨 뒤에 서는 조건으로", value: 2 },
      { emoji: "🚪", label: "나는 밖에서 기다릴게", value: 1 },
    ],
  },
  {
    id: "f3",
    kind: "공포 레버",
    question: "배우가 갑자기 튀어나왔다!",
    hint: "레버를 솔직한 쪽으로 당겨.",
    choices: [
      { emoji: "👋", label: "반갑게 인사한다", value: 5 },
      { emoji: "😮", label: "살짝 놀라고 끝", value: 4 },
      { emoji: "😱", label: "소리 지르고 웃는다", value: 3 },
      { emoji: "🏃", label: "팀원 뒤로 숨는다", value: 2 },
      { emoji: "🧎", label: "그 자리에 주저앉는다", value: 1 },
    ],
  },
];

// 고른 뒤 탈출귀 한마디
export const DRAW_SAY: Record<Draw, string> = {
  thrill: "오, 소름 쪽이구나. 종이에서 향 냄새 나겠다.",
  brain: "머리 쓰는 쪽이네. 조서 한 장 준비할게.",
  story: "이야기파구나. 티켓 끊어 둘게.",
  explore: "탐험가 타입이네. 탑승권 뽑을 준비 됐어.",
};
export const PLAY_SAY: Record<Play, string> = {
  rush: "손이 먼저 나가는 타입. 속도는 인정.",
  analyze: "차근차근 파는 타입. 힌트폰이 서운하겠다.",
  savor: "구경이 반인 타입. 방 만든 사람이 좋아하겠다.",
  team: "팀을 굴리는 타입. 같이 가면 든든하지.",
};
export const FEAR_SAY = ["", "괜찮아, 무서운 것도 재능이야.", "옷자락 잡을 팀원 꼭 데려가.", "딱 반반. 제일 재밌게 노는 쪽이야.", "꽤 강심장인데?", "귀신이 너 보고 놀라겠다."];

export function pickQuestion<V>(list: PersonaQuestion<V>[], rand: () => number = Math.random): PersonaQuestion<V> {
  const q = list[Math.floor(rand() * list.length)];
  // 보기 순서 섞기(공포 레버는 세기 순서가 뜻이라 섞지 않는다)
  if (q.kind === "공포 레버") return q;
  const a = [...q.choices];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return { ...q, choices: a };
}

// ─────────────────────────────────────────────────────────────
// 2단 문항(2026-12-05 보강): 자물쇠 하나에 질문 2개.
//   그림 자물쇠 2단 = 최애 포인트 · 상황 자물쇠 2단 = 팀 내 본업
//   공포 레버 2단 = 남은 10분 · 숫자 자물쇠 2단 = 베스트 파티 인원
// 답은 능력치·성향 태그·총평에 쓰고, 공유 코드에도 담는다(값 순서 = 코드 자리라 뒤에 추가만).
// ─────────────────────────────────────────────────────────────

export const ROLES = ["search", "lock", "lead", "mood"] as const;
export const PAYOFFS = ["set", "puzzle", "story", "active"] as const;
export const PARTIES = ["two", "three", "four", "solo"] as const;
export const CLUTCHES = ["radio", "allin", "command", "chill"] as const;
export type Role = (typeof ROLES)[number];
export type Payoff = (typeof PAYOFFS)[number];
export type Party = (typeof PARTIES)[number];
export type Clutch = (typeof CLUTCHES)[number];

export interface Persona {
  role?: Role;
  payoff?: Payoff;
  party?: Party;
  clutch?: Clutch;
}

export const PAYOFF_QUESTION: PersonaQuestion<Payoff> = {
  id: "x1",
  kind: "그림 자물쇠 · 2단",
  question: "다녀와서 ‘돈 하나도 안 아깝다’ 느끼는 순간은?",
  hint: "한 번 더 돌려. 이번엔 만족 포인트.",
  choices: [
    { emoji: "🏗️", label: "장치·인테리어 스케일이 미쳤을 때", value: "set" },
    { emoji: "🧩", label: "문제 퀄리티가 깔끔할 때", value: "puzzle" },
    { emoji: "🎞️", label: "스토리·엔딩에 여운이 남을 때", value: "story" },
    { emoji: "🏃", label: "뛰어다니며 몸 쓰는 게 재밌을 때", value: "active" },
  ],
};

export const ROLE_QUESTION: PersonaQuestion<Role> = {
  id: "x2",
  kind: "상황 자물쇠 · 2단",
  question: "방 들어가자마자 내가 제일 먼저 하는 일은?",
  hint: "팀에서 네 본업이 뭐야?",
  choices: [
    { emoji: "🔦", label: "구석구석 수색", value: "search" },
    { emoji: "🔐", label: "자물쇠·문제로 돌격", value: "lock" },
    { emoji: "🚪", label: "문 열릴 때마다 앞장서기", value: "lead" },
    { emoji: "🎉", label: "분위기·리액션 띄우기", value: "mood" },
  ],
};

export const CLUTCH_QUESTION: PersonaQuestion<Clutch> = {
  id: "x3",
  kind: "공포 레버 · 2단",
  question: "남은 시간 10분! 마지막 방에서 나는?",
  hint: "타이머가 깜빡인다…",
  choices: [
    { emoji: "📞", label: "무전부터 바로 연결", value: "radio" },
    { emoji: "🔢", label: "끝까지 자물쇠에 올인", value: "allin" },
    { emoji: "📣", label: "팀원 지휘하며 닦달", value: "command" },
    { emoji: "🍿", label: "이미 내려놓고 구경 중", value: "chill" },
  ],
};

export const PARTY_QUESTION: PersonaQuestion<Party> = {
  id: "x4",
  kind: "숫자 자물쇠 · 2단",
  question: "가장 베스트인 파티 인원은?",
  hint: "몇 명이서 갈 때 제일 재밌어?",
  choices: [
    { emoji: "👯", label: "2인 소수정예", value: "two" },
    { emoji: "🔺", label: "3인 황금밸런스", value: "three" },
    { emoji: "🎪", label: "4인 이상 북적북적", value: "four" },
    { emoji: "🦸", label: "혼방도 거뜬", value: "solo" },
  ],
};

export const ROLE_SAY: Record<Role, string> = {
  search: "구석구석 뒤지는 타입. 숨은 단서는 다 네 거야.",
  lock: "자물쇠부터 잡는 타입. 손이 바쁘겠다.",
  lead: "문 열리면 제일 먼저 들어가는 타입. 든든해.",
  mood: "분위기 담당이구나. 네가 있으면 실패해도 재밌지.",
};
export const PAYOFF_SAY: Record<Payoff, string> = {
  set: "장치 보는 맛에 가는구나. 큰 방 좋아하겠다.",
  puzzle: "깔끔한 문제에 반하는 타입. 명작 감별사네.",
  story: "엔딩 여운파. 끝나고 할 말이 많겠다.",
  active: "몸으로 노는 타입. 활동형 방이 딱이야.",
};
export const CLUTCH_SAY: Record<Clutch, string> = {
  radio: "현명해. 10분 남으면 무전이 최고의 장비지.",
  allin: "끝까지 간다. 그 집념이 탈출을 만들지.",
  command: "마지막 10분엔 지휘관 모드. 팀이 기억할 거야.",
  chill: "이미 마음은 탈출했구나. 진정한 여유인.",
};
export const PARTY_SAY: Record<Party, string> = {
  two: "둘이서 척척. 손발이 맞아야 가능하지.",
  three: "셋이 제일 좋다는 사람 많아. 황금 비율.",
  four: "북적북적파. 비명도 웃음도 네 배.",
  solo: "혼방러였어? 진짜 고수구나.",
};

// ── 능력치(1~5): 답마다 점수를 더한다. 쫄보도는 공포 반응에서 따로. ──
export const STAT_KEYS = ["deduce", "drive", "gadget", "team", "immerse"] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export const STAT_LABEL: Record<StatKey, string> = {
  deduce: "추리력",
  drive: "추진력",
  gadget: "장치력",
  team: "팀플력",
  immerse: "몰입력",
};

type Score = Partial<Record<StatKey, number>>;
const DRAW_SCORE: Record<Draw, Score> = {
  thrill: { drive: 1, immerse: 1 },
  brain: { deduce: 2, gadget: 1 },
  story: { immerse: 2 },
  explore: { gadget: 2, drive: 1 },
};
const PLAY_SCORE: Record<Play, Score> = {
  rush: { drive: 2 },
  analyze: { deduce: 2 },
  savor: { immerse: 1, gadget: 1 },
  team: { team: 2 },
};
const ROLE_SCORE: Record<Role, Score> = {
  search: { gadget: 2, deduce: 1 },
  lock: { drive: 2, deduce: 1 },
  lead: { drive: 1, team: 1 },
  mood: { team: 2, immerse: 1 },
};
const PAYOFF_SCORE: Record<Payoff, Score> = {
  set: { gadget: 2 },
  puzzle: { deduce: 2 },
  story: { immerse: 2 },
  active: { drive: 2 },
};
const CLUTCH_SCORE: Record<Clutch, Score> = {
  radio: { team: 1 },
  allin: { drive: 1, deduce: 1 },
  command: { team: 2 },
  chill: { immerse: 1 },
};
const PARTY_SCORE: Record<Party, Score> = {
  two: { team: 1 },
  three: { team: 1 },
  four: { team: 2 },
  solo: { drive: 1, deduce: 1 },
};

export function personaStats(draw: Draw, play: Play, p: Persona): Record<StatKey, number> {
  const parts: Score[] = [
    DRAW_SCORE[draw],
    PLAY_SCORE[play],
    p.role ? ROLE_SCORE[p.role] : {},
    p.payoff ? PAYOFF_SCORE[p.payoff] : {},
    p.clutch ? CLUTCH_SCORE[p.clutch] : {},
    p.party ? PARTY_SCORE[p.party] : {},
  ];
  const out = {} as Record<StatKey, number>;
  for (const k of STAT_KEYS) out[k] = Math.min(5, 1 + parts.reduce((s, x) => s + (x[k] ?? 0), 0));
  return out;
}

// 제일 높은 능력치(같으면 STAT_KEYS 순서). 총평·칭호에 쓴다.
export function topStat(stats: Record<StatKey, number>): StatKey {
  return STAT_KEYS.reduce((best, k) => (stats[k] > stats[best] ? k : best), STAT_KEYS[0]);
}

// ── 성향 태그 3개: 본업 · 최애 포인트 · 인원 (답이 없으면 유형에서) ──
const ROLE_TAG: Record<Role, (scared: number) => string> = {
  search: () => "#구석구석수색러",
  lock: () => "#자물쇠돌격대",
  lead: (scared) => (scared <= 2 ? "#선발대탱커" : "#떨면서앞장"),
  mood: () => "#리액션담당",
};
const PAYOFF_TAG: Record<Payoff, string> = { set: "#장치덕후", puzzle: "#문제퀄집착", story: "#엔딩여운러", active: "#몸으로탈출" };
const PARTY_TAG: Record<Party, string> = { two: "#2인소수정예", three: "#3인파티", four: "#4인이상북적", solo: "#혼방가능" };
const DRAW_TAG: Record<Draw, string> = { thrill: "#공포파", brain: "#추리파", story: "#스토리파", explore: "#탐험파" };
const PLAY_TAG: Record<Play, string> = { rush: "#속도전", analyze: "#노힌트지향", savor: "#감상형", team: "#팀플러" };
const SCARED_TAG = ["", "#강철심장", "#탱커기질", "#반반", "#쫄보", "#극쫄"];

export function personaTags(draw: Draw, play: Play, scared: number, p: Persona): string[] {
  return [
    p.role ? ROLE_TAG[p.role](scared) : PLAY_TAG[play],
    p.payoff ? PAYOFF_TAG[p.payoff] : DRAW_TAG[draw],
    p.party ? PARTY_TAG[p.party] : SCARED_TAG[scared] || "#반반",
  ];
}

// ── 환상의 짝꿍 종이: 서로 채워 주는 유형(끌림은 공포↔스토리·추리↔탐험, 방식은 돌격↔분석·감상↔팀) ──
const DRAW_MATE: Record<Draw, Draw> = { thrill: "story", story: "thrill", brain: "explore", explore: "brain" };
const PLAY_MATE: Record<Play, Play> = { rush: "analyze", analyze: "rush", savor: "team", team: "savor" };
export function partnerType(draw: Draw, play: Play): `${Draw}-${Play}` {
  return `${DRAW_MATE[draw]}-${PLAY_MATE[play]}`;
}
