import { cache } from "react";
import { publicClient } from "@/lib/supabase/public";
import { normalizeGenre } from "@/lib/genre";
import { RETIRED_SPOTLIGHTS, SPOTLIGHTS, effectiveSort, spotlightFromRow, themeIdList, type Spotlight, type SpotlightRow } from "@/lib/spotlight";
import { getPopularity } from "@/lib/catalog-server";
import { sortByPopularity } from "@/lib/popularity";

// 화제의 방 목록: DB(spotlights 표)에서 읽는다(최근에 넣은 것이 앞).
// 표가 아직 없거나 못 읽으면 코드에 있는 예비 목록을 쓴다.
export const getSpotlights = cache(async (): Promise<Spotlight[]> => {
  try {
    const { data, error } = await publicClient()
      .from("spotlights")
      .select("*")
      .order("created_at", { ascending: false });
    if (error || !data) return SPOTLIGHTS;
    return (data as SpotlightRow[]).filter((r) => !(r.slug in RETIRED_SPOTLIGHTS)).map(spotlightFromRow);
  } catch {
    return SPOTLIGHTS;
  }
});

export async function getSpotlight(slug: string): Promise<Spotlight | undefined> {
  return (await getSpotlights()).find((s) => s.slug === slug);
}

export type SpotlightTheme = {
  id: string;
  name: string;
  cafe: string;
  genre: string;
  difficulty: number;
  fear_level: number;
  teaser: string | null;
  tags: string[] | null;
  time_limit: number | null;
  players: string | null;
  reservation_url: string | null;
  poster_url: string | null;
  created_at?: string | null;
};

// 스포트라이트에 묶인 테마(포스터 포함). DB 를 못 읽으면 빈 배열.
// 순서: sortMode(없으면 직접 고른 모음 = 고른 순서, 매장 이름 모음 = 인기순)
export const spotlightThemes = cache(async (cafeIncludes: string, sortMode?: string | null): Promise<SpotlightTheme[]> => {
  try {
    const cols = "id,name,cafe,genre,difficulty,fear_level,teaser,tags,time_limit,players,reservation_url,poster_url,created_at";
    const ids = themeIdList(cafeIncludes);
    const { data } = ids
      ? await publicClient().from("catalog").select(cols).in("id", ids)
      : await publicClient().from("catalog").select(cols).ilike("cafe", `%${cafeIncludes}%`).order("created_at", { ascending: true });
    let rows = (data as SpotlightTheme[]) ?? [];
    if (ids) rows = [...rows].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); // 적은 순서대로
    const mode = effectiveSort(cafeIncludes, sortMode);
    if (mode === "popular") rows = sortByPopularity(rows, await getPopularity());
    else if (mode === "newest") rows = [...rows].sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? "") || a.name.localeCompare(b.name, "ko"));
    return rows.map((t) => ({ ...t, genre: normalizeGenre(t.genre, t.tags) }));
  } catch {
    return [];
  }
});
