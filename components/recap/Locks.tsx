"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import s from "./recap.module.css";
import { MASCOT } from "@/lib/quiz";
import {
  ANYWHERE,
  DIRECTION_ARROW,
  DIRECTION_ORDER,
  DIRECTION_PLACE,
  TIER_SAY,
  tierLevel,
  type Direction,
  type Grudge,
} from "@/lib/recap/data";

// ─────────────────────────────────────────────────────────────
// 자물쇠 무대. 불 꺼진 방(전체 화면) 위에 문 패널이 하나씩 걸리고,
// 답을 고르면 자물쇠가 "딸깍" 떨어지면서 다음 문으로 넘어간다.
// 오답으로 막지 않는다. 소리·진동은 넣지 않는다.
// ─────────────────────────────────────────────────────────────

const OPEN_DELAY = 640;

export function Padlock({ open, size = 64, color = "#1D1D1D" }: { open: boolean; size?: number; color?: string }) {
  return (
    <svg viewBox="0 0 64 72" width={size} height={size * 1.125} aria-hidden>
      <path
        d="M18 34V22a14 14 0 0 1 28 0v12"
        fill="none"
        stroke={color}
        strokeWidth="6"
        strokeLinecap="round"
        className={`${s.shackle} ${open ? s.shackleOpen : ""}`}
      />
      <rect x="8" y="32" width="48" height="36" rx="8" fill="#E49A4A" stroke={color} strokeWidth="4" />
      <circle cx="32" cy="48" r="5" fill={color} />
      <rect x="30" y="50" width="4" height="9" rx="2" fill={color} />
    </svg>
  );
}

// ── 무대: 전체 화면. 위 줄 = 나가기 · 자물쇠 진행 · 연도 ──
export function Stage({
  done,
  total,
  glow = "#E49A4A",
  children,
}: {
  done: number;
  total: number;
  glow?: string; // 위에서 떨어지는 조명 색(유형 색)
  children: React.ReactNode;
}) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <div
      style={{ "--glow": `${glow}66` } as React.CSSProperties}
      className={`fixed inset-0 z-[100] overflow-y-auto text-[#F5F0E6] ${s.stage}`} role="dialog" aria-modal aria-label="방탈출 영수증 뽑기">
      <div className="mx-auto flex min-h-full max-w-md flex-col px-4 pb-8 pt-[max(12px,env(safe-area-inset-top))]">
        <div className="flex h-12 items-center justify-between">
          <Link href="/" className="-ml-2 flex h-11 items-center px-2 text-[13px] font-bold text-white/60 hover:text-white">
            ✕ 나가기
          </Link>
          <div className="flex items-center gap-1.5" aria-label={`자물쇠 ${total}개 중 ${done}개 열림`}>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={i < done ? "opacity-100" : "opacity-35"}>
                <Padlock open={i < done} size={18} color={i < done ? "#E49A4A" : "#F5F0E6"} />
              </span>
            ))}
          </div>
          <span className="font-display text-[13px] text-white/60">🧾 영수증 뽑기</span>
        </div>
        <div className="flex flex-1 flex-col pb-4 pt-2 min-[700px]:justify-center">{children}</div>
      </div>
    </div>
  );
}

// ── 문 패널: 쇠사슬에 걸린 자물쇠 + 크림색 문판 + 탈출귀 한마디 ──
function Door({
  no,
  kind,
  question,
  open,
  say,
  children,
}: {
  no: number;
  kind: string;
  question: string;
  open: boolean;
  say: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className={s.doorIn} aria-live="polite">
      <div className="relative flex justify-center" style={{ height: 96 }}>
        <svg viewBox="0 0 20 40" width="14" height="34" className="absolute top-0" aria-hidden>
          <path d="M10 0v40" stroke="#8a8072" strokeWidth="4" strokeDasharray="6 4" />
        </svg>
        <div className={`absolute top-6 ${open ? s.drop : s.swing}`}>
          <Padlock open={open} size={60} />
        </div>
        {open && (
          <span className={`pointer-events-none absolute top-6 font-display text-2xl text-[#E49A4A] ${s.flash}`} aria-hidden>
            딸깍!
          </span>
        )}
      </div>
      <div className="rounded-[22px] border-[3px] border-[#1D1D1D] bg-[#F5F0E6] px-4 pb-5 pt-4 text-[#1D1D1D] shadow-[6px_6px_0_0_#000]">
        <div className="flex items-center justify-between text-[11px] font-extrabold tracking-wider text-[#1D1D1D]/55">
          <span>LOCK {String(no).padStart(2, "0")}</span>
          <span>{kind}</span>
        </div>
        <h2 className="mt-2 text-center font-display text-[22px] leading-snug [word-break:keep-all]">{question}</h2>
        <div className="mt-4">{children}</div>
      </div>
      <div className="mt-4 flex items-end gap-2">
        <Image src={MASCOT.image} alt="" width={44} height={44} className="h-11 w-11 shrink-0 object-contain" />
        <p className="relative min-h-[40px] flex-1 rounded-2xl rounded-bl-sm bg-white/10 px-3 py-2 text-[13px] leading-snug text-white/85 [word-break:keep-all]">
          {say}
        </p>
      </div>
    </section>
  );
}

