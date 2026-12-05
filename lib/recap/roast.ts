import type { Draw, Play } from "../quiz/slots";
import { formatWon } from "./estimate";
import type { Persona, StatKey } from "./persona";

// ─────────────────────────────────────────────────────────────
// 팩폭 한 줄 총평 + 칭호. AI 없이 규칙 표로 고른다.
// 맞는 규칙(+ 유형 한 줄)을 모두 모은 뒤 입력으로 만든 해시로 하나를 고른다.
// 같은 입력이면 늘 같은 문장(공유 주소로 다시 그려도 같게), 사람마다는 다양하게.
// 말투는 탈출귀 반말. 비하·외모·매장 탓 문구는 쓰지 않는다.
// ─────────────────────────────────────────────────────────────

export interface RoastInput {
  draw: Draw;
  play: Play;
  count: number;
  spend: number;
  scared: number; // 쫄보도 1~5 (5 = 극쫄)
  successRate: number | null;
  grudges: string[]; // 고른 썰 id
  place: string;
  typeTitle: string;
  persona?: Persona; // 2단 문답
  stats?: Record<StatKey, number>; // 능력치 1~5
}

type Rule = { when: (i: RoastInput) => boolean; line: (i: RoastInput) => string; persona?: true }; // persona = 2단 문답·능력치에서 나온 문장

const has = (i: RoastInput, id: string) => i.grudges.includes(id);

