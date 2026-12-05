import { describe, expect, it } from "vitest";
import { TIER_MIN, ANYWHERE, COMMON_GRUDGES, DRAW_GRUDGES, PLAY_GRUDGES, TYPE_IDS, allGrudges, comboTitle, countTier, otherPlaces, paperFor, pickGrudges, placeFacts, placeLine } from "./data";
import { catalogAverages, equivalents, formatDuration, statsFromAnswers, statsFromRecords } from "./estimate";
import { award, roast, scaredLevel } from "./roast";
import { DRAWS, PLAYS } from "../quiz/slots";
import { emptyRecord, type CandidateTheme } from "../store";

const theme = (o: Partial<CandidateTheme>): CandidateTheme => ({
  id: o.name ?? "x",
  name: "",
  cafe: "",
  genre: "공포",
  difficulty: 3,
  fearLevel: 3,
  tags: [],
  teaser: "",
  hint: "",
  spoiler: "",
  ...o,
});

describe("recap data", () => {
  it("유형 16개마다 종이가 다르다", () => {
    expect(TYPE_IDS).toHaveLength(16);
    const kinds = new Set(TYPE_IDS.map((t) => paperFor(t).kind));
    expect(kinds.size).toBe(16);
    for (const t of TYPE_IDS) {
      const p = paperFor(t);
      expect(p.frame).toBe(t.split("-")[0]);
      expect(p.title).not.toMatch(/20\d\d/); // 연말결산이 아니라 언제든 뽑는 영수증
    }
    expect(new Set(TYPE_IDS.map((t) => paperFor(t).bg)).size).toBe(16);
    expect(new Set(TYPE_IDS.map((t) => paperFor(t).accent)).size).toBe(16);
  });
  it("버튼 자물쇠 12칸: 공통 4 + 끌리는 것 4 + 푸는 방식 2 + 서식지 2, 겹치지 않는다", () => {
    const g = pickGrudges("brain-team", "홍대", () => 0.3);
    expect(g).toHaveLength(12);
    expect(new Set(g.map((x) => x.id)).size).toBe(12);
    expect(g.filter((x) => COMMON_GRUDGES.some((c) => c.id === x.id))).toHaveLength(4);
    expect(g.filter((x) => DRAW_GRUDGES.brain.some((c) => c.id === x.id))).toHaveLength(4);
    expect(g.filter((x) => PLAY_GRUDGES.team.some((c) => c.id === x.id))).toHaveLength(2);
    const local = g.find((x) => x.id.startsWith("g"))!;
    expect(local.button).toContain("홍대");
    expect(pickGrudges("brain-team", ANYWHERE).some((x) => x.id === "g4" || x.id === "g5")).toBe(true);
  });
  it("썰 id 는 전체에서 겹치지 않고, 자리표시자가 남지 않는다", () => {
    for (const t of TYPE_IDS) {
      const all = allGrudges(t, "성수");
      expect(new Set(all.map((g) => g.id)).size).toBe(all.length);
      for (const g of all) expect(g.button + g.item).not.toMatch(/\{|\}/);
    }
  });
  it("조합형 칭호", () => {
    expect(comboTitle({ place: "홍대", scaredNick: "쫄보", typeTitle: "비명 합창단장" })).toBe("홍대 출몰 쫄보 비명 합창단장");
    expect(comboTitle({ place: ANYWHERE, scaredNick: "극탱", typeTitle: "x" })).toBe("전국구 극탱 x");
  });
  it("다른 동네·서식지 한 줄은 DB 숫자로만", () => {
    const cat = [
      theme({ name: "a", cafe: "넥스트에디션 성수점", genre: "공포" }),
      theme({ name: "b", cafe: "넥스트에디션 성수점", genre: "공포" }),
      theme({ name: "c", cafe: "제로월드 성수점", genre: "추리" }),
      theme({ name: "d", cafe: "키이스케이프 홍대점", genre: "추리" }),
    ];
    const groups = otherPlaces(cat);
    expect(groups).toEqual([{ region: "서울", places: [{ name: "성수", count: 3 }] }]); // 홍대는 8방향에 있어서 빠짐
    expect(placeLine(placeFacts(cat, "성수"))).toBe("성수: 테마 3개 · 공포 67%로 제일 많은 동네");
    expect(placeFacts(cat, "홍대")).toBeNull(); // 3개 미만은 말하지 않는다
  });
  it("방 수 구간", () => {
    expect(countTier(1)).toBe("귀신 구경꾼");
    expect(countTier(3, "brain")).toBe("견습 탐정");
    expect(countTier(120, "story")).toBe("백 편 평론가");
    expect(countTier(999, "explore")).toBe("탐험의 신");
    for (const d of ["thrill", "brain", "story", "explore"] as const) expect(new Set(TIER_MIN.map((m) => countTier(m, d))).size).toBe(13);
  });
});

