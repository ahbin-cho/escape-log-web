import { QUIZ_TYPES } from "../quiz/types";
import type { Draw, Play, TypeId } from "../quiz/slots";
import { allGrudges, comboTitle, paperFor, type Grudge, type Paper } from "./data";
import { equivalents, type RecapStats } from "./estimate";
import { award, roast, scaredLevel, SCARED_NICK } from "./roast";
import { encodeRecap, type RecapShare } from "./code";
import { partnerType, personaStats, personaTags, type Persona, type StatKey } from "./persona";

// ─────────────────────────────────────────────────────────────
// 공유 코드 하나 → 영수증에 찍을 모든 값. 내 화면(/recap)과 친구가 받은 화면(/recap/r/코드)이
// 같은 함수를 써서, 같은 코드면 늘 같은 영수증이 나온다(총평·칭호·일련번호까지).
// ─────────────────────────────────────────────────────────────

export interface BuiltReceipt {
  code: string;
  typeId: TypeId;
  paper: Paper;
  name: string; // 화면에 찍는 이름(없으면 "나"/"친구")
  typeTitle: string;
  stats: RecapStats;
  scared: number;
  scaredNick: string;
  grudges: Grudge[];
  roast: string;
  award: string;
  combo: string;
  equivalents: string[];
  serial: string;
  persona: Persona;
  abilities: Record<StatKey, number>; // 능력치 1~5(추리력·추진력·장치력·팀플력·몰입력)
  tags: string[]; // 성향 태그 3개
  partner: { typeId: TypeId; kind: string; title: string }; // 환상의 짝꿍 종이
}

export function serialOf(text: string): string {
  let h = 7;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return String(1000 + (h % 9000));
}

export function buildReceipt(share: RecapShare, emptyName = "나"): BuiltReceipt {
  const code = encodeRecap(share);
  const typeId = share.quiz.typeId as TypeId;
  const [draw, play] = typeId.split("-") as [Draw, Play];
  const type = QUIZ_TYPES[typeId];
  const stats = share.stats;
  const scared = scaredLevel(share.quiz.fear);
  const persona = share.persona ?? {};
  const abilities = personaStats(draw, play, persona);
  const mate = partnerType(draw, play);
  const input = {
    draw,
    play,
    count: stats.count,
    spend: stats.spend,
    scared,
    successRate: stats.successRate,
    grudges: share.grudges,
    place: stats.place,
    typeTitle: type.title,
    persona,
    stats: abilities,
  };
  const name = share.quiz.name && share.quiz.name !== "친구" ? share.quiz.name : emptyName;
  return {
    code,
    typeId,
    paper: paperFor(typeId),
    name,
    typeTitle: type.title,
    stats,
    scared,
    scaredNick: SCARED_NICK[scared],
    // 품목 순서는 고른 순서가 아니라 정해 둔 순서(공유 주소로 다시 그려도 같게)
    grudges: allGrudges(typeId, stats.place).filter((g) => share.grudges.includes(g.id)),
    roast: roast(input),
    award: award({ ...input, brand: stats.brand, brandCount: stats.brandCount }),
    combo: comboTitle({ place: stats.place, scaredNick: SCARED_NICK[scared], typeTitle: type.title }),
    equivalents: equivalents(stats),
    serial: serialOf(code.split("~")[0].slice(0, 32)),
    persona,
    abilities,
    tags: personaTags(draw, play, scared, persona),
    partner: { typeId: mate, kind: paperFor(mate).kind, title: QUIZ_TYPES[mate].title },
  };
}

