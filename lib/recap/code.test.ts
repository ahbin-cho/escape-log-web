import { describe, expect, it } from "vitest";
import { decodeRecap, encodeRecap, quizCodeOf, RECAP_PLACES, type RecapShare } from "./code";
import { decodeShare } from "../quiz/share";
import { REGION_KEYWORDS } from "../region";
import { DIRECTION_PLACE, pickGrudges } from "./data";

const share = (o: Partial<RecapShare["stats"]> = {}, name = "탈출왕", grudges = ["c1", "t2", "pt3", "g2"]): RecapShare => ({
  quiz: { name, typeId: "thrill-team", genre: "공포", fear: 2, difficulty: 3, hint: 3, players: 4, time: "any" },
  stats: {
    fromRecords: false,
    count: 127,
    spend: 3429000,
    minutes: 7620,
    place: "성수",
    brand: null,
    brandCount: 0,
    successRate: null,
    noHint: null,
    topGenre: "공포",
    ...o,
  },
  grudges,
});

describe("영수증 공유 코드", () => {
  it("왕복: 문답 유저", () => {
    const s = share();
    const code = encodeRecap(s);
    expect(code).toMatch(/^[0-9a-z]{32}[A-Za-z0-9_-]*$/);
    expect(decodeRecap(code)).toEqual(s);
  });
  it("왕복: 기록 유저(단골 브랜드·성공률·노힌트)", () => {
    const s = share({ fromRecords: true, brand: "키이스케이프", brandCount: 7, successRate: 82, noHint: 3, place: "홍대" }, "친구", ["c5"]);
    const d = decodeRecap(encodeRecap(s))!;
    expect(d.stats).toEqual(s.stats);
    expect(d.quiz.name).toBe("친구");
    expect(d.grudges).toEqual(["c5"]);
  });
  it("전국구 썰(g4·g5)도 왕복", () => {
    const s = share({ place: "기타" }, "a", ["g4", "g5", "pt1"]);
    expect(decodeRecap(encodeRecap(s))!.grudges.sort()).toEqual(["g4", "g5", "pt1"]);
  });
  it("2단 문답(본업·최애 포인트·인원·남은 10분)도 왕복", () => {
    const s = { ...share(), persona: { role: "lead" as const, payoff: "set" as const, party: "three" as const, clutch: "radio" as const } };
    expect(decodeRecap(encodeRecap(s))).toEqual(s);
    const partial = { ...share(), persona: { role: "mood" as const } };
    expect(decodeRecap(encodeRecap(partial))!.persona?.role).toBe("mood");
  });
  it("판 1 주소(오늘 먼저 공유된 것)도 그대로 읽는다", () => {
    const d = decodeRecap("c3233241q0b0890ic0b8002t4x00zzzz7YOI7Lac7JmV")!;
    expect(d.quiz.name).toBe("탈출왕");
    expect(d.stats.place).toBe("성수");
    expect(d.persona).toBeUndefined();
    expect(decodeShare(quizCodeOf("c3233241q0b0890ic0b8002t4x00zzzz7YOI7Lac7JmV"))?.name).toBe("탈출왕");
  });
  it("공통 썰이 늘어도(c7~c10) 다른 썰과 비트가 겹치지 않는다", () => {
    const s = share({}, "x", ["c7", "c8", "c9", "c10", "t1", "t2", "pt1", "g1"]);
    expect(decodeRecap(encodeRecap(s))!.grudges.sort()).toEqual(["c10", "c7", "c8", "c9", "g1", "pt1", "t1", "t2"]);
  });
  it("뽑힌 썰 12칸 어느 조합이든 왕복", () => {
    for (let i = 0; i < 30; i++) {
      const ids = pickGrudges("brain-savor", "강남", () => (i * 37 % 100) / 100).map((g) => g.id);
      const s = { ...share({ place: "강남" }, "x", ids), quiz: { ...share().quiz, typeId: "brain-savor" as const } };
      expect(decodeRecap(encodeRecap(s))!.grudges.sort()).toEqual([...ids].sort());
    }
  });
  it("앞 7자 + 별명 = 진단 코드(/match·/team 에 그대로)", () => {
    const code = encodeRecap(share());
    const q = decodeShare(quizCodeOf(code));
    expect(q?.name).toBe("탈출왕");
    expect(q?.typeId).toBe("thrill-team");
  });
  it("범위 밖 값은 잘라서 넣는다", () => {
    const d = decodeRecap(encodeRecap(share({ count: 5000, spend: 999_999_999, minutes: 999_999 })))!;
    expect(d.stats.count).toBe(999);
    expect(d.stats.spend).toBe(46655000);
  });
  it("메신저가 주소 뒤에 공유 문구를 붙여도 읽는다", () => {
    const code = encodeRecap(share());
    const tail = encodeURIComponent(" 내 방탈출 영수증 🧾 너도 뽑아 봐");
    expect(decodeRecap(`${code}${tail}`)).toEqual(decodeRecap(code));
    expect(decodeRecap(`${code}\n다음 줄`)).toEqual(decodeRecap(code));
    // 실제로 받은 주소(판 2, 별명 없음)
    const real = "d0223322q2i1vi46001800b9j500zzzz2132%20%EB%82%B4%20%EB%B0%A9%ED%83%88%EC%B6%9C%20%EC%98%81%EC%88%98%EC%A6%9D%20%F0%9F%A7%BE%20%EB%84%88%EB%8F%84%20%EB%BD%91%EC%95%84%20%EB%B4%90";
    expect(decodeRecap(real)?.stats.count).toBeGreaterThan(0);
    expect(quizCodeOf(real)).toBe("d022332");
  });
  it("깨진 코드는 null", () => {
    const code = encodeRecap(share());
    expect(decodeRecap(code.slice(0, 20))).toBeNull();
    expect(decodeRecap(code.replace(/^./, "z"))).toBeNull(); // 유형 자리
    expect(decodeRecap("%E0%A4%A")).toBeNull();
    expect(decodeRecap(`${code}~!!`)).toBeNull();
    expect(decodeRecap(`${code}~a~b`)).toBeNull();
    const body = code.slice(7);
    expect(decodeRecap(code.slice(0, 7) + "9" + body.slice(1))).toBeNull(); // 판 번호
    expect(decodeRecap(code.slice(0, 9) + "00" + code.slice(11))).toBeNull(); // 방 0
  });
  it("서식지 목록: 8방향과 사이트의 모든 상권을 담고, 36×36 안", () => {
    const keys = Object.values(REGION_KEYWORDS)
      .flat()
      .map((k) => (k === "홍익" ? "홍대" : k))
      .filter((k) => !Object.keys(REGION_KEYWORDS).includes(k));
    for (const k of [...keys, ...Object.values(DIRECTION_PLACE)]) expect(RECAP_PLACES as readonly string[]).toContain(k);
    expect(new Set(RECAP_PLACES).size).toBe(RECAP_PLACES.length);
    expect(RECAP_PLACES.length).toBeLessThan(36 * 36);
  });
});
