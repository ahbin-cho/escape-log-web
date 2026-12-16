import { createClient, isSupabaseConfigured } from "./supabase/client";
import { getSavedQuiz } from "./store";
import {
  detectAttribution,
  isFresh,
  type Attribution,
  type AttributionEvent,
} from "./attribution";
import { carriedSource, clickAttempts, parseFrom, sourceFromLocation, type Carried, type ReserveSource } from "./reserve-source";

// 예약 버튼 클릭 집계. 제휴 제안 때 "예약 페이지로 N명 보냄" 근거로 쓴다.
// 실패해도 사용자 동작(예약 페이지 이동)을 막지 않도록 조용히 무시.
// 취향 찾기를 한 사람이면 유형 ID도 함께 남긴다(매장 리포트의 손님 유형 분포).
export function trackReserveClick(click: {
  themeId?: string;
  themeName: string;
  cafe: string;
  source: ReserveSource;
}): void {
  trackAttributionEvent("reserve_click");
  if (!isSupabaseConfigured()) return;
  try {
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        click.themeId ?? ""
      );
    const row: Record<string, string | null | undefined> = {
      theme_id: isUuid ? click.themeId : null,
      theme_name: click.themeName.slice(0, 200),
      cafe: click.cafe.slice(0, 200),
    };
    const tries = clickAttempts(click.source, savedTypeId());
    const table = () => createClient().from("reservation_clicks");
    // DB 에 새 출처 값·type_id 열이 아직 없으면 실패한다 → 예전 값으로 다시 기록(클릭은 잃지 않게)
    const send = (i: number): void => {
      if (i >= tries.length) return;
      void table()
        .insert({ ...row, ...tries[i] })
        .then(({ error }) => error && send(i + 1), () => {});
    };
    send(0);
  } catch {
    // 집계 실패는 무시
  }
}

// 홈의 브랜드·조건·동네 구역 → 목록 페이지(#from=home-brand) → 테마. 목록에서 누른 테마 하나에만 구역을 이어 준다.
const CARRY_KEY = "escapelog:from";

export function carrySource(e: MouseEvent): void {
  try {
    const from = parseFrom("", window.location.hash);
    if (!from?.startsWith("home-") || window.location.pathname.startsWith("/theme/")) return;
    const a = (e.target as Element | null)?.closest?.("a");
    if (!a || a.origin !== window.location.origin || !a.pathname.startsWith("/theme/")) return;
    window.sessionStorage.setItem(CARRY_KEY, JSON.stringify({ path: a.pathname, from } satisfies Carried));
  } catch {
    // 집계 실패는 무시
  }
}

// 지금 페이지에서 예약을 누르면 남길 출처
export function currentSource(fallback: ReserveSource): ReserveSource {
  try {
    const raw = window.sessionStorage.getItem(CARRY_KEY);
    const carried = raw ? carriedSource(JSON.parse(raw) as Carried, window.location.pathname) : null;
    if (carried) return carried;
  } catch {
    // 아래에서 주소로 판단
  }
  return sourceFromLocation(window.location.search, window.location.hash, fallback);
}

const TYPE_ID_RE = /^(thrill|brain|story|explore)-(rush|analyze|savor|team)$/;

// 저장된 퀴즈 결과의 유형 ID. 없거나 형식이 다르면 null(DB 제약에 걸리지 않게).
function savedTypeId(): string | null {
  const id = getSavedQuiz()?.typeId;
  return id && TYPE_ID_RE.test(id) ? id : null;
}

// 유형별 비율 집계용: 퀴즈를 끝낼 때 유형 ID만 기록한다(별명·답은 저장하지 않음).
// 같은 브라우저에서 같은 유형이 연달아 나오면 다시 세지 않는다(다시 하기로 부풀지 않게).
const COUNTED_KEY = "escapelog:quiz:counted";

export function trackQuizCompletion(typeId: string): void {
  trackAttributionEvent("quiz_done");
  if (!isSupabaseConfigured()) return;
  try {
    if (window.localStorage.getItem(COUNTED_KEY) === typeId) return;
    window.localStorage.setItem(COUNTED_KEY, typeId);
  } catch {
    // 저장소를 못 쓰면 중복 방지 없이 기록한다
  }
  try {
    void createClient()
      .from("quiz_completions")
      .insert({ type_id: typeId })
      .then(
        () => {},
        () => {}
      );
  } catch {
    // 집계 실패는 무시
  }
}


// ─────────────────────────────────────────────────────────────
// 유입 출처 추적 (lib/attribution.ts 의 판별 규칙 사용)
// - 들어올 때 출처를 판별해 30일 동안 기억한다(새 출처로 다시 오면 그걸로 바꿈).
// - 출처가 있는 사람만 행동(방문·취향 찾기·기록·가입·예약 이동)을 기록한다.
// - visitor_id 는 브라우저에 만든 무작위 번호. 같은 사람을 두 번 세지 않으려는 용도.
// 실패해도 화면 동작에는 영향을 주지 않는다.
// ─────────────────────────────────────────────────────────────
const ATTR_KEY = "escapelog:attr";
const VID_KEY = "escapelog:vid";
const VISIT_KEY = "escapelog:attr-visit"; // 탭(세션)마다 방문 1번만

function readAttr(): Attribution | null {
  try {
    const raw = window.localStorage.getItem(ATTR_KEY);
    return raw ? (JSON.parse(raw) as Attribution) : null;
  } catch {
    return null;
  }
}

function visitorId(): string | null {
  try {
    let id = window.localStorage.getItem(VID_KEY);
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem(VID_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

function sendAttribution(a: Attribution, event: AttributionEvent): void {
  if (!isSupabaseConfigured()) return;
  const vid = visitorId();
  if (!vid) return;
  try {
    void createClient()
      .from("attribution_events")
      .insert({
        visitor_id: vid,
        source: a.source,
        medium: a.medium,
        campaign: a.campaign,
        event,
        path: window.location.pathname.slice(0, 200),
      })
      .then(
        () => {},
        () => {}
      );
  } catch {
    // 집계 실패는 무시
  }
}

// 페이지에 처음 들어왔을 때 1번 (components/AttributionCapture)
export function captureAttribution(): void {
  try {
    const now = Date.now();
    const found = detectAttribution(
      window.location.search,
      document.referrer,
      window.location.hostname,
      now
    );
    if (found) window.localStorage.setItem(ATTR_KEY, JSON.stringify(found));
    const a = found ?? readAttr();
    if (!isFresh(a, now)) return;
    const key = `${a.source}|${a.campaign}`;
    if (window.sessionStorage.getItem(VISIT_KEY) === key) return;
    window.sessionStorage.setItem(VISIT_KEY, key);
    sendAttribution(a, "visit");
  } catch {
    // 저장소를 못 쓰는 환경이면 추적하지 않는다
  }
}

// 행동 기록: 출처가 있는(30일 이내) 사람만
export function trackAttributionEvent(event: AttributionEvent): void {
  try {
    const a = readAttr();
    if (isFresh(a, Date.now())) sendAttribution(a, event);
  } catch {
    // 무시
  }
}
