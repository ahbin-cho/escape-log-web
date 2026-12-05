import { parseOpenRule } from "@/lib/booking-open";
import { brandOf } from "@/lib/cafe";
import { districtFromText, regionFromText } from "@/lib/region";
import { getAllThemes } from "@/lib/catalog-server";
import HomeOpensTodayClient, { type OpenCafe } from "@/components/HomeOpensTodayClient";

// 홈 "오늘 예약 열리는 방"(운영자 요청 2026-12-05).
// 매장마다 예약 오픈 규칙(DB booking_open, 공식 공지에서 옮긴 것)이 같으니 매장 단위로 묶는다.
// 시각을 정확히 아는 규칙만 넘기고, "오늘"은 보는 순간의 한국 시간으로 화면에서 계산한다(페이지는 1시간마다 다시 만듦).
export default async function HomeOpensToday() {
  const themes = await getAllThemes();
  const byCafe = new Map<string, OpenCafe>();
  for (const t of themes) {
    const raw = t.booking_open?.trim();
    if (!raw) continue;
    const r = parseOpenRule(raw);
    const exact = (r.kind === "daily" && !r.approx) || r.kind === "weekly";
    if (!exact) continue;
    const c = byCafe.get(t.cafe) ?? {
      cafe: t.cafe,
      brand: brandOf(t.cafe),
      area: districtFromText(t.cafe) ?? regionFromText(t.cafe) ?? "기타",
      rule: raw,
      count: 0,
      themes: [],
      reserve: null,
    };
    c.count++;
    // 대표 포스터 1장: 포스터 있는 테마를 우선
    if (c.themes.length === 0 || (!c.themes[0].poster && t.poster_url))
      c.themes = [{ id: t.id, name: t.name, genre: t.genre, poster: t.poster_url ?? null }];
    if (!c.reserve && t.reservation_url) c.reserve = { url: t.reservation_url, themeId: t.id, themeName: t.name };
    byCafe.set(t.cafe, c);
  }
  if (byCafe.size === 0) return null;
  return <HomeOpensTodayClient cafes={[...byCafe.values()]} />;
}
