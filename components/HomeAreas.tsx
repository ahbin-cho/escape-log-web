import { areaHref, areaRedirect, listedAreas, mixBrands, themesInArea } from "@/lib/area";
import { getAllThemes, getPopularity, listedRegions } from "@/lib/catalog-server";
import { getSpotlights } from "@/lib/spotlight-server";
import { sortByPopularity } from "@/lib/popularity";
import HomeAreasClient, { type HomeArea } from "@/components/HomeAreasClient";

const AREAS_SHOWN = 8;
const POSTERS = 8;

// 홈 "동네로 찾기"(운영자 결정 2026-12-16): 시도 격자와 '지역별 테마' 두 구역을 동네 단위 하나로 합쳤다.
export default async function HomeAreas() {
  const [all, pop, spots, regions] = await Promise.all([getAllThemes(), getPopularity(), getSpotlights(), listedRegions()]);
  const slugs = new Set(spots.map((s) => s.slug));
  const areas: HomeArea[] = listedAreas(all)
    .slice(0, AREAS_SHOWN)
    .map(({ area, count }) => ({
      key: area.key,
      name: area.name,
      count,
      href: areaHref(area, slugs),
      collection: areaRedirect(area, slugs) !== null,
      themes: mixBrands(sortByPopularity(themesInArea(area.key, all), pop), POSTERS).map((t) => ({
        id: t.id,
        name: t.name,
        cafe: t.cafe,
        genre: t.genre,
        poster_url: t.poster_url,
      })),
    }));
  if (areas.length === 0) return null;
  return <HomeAreasClient areas={areas} regionCount={regions.length} />;
}
