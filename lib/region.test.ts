import { describe, it, expect } from "vitest";
import { regionFromText } from "./region";

describe("regionFromText 이름형 매장 보정", () => {
  it("골든타임이스케이프(수원 영통, 공식 사이트 주소)는 경기", () => {
    expect(regionFromText("골든타임이스케이프 2호점")).toBe("경기");
    expect(regionFromText("골든타임이스케이프 1호점")).toBe("경기");
  });
  it("딥띵커(홍대 2곳)는 서울", () => {
    expect(regionFromText("딥띵커 다크점")).toBe("서울");
  });
});
