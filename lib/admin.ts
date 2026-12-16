// 어드민 전용 데이터 함수. RLS 의 is_admin() 정책이 실제 권한을 강제하므로
// 여기서는 일반 브라우저 클라이언트를 그대로 쓴다(관리자가 아니면 서버가 거부).

import { createClient } from "./supabase/client";
import { nicknamesFor } from "./store";
import type { Genre, PublicReview, CandidateTheme } from "./store";
import { brandOf } from "./cafe";
import type { ClickRow } from "./report";

type RecordRow = {
  id: string;
  user_id: string;
  theme_name: string;
  cafe_name: string;
  played_at: string | null;
  genre: Genre;
  difficulty: number;
  fear_level: number;
  rating: number;
  success: boolean;
  remaining_time: string;
  hint_count: number;
  one_liner: string;
  memo: string;
  region: string | null;
  photo_url: string | null;
  party_size: number | null;
  is_public: boolean;
  hidden: boolean;
  created_at: string;
};

// 공개 후기 전체(숨김 포함) — 관리자만 hidden=true 도 볼 수 있음.
export async function adminListReviews(): Promise<PublicReview[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("records")
    .select("*")
    .eq("is_public", true)
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  const rows = data as RecordRow[];
  const nickById = await nicknamesFor(rows.map((r) => r.user_id));
  return rows.map((r) => ({
    id: r.id,
    themeName: r.theme_name ?? "",
    cafeName: r.cafe_name ?? "",
    playedAt: r.played_at ?? "",
    genre: r.genre ?? "기타",
    difficulty: r.difficulty ?? 3,
    fearLevel: r.fear_level ?? 3,
    rating: r.rating ?? 3,
    success: !!r.success,
    remainingTime: r.remaining_time ?? "",
    hintCount: r.hint_count ?? 0,
    oneLiner: r.one_liner ?? "",
    memo: "", // 비공개 메모는 어드민 화면에도 노출하지 않음
    region: r.region ?? "",
    photoUrl: r.photo_url ?? "",
    partySize: r.party_size ?? 0,
    themeType: "",
    isPublic: true,
    hidden: !!r.hidden,
    createdAt: r.created_at ?? "",
    nickname: nickById.get(r.user_id) || "익명",
  }));
}

export async function setReviewHidden(id: string, hidden: boolean): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("records").update({ hidden }).eq("id", id);
  if (error) throw error;
}

export async function adminDeleteReview(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("records").delete().eq("id", id);
  if (error) throw error;
}

// ── 카탈로그 CRUD ──────────────────────────────────────────────
export interface CatalogInput extends Omit<CandidateTheme, "id"> {
  id?: string;
}

export function emptyCatalogItem(): CatalogInput {
  return {
    name: "",
    cafe: "",
    genre: "공포",
    difficulty: 3,
    fearLevel: 3,
    tags: [],
    teaser: "",
    hint: "",
    spoiler: "",
    posterUrl: "",
    timeLimit: 60,
    players: "",
    reservationUrl: "",
    price: 0,
    bookingOpen: "",
  };
}

export async function saveCatalogItem(item: CatalogInput): Promise<void> {
  const supabase = createClient();
  const row = {
    name: item.name,
    cafe: item.cafe,
    genre: item.genre,
    difficulty: Number(item.difficulty),
    fear_level: Number(item.fearLevel),
    tags: item.tags,
    teaser: item.teaser,
    hint: item.hint,
    spoiler: item.spoiler,
    poster_url: item.posterUrl ?? "",
    time_limit: Number(item.timeLimit) || 0,
    players: item.players ?? "",
    reservation_url: item.reservationUrl ?? "",
    price: Number(item.price) || 0,
  };
  const write = (r: Record<string, unknown>) =>
    item.id
      ? supabase.from("catalog").update(r).eq("id", item.id)
      : supabase.from("catalog").insert(r);
  const { error } = await write({ ...row, booking_open: item.bookingOpen ?? "" });
  if (!error) return;
  // booking_open 칸이 아직 DB 에 없으면(SQL 실행 전) 그 칸만 빼고 저장한다.
  if (!/booking_open/.test(error.message ?? "")) throw error;
  const retry = await write(row);
  if (retry.error) throw retry.error;
}

export async function deleteCatalogItem(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("catalog").delete().eq("id", id);
  if (error) throw error;
}

