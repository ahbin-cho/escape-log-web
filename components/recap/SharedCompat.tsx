"use client";

import { useEffect, useState } from "react";
import { getSavedQuiz } from "@/lib/store";
import type { SharedResult } from "@/lib/quiz/share";
import FriendCompat from "@/components/quiz/FriendCompat";

// 친구 영수증 화면: 이 기기에 내 취향 찾기 결과가 있으면 궁합을 바로 보여 준다.
// 없으면 아무것도 안 그린다(위의 "나도 영수증 뽑기"를 끝내면 궁합이 나온다).
export default function SharedCompat({ friend }: { friend: SharedResult }) {
  const [has, setHas] = useState(false);
  useEffect(() => setHas(!!getSavedQuiz()), []);
  if (!has) return null;
  return (
    <div className="mx-auto max-w-[400px]">
      <FriendCompat friend={friend} />
    </div>
  );
}
