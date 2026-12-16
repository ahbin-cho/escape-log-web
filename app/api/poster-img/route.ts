import sharp from "sharp";
import { getAllThemes } from "@/lib/catalog-server";
import { POSTER_WIDTHS } from "@/lib/ui";

// 리뷰 시트 이미지(브라우저 캔버스)에 공식 포스터를 그리려면 같은 주소에서 받아야 한다(다른 주소 그림은 캔버스가 저장을 막는다).
// 아무 주소나 받아 주는 통로가 되지 않게 테마 id 로만 받고, 우리 테마 목록에 있는 포스터 주소만 가져온다.
// w 를 붙이면 그 너비로 줄인 webp 를 준다(자르지 않고 비율 그대로). 한 번 만든 그림은 CDN 에 30일 남아 다시 만들지 않는다.
export const runtime = "nodejs";
export const revalidate = 86400;

const MAX_ORIGINAL = 6_000_000; // 원본 그대로 줄 때
const MAX_RESIZE = 20_000_000; // 줄여서 줄 때(12MB 짜리 포스터도 있다)

function sniffImage(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return "image/gif";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45) return "image/webp";
  return null;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const id = params.get("id") ?? "";
  const u = params.get("u") ?? "";
  const w = params.has("w") ? Number(params.get("w")) : null;
  if (w !== null && !(POSTER_WIDTHS as readonly number[]).includes(w)) return new Response("bad width", { status: 400 });
  let url = "";
  if (id) {
    // 리뷰 시트: 테마 id 로
    if (!/^[0-9a-f-]{8,40}$/i.test(id)) return new Response("bad id", { status: 400 });
    url = ((await getAllThemes()).find((t) => t.id === id)?.poster_url ?? "").trim();
  } else if (u) {
    // http 포스터(posterSrc): 주소로 받되, 우리 테마 목록에 실제로 있는 포스터 주소만 받는다(아무 주소나 받는 통로 방지)
    url = (await getAllThemes()).some((t) => (t.poster_url ?? "").trim() === u) ? u : "";
  } else {
    return new Response("bad request", { status: 400 });
  }
  if (!/^https?:\/\//.test(url)) return new Response("no poster", { status: 404 });
  // 못 줄였을 때: 화면용(w)은 매장 원본으로 넘긴다. 인증서가 불완전해 서버에서는 못 받고 브라우저에서는 보이는 매장이 있다.
  // 하루 동안 기억해 볼 때마다 헛걸음하지 않게 한다. (원본이 http 면 https 화면에서 막히니 넘기지 않는다)
  const fail = (why: string) =>
    w && url.startsWith("https://")
      ? new Response(null, { status: 302, headers: { Location: new URL(url).href, "Cache-Control": "public, max-age=3600, s-maxage=86400" } })
      : new Response(why, { status: 502 });
  try {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (talkkak poster)" }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return fail("fetch failed");
    const buf = await res.arrayBuffer();
    if (buf.byteLength > (w ? MAX_RESIZE : MAX_ORIGINAL)) return fail("too large");
    // 일부 매장 서버는 그림을 application/octet-stream 으로 보낸다 → 파일 앞머리로 그림 종류를 직접 확인한다
    const type = sniffImage(new Uint8Array(buf.slice(0, 12)));
    if (!type) return fail("not an image");
    if (w) {
      // rotate(): 사진에 적힌 방향 정보대로 세운다
      const out = await sharp(Buffer.from(buf)).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
      return new Response(new Uint8Array(out), {
        headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400" },
      });
    }
    return new Response(buf, {
      headers: { "Content-Type": type, "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable" },
    });
  } catch {
    return fail("fetch failed");
  }
}
