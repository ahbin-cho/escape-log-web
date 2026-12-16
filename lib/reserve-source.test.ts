import { describe, expect, it } from "vitest";
import { carriedSource, clickAttempts, parseFrom, sourceFromLocation } from "./reserve-source";

describe("어디서 눌렀는지 읽기", () => {
  it("#from= 을 읽고, 예전 ?from= 주소도 계속 읽는다", () => {
    expect(sourceFromLocation("", "#from=home-hot", "theme")).toBe("home-hot");
    expect(sourceFromLocation("?from=recommend", "", "theme")).toBe("recommend");
    expect(sourceFromLocation("?from=card", "#from=home-area", "theme")).toBe("home-area");
  });
  it("모르는 값이면 원래 자리 값", () => {
    expect(sourceFromLocation("?from=abc", "#faq", "theme")).toBe("theme");
    expect(parseFrom("", "#from=<script>")).toBeNull();
  });
});

describe("홈 → 목록 → 테마로 갈 때 홈 구역 이어 주기", () => {
  const saved = { path: "/theme/a1", from: "home-brand" };
  it("그 목록에서 고른 바로 그 테마에만 이어진다", () => {
    expect(carriedSource(saved, "/theme/a1")).toBe("home-brand");
    expect(carriedSource(saved, "/theme/b2")).toBeNull();
  });
  it("망가진 값은 무시", () => {
    expect(carriedSource(null, "/theme/a1")).toBeNull();
    expect(carriedSource({ path: "/theme/a1", from: "x" }, "/theme/a1")).toBeNull();
  });
});

describe("DB 가 아직 새 값을 모를 때", () => {
  it("새 값 → 예전 값 → 유형 없이 순서로 다시 넣어 클릭을 잃지 않는다", () => {
    expect(clickAttempts("home-hot", "thrill-rush")).toEqual([
      { source: "home-hot", type_id: "thrill-rush" },
      { source: "home", type_id: "thrill-rush" },
      { source: "home" },
    ]);
    expect(clickAttempts("spotlight", null)).toEqual([{ source: "spotlight" }, { source: "theme" }]);
  });
  it("예전부터 있던 값은 한 번만", () => {
    expect(clickAttempts("recap", null)).toEqual([{ source: "recap" }]);
  });
});