const btn =
  "rough rounded-xl border-[2px] border-[#1D1D1D] bg-[#FFFCF6] font-extrabold text-[#1D1D1D] shadow-[3px_3px_0_0_#1D1D1D] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_#1D1D1D] disabled:opacity-40";

// ── 1. 숫자 자물쇠: 지금까지 몇 방 ─────────────────────────────
// then 이 있으면 2단: 숫자를 맞춘 뒤 같은 문에서 둘째 질문(베스트 파티 인원)
export function NumberDial({
  no,
  initial = 0,
  fromRecords = false,
  then,
  thenSay,
  onOpen,
}: {
  no: number;
  initial?: number;
  fromRecords?: boolean;
  then?: Q<string>;
  thenSay?: (v: string) => string;
  onOpen: (n: number, extra?: string) => void;
}) {
  const [stage, setStage] = useState<1 | 2>(1);
  const [extra, setExtra] = useState<string | null>(null);
  const start = Math.min(999, Math.max(0, initial));
  const [digits, setDigits] = useState<number[]>([Math.floor(start / 100), Math.floor(start / 10) % 10, start % 10]);
  const [open, setOpen] = useState(false);
  const [shake, setShake] = useState(false);
  const value = digits[0] * 100 + digits[1] * 10 + digits[2];

  function bump(i: number, d: number) {
    if (open) return;
    setDigits((ds) => ds.map((x, j) => (j === i ? (x + d + 10) % 10 : x)));
  }

  function submit() {
    if (value < 1) {
      setShake(true);
      setTimeout(() => setShake(false), 340);
      return;
    }
    if (then) {
      setStage(2);
      return;
    }
    setOpen(true);
    setTimeout(() => onOpen(value), OPEN_DELAY);
  }

  function pickExtra(v: string) {
    if (extra !== null) return;
    setExtra(v);
    setOpen(true);
    setTimeout(() => onOpen(value, v), OPEN_DELAY + 500);
  }

  if (stage === 2 && then) {
    return (
      <Door no={no} kind={then.kind} question={then.question} open={open} say={extra !== null ? (thenSay?.(extra) ?? "") : `${value}방 접수! ${then.hint}`}>
        <div className="-mt-2 mb-3 flex justify-center gap-1.5" aria-hidden>
          <span className="h-1.5 w-6 rounded-full bg-[#E49A4A]" />
          <span className="h-1.5 w-6 rounded-full bg-[#1D1D1D]" />
        </div>
        <div className={s.fadeUp}>
          <ChoiceGrid choices={then.choices} picked={extra} onPick={pickExtra} />
        </div>
      </Door>
    );
  }

  const say =
    value < 1
      ? fromRecords
        ? "기록에서 방을 못 찾았어. 직접 맞춰 줘."
        : "다이얼을 위아래로 쓸어 봐. 대충이어도 괜찮아."
      : fromRecords && value === start
        ? `기록에서 읽어서 ${value}방으로 맞춰 놨어. 맞으면 열어.`
        : TIER_SAY[tierLevel(value)];

  return (
    <Door no={no} kind="숫자 자물쇠" question="지금까지 몇 방 깼어?" open={open} say={say}>
      <div className={`flex justify-center gap-2 ${shake ? s.shake : ""}`}>
        {digits.map((d, i) => (
          <Wheel key={i} digit={d} onStep={(delta) => bump(i, delta)} label={["백의 자리", "십의 자리", "일의 자리"][i]} />
        ))}
        <span className="self-center pl-1 font-display text-2xl">방</span>
      </div>
      <p className="mt-2 text-center text-sm font-bold text-[#1D1D1D]/70">
        {value > 0 ? <>Lv.{tierLevel(value) + 1} · {value >= 100 ? "세 자릿수 클럽" : value >= 10 ? "두 자릿수" : "새싹"}</> : "0방은 안 열려. 한 방은 갔잖아?"}
      </p>
      <button type="button" onClick={submit} disabled={open} className={`${btn} mt-4 w-full bg-[#E49A4A] py-3`}>
        {then ? "다음 칸 →" : "딸깍, 열기"}
      </button>
    </Door>
  );
}

