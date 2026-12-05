"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SearchButton from "@/components/SearchButton";
import { useRouter } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

// 배경색은 각 링크에서 지정(공용 base 에 bg 를 넣으면 bg-candy 등과 충돌해 색이 덮임)
const navBase =
  "rough rounded-xl border-2 border-edge px-3 py-1.5 text-sm font-bold transition active:scale-[0.97]";
// 보조 메뉴는 테두리 없는 글자 링크로 두고, 버튼 모양은 "기록 추가" 하나만 쓴다.
const navLink =
  "rounded-lg px-2.5 py-1.5 text-sm font-bold text-cream/80 transition hover:bg-edge/10 hover:text-cream";

// 클릭해서 둘러볼 곳 위주(운영자 요청 2026-12-05).
// hot: 주황 테두리로 눈에 띄게(기간 한정 놀거리). 내릴 땐 이 줄만 지운다.
// short: 데스크톱 헤더용 짧은 글자(넘치면 "로그인"이 둘째 줄로 내려간다).
const EXPLORE: { href: string; label: string; short?: string; hot?: boolean }[] = [
  { href: "/best", label: "조건·취향" },
  { href: "/cafe", label: "브랜드" },
  { href: "/region", label: "지역" },
  { href: "/feed", label: "모두의 후기" },
  { href: "/recap", label: "🧾 영수증 뽑기", short: "🧾 영수증", hot: true }, // 2026-12 운영자 요청
];

export default function SiteHeader() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setReady(true);
      return;
    }
    const supabase = createClient();

    async function load(userEmail: string | null) {
      setEmail(userEmail);
      if (userEmail) {
        const { data } = await supabase.rpc("is_admin");
        setIsAdmin(data === true);
      } else {
        setIsAdmin(false);
      }
      setReady(true);
    }

    supabase.auth.getUser().then(({ data }) => load(data.user?.email ?? null));

    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      load(session?.user?.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    // 소프트 전환(흰 화면 번쩍 방지). 각 화면이 onAuthStateChange 로 상태를 비움.
    router.replace("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-10 border-b-2 border-edge bg-ink/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="shrink-0 whitespace-nowrap font-display text-lg tracking-tight"
        >
          방탈깍노트
        </Link>
        <nav className="flex flex-wrap items-center justify-end gap-0.5 sm:gap-1.5">
          {/* 검색 버튼은 헤더에서 뺌(운영자 결정 2026-12-05). 검색 창은 남김: 홈 검색창·"/" 단축키가 연다 */}
          <SearchButton trigger={false} />
          {/* 취향 찾기는 헤더에서 뺌(운영자 결정 2026-12-05). 탐색 메뉴는 EXPLORE 한 곳에서 */}
          {EXPLORE.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className={`${navLink} hidden whitespace-nowrap md:inline-block ${m.hot ? "!text-candy" : ""}`}
            >
              {m.short ?? m.label}
            </Link>
          ))}
          <Link href="/new" className={`${navBase} mx-1 bg-candy text-white shadow-cute`}>
            기록 추가
          </Link>
          {isAdmin && (
            <Link href="/admin" className={`${navBase} bg-grape text-white`}>
              관리자
            </Link>
          )}
          {ready &&
            (email ? (
              <button onClick={logout} className={navLink} title={email}>
                로그아웃
              </button>
            ) : (
              <Link href="/login" className={navLink}>
                로그인
              </Link>
            ))}
        </nav>
      </div>
      {/* 모바일: 헤더 아래 가로 줄로 탐색 메뉴(데스크톱은 위 nav 에) */}
      <nav aria-label="둘러보기" className="no-scrollbar mx-auto flex max-w-5xl gap-1.5 overflow-x-auto px-4 pb-2.5 md:hidden">
        {/* 모바일 줄은 좁아 끝이 잘리니 hot 을 맨 앞에 */}
        {[...EXPLORE.filter((m) => m.hot), ...EXPLORE.filter((m) => !m.hot)].map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className={`rough-sm shrink-0 whitespace-nowrap rounded-full border-2 px-3 py-1 text-[13px] font-bold transition hover:border-candy hover:text-candy ${
              m.hot ? "border-candy bg-candy/15" : "border-edge/30 bg-panel"
            }`}
          >
            {m.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
