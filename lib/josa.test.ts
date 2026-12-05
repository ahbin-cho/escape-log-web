import { describe, expect, it } from "vitest";
import { josa } from "./josa";

describe("josa", () => {
  it("받침 있음/없음", () => {
    expect(josa("탈출왕", "이랑/랑")).toBe("탈출왕이랑");
    expect(josa("쫄보", "이랑/랑")).toBe("쫄보랑");
    expect(josa("탈출왕", "이/가")).toBe("탈출왕이");
    expect(josa("친구", "이/가")).toBe("친구가");
    expect(josa("민지", "은/는")).toBe("민지는");
    expect(josa("수빈", "을/를")).toBe("수빈을");
  });
  it("ㄹ 받침 + 으로/로", () => {
    expect(josa("서울", "으로/로")).toBe("서울로");
    expect(josa("강남", "으로/로")).toBe("강남으로");
  });
  it("숫자는 읽는 소리로", () => {
    expect(josa("방탈러3", "이랑/랑")).toBe("방탈러3이랑"); // 삼
    expect(josa("방탈러2", "이랑/랑")).toBe("방탈러2랑"); // 이
  });
  it("영어·이모지·빈 값은 둘 다", () => {
    expect(josa("Mina", "이랑/랑")).toBe("Mina(이)랑");
    expect(josa("👻", "이/가")).toBe("👻(이)가");
    expect(josa("Tom", "을/를")).toBe("Tom을(를)");
  });
});
