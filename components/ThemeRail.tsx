import Link from "next/link";
import Poster from "@/components/Poster";
import { posterSrc } from "@/lib/ui";
import { brandOf, branchOf } from "@/lib/cafe";

export type RailTheme = { id: string; name: string; cafe: string; genre: string; poster_url?: string | null };

// 포스터 가로 한 줄(홈 동네 구역·동네 페이지 공용). from = 예약 집계용 출처(lib/reserve-source.ts)
export default function ThemeRail({ themes, from }: { themes: RailTheme[]; from: string }) {
  return (
    <ul className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
      {themes.map((t) => (
        <li key={t.id} className="w-[118px] shrink-0 sm:w-[136px]">
          <Link prefetch={false} href={`/theme/${t.id}#from=${from}`} className="group block">
            <span className="block transition duration-300 group-hover:-translate-y-0.5">
              <Poster src={posterSrc(t.poster_url)} name={t.name} genre={t.genre} rounded="rounded-lg" />
            </span>
            <span className="mt-2 block truncate text-[13px] font-extrabold">{t.name}</span>
            <span className="block truncate text-[11px] font-bold text-cream/55">
              {brandOf(t.cafe)} {branchOf(t.cafe)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
