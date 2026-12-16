import { describe, expect, it } from "vitest";
import { AREAS, areaHref, areaOf, areaRedirect, listedAreas, mixBrands, themesInArea } from "./area";
import { REGIONS, regionFromText } from "./region";

const t = (cafe: string, id = cafe) => ({ id, cafe });
const many = (cafe: string, n: number) => Array.from({ length: n }, (_, i) => t(cafe, `${cafe}-${i}`));

describe("areaOf 매장 이름 → 동네", () => {
  it("지점 이름에 든 동네로 나눈다", () => {
    expect(areaOf("제로월드 다이브 건대점")?.key).toBe("건대");
    expect(areaOf("셜록홈즈 수원인계점")?.key).toBe("수원");
    expect(areaOf("비트포비아 던전루나(강남)")?.key).toBe("강남");
  });
  it("시도 이름과 겹치지 않는 대구 동성로는 '대구 동성로'로", () => {
    expect(areaOf("오렌지티비 대구동성로점")?.name).toBe("대구 동성로");
  });
  it("이름에 동네가 없어도 공식 주소를 확인한 매장은 넣는다", () => {
    expect(areaOf("딥띵커 다크점")?.key).toBe("홍대");
    expect(areaOf("키이스케이프 무비무드")?.key).toBe("강남");
    expect(areaOf("키이스케이프 무비무드 전주")?.key).toBe("전주");
  });
  it("확인 못 한 매장은 추측하지 않는다", () => {
    expect(areaOf("키이스케이프 없는지점")).toBeNull();
  });
  it("동네 이름은 시도 이름과 겹치지 않고, 시도도 매장 추론과 맞는다", () => {
    for (const a of AREAS) {
      expect(REGIONS as string[]).not.toContain(a.key);
      expect(regionFromText(`브랜드 ${a.key}점`)).toBe(a.region);
    }
  });
});

describe("동네 목록", () => {
  it("테마 15개가 안 되는 동네는 페이지를 만들지 않고, 많은 순으로", () => {
    const list = listedAreas([...many("가 홍대점", 15), ...many("나 강남점", 20), ...many("다 건대점", 14)]);
    expect(list.map((x) => [x.area.key, x.count])).toEqual([["강남", 20], ["홍대", 15]]);
  });
  it("themesInArea 는 그 동네 것만", () => {
    expect(themesInArea("홍대", [t("가 홍대점"), t("나 강남점")]).map((x) => x.id)).toEqual(["가 홍대점"]);
  });
});

describe("이미 있는 지역 모음과 겹치지 않게", () => {
  const buk = AREAS.find((a) => a.key === "부평")!;
  it("부평처럼 모음 페이지가 있으면 그 주소를 쓰고 새 주소는 그리로 넘긴다", () => {
    expect(areaHref(buk, new Set(["bupyeong"]))).toBe("/spotlight/bupyeong");
    expect(areaRedirect(buk, new Set(["bupyeong"]))).toBe("/spotlight/bupyeong");
  });
  it("모음이 지워졌으면 동네 페이지로", () => {
    expect(areaHref(buk, new Set())).toBe("/region/부평");
    expect(areaRedirect(buk, new Set())).toBeNull();
  });
});

describe("mixBrands", () => {
  it("순서를 지키면서 한 브랜드는 정한 개수까지만", () => {
    const list = [t("가 1호점", "a"), t("가 2호점", "b"), t("가 3호점", "c"), t("나 홍대점", "d")];
    expect(mixBrands(list, 3, 2).map((x) => x.id)).toEqual(["a", "b", "d"]);
  });
});
