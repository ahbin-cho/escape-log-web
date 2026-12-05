import { describe, expect, it } from "vitest";
import { receiptContent, type ReceiptInput } from "./receipt-card";
import { allGrudges, paperFor } from "./data";
import type { RecapStats } from "./estimate";

const stats = (o: Partial<RecapStats> = {}): RecapStats => ({
  fromRecords: false,
  count: 12,
  spend: 324000,
  minutes: 720,
  place: "강남",
  brand: null,
  brandCount: 0,
  successRate: null,
  noHint: null,
  topGenre: "공포",
  ...o,
});

const input = (o: Partial<ReceiptInput> = {}): ReceiptInput => ({
  paper: paperFor("thrill-analyze"),
  name: "쫄탱이",
  typeTitle: "침착한 퇴마사",
  combo: "강남 출몰 쫄보 침착한 퇴마사",
  stats: stats(),
  scared: 4,
  grudges: [],
  roast: "자물쇠는 죄가 없었다.",
  award: "노힌트 정신상",
  equivalents: ["치킨 14마리"],
  serial: "2145",
  issued: "2026.12.05 18:03",
  ...o,
});

describe("영수증 이미지 내용", () => {
  it("문답 유저는 '약'을 붙이고 성공률 줄이 없다", () => {
    const k = receiptContent(input());
    expect(k.rows[0]).toEqual(["퇴마 출동", "약 12방"]);
    expect(k.rows.some(([key]) => key.startsWith("성공률"))).toBe(false);
    expect(k.guest).toBe("의뢰인 쫄탱이 님 · Lv.3 소금 뿌리는 자");
    expect(k.total).toEqual(["합계 퇴마비(1인·추정)", "₩324,000"]);
    expect(k.award).toContain("노힌트 정신상");
  });
  it("기록 유저는 단골·성공률 줄이 붙는다", () => {
    const k = receiptContent(input({ stats: stats({ fromRecords: true, brand: "키이스케이프", brandCount: 6, successRate: 80, noHint: 3 }) }));
    expect(k.rows[0][1]).toBe("12방");
    expect(k.rows).toContainEqual(["단골 흉가", "키이스케이프 (6방)"]);
    expect(k.rows).toContainEqual(["성공률 · 노힌트", "80% · 3번"]);
  });
  it("고른 썰은 전부 품목으로(많이 고를수록 길어진다)", () => {
    const g = allGrudges("thrill-analyze", "강남").slice(0, 12);
    const k = receiptContent(input({ grudges: g }));
    expect(k.items).toHaveLength(12);
    expect(k.items[0]).toEqual([g[0].item, g[0].price]);
  });
  it("능력치·태그·짝꿍 종이", () => {
    const k = receiptContent(
      input({
        abilities: { deduce: 5, drive: 2, gadget: 3, team: 1, immerse: 4 },
        tags: ["#선발대탱커", "#장치덕후", "#3인파티"],
        partner: { kind: "세계 여행 탑승권", title: "세계관 여행자" },
      })
    );
    expect(k.abilities[0]).toEqual(["추리력", 5]);
    expect(k.tags).toBe("#선발대탱커 #장치덕후 #3인파티");
    expect(k.partner).toContain("세계 여행 탑승권");
    expect(receiptContent(input()).abilities).toEqual([]);
  });
});
