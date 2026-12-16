"use client";

import { useEffect, useState, type ReactNode } from "react";
import { getRecords,
  getGuestRecords, type EscapeRecord } from "@/lib/store";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import ImportBanner from "@/components/ImportBanner";
import FeedPreview from "@/components/FeedPreview";
import LoggedInHero from "@/components/LoggedInHero";
import HomeSearchBar from "@/components/HomeSearchBar";
import HomeDiary from "@/components/HomeDiary";

// 홈의 브라우저 쪽 화면. discover(찾기 구역들)·brands 는 서버에서 그려 넘겨받아
// 검색엔진이 받는 HTML 에도 들어가게 한다.
export default function HomeClient({ discover, brands }: { discover: ReactNode; brands: ReactNode }) {
  const [records, setRecords] = useState<EscapeRecord[]>([]);
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    // 가입 전이면 이 기기에 써 둔 기록을 보여 준다
    getRecords().then((r) => {
      setRecords(r.length ? r : getGuestRecords());
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setLoggedIn(false);
      return;
    }
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setLoggedIn(!!data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setLoggedIn(!!s?.user);
      // 로그인/로그아웃 시 내 기록 갱신(로그아웃하면 [] → 잔상 제거)
      getRecords().then((r) => setRecords(r.length ? r : getGuestRecords()));
    });
    return () => sub.subscription.unsubscribe();
  }, []);


  return (
    <div className="space-y-8 sm:space-y-10">
      {/* 제목(h1)과 검색은 첫 화면 맨 위에: 찾는 방이 있는 사람은 바로 찾게 */}
      <HomeSearchBar />
      {loggedIn === true && <LoggedInHero records={records} />}
      {discover}
      <ImportBanner />
      <FeedPreview />
      <HomeDiary records={records} ready={ready} />
      {brands}
    </div>
  );
}
