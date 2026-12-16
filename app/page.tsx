import type { Metadata } from "next";
import HomeClient from "@/components/HomeClient";
import HomeAreas from "@/components/HomeAreas";
import HomeDiscover from "@/components/HomeDiscover";
import { HomeHot, HomeSeason } from "@/components/HomeFresh";
import HomeNewStrip from "@/components/HomeNewStrip";
import HomeBrands from "@/components/HomeBrands";
import HomeOpensToday from "@/components/HomeOpensToday";
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";

// 홈: 서버에서 그리는 찾기 구역 + 브라우저 쪽 홈 화면.
// 새 테마·인기 순위가 배포 없이도 바뀌도록 1시간마다 다시 만든다.
export const revalidate = 3600;

// 검색에서 찾는 말(추천·지역)을 앞에, 기록장은 뒤에(운영자 결정 2026-12-16)
const title = `방탈출 추천·지역별 테마 찾기, 방탈출 기록장 | ${SITE_NAME}`;
const description =
  "홍대·강남·대구·전주 등 전국 방탈출 테마를 동네·난이도·공포도로 찾고 예약 오픈 시간까지 확인하세요. 다녀온 방은 포스터 달력에 기록하면 연말 결산까지 자동으로 만들어져요.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  openGraph: { images: [DEFAULT_OG_IMAGE], title, description, url: SITE_URL },
};

// 순서(운영자 결정 2026-12-16): 많이 누르는 것 먼저. 많이 찾는 방 → 동네 → 조건 → 기간 모음 → 오늘 예약 → 새로 담은 방
export default function HomePage() {
  return (
    <HomeClient
      discover={
        <>
          <HomeHot />
          <HomeAreas />
          <HomeDiscover />
          <HomeSeason />
          <HomeOpensToday />
          <HomeNewStrip />
        </>
      }
      brands={<HomeBrands />}
    />
  );
}
