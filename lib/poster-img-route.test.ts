// @vitest-environment node
import sharp from "sharp";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

const U = "https://store.example/poster.png";
vi.mock("@/lib/catalog-server", () => ({
  getAllThemes: async () => [{ id: "11111111-1111", poster_url: "https://store.example/poster.png" }],
}));

import { GET } from "@/app/api/poster-img/route";

const call = (q: string) => GET(new Request(`https://talkkaknote.com/api/poster-img?${q}`));
let big: Buffer;
let small: Buffer;

beforeAll(async () => {
  const make = (width: number, height: number) =>
    sharp({ create: { width, height, channels: 3, background: "#aa3322" } }).png().toBuffer();
  big = await make(1700, 2400);
  small = await make(120, 180);
});
afterEach(() => vi.unstubAllGlobals());
const serve = (b: Buffer) => vi.stubGlobal("fetch", vi.fn(async () => new Response(new Uint8Array(b))));

describe("/api/poster-img 크기 줄이기", () => {
  it("w 가 있으면 비율을 지켜 그 너비의 webp 로 준다", async () => {
    serve(big);
    const res = await call(`u=${encodeURIComponent(U)}&w=480`);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/webp");
    const m = await sharp(Buffer.from(await res.arrayBuffer())).metadata();
    expect([m.width, m.height]).toEqual([480, 678]);
  });
  it("원본이 더 작으면 억지로 키우지 않는다", async () => {
    serve(small);
    const res = await call(`u=${encodeURIComponent(U)}&w=480`);
    expect((await sharp(Buffer.from(await res.arrayBuffer())).metadata()).width).toBe(120);
  });
  it("w 가 없으면 예전처럼 원본 그대로", async () => {
    serve(big);
    const res = await call(`u=${encodeURIComponent(U)}`);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect((await res.arrayBuffer()).byteLength).toBe(big.byteLength);
  });
  it("정해 둔 너비가 아니면 거절(크기별로 끝없이 만들게 하는 것 방지)", async () => {
    serve(big);
    expect((await call(`u=${encodeURIComponent(U)}&w=481`)).status).toBe(400);
  });
  it("매장 서버에서 못 받으면 원본 주소로 넘긴다(인증서가 불완전한 매장이 있다)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));
    const res = await call(`u=${encodeURIComponent(U)}&w=480`);
    expect(res.status).toBe(302);
    expect(res.headers.get("Location")).toBe(U);
    expect((await call(`u=${encodeURIComponent(U)}`)).status).toBe(502); // 캔버스용 원본 요청은 예전처럼
  });
  it("우리 목록에 없는 주소는 받지 않는다", async () => {
    serve(big);
    expect((await call(`u=${encodeURIComponent("https://evil.example/x.png")}&w=480`)).status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });
});
