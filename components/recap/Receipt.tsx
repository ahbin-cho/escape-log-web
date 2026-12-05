"use client";

import Image from "next/image";
import s from "./recap.module.css";
import { MASCOT } from "@/lib/quiz";
import type { Grudge, Paper } from "@/lib/recap/data";
import { countTier, tierLevel } from "@/lib/recap/data";
import { formatDuration, formatWon, type RecapStats } from "@/lib/recap/estimate";
import { SCARED_LABEL } from "@/lib/recap/roast";
import { STAT_KEYS, STAT_LABEL, type StatKey } from "@/lib/recap/persona";
import { SITE_HOST, SITE_NAME } from "@/lib/site";

// ─────────────────────────────────────────────────────────────
// 영수증 한 장. 들어가는 숫자는 같고, 유형(paper)에 따라 틀과 항목 이름만 바뀐다.
//  thrill=퇴마 부적 영수증 · brain=사건 조서 · story=영화 티켓 · explore=탑승권
// ─────────────────────────────────────────────────────────────

export interface ReceiptProps {
  paper: Paper;
  issued?: string; // 뽑은 시각 "2026.12.05 17:44"(친구가 받은 화면에는 없음)
  name: string;
  typeTitle: string;
  stats: RecapStats;
  scared: number; // 1~5
  grudges: Grudge[];
  roast: string;
  award: string;
  combo: string; // 조합형 칭호 "홍대 쫄보 거주민 비명 합창단장"
  placeNote?: string | null; // 서식지 사실 한 줄(친구가 받은 화면에는 없음: DB 를 안 읽는다)
  countNote?: string | null; // "등록 테마 910개의 14%만큼"

  equivalents: string[];
  serial: string; // 4자리
  animate?: boolean;
  abilities?: Record<StatKey, number>; // 능력치 1~5
  tags?: string[]; // 성향 태그 3개
  partner?: { kind: string; title: string }; // 환상의 짝꿍 종이
}

