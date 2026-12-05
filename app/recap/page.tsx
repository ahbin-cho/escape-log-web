import type { Metadata } from "next";
import RecapClient from "@/components/recap/RecapClient";
import { DEFAULT_OG_IMAGE } from "@/lib/site";

// 시제품 단계: 검색엔진에 아직 안 내보낸다(출시 때 noindex 를 풀고 사이트맵에 넣는다).
export const metadata: Metadata = {
  title: "방탈출 영수증 뽑기",
  description: "자물쇠 몇 개만 풀면 내 방탈출 영수증이 나와요. 유형·쫄보도·칭호·추정 지출·갇혀 있던 시간까지 재미로 뽑아 보세요.",
  robots: { index: false, follow: true },
  openGraph: {
    images: [DEFAULT_OG_IMAGE],
    title: "방탈출 영수증 뽑기 | 방탈깍노트",
    description: "자물쇠 풀고 내 방탈출 영수증 뽑기",
  },
};

export default function RecapPage() {
  return (
    <div className="pb-10">
      <RecapClient />
    </div>
  );
}