function Wheel({ digit, onStep, label }: { digit: number; onStep: (d: number) => void; label: string }) {
  const startY = useRef<number | null>(null);
  const moved = useRef(0);
  return (
    <div className="flex flex-col items-center">
      <button type="button" aria-label={`${label} 올리기`} onClick={() => onStep(1)} className="h-9 w-14 text-lg font-extrabold text-[#1D1D1D]/50">
        ▲
      </button>
      <div
        role="spinbutton"
        aria-label={label}
        aria-valuenow={digit}
        aria-valuemin={0}
        aria-valuemax={9}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") { e.preventDefault(); onStep(1); }
          if (e.key === "ArrowDown") { e.preventDefault(); onStep(-1); }
        }}
        onPointerDown={(e) => {
          startY.current = e.clientY;
          moved.current = 0;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (startY.current == null) return;
          const steps = Math.trunc((e.clientY - startY.current) / 22);
          if (steps !== moved.current) {
            onStep(moved.current - steps); // 위로 밀면 숫자가 커진다
            moved.current = steps;
          }
        }}
        onPointerUp={() => (startY.current = null)}
        onPointerCancel={() => (startY.current = null)}
        className="relative flex h-24 w-16 cursor-ns-resize touch-none select-none flex-col items-center justify-center overflow-hidden rounded-xl border-[3px] border-[#1D1D1D] bg-[#2B2B2B] text-white shadow-[inset_0_10px_12px_rgba(0,0,0,0.6),inset_0_-10px_12px_rgba(0,0,0,0.6)]"
      >
        <span className="text-xs leading-none text-white/30 tabular-nums">{(digit + 1) % 10}</span>
        <span className={`font-display text-[44px] leading-tight tabular-nums ${s.digit}`}>{digit}</span>
        <span className="text-xs leading-none text-white/30 tabular-nums">{(digit + 9) % 10}</span>
        <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[#E49A4A]/40" aria-hidden />
      </div>
      <button type="button" aria-label={`${label} 내리기`} onClick={() => onStep(-1)} className="h-9 w-14 text-lg font-extrabold text-[#1D1D1D]/50">
        ▼
      </button>
    </div>
  );
}