// 포스터 이미지 업로드 → 공개 URL 반환. (Storage 버킷: posters)
export async function uploadPoster(file: File): Promise<string> {
  const supabase = createClient();
  const ext = file.name.split(".").pop() || "jpg";
  const rand = Math.random().toString(36).slice(2, 10);
  const path = `${rand}.${ext}`;
  const { error } = await supabase.storage
    .from("posters")
    .upload(path, file, { cacheControl: "3600", upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from("posters").getPublicUrl(path);
  return data.publicUrl;
}

// ── 대시보드 카운트 ────────────────────────────────────────────
export async function adminCounts(): Promise<{
  records: number;
  publicReviews: number;
  catalog: number;
}> {
  const supabase = createClient();
  const [rec, pub, cat] = await Promise.all([
    supabase.from("records").select("id", { count: "exact", head: true }),
    supabase
      .from("records")
      .select("id", { count: "exact", head: true })
      .eq("is_public", true),
    supabase.from("catalog").select("id", { count: "exact", head: true }),
  ]);
  return {
    records: rec.count ?? 0,
    publicReviews: pub.count ?? 0,
    catalog: cat.count ?? 0,
  };
}

// 예약 버튼 클릭 집계(매장·테마별). reservation_click_stats 뷰는 관리자만 읽힌다.
export type ClickStat = {
  cafe: string;
  themeName: string;
  last30: number;
  total: number;
};

export type BrandClickStat = { brand: string; last30: number; total: number };

// 브랜드별 합계는 SQL 에서 전체를 묶는다(테마별 상위 N개만 더하면 과소 집계됨).
export async function adminBrandClickStats(): Promise<BrandClickStat[] | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("reservation_click_brand_stats")
    .select("brand,clicks_30d,clicks_total")
    .order("clicks_30d", { ascending: false });
  if (error || !data) return null;
  return (
    data as { brand: string; clicks_30d: number; clicks_total: number }[]
  ).map((r) => ({ brand: r.brand, last30: r.clicks_30d, total: r.clicks_total }));
}

export type SourceClickStat = { source: string; last30: number; total: number };

// 어디서 눌렀나(홈 구역별 비교). 집계 뷰를 아직 안 만들었으면 null.
export async function adminSourceClickStats(): Promise<SourceClickStat[] | null> {
  const { data, error } = await createClient()
    .from("reservation_click_source_stats")
    .select("source,clicks_30d,clicks_total")
    .order("clicks_30d", { ascending: false });
  if (error || !data) return null;
  return (data as { source: string; clicks_30d: number; clicks_total: number }[]).map((r) => ({
    source: r.source,
    last30: r.clicks_30d,
    total: r.clicks_total,
  }));
}

export async function adminClickStats(): Promise<ClickStat[] | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("reservation_click_stats")
    .select("cafe,theme_name,clicks_30d,clicks_total")
    .order("clicks_30d", { ascending: false })
    .limit(200);
  if (error || !data) return null; // 테이블 미생성 등
  return (
    data as {
      cafe: string;
      theme_name: string;
      clicks_30d: number;
      clicks_total: number;
    }[]
  ).map((r) => ({
    cafe: r.cafe,
    themeName: r.theme_name,
    last30: r.clicks_30d,
    total: r.clicks_total,
  }));
}

// 브랜드 리포트용: 최근 30일 예약 클릭 원본 행. 집계는 lib/report.ts 에서.
// type_id 열이 아직 없는 DB(마이그레이션 전)면 그 열 없이 다시 읽는다.
export async function adminBrandClickRows(
  brand: string
): Promise<ClickRow[] | null> {
  const supabase = createClient();
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  const PAGE = 1000;
  const MAX = 20000;

  async function readAll(cols: string): Promise<ClickRow[] | null> {
    const out: ClickRow[] = [];
    for (let from = 0; from < MAX; from += PAGE) {
      const { data, error } = await supabase
        .from("reservation_clicks")
        .select(cols)
        .like("cafe", `${brand.replace(/[%_\\]/g, "\\$&")}%`)
        .gte("created_at", since)
        .order("created_at", { ascending: true })
        .range(from, from + PAGE - 1);
      if (error || !data) return null;
      out.push(...(data as unknown as ClickRow[]));
      if (data.length < PAGE) break;
    }
    // like 는 접두어만 보므로 "브랜드A"가 "브랜드AB"까지 잡을 수 있다 → 정확히 거른다
    return out.filter((r) => brandOf(r.cafe) === brand);
  }

  const rows =
    (await readAll("theme_name,cafe,source,type_id,created_at")) ??
    (await readAll("theme_name,cafe,source,created_at"));
  return rows?.map((r) => ({ ...r, type_id: r.type_id ?? null })) ?? null;
}

// 유입 출처별 최근 30일 집계(attribution_stats 뷰, 관리자만 읽힘). 표가 없으면 null.
export type AttributionStat = {
  source: string;
  medium: string;
  campaign: string;
  visitors: number;
  quizDone: number;
  recordSaved: number;
  signup: number;
  reserveClick: number;
  lastSeen: string;
};

export async function adminAttributionStats(): Promise<AttributionStat[] | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("attribution_stats")
    .select("*")
    .order("visitors", { ascending: false })
    .limit(300);
  if (error || !data) return null;
  return (
    data as {
      source: string;
      medium: string;
      campaign: string;
      visitors: number;
      quiz_done: number;
      record_saved: number;
      signup: number;
      reserve_click: number;
      last_seen: string;
    }[]
  ).map((r) => ({
    source: r.source,
    medium: r.medium,
    campaign: r.campaign,
    visitors: r.visitors,
    quizDone: r.quiz_done,
    recordSaved: r.record_saved,
    signup: r.signup,
    reserveClick: r.reserve_click,
    lastSeen: r.last_seen,
  }));
}
