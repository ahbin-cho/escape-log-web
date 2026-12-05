"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { MASCOT } from "@/lib/quiz/types";

// 휴대폰 아래 탭 메뉴(앱처럼). 넓은 화면에서는 위 메뉴를 쓰므로 숨긴다.
// 기록 작성·수정 화면은 아래에 저장 바가 있어서 숨긴다.

type Tab = { href: string; label: string; match: (p: string) => boolean; icon: React.ReactNode };

const svg = (d: React.ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="h-[22px] w-[22px]" aria-hidden>
    {d}
  </svg>
);

// 2026-12-05 운영자 결정: 모바일은 위 칩 줄 대신 아래 탭(헤더는 로고·기록 추가·로그인 한 줄).
// 찾기 = 테마 찾기(조건·브랜드·지역 전환 바가 있는 /best). 영수증은 기간 한정 놀거리 → 내릴 땐 취향(/quiz)으로 바꾼다.
const TABS: Tab[] = [
  {
    href: "/best",
    label: "찾기",
    match: (p) => /^\/(search|theme|cafe|region|best|spotlight|immersive)/.test(p),
    icon: svg(
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </>
    ),
  },
  {
    href: "/records",
    label: "기록",
    match: (p) => /^\/(records|diary)/.test(p),
    icon: svg(
      <>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </>
    ),
  },
  {
    href: "/",
    label: "홈",
    match: (p) => p === "/",
    icon: svg(<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />),
  },
  {
    href: "/recap",
    label: "영수증",
    match: (p) => p.startsWith("/recap"),
    icon: svg(
      <>
        <path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z" />
        <path d="M9 8h6M9 12h6M9 16h3" />
      </>
    ),
  },
  {
    href: "/feed",
    label: "후기",
    match: (p) => p.startsWith("/feed"),
    icon: svg(<path d="M4 5h16v11H9l-5 4z" />),
  },
];

export default function TabBar() {
  const pathname = usePathname() ?? "/";
  if (pathname === "/new" || pathname.startsWith("/edit/") || pathname.startsWith("/admin")) return null;
  return (
    <>
      {/* 탭 메뉴에 내용이 가리지 않게 자리 확보 */}
      <div className="h-[76px] md:hidden" aria-hidden />
      <nav
        aria-label="주요 메뉴"
        className="fixed inset-x-0 bottom-0 z-30 flex items-end border-t-[2px] border-[#1D1D1D] bg-paper/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {TABS.map((t) => {
          const on = t.match(pathname);
          // 가운데 홈: 위로 살짝 솟은 주황 동그라미 + 탈출귀(사이트 버튼처럼 먹선·그림자)
          if (t.href === "/") {
            return (
              <Link key={t.href} href="/" aria-current={on ? "page" : undefined} aria-label="홈" className="flex min-h-[62px] flex-1 flex-col items-center justify-end gap-0.5 pb-1.5">
                <span
                  className={`-mt-6 flex h-[54px] w-[54px] items-center justify-center rounded-full border-[2.5px] border-[#1D1D1D] shadow-[3px_3px_0_0_#1D1D1D] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${
                    on ? "bg-candy" : "bg-[#FFFCF6]"
                  }`}
                >
                  <Image src={MASCOT.image} alt="" width={40} height={40} className="h-10 w-10 object-contain" />
                </span>
                <span className={`text-[11px] font-extrabold ${on ? "text-cream" : "text-cream/55"}`}>홈</span>
              </Link>
            );
          }
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-[62px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold transition-colors ${
                on ? "text-cream" : "text-cream/55"
              }`}
            >
              <span className={`flex h-8 w-12 items-center justify-center rounded-full transition-colors ${on ? "bg-candy/90 text-[#1D1D1D]" : ""}`}>
                {t.icon}
              </span>
              {t.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
