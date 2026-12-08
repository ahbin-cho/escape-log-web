"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Banner } from "@/lib/banners";

const TONE: Record<Banner["tone"], string> = {
  candy: "bg-candy/25",
  grape: "bg-grape/25",
  mint: "bg-mint/25",
};

const AUTOPLAY_MS = 5000;

// 홈 첫 화면(로그인 전 히어로) 오른쪽 구좌. 내용은 관리자 → 사이트 문구의 '홈 배너'(site_items kind=banner).
// 여러 개면 5초마다 넘어가고, 마우스·포커스가 올라가 있거나 움직임 줄이기 설정이면 멈춘다.
export default function HomeHeroSlot({ banners, className = "" }: { banners: Banner[]; className?: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = banners.length;

  useEffect(() => {
    if (n < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), AUTOPLAY_MS);
    return () => clearInterval(t);
  }, [n, paused]);

  if (n === 0) return null;
  const b = banners[i % n];

  return (
    <aside
      aria-label="지금 볼 만한 것"
      className={className}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Link
        key={b.id}
        href={b.href}
        className="group relative flex min-h-[150px] flex-col overflow-hidden rounded-2xl border-2 border-edge bg-panel p-5 shadow-cute transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-edge sm:min-h-[220px] sm:p-6"
      >
        <span aria-hidden className={`absolute -bottom-16 -right-12 h-48 w-48 rounded-full sm:h-60 sm:w-60 ${TONE[b.tone]}`} />
        <Image
          src={b.art}
          alt=""
          width={160}
          height={160}
          className="pointer-events-none absolute -bottom-4 -right-3 h-28 w-28 rotate-6 object-contain transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-3 motion-reduce:transition-none sm:h-36 sm:w-36"
        />
        {b.ad && (
          <span className="absolute right-3 top-3 rounded-md border border-edge bg-ink px-1.5 py-0.5 text-[11px] font-bold">
            광고
          </span>
        )}
        <div className="relative max-w-[66%]">
          <h2 className="text-lg leading-tight [text-wrap:balance] [word-break:keep-all] sm:text-xl">{b.title}</h2>
          {b.body && (
            <p className="mt-1.5 text-[13px] font-medium leading-snug text-cream/70 [word-break:keep-all]">{b.body}</p>
          )}
        </div>
        <span className="relative mt-auto inline-flex w-fit items-center gap-1 rounded-full bg-edge px-3.5 py-1.5 pt-1.5 text-[13px] font-extrabold text-panel transition-transform group-active:scale-[0.97] max-sm:mt-4">
          {b.cta} →
        </span>
      </Link>
      {n > 1 && (
        <div className="mt-2 flex justify-center gap-1.5">
          {banners.map((x, k) => (
            <button
              key={x.id}
              type="button"
              aria-label={`${k + 1}번째: ${x.title}`}
              aria-current={k === i % n}
              onClick={() => setI(k)}
              className="flex h-6 w-6 items-center justify-center"
            >
              <span className={`h-2 rounded-full transition-all ${k === i % n ? "w-5 bg-edge" : "w-2 bg-edge/30"}`} />
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}
