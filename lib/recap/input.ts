import type { EscapeRecord, Genre } from "../store";
import { QUIZ_GENRES, type Draw, type QuizGenre, type QuizValues, type TypeId } from "../quiz/slots";
import { typeFromRecords } from "../record-type";

// ─────────────────────────────────────────────────────────────
// 영수증에 쓸 유형 확보. 저장된 진단이 먼저, 없으면 기록(3개 이상)으로.
// 기록으로 정한 경우 진단 값(공포·난이도 등)은 기록에서 어림한다.
// ─────────────────────────────────────────────────────────────

const DRAW_GENRE: Record<Draw, QuizGenre> = {
  thrill: "공포",
  brain: "추리",
  story: "감성",
  explore: "모험",
};

const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const clamp5 = (n: number) => Math.min(5, Math.max(1, Math.round(n)));

export function valuesFromRecords(records: EscapeRecord[]): { typeId: TypeId; values: QuizValues } | null {
  const t = typeFromRecords(records);
  if (!t) return null;
  const liked = records.filter((r) => Number(r.rating) >= 4);
  const base = liked.length ? liked : records;
  const genres = new Map<Genre, number>();
  for (const r of records) genres.set(r.genre, (genres.get(r.genre) ?? 0) + 1);
  const top = [...genres.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const genre = (QUIZ_GENRES as readonly string[]).includes(top ?? "") ? (top as QuizGenre) : DRAW_GENRE[t.draw];

  const hints = avg(records.map((r) => Math.max(0, r.hintCount)));
  const hint = hints == null ? 3 : hints === 0 ? 1 : hints <= 1 ? 2 : hints <= 2 ? 3 : hints <= 3 ? 4 : 5;
  const sizes = records.map((r) => r.partySize).filter((n) => n > 0).sort((a, b) => a - b);
  const mid = sizes.length ? sizes[Math.floor(sizes.length / 2)] : 0;
  const players = !mid ? 0 : mid <= 1 ? 1 : mid === 2 ? 2 : mid <= 4 ? 4 : 5;

  return {
    typeId: t.typeId,
    values: {
      draw1: t.draw,
      draw2: t.draw,
      play1: t.play,
      play2: t.play,
      genre,
      fear: clamp5(avg(base.map((r) => r.fearLevel)) ?? 3),
      difficulty: clamp5(avg(base.map((r) => r.difficulty)) ?? 3),
      hint,
      atmosphere: "dark",
      players,
      time: "any",
      playBonus: [],
    },
  };
}