const RULES: Rule[] = [
  { when: (i) => i.count >= 500, line: (i) => `${i.count}방. 이건 영수증이 아니라 연대기야.` },
  { when: (i) => i.count >= 300, line: (i) => `${i.count}방이면 매장보다 네가 테마를 더 많이 알걸.` },
  { when: (i) => i.count >= 200, line: (i) => `${i.count}방. 집보다 방탈출 매장이 더 익숙하지?` },
  { when: (i) => i.count >= 100 && i.scared >= 4, line: (i) => `무섭다면서 ${i.count}방. 그 비명, 이제 아무도 안 믿어.` },
  { when: (i) => i.count >= 100, line: (i) => `세 자릿수 ${i.count}방. 다음 목표는 이제 ‘안 해본 방 찾기’야.` },
  { when: (i) => i.count >= 51, line: (i) => `${i.count}방… 이쯤 되면 방탈출이 취미가 아니라 거주지야.` },
  { when: (i) => i.count >= 21 && i.scared >= 4, line: (i) => `무섭다면서 ${i.count}방. 그 비명, 다 연기였지?` },
  { when: (i) => has(i, "c1") && (i.successRate ?? 0) >= 70, line: () => "다 이겨 놓고 1분이 모자랐던 그날, 아직도 꿈에 나오지?" },
  { when: (i) => has(i, "c1"), line: () => "그날의 1분은 너무 짧았다. 다음엔 30초 빨리 들어가자." },
  { when: (i) => has(i, "t1") && has(i, "t2"), line: () => "입구에서 비명, 안에서 눈맞춤. 배우들 너 때문에 신났다." },
  { when: (i) => has(i, "t2") && i.scared >= 4, line: () => "배우랑 눈 마주친 순간, 영혼은 이미 탈출했지." },
  { when: (i) => has(i, "t3"), line: () => "팀원을 방패로 쓴 건 비밀로 해 줄게. 영수증엔 찍혔지만." },
  { when: (i) => has(i, "b1"), line: () => "노힌트 자존심, 또 1분이랑 바꿨다." },
  { when: (i) => has(i, "c2") && i.play === "analyze", line: () => "명탐정도 방향 자물쇠 앞에선 인간이야." },
  { when: (i) => has(i, "c2"), line: () => "번호는 맞았어. 돌린 방향이 틀렸을 뿐." },
  { when: (i) => has(i, "c4"), line: () => "자물쇠는 죄가 없었다. 대부분은." },
  { when: (i) => has(i, "s1") && has(i, "s3"), line: () => "울고, 토론하고, 또 울고. 너한텐 방탈출이 영화제야." },
  { when: (i) => has(i, "s1"), line: () => "엔딩에서 운 사람, 티슈값은 우리가 못 내 줘." },
  { when: (i) => has(i, "e3"), line: () => "지도는 완벽했어. 탈출만 못 했을 뿐." },
  { when: (i) => has(i, "e1"), line: () => "숨은 방 찾았을 때 그 함성, 옆 방까지 들렸대." },
  { when: (i) => has(i, "pr2"), line: () => "되는 번호 나올 때까지 돌리는 것도 실력이야. 아마도." },
  { when: (i) => has(i, "pa3"), line: () => "힌트폰을 노려보기만 한 그 의지, 고집 하나는 인정." },
  { when: (i) => has(i, "pv4"), line: () => "방은 60분, 후기는 800자. 너한텐 그게 정산이야." },
  { when: (i) => has(i, "pt3"), line: () => "방은 끝났는데 단톡방은 아직 탈출 못 했지?" },
  { when: (i) => has(i, "g4"), line: () => "방탈출 하나 보고 KTX 타는 사람, 그게 진짜 원정대야." },
  { when: (i) => has(i, "c5"), line: () => "자정 광클로 잡은 방이라 더 맛있었지?" },
  // 2단 문답(본업·최애 포인트·인원·남은 10분)
  { when: (i) => i.persona?.clutch === "radio", line: () => "남은 10분, 무전기가 제일 바빴지? 현명한 선택이었어.", persona: true },
  { when: (i) => i.persona?.clutch === "allin", line: () => "10분 남기고도 자물쇠에 올인. 그 집념이 탈출을 만든다.", persona: true },
  { when: (i) => i.persona?.clutch === "command", line: () => "마지막 10분엔 지휘관. 팀원들 귀에 아직 네 목소리 맴돌걸.", persona: true },
  { when: (i) => i.persona?.clutch === "chill", line: () => "10분 남았는데 구경 중이라니, 이 방의 진짜 관객은 너야.", persona: true },
  { when: (i) => i.persona?.role === "lead" && i.scared >= 4, line: () => "무섭다면서 문 열리면 제일 먼저 들어가는 거, 그게 진짜 용기야.", persona: true },
  { when: (i) => i.persona?.role === "mood", line: () => "실패해도 웃으면서 나오는 팀, 그 중심엔 늘 네가 있었지.", persona: true },
  { when: (i) => i.persona?.payoff === "set", line: () => "장치 스케일에 감동하는 사람. 방 만든 사람이 제일 반기는 손님이야.", persona: true },
  { when: (i) => i.persona?.payoff === "puzzle", line: () => "깔끔한 문제 하나에 하루가 행복해지는 타입.", persona: true },
  { when: (i) => i.persona?.payoff === "story", line: () => "엔딩 하나로 일주일 버티는 사람. 여운이 곧 연료야.", persona: true },
  { when: (i) => i.persona?.payoff === "active", line: () => "방탈출을 운동으로 하는 사람. 오늘 걸음 수 확인해 봐.", persona: true },
  { when: (i) => i.persona?.party === "solo", line: () => "혼방까지 하는 고수. 무서운 방은 혼자 어떻게 했어?", persona: true },
  { when: (i) => (i.stats?.deduce ?? 0) >= 5, line: () => "추리력 만렙. 힌트폰이 외로워해.", persona: true },
  { when: (i) => (i.stats?.drive ?? 0) >= 5, line: () => "추진력 만렙. 자물쇠가 너를 보면 먼저 열린대.", persona: true },
  { when: (i) => (i.stats?.gadget ?? 0) >= 5, line: () => "장치력 만렙. 숨은 서랍은 다 네가 찾았지.", persona: true },
  { when: (i) => (i.stats?.team ?? 0) >= 5, line: () => "팀플력 만렙. 너랑 가면 누구든 한 팀이 돼.", persona: true },
  { when: (i) => (i.stats?.immerse ?? 0) >= 5, line: () => "몰입력 만렙. 나올 때 현실 적응 시간이 필요하지.", persona: true },
  { when: (i) => i.spend >= 500000, line: (i) => `${formatWon(i.spend)}이면 방 하나 차릴 뻔. 근데 또 갈 거잖아.` },
  { when: (i) => i.count <= 5, line: (i) => `아직은 맛보기. ${i.place === "기타" ? "근처" : i.place}에 아직 네가 모르는 명작이 쌓여 있어.` },
  { when: (i) => i.scared >= 5, line: () => "극쫄인데 결국 들어갔잖아. 그게 진짜 용기야." },
  { when: (i) => i.scared <= 1, line: () => "귀신이 너 보고 놀랐대. 다음엔 좀 놀라 줘." },
  { when: () => true, line: (i) => `${i.typeTitle}, 이 정도면 꽤 성실한 탈출러야.` },
];

