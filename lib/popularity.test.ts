import { describe, expect, it } from "vitest";
import { popularityScore, sortByPopularity, sortGroupsByPopularity, groupScore, type Popularity } from "./popularity";

const t = (id: string, o: Partial<{ name: string; difficulty: number; poster_url: string | null; created_at: string }> = {}) => ({
  id,
  name: o.name ?? id,
  difficulty: o.difficulty ?? 3,
  poster_url: o.poster_url === undefined ? "https://x/p.jpg" : o.poster_url,
  created_at: o.created_at ?? "2026-01-01",
});

describe("popularityScore", () => {
  it("최근 30일 예약 클릭에 가중치를 더 준다", () => {
    expect(popularityScore({ clicks30: 2, clicksAll: 2, records: 0 })).toBeGreaterThan(
      popularityScore({ clicks30: 0, clicksAll: 4, records: 0 })
    );
  });
  it("없으면 0", () => {
    expect(popularityScore(undefined)).toBe(0);
  });
});

describe("sortByPopularity", () => {
  const pop: Popularity = new Map([
    ["hot", { clicks30: 10, clicksAll: 20, records: 3 }],
    ["mid", { clicks30: 1, clicksAll: 2, records: 0 }],
    ["noposter", { clicks30: 99, clicksAll: 99, records: 9 }],
  ]);

  it("포스터 있는 테마가 먼저, 그 안에서 인기순", () => {
    const list = [t("a"), t("noposter", { poster_url: null }), t("mid"), t("hot")];
    expect(sortByPopularity(list, pop).map((x) => x.id)).toEqual(["hot", "mid", "a", "noposter"]);
  });

  it("동률이면 난이도 높은 순 → 이름 가나다순", () => {
    const list = [t("x", { name: "하", difficulty: 2 }), t("y", { name: "다", difficulty: 4 }), t("z", { name: "가", difficulty: 4 })];
    expect(sortByPopularity(list, new Map()).map((x) => x.id)).toEqual(["z", "y", "x"]);
  });

  it("tie 함수를 주면 난이도 대신 그걸로 가른다(베스트 조건 순서)", () => {
    const list = [t("a", { difficulty: 5 }), t("b", { difficulty: 1 })];
    expect(sortByPopularity(list, new Map(), (x) => x.difficulty).map((x) => x.id)).toEqual(["b", "a"]);
  });

  it("원본 배열은 바꾸지 않는다", () => {
    const list = [t("mid"), t("hot")];
    sortByPopularity(list, pop);
    expect(list.map((x) => x.id)).toEqual(["mid", "hot"]);
  });
});

describe("groupScore", () => {
  it("묶음 안 테마 점수의 합", () => {
    const pop: Popularity = new Map([["a", { clicks30: 1, clicksAll: 1, records: 0 }]]);
    expect(groupScore([t("a"), t("b")], pop)).toBe(popularityScore(pop.get("a")));
  });
});

describe("sortGroupsByPopularity", () => {
  it("포스터 많은 묶음 안에서 인기 합 큰 묶음이 먼저, 포스터 적은 묶음은 아래", () => {
    const pop: Popularity = new Map([["b1", { clicks30: 5, clicksAll: 5, records: 0 }], ["c1", { clicks30: 50, clicksAll: 50, records: 0 }]]);
    const groups: [string, ReturnType<typeof t>[]][] = [
      ["A", [t("a1"), t("a2")]],
      ["B", [t("b1")]],
      ["C", [t("c1", { poster_url: null }), t("c2", { poster_url: null })]],
    ];
    expect(sortGroupsByPopularity(groups, pop).map(([k]) => k)).toEqual(["B", "A", "C"]);
  });
});