export default function Receipt(p: ReceiptProps) {
  const { paper, stats } = p;
  const approx = stats.fromRecords ? "" : "약 ";
  const style = { background: paper.bg, color: paper.ink } as React.CSSProperties;

  const body = (
    <>
      <div className="rounded-lg px-3 py-2.5 text-center" style={{ background: `${paper.accent}14`, border: `1.5px solid ${paper.accent}55` }}>
        <p className="text-[11px] font-bold opacity-70">
          {paper.guestLabel} <b className="opacity-100">{p.name}</b> 님 · Lv.{tierLevel(stats.count) + 1}{" "}
          <b style={{ color: paper.accent }}>{countTier(stats.count, paper.frame)}</b>
        </p>
        <p className="mt-0.5 font-display text-[19px] leading-snug [word-break:keep-all]" style={{ color: paper.accent }}>
          {p.combo}
        </p>
        {p.tags && p.tags.length > 0 && (
          <p className="mt-1.5 flex flex-wrap justify-center gap-1">
            {p.tags.map((t) => (
              <span key={t} className="rounded-full px-2 py-0.5 text-[11px] font-extrabold" style={{ background: `${paper.accent}22`, color: paper.accent }}>
                {t}
              </span>
            ))}
          </p>
        )}
      </div>
      <Dash color={paper.ink} />
      <Row k={paper.countLabel} v={`${approx}${stats.count}방`} strong />
      {p.countNote && <p className="-mt-1 mb-1 text-right text-[11px] opacity-60 [word-break:keep-all]">{p.countNote}</p>}
      <Row k={paper.timeLabel} v={`${approx}${formatDuration(stats.minutes)}`} />
      <Row k={paper.placeLabel} v={stats.place === "기타" ? "전국구" : stats.place} />
      {p.placeNote && <p className="-mt-1 mb-1 text-right text-[11px] opacity-60 [word-break:keep-all]">{p.placeNote}</p>}
      {stats.brand && (
        <Row k={paper.brandLabel} v={stats.brandCount ? `${stats.brand} (${stats.brandCount}방)` : stats.brand} />
      )}
      {stats.topGenre && <Row k="최애 장르" v={stats.topGenre} />}
      <Row k="쫄보도" v={<Scared level={p.scared} color={paper.accent} />} />
      {stats.successRate != null && (
        <Row k="성공률 · 노힌트" v={`${stats.successRate}% · ${stats.noHint}번`} />
      )}
      {p.abilities && (
        <>
          <Dash color={paper.ink} />
          {STAT_KEYS.map((k) => (
            <Row key={k} k={STAT_LABEL[k]} v={<Dots level={p.abilities![k]} color={paper.accent} />} small />
          ))}
        </>
      )}
      {p.grudges.length > 0 && (
        <>
          <Dash color={paper.ink} />
          {p.grudges.map((g) => (
            <Row key={g.id} k={g.item} v={g.price} small />
          ))}
        </>
      )}
      <Dash color={paper.ink} double />
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-extrabold">{paper.totalLabel}(1인·추정)</span>
        <span className="font-display text-2xl tabular-nums" style={{ color: paper.accent }}>
          {formatWon(stats.spend)}
        </span>
      </div>
      {p.equivalents.length > 0 && (
        <p className="mt-0.5 text-right text-[12px] opacity-70">≈ {p.equivalents.join(" · ")}</p>
      )}
      <Dash color={paper.ink} double />
      <p className="mx-auto w-fit rounded-full px-3 py-1 text-center text-[12px] font-extrabold tracking-wide text-white" style={{ background: paper.accent }}>
        🏆 탈출귀 시상식 · {p.award}
      </p>
      <p className="mt-2 text-center font-display text-[17px] leading-snug [word-break:keep-all]">“{p.roast}”</p>
      {p.partner && (
        <p className="mt-2 text-center text-[12px] [word-break:keep-all]">
          💞 환상의 짝꿍 종이 · <b style={{ color: paper.accent }}>{p.partner.kind}</b> <span className="opacity-70">({p.partner.title})</span>
        </p>
      )}
      <div className="relative mt-4 flex items-end justify-between">
        <Barcode seed={p.serial} color={paper.ink} />
        <Stamp text={paper.stamp} color={paper.accent} animate={p.animate} />
      </div>
      <p className="mt-3 text-[10.5px] leading-snug opacity-60 [word-break:keep-all]">
        {p.issued ? `발행 ${p.issued} · ` : ""}No.{p.serial} · {SITE_HOST}
        <br />* 재미로 뽑는 영수증이에요. 금액·시간은 {stats.fromRecords ? "내 기록과 테마 정보" : "답한 숫자와 테마 평균"}로 낸 추정치예요.
      </p>
    </>
  );

  const wrap = `${p.animate ? s.print : ""} relative mx-auto w-full max-w-[360px] shadow-[4px_4px_0_0_#1D1D1D]`;

  if (paper.frame === "brain") {
    return (
      <article aria-label={paper.kind} className={`${wrap} rounded-sm border-[2px] border-[#1D1D1D] font-mono`} style={style}>
        <div className="flex items-center justify-between border-b-[2px] px-4 py-2" style={{ borderColor: paper.ink, background: paper.accent, color: "#fff" }}>
          <span className="text-[11px] font-bold">{SITE_NAME} 수사본부</span>
          <span className="text-[11px] font-bold">No. {p.serial}</span>
        </div>
        <div className={`${s.ruled} px-5 pb-5 pt-3 leading-7`}>
          <h3 className="text-center font-display text-[22px]" style={{ fontFamily: "SBAggroB, Pretendard, sans-serif" }}>
            {paper.title}
          </h3>
          <p className="mb-2 text-center text-[11px] opacity-60">{paper.kind} · 한 해 동안의 방탈출 기록 일체</p>
          {body}
        </div>
      </article>
    );
  }

  if (paper.frame === "story") {
    return (
      <article aria-label={paper.kind} className={`${wrap} rounded-2xl`} style={{ ...style, filter: "drop-shadow(4px 4px 0 #1D1D1D)", boxShadow: "none" }}>
        <div className={s.perforated} style={{ background: paper.bg }}>
          <div className="rounded-t-2xl px-5 py-3 text-center" style={{ background: paper.accent, color: "#fff" }}>
            <p className="text-[10px] font-bold tracking-[0.2em]">ADMIT ONE · {paper.kind}</p>
            <h3 className="font-display text-[22px]">{paper.title}</h3>
          </div>
          <div className="border-b-[2px] border-dashed px-5 py-2 text-center text-[12px]" style={{ borderColor: `${paper.ink}55` }}>
            상영작 <b>「{p.typeTitle}의 1년」</b> · 좌석 {stats.place === "기타" ? "자유석" : `${stats.place}관`}
          </div>
          <div className="px-5 pb-5 pt-3">{body}</div>
        </div>
      </article>
    );
  }

  if (paper.frame === "explore") {
    return (
      <article aria-label={paper.kind} className={`${wrap} overflow-hidden rounded-2xl border-[2px] border-[#1D1D1D]`} style={style}>
        <div className="flex items-center justify-between px-5 py-2 text-white" style={{ background: paper.accent }}>
          <span className="text-[11px] font-bold tracking-[0.2em]">{paper.title}</span>
          <span className="text-[11px] font-bold">✈ {paper.kind}</span>
        </div>
        <div className="flex items-center justify-between px-6 pt-4">
          <div>
            <p className="text-[10px] opacity-60">FROM</p>
            <p className="font-display text-[26px]">첫 방</p>
          </div>
          <span className="text-2xl opacity-60" aria-hidden>
            ✈
          </span>
          <div className="text-right">
            <p className="text-[10px] opacity-60">TO</p>
            <p className="font-display text-[26px]">다음 방</p>
          </div>
        </div>
        <div className="mx-6 mt-2 grid grid-cols-3 gap-2 border-y-[2px] border-dashed py-2 text-center text-[11px]" style={{ borderColor: `${paper.ink}55` }}>
          <div>
            <p className="opacity-60">GATE</p>
            <p className="font-extrabold">{stats.place === "기타" ? "ALL" : stats.place}</p>
          </div>
          <div>
            <p className="opacity-60">SEAT</p>
            <p className="font-extrabold">{p.serial.slice(0, 2)}{"ABCDEF"[Number(p.serial.slice(2, 3)) % 6]}</p>
          </div>
          <div>
            <p className="opacity-60">CLASS</p>
            <p className="font-extrabold">Lv.{tierLevel(stats.count) + 1}</p>
          </div>
        </div>
        <div className="px-5 pb-5 pt-3">{body}</div>
      </article>
    );
  }

  // thrill: 퇴마 부적 영수증
  return (
    <article aria-label={paper.kind} className={`${wrap} ${s.zigzag} !shadow-none`} style={{ ...style, filter: "drop-shadow(4px 4px 0 #1D1D1D)" }}>
      <div className="relative px-5 pb-4 pt-4" style={{ background: paper.bg }}>
        <div className="absolute inset-y-0 left-0 w-2" style={{ background: paper.accent }} aria-hidden />
        <div className="absolute inset-y-0 right-0 w-2" style={{ background: paper.accent }} aria-hidden />
        <p className="text-center text-[11px] font-bold tracking-[0.3em]" style={{ color: paper.accent }}>
          急急如律令 · {paper.kind}
        </p>
        <h3 className="text-center font-display text-[24px]">{paper.title}</h3>
        <p className="mb-2 text-center text-[11px] opacity-60">No.{p.serial} · 부정 타지 않게 잘 보관하세요</p>
        {body}
      </div>
    </article>
  );
}

