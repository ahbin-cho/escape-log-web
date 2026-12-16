import Link from "next/link";
import { getAllThemes } from "@/lib/catalog-server";
import { freshPicks, agoLabel } from "@/lib/home-picks";
import { brandOf, branchOf } from "@/lib/cafe";
import Poster from "@/components/Poster";
import { posterSrc } from "@/lib/ui";

// 홈 "최근 새로 담은 방": 방탈깍노트에 최근 등록된 테마. 포스터가 있는 테마를 앞에, 한 브랜드가 몰리지 않게 섞는다(freshPicks).
// 어두운 지면은 기간 모음(HomeSpotlight) 하나만 쓰고 여기는 밝게(운영자 결정 2026-12-16).
const LIMIT = 12;

export default async function HomeNewStrip() {
  const now = new Date();
  const themes = await getAllThemes();
  const picks = freshPicks(themes, LIMIT * 2);
  const list = [...picks.filter((t) => t.poster_url), ...picks.filter((t) => !t.poster_url)].slice(0, LIMIT);
  if (list.length < 4) return null;

  return (
    <section aria-labelledby="home-newstrip" className="space-y-3">
      <h2 id="home-newstrip" className="text-xl">
        🆕 최근 새로 담은 방
      </h2>
      <ul className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
        {list.map((t) => (
          <li key={t.id} className="w-[118px] shrink-0 sm:w-[136px]">
            <Link href={`/theme/${t.id}#from=home-new`} className="group block">
              <span className="relative block transition duration-300 group-hover:-translate-y-0.5">
                <Poster src={posterSrc(t.poster_url)} name={t.name} genre={t.genre} rounded="rounded-lg" />
                {t.created_at && (
                  <span className="absolute left-2 top-2 rounded bg-candy px-1.5 py-0.5 text-[10px] font-extrabold text-edge">
                    {agoLabel(t.created_at, now)} 등록
                  </span>
                )}
              </span>
              <span className="mt-2 block truncate text-[13px] font-extrabold">{t.name}</span>
              <span className="block truncate text-[11px] font-bold text-cream/55">
                {brandOf(t.cafe)}
                {branchOf(t.cafe) ? ` ${branchOf(t.cafe)}` : ""}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
