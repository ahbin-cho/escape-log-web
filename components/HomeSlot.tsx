"use client";

import HomeHeroSlot from "@/components/HomeHeroSlot";
import { kstDate } from "@/lib/home-picks";
import { homeBanners } from "@/lib/site-items";
import { useSiteItems } from "@/lib/use-site-items";

// 홈 구좌: '이번 주 많이 찾는 방' 옆(모바일은 아래) 칸. 내용은 관리자 → 사이트 문구의 '홈 배너'.
export default function HomeSlot({ className = "" }: { className?: string }) {
  const rows = useSiteItems();
  return <HomeHeroSlot banners={homeBanners(rows, kstDate(new Date()))} className={className} />;
}