describe("recap estimate", () => {
  const catalog = [
    theme({ name: "A", cafe: "키이스케이프 홍대점", price: 24000, timeLimit: 60 }),
    theme({ name: "B", cafe: "키이스케이프 강남점", price: 30000, timeLimit: 80 }),
    theme({ name: "C", cafe: "제로월드 홍대점", price: 0, timeLimit: 0 }),
  ];
  it("평균은 0을 뺀 중앙값, 없으면 상수", () => {
    expect(catalogAverages(catalog)).toEqual({ price: 27000, minutes: 70 });
    expect(catalogAverages([])).toEqual({ price: 25000, minutes: 70 });
  });
  it("기록: 가격 합, 남은 시간 빼기, 서식지·단골", () => {
    const r1 = { ...emptyRecord(), themeName: "A", cafeName: "키이스케이프 홍대점", success: true, remainingTime: "10분", playedAt: "2026-03-01" };
    const r2 = { ...emptyRecord(), themeName: "모르는방", cafeName: "키이스케이프 홍대점", success: false, playedAt: "2026-04-01" };
    const st = statsFromRecords([r1, r2], catalog);
    expect(st.count).toBe(2);
    expect(st.spend).toBe(24000 + 27000);
    expect(st.minutes).toBe(50 + 70);
    expect(st.place).toBe("홍대");
    expect(st.brand).toBe("키이스케이프");
    expect(st.successRate).toBe(50);
  });
  it("문답: 방 수 × 평균", () => {
    const st = statsFromAnswers(10, "강남", null, "공포", catalog);
    expect(st.spend).toBe(270000);
    expect(st.minutes).toBe(700);
    expect(st.fromRecords).toBe(false);
  });
  it("환산·시간 표기", () => {
    expect(equivalents({ spend: 46000, minutes: 130 })).toEqual(["영화 관람 3편", "영화 1편"]);
    expect(equivalents({ spend: 5000000, minutes: 20000 })).toEqual(["최신 휴대폰 3대", "꼬박 13일"]);
    expect(formatDuration(125)).toBe("2시간 5분");
    expect(formatDuration(45)).toBe("45분");
  });
});

describe("recap roast", () => {
  it("모든 조합에 문장이 나오고 자리표시자가 남지 않는다", () => {
    const ids = [[], ["c1"], ["c2"], ["t1", "t2"], ["s1"], ["e3"], ["b1"], ["pr2"], ["pt3"], ["g4"], ["c5"]];
    for (const draw of DRAWS)
      for (const play of PLAYS)
        for (const count of [1, 10, 30, 60, 120, 250, 400, 900])
          for (const scared of [1, 3, 5])
            for (const grudges of ids) {
              const i = { draw, play, count, spend: count * 25000, scared, successRate: 50, grudges, place: "홍대", typeTitle: "유형" };
              const line = roast(i);
              expect(line.length).toBeGreaterThan(5);
              expect(line).not.toMatch(/\{|\}|undefined/);
              expect(roast(i)).toBe(line);
              expect(award({ ...i, brand: null, brandCount: 0 })).toMatch(/상$/);
            }
  });
  it("같은 방 수라도 유형·썰마다 문장이 갈린다", () => {
    const base = { count: 127, spend: 3000000, scared: 3, successRate: null, place: "성수", typeTitle: "x" };
    const lines = new Set<string>();
    for (const draw of DRAWS) for (const play of PLAYS) lines.add(roast({ ...base, draw, play, grudges: [] }));
    expect(lines.size).toBeGreaterThanOrEqual(7);
  });
  it("쫄보도는 공포 내성의 반대", () => {
    expect(scaredLevel(5)).toBe(1);
    expect(scaredLevel(1)).toBe(5);
    expect(scaredLevel(3)).toBe(3);
  });
});

