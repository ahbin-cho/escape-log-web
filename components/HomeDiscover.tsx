import Link from "next/link";
import { listedConditions } from "@/lib/best";
import { getAllThemes } from "@/lib/catalog-server";

// 홈 "어떤 방 찾아?": 조건별 추천 3×3 한 칸 격자(운영자 결정 2026-12-16: 개수는 빼고 작게. 지역은 HomeAreas 로 옮김).
// 서버 컴포넌트라 링크가 HTML 에 그대로 실려 검색엔진이 /best 페이지들을 따라간다.
export default async function HomeDiscover() {
  const conditions = listedConditions(await getAllThemes());
  if (conditions.length === 0) return null;

  return (
    <section className="space-y-3" aria-labelledby="home-discover">
      <div className="flex items-baseline justify-between">
        <h2 id="home-discover" className="text-xl">
          🎯 어떤 방 찾아?
        </h2>
        <Link href="/best" className="text-xs font-bold text-candy">
          조건 전체 보기 →
        </Link>
      </div>
      <ul className="grid grid-cols-3 gap-2 lg:grid-cols-9">
        {conditions.map(({ condition: c }) => (
          <li key={c.slug}>
            <Link
              href={`/best/${c.slug}#from=home-condition`}
              className="rough flex h-full items-center justify-center gap-1.5 rounded-xl border-2 border-edge bg-panel px-1 py-2.5 text-center text-[13px] font-extrabold transition hover:border-candy active:scale-[0.97] lg:flex-col"
            >
              <span className="text-base leading-none" aria-hidden>
                {c.emoji}
              </span>
              <span className="whitespace-nowrap">{c.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
