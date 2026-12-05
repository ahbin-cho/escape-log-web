import { describe, expect, it } from "vitest";
import type { ThemeRow } from "@/lib/catalog-server";
import { brandsForThemes, conditionsForThemes, neighborBrands } from "./related";

let n = 0;
function theme(p: Partial<ThemeRow>): ThemeRow {
  return {
    id: `t${n++}`,
    name: "x",
    cafe: "브랜드 강남점",
    genre: "모험",
    difficulty: 3,
    fear_level: 1,
    tags: null,
    teaser: null,
    time_limit: null,
    players: null,
    reservation_url: null,
    ...p,
  };
}

describe("brandsForThemes", () => {
  it("많은 순, 최소 개수 미만은 뺀다", () => {
    const list = [
      theme({ cafe: "가 강남점" }),
      theme({ cafe: "가 홍대점" }),
      theme({ cafe: "가 홍대점" }),
      theme({ cafe: "나 강남점" }),
      theme({ cafe: "나 강남점" }),
      theme({ cafe: "다 강남점" }),
    ];
    expect(brandsForThemes(list)).toEqual([
      { key: "가", count: 3 },
      { key: "나", count: 2 },
    ]);
  });
});

describe("neighborBrands", () => {
  it("같은 지역에 있는 브랜드만, 겹치는 테마 많은 순", () => {
    const all = [
      theme({ cafe: "가 강남점" }),
      theme({ cafe: "나 강남점" }),
      theme({ cafe: "나 강남점" }),
      theme({ cafe: "다 강남점" }),
      theme({ cafe: "라 부산 서면점" }),
    ];
    const keys = neighborBrands("가", all).map((b) => b.key);
    expect(keys).toEqual(["나", "다"]);
  });
});

describe("conditionsForThemes", () => {
  it("이 테마들이 걸리는 조건만, 많은 순", () => {
    const all = Array.from({ length: 12 }, (_, i) =>
      theme({ fear_level: i % 2 ? 5 : 1, genre: i % 2 ? "공포" : "코믹" })
    );
    const mine = all.slice(0, 4);
    const got = conditionsForThemes(mine, all);
    expect(got.every((x) => x.count > 0)).toBe(true);
    for (let i = 1; i < got.length; i++) expect(got[i - 1].count).toBeGreaterThanOrEqual(got[i].count);
  });
});
