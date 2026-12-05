import HomeClient from "@/components/HomeClient";
import HomeDiscover from "@/components/HomeDiscover";
import { HomeMystery, HomeNewAndHot } from "@/components/HomeFresh";
import HomeNewStrip from "@/components/HomeNewStrip";
import HomeBrands from "@/components/HomeBrands";
import HomeOpensToday from "@/components/HomeOpensToday";

// 홈: 서버에서 그리는 영역(미스터리 방 · 조건별 · 인기/신규) + 브라우저 쪽 홈 화면.
// "오늘의" 방과 새 테마·인기 순위가 배포 없이도 바뀌도록 1시간마다 다시 만든다.
export const revalidate = 3600;

export default function HomePage() {
  return (
    <HomeClient
      discover={
        <>
          {/* "많이 다녀온 방"(기록 수)은 숫자가 작아 빼고, 예약 페이지 이동 기준 "많이 찾는 방"을 포스터로 맨 위에(운영자 결정 2026-11-26) */}
          <HomeNewAndHot />
          {/* 오늘 예약 열리는 방(운영자 요청 2026-12-05) */}
          <HomeOpensToday />
          <HomeNewStrip />
          {/* "지금 화제인 방"(HomeSpotlight)은 빼고 브랜드 카드로(운영자 결정 2026-12-05) */}
          <HomeBrands />
          <HomeDiscover />
          <HomeMystery />
        </>
      }
    />
  );
}
