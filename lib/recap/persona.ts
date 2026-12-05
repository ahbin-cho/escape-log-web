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