function Row({ k, v, strong, small }: { k: string; v: React.ReactNode; strong?: boolean; small?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${small ? "text-[12.5px]" : "text-[13.5px]"} leading-7`}>
      <span className="shrink-0 opacity-75">{k}</span>
      <span className={`min-w-0 text-right [word-break:keep-all] ${strong ? "font-display text-[15px]" : "font-extrabold"} tabular-nums`}>{v}</span>
    </div>
  );
}

function Dash({ color, double }: { color: string; double?: boolean }) {
  return (
    <div
      aria-hidden
      className="my-2"
      style={{
        borderTop: `${double ? 3 : 1.5}px ${double ? "double" : "dashed"} ${color}`,
        opacity: 0.5,
      }}
    />
  );
}

function Scared({ level, color }: { level: number; color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="tracking-tight" style={{ color }}>
        {"●".repeat(level)}
        <span className="opacity-25">{"●".repeat(5 - level)}</span>
      </span>
      <span>{SCARED_LABEL[level]}</span>
    </span>
  );
}

function Dots({ level, color }: { level: number; color: string }) {
  return (
    <span aria-label={`5점 중 ${level}점`} className="tracking-tight" style={{ color }}>
      {"■".repeat(level)}
      <span className="opacity-25">{"■".repeat(5 - level)}</span>
    </span>
  );
}

function Barcode({ seed, color }: { seed: string; color: string }) {
  const n = Number(seed) || 1234;
  const bars = Array.from({ length: 28 }, (_, i) => ((n * (i + 7)) % 5) + 1);
  return (
    <div className="flex h-9 items-stretch gap-[2px]" aria-hidden>
      {bars.map((w, i) => (
        <span key={i} style={{ width: w > 3 ? 3 : w > 1 ? 2 : 1, background: color, opacity: i % 7 === 3 ? 0 : 0.85 }} />
      ))}
    </div>
  );
}

function Stamp({ text, color, animate }: { text: string; color: string; animate?: boolean }) {
  return (
    <div
      className={`relative -mb-1 -mr-1 flex h-[84px] w-[84px] flex-col items-center justify-center rounded-full border-[3px] ${animate ? s.stamp : ""}`}
      style={{ borderColor: color, color, transform: "rotate(-14deg)", opacity: 0.9 }}
    >
      <Image src={MASCOT.image} alt="" width={38} height={38} className="h-[38px] w-[38px] object-contain opacity-90" />
      <span className="text-[11px] font-extrabold leading-none">{text}</span>
    </div>
  );
}