// ── 2. 방향 자물쇠: 주 서식지 (8방향 + 가운데 "다른 동네") ─────────
export function DirectionLock({
  no,
  others,
  lineOf,
  onPick,
}: {
  no: number;
  others: { region: string; places: { name: string; count: number }[] }[];
  lineOf: (place: string) => string | null; // 그 동네 사실 한 줄
  onPick: (place: string) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);

  function pick(place: string) {
    if (picked) return;
    setSheet(false);
    setPicked(place);
    setTimeout(() => onPick(place), OPEN_DELAY + 700);
  }

  const say = picked
    ? picked === ANYWHERE
      ? "전국구 원정러구나. 멋있다."
      : (lineOf(picked) ?? `${picked}파구나. 접수했어.`)
    : "제일 자주 간 동네 쪽으로 눌러. 없으면 가운데 나침반.";

  return (
    <Door no={no} kind="방향 자물쇠" question="주 서식지는 어디야?" open={!!picked} say={say}>
      <div className="grid grid-cols-3 gap-2">
        {DIRECTION_ORDER.map((d) => {
          if (d === "center") {
            return (
              <button
                key="center"
                type="button"
                onClick={() => setSheet(true)}
                disabled={!!picked}
                className={`${btn} flex h-[78px] flex-col items-center justify-center gap-1 !bg-[#1D1D1D] !text-[#F5F0E6] ${
                  picked && !Object.values(DIRECTION_PLACE).includes(picked) ? `!bg-[#E49A4A] !text-[#1D1D1D] ${s.click}` : ""
                }`}
              >
                <CompassIcon />
                <span className="text-[11.5px] leading-none">
                  {picked && !Object.values(DIRECTION_PLACE).includes(picked) ? (picked === ANYWHERE ? "전국구" : picked) : "다른 동네"}
                </span>
              </button>
            );
          }
          const place = DIRECTION_PLACE[d as Direction];
          const on = picked === place;
          return (
            <button
              key={d}
              type="button"
              onClick={() => pick(place)}
              disabled={!!picked && !on}
              aria-pressed={on}
              className={`${btn} flex h-[78px] flex-col items-center justify-center gap-1 ${on ? `!bg-[#E49A4A] ${s.click}` : ""}`}
            >
              <span className="text-xl leading-none">{DIRECTION_ARROW[d as Direction]}</span>
              <span className="text-[14px] leading-none">{place}</span>
            </button>
          );
        })}
      </div>

      {sheet && (
        <div className="fixed inset-0 z-[110] flex items-end bg-black/60" onClick={() => setSheet(false)}>
          <div
            className={`max-h-[78vh] w-full overflow-y-auto rounded-t-[22px] border-t-[3px] border-[#1D1D1D] bg-[#F5F0E6] px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 text-[#1D1D1D] ${s.sheet}`}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="다른 동네 고르기"
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[#1D1D1D]/20" aria-hidden />
            <div className="mx-auto max-w-md">
              <h3 className="font-display text-lg">다른 동네</h3>
              <p className="text-[12px] text-[#1D1D1D]/60">방탈깍노트에 테마가 있는 동네만 보여. 숫자는 테마 수.</p>
              <button type="button" onClick={() => pick(ANYWHERE)} className={`${btn} mt-3 w-full py-3 text-[14px]`}>
                🧳 여기저기 다 다녀 · 전국구
              </button>
              {others.map((g) => (
                <div key={g.region} className="mt-4">
                  <p className="mb-1.5 text-[12px] font-extrabold text-[#1D1D1D]/55">{g.region}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {g.places.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => pick(p.name)}
                        className="min-h-[40px] rounded-full border-[2px] border-[#1D1D1D] bg-[#FFFCF6] px-3 text-[13.5px] font-extrabold active:bg-[#E49A4A]"
                      >
                        {p.name} <span className="font-bold text-[#1D1D1D]/45">{p.count}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Door>
  );
}

function CompassIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="9.5" />
      <path d="M15.5 8.5 13.2 13.2 8.5 15.5 10.8 10.8Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

// ── 3. 열쇠 꾸러미: 단골 브랜드 ─────────────────────────────
export function KeyRing({
  no,
  place,
  brands,
  onPick,
}: {
  no: number;
  place: string;
  brands: { name: string; count: number }[];
  onPick: (brand: string | null) => void;
}) {
  const [picked, setPicked] = useState<string | null | undefined>(undefined);

  function pick(b: string | null) {
    if (picked !== undefined) return;
    setPicked(b);
    setTimeout(() => onPick(b), OPEN_DELAY + 200);
  }

  const options: ({ name: string; count: number } | null)[] = [...brands, null];
  const say =
    picked === undefined
      ? place === ANYWHERE
        ? "테마 많은 브랜드부터 걸어 놨어. 맞는 열쇠를 골라."
        : `${place}에 테마 많은 브랜드부터 걸어 놨어.`
      : picked === null
        ? "한 군데 정착 안 하는 타입이구나. 자유로운 영혼."
        : `${picked} 열쇠가 제일 닳았네. 단골 인정.`;

  return (
    <Door no={no} kind="열쇠 꾸러미" question="제일 자주 간 브랜드는?" open={picked !== undefined} say={say}>
      <ul className="space-y-2">
        {options.map((b) => {
          const on = picked === (b?.name ?? null);
          return (
            <li key={b?.name ?? "none"}>
              <button
                type="button"
                onClick={() => pick(b?.name ?? null)}
                disabled={picked !== undefined && !on}
                className={`${btn} flex w-full items-center gap-3 px-4 py-3 text-left ${on ? `!bg-[#E49A4A] ${s.click}` : ""}`}
              >
                <KeyIcon />
                <span className="min-w-0 flex-1 truncate">{b?.name ?? "여기저기 다 다님"}</span>
                {b && <span className="shrink-0 text-[12px] font-bold text-[#1D1D1D]/45">테마 {b.count}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </Door>
  );
}

function KeyIcon() {
  return (
    <svg viewBox="0 0 40 20" className="h-5 w-10 shrink-0" aria-hidden>
      <circle cx="9" cy="10" r="7" fill="none" stroke="#1D1D1D" strokeWidth="3" />
      <path d="M16 10h22M30 10v6M35 10v4" stroke="#1D1D1D" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// ── 4. 버튼 자물쇠: 겪은 썰 ─────────────────────────────
export function ButtonLock({ no, grudges, onOpen }: { no: number; grudges: Grudge[]; onOpen: (ids: string[]) => void }) {
  const [on, setOn] = useState<string[]>([]);
  const [open, setOpen] = useState(false);

  function toggle(id: string) {
    if (open) return;
    setOn((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));
  }

  function submit() {
    setOpen(true);
    setTimeout(() => onOpen(on), OPEN_DELAY);
  }

  const say =
    on.length === 0
      ? "겪어 본 거 다 눌러. 눌린 버튼은 영수증 품목으로 찍혀."
      : on.length >= 5
        ? `${on.length}개나? 방탈출 인생 파란만장하네.`
        : `${on.length}개 눌렀어. 더 있으면 더 눌러.`;

  return (
    <Door no={no} kind="버튼 자물쇠" question="이런 적 있어?" open={open} say={say}>
      <div className="grid grid-cols-2 gap-2">
        {grudges.map((g) => {
          const pressed = on.includes(g.id);
          return (
            <button
              key={g.id}
              type="button"
              aria-pressed={pressed}
              onClick={() => toggle(g.id)}
              className={`rough min-h-[62px] rounded-xl border-[2px] border-[#1D1D1D] px-2 py-2 text-[13px] font-extrabold leading-snug text-[#1D1D1D] [word-break:keep-all] transition-all ${
                pressed
                  ? "translate-x-[2px] translate-y-[2px] bg-[#E49A4A] shadow-[1px_1px_0_0_#1D1D1D]"
                  : "bg-[#FFFCF6] shadow-[3px_3px_0_0_#1D1D1D]"
              }`}
            >
              {g.button}
            </button>
          );
        })}
      </div>
      <button type="button" onClick={submit} disabled={open} className={`${btn} mt-4 w-full !bg-[#1D1D1D] py-3 !text-white`}>
        {on.length ? `딸깍, 열기 (${on.length}개)` : "그런 일 없었어 · 열기"}
      </button>
    </Door>
  );
}

// ── 마지막 문: 영수증에 찍을 이름(선택) ─────────────────────────
export function NameDoor({ no, onDone }: { no: number; onDone: (name: string) => void }) {
  const [name, setName] = useState("");
  const [open, setOpen] = useState(false);
  function done(v: string) {
    if (open) return;
    setOpen(true);
    setTimeout(() => onDone(v), OPEN_DELAY);
  }
  return (
    <Door
      no={no}
      kind="마지막 문"
      question="영수증에 누구 이름으로 찍을까?"
      open={open}
      say={name.trim() ? `${Array.from(name.trim()).slice(0, 12).join("")} 님, 영수증 뽑는다.` : "별명도 괜찮아. 친구한테 보낼 때 이 이름이 보여."}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          done(name);
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(Array.from(e.target.value).slice(0, 12).join(""))}
          placeholder="별명 (12자까지)"
          aria-label="별명"
          maxLength={24}
          className="w-full rounded-xl border-[2px] border-[#1D1D1D] bg-white px-4 py-3 text-center text-lg font-extrabold outline-none focus:shadow-[0_0_0_3px_#E49A4A]"
        />
        <button type="submit" disabled={open} className={`${btn} mt-3 w-full bg-[#E49A4A] py-3`}>
          🧾 영수증 뽑기
        </button>
        <button type="button" onClick={() => done("")} disabled={open} className="mt-2 w-full py-2 text-[13px] font-bold text-[#1D1D1D]/55 underline underline-offset-2">
          이름 없이 뽑기
        </button>
      </form>
    </Door>
  );
}

// ── 페르소나 자물쇠: 그림·상황(보기 4개, 2열) · 공포 레버(보기 5개, 세기 순 세로) ──
// q2 가 있으면 2단 자물쇠: 첫 답을 고르면 같은 문에 둘째 질문이 뜨고, 둘째까지 골라야 열린다.
type Q<V> = { kind: string; question: string; hint: string; choices: { emoji: string; label: string; value: V }[] };

export function ChoiceLock<V extends string | number, W extends string | number = never>({
  no,
  q,
  sayOf,
  q2,
  sayOf2,
  onPick,
}: {
  no: number;
  q: Q<V>;
  sayOf: (v: V) => string;
  q2?: Q<W>;
  sayOf2?: (w: W) => string;
  onPick: (v: V, w?: W) => void;
}) {
  const [first, setFirst] = useState<V | null>(null);
  const [stage, setStage] = useState<1 | 2>(1);
  const [second, setSecond] = useState<W | null>(null);
  const open = q2 ? second !== null : first !== null;

  function pick1(v: V) {
    if (first !== null) return;
    setFirst(v);
    if (q2) setTimeout(() => setStage(2), 650);
    else setTimeout(() => onPick(v), OPEN_DELAY + 500);
  }
  function pick2(w: W) {
    if (second !== null || first === null) return;
    setSecond(w);
    setTimeout(() => onPick(first, w), OPEN_DELAY + 500);
  }

  const cur = stage === 1 ? q : q2!;
  const say =
    stage === 1
      ? first !== null
        ? sayOf(first)
        : q.hint
      : second !== null
        ? (sayOf2?.(second) ?? "")
        : `${sayOf(first as V)} ${q2!.hint}`;

  return (
    <Door no={no} kind={cur.kind} question={cur.question} open={open} say={say}>
      {q2 && (
        <div className="-mt-2 mb-3 flex justify-center gap-1.5" aria-hidden>
          <span className={`h-1.5 w-6 rounded-full ${stage === 1 ? "bg-[#1D1D1D]" : "bg-[#E49A4A]"}`} />
          <span className={`h-1.5 w-6 rounded-full ${stage === 2 ? "bg-[#1D1D1D]" : "bg-[#1D1D1D]/15"}`} />
        </div>
      )}
      <div key={stage} className={s.fadeUp}>
        {stage === 1 ? (
          <ChoiceGrid choices={q.choices} picked={first} onPick={pick1} />
        ) : (
          <ChoiceGrid choices={q2!.choices} picked={second} onPick={pick2} />
        )}
      </div>
    </Door>
  );
}

// 보기 4개 = 2열 카드, 5개 = 공포 레버(세기 순 세로)
function ChoiceGrid<V extends string | number>({
  choices,
  picked,
  onPick,
}: {
  choices: { emoji: string; label: string; value: V }[];
  picked: V | null;
  onPick: (v: V) => void;
}) {
  if (choices.length === 5) {
    return (
      <div className="relative pl-7">
        <div className="absolute bottom-2 left-2 top-2 w-2.5 rounded-full border-[2px] border-[#1D1D1D] bg-gradient-to-b from-[#E49A4A] to-[#5B6B8A]" aria-hidden />
        <ul className="space-y-1.5">
          {choices.map((c) => {
            const on = picked === c.value;
            return (
              <li key={String(c.value)} className="relative">
                <span
                  className={`absolute -left-[26px] top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-[2px] border-[#1D1D1D] ${on ? "bg-[#1D1D1D]" : "bg-[#FFFCF6]"}`}
                  aria-hidden
                />
                <button
                  type="button"
                  onClick={() => onPick(c.value)}
                  disabled={picked !== null && !on}
                  className={`${btn} flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-[14px] ${on ? `!bg-[#E49A4A] ${s.click}` : ""}`}
                >
                  <span className="text-xl leading-none" aria-hidden>
                    {c.emoji}
                  </span>
                  <span className="[word-break:keep-all]">{c.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-2">
      {choices.map((c) => {
        const on = picked === c.value;
        return (
          <button
            key={String(c.value)}
            type="button"
            onClick={() => onPick(c.value)}
            disabled={picked !== null && !on}
            aria-pressed={on}
            className={`${btn} flex min-h-[104px] flex-col items-center justify-center gap-1.5 px-2 py-3 text-[13.5px] leading-snug [word-break:keep-all] ${on ? `!bg-[#E49A4A] ${s.click}` : ""}`}
          >
            <span className="text-[30px] leading-none" aria-hidden>
              {c.emoji}
            </span>
            <span>{c.label}</span>
          </button>
        );
      })}
    </div>
  );
}