describe("recap persona", () => {
  it("질문 3가지 모두 끌림 4·방식 4·공포 5단계를 다 고를 수 있다(= 종이 16종이 다 나온다)", async () => {
    const { DRAW_QUESTIONS, PLAY_QUESTIONS, FEAR_QUESTIONS } = await import("./persona");
    for (const q of DRAW_QUESTIONS) expect(new Set(q.choices.map((c) => c.value))).toEqual(new Set(DRAWS));
    for (const q of PLAY_QUESTIONS) expect(new Set(q.choices.map((c) => c.value))).toEqual(new Set(PLAYS));
    for (const q of FEAR_QUESTIONS) expect(q.choices.map((c) => c.value)).toEqual([5, 4, 3, 2, 1]);
  });
  it("보기 순서는 섞되 공포 레버는 세기 순서를 지킨다", async () => {
    const { DRAW_QUESTIONS, FEAR_QUESTIONS, pickQuestion } = await import("./persona");
    const q = pickQuestion(DRAW_QUESTIONS, () => 0.99);
    expect(q.choices).toHaveLength(4);
    expect(new Set(q.choices.map((c) => c.value)).size).toBe(4);
    expect(pickQuestion(FEAR_QUESTIONS, () => 0.1).choices.map((c) => c.value)).toEqual([5, 4, 3, 2, 1]);
  });
});

describe("recap persona 2단(능력치·태그·짝꿍)", () => {
  it("능력치는 1~5, 답에 따라 달라진다", async () => {
    const { personaStats, ROLES, PAYOFFS, PARTIES, CLUTCHES, STAT_KEYS } = await import("./persona");
    const seen = new Set<string>();
    for (const d of DRAWS)
      for (const p of PLAYS)
        for (const role of ROLES)
          for (const payoff of PAYOFFS)
            for (const party of PARTIES)
              for (const clutch of CLUTCHES) {
                const s = personaStats(d, p, { role, payoff, party, clutch });
                for (const k of STAT_KEYS) expect(s[k]).toBeGreaterThanOrEqual(1), expect(s[k]).toBeLessThanOrEqual(5);
                seen.add(STAT_KEYS.map((k) => s[k]).join(""));
              }
    expect(seen.size).toBeGreaterThan(200); // 사람마다 다른 능력치 모양
    const a = personaStats("brain", "analyze", { payoff: "puzzle" });
    expect(a.deduce).toBe(5);
  });
  it("태그 3개: 본업·최애 포인트·인원, 없으면 유형에서", async () => {
    const { personaTags } = await import("./persona");
    expect(personaTags("thrill", "rush", 1, { role: "lead", payoff: "set", party: "three" })).toEqual(["#선발대탱커", "#장치덕후", "#3인파티"]);
    expect(personaTags("thrill", "rush", 5, { role: "lead" })[0]).toBe("#떨면서앞장");
    expect(personaTags("story", "team", 3, {})).toHaveLength(3);
  });
  it("짝꿍 종이: 서로가 서로의 짝꿍, 자기 자신은 아님", async () => {
    const { partnerType } = await import("./persona");
    for (const d of DRAWS)
      for (const p of PLAYS) {
        const m = partnerType(d, p);
        expect(m).not.toBe(`${d}-${p}`);
        const [md, mp] = m.split("-") as [typeof d, typeof p];
        expect(partnerType(md, mp)).toBe(`${d}-${p}`);
      }
  });
  it("2단 답이 총평·칭호에 반영되고 자리표시자가 남지 않는다", async () => {
    const { CLUTCHES, PAYOFFS, ROLES } = await import("./persona");
    for (const clutch of CLUTCHES)
      for (const payoff of PAYOFFS)
        for (const role of ROLES) {
          const i = { draw: "brain" as const, play: "team" as const, count: 12, spend: 300000, scared: 3, successRate: null, grudges: [], place: "홍대", typeTitle: "x", persona: { clutch, payoff, role } };
          expect(roast(i)).not.toMatch(/\{|\}|undefined/);
          expect(award({ ...i, brand: null, brandCount: 0 })).toMatch(/상$/);
        }
    const lines = new Set(CLUTCHES.map((clutch) => roast({ draw: "brain", play: "team", count: 12, spend: 300000, scared: 3, successRate: null, grudges: [], place: "홍대", typeTitle: "x", persona: { clutch } })));
    expect(lines.size).toBeGreaterThanOrEqual(3);
  });
});