// 유형마다 한 줄(누구에게나 후보로 들어간다)
const TYPE_LINES: Record<`${Draw}-${Play}`, string> = {
  "thrill-rush": "문 열리자마자 뛰어든 그 발, 귀신도 비켜 갔다.",
  "thrill-analyze": "귀신 앞에서 단서부터 줍는 사람, 너밖에 없어.",
  "thrill-savor": "소름 돋는 장면 모으는 취미, 컬렉션 꽤 찼다.",
  "thrill-team": "혼자선 못 가도 같이면 어디든. 합창단 해체는 이번에도 실패.",
  "brain-rush": "번호는 머리보다 손이 먼저 알지. 이번에도 폭격 성공.",
  "brain-analyze": "힌트 없이 버틴 시간들, 자존심은 지켰다.",
  "brain-savor": "문 열리는 소리에 감탄하는 사람. 장치들이 너 좋아해.",
  "brain-team": "누가 뭘 풀지 정해 준 덕에 다들 살아 나왔다.",
  "story-rush": "다음 장면이 궁금해서 못 참는 그 마음, 결말은 늘 빨리 왔지.",
  "story-analyze": "떡밥 다 주워서 마지막에 맞추는 맛, 이번에도 회수 완료.",
  "story-savor": "방에 들어가면 주인공. 엔딩에서 제일 오래 서 있었지?",
  "story-team": "끝나고 수다가 본편. 이번에도 뒤풀이가 더 길었다.",
  "explore-rush": "열 수 있는 건 다 열어 봤지? 문들이 너 무서워해.",
  "explore-analyze": "머릿속 지도에 다녀온 방들이 다 그려져 있겠다.",
  "explore-savor": "탈출보다 구경. 이번에도 다른 세계 여행 잘 다녀왔어.",
  "explore-team": "스케일 큰 방엔 사람부터 모았지. 원정대 출석률 최고.",
};

function hash(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

export function roast(i: RoastInput): string {
  const matched = RULES.slice(0, -1).filter((r) => r.when(i));
  // 2단 문답에서 나온 문장은 두 배로(내가 고른 답이 총평에 잘 보이게), 유형 한 줄도 두 배로
  const pool = matched.flatMap((r) => (r.persona ? [r.line(i), r.line(i)] : [r.line(i)]));
  const mine = TYPE_LINES[`${i.draw}-${i.play}`];
  pool.push(mine, mine);
  const p = i.persona ?? {};
  const key = `${i.draw}${i.play}${i.count}${i.scared}${[...i.grudges].sort().join("")}${i.place}${p.role ?? ""}${p.payoff ?? ""}${p.party ?? ""}${p.clutch ?? ""}`;
  return pool[hash(key) % pool.length];
}

// 칭호: "탈출귀 시상식 · ○○상". 사실(숫자·고른 썰·단골집)에서만 만든다.
export function award(i: RoastInput & { brand: string | null; brandCount: number }): string {
  if (i.brand && i.brandCount >= 5) return `${i.brand} 개근상`;
  if (i.count >= 300) return "전설상";
  if (i.count >= 100) return "백방 클럽상";
  if (i.count >= 51) return "개근상";
  if (has(i, "c1")) return "1분 아쉬움상";
  if (has(i, "c2")) return "역주행상";
  if (has(i, "t1")) return "선비명상";
  if (has(i, "s1")) return "눈물샘상";
  if (has(i, "b2") || has(i, "e2")) return "호기심상";
  if (has(i, "g4") || has(i, "g5")) return "원정상";
  if (has(i, "pt3") || has(i, "pt4")) return "분위기 메이커상";
  if (has(i, "c5")) return "광클상";
  if (has(i, "c7")) return "무전 3연타상";
  if (i.persona?.clutch === "allin") return "막판 집념상";
  if (i.persona?.clutch === "command") return "지휘관상";
  if (i.persona?.clutch === "radio") return "현명한 무전상";
  if (i.persona?.clutch === "chill") return "마음의 여유상";
  if (i.scared >= 5) return "용기상";
  if (i.scared <= 1) return "강철심장상";
  return ({ rush: "스피드상", analyze: "노힌트 정신상", savor: "감상평상", team: "팀워크상" } as const)[i.play];
}

// 쫄보도(1~5, 5=극쫄) ← 진단 공포 내성(1~5, 5=찐 탱)
export function scaredLevel(fear: number): number {
  return Math.min(5, Math.max(1, 6 - Math.round(fear)));
}

export const SCARED_NICK = ["", "극탱", "탱커", "반반", "쫄보", "극쫄"] as const;
export const SCARED_LABEL = ["", "찐 탱", "탱 기질", "반반", "약간 쫄", "쫄보"] as const;
