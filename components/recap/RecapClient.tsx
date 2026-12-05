"use client";

import { josa } from "@/lib/josa";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  getCatalog,
  getLegacyLocalRecords,
  getRecords,
  getSavedQuiz,
  type CandidateTheme,
  type EscapeRecord,
} from "@/lib/store";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { MASCOT, QUIZ_TYPES, type Draw, type Play, type QuizValues, type TypeId } from "@/lib/quiz";
import { ANYWHERE, TYPE_IDS, otherPlaces, paperFor, pickGrudges, placeFacts, placeLine } from "@/lib/recap/data";
import { catalogShare, statsFromAnswers, statsFromRecords, type RecapStats } from "@/lib/recap/estimate";
import { valuesFromRecords } from "@/lib/recap/input";
import {
  CLUTCH_QUESTION,
  CLUTCH_SAY,
  DRAW_QUESTIONS,
  DRAW_SAY,
  FEAR_QUESTIONS,
  FEAR_SAY,
  PARTY_QUESTION,
  PARTY_SAY,
  PAYOFF_QUESTION,
  PAYOFF_SAY,
  PLAY_QUESTIONS,
  PLAY_SAY,
  ROLE_QUESTION,
  ROLE_SAY,
  pickQuestion,
  type Party,
  type Persona,
} from "@/lib/recap/persona";
import { trackAttributionEvent } from "@/lib/track";
import { buildReceipt } from "@/lib/recap/build";
import { decodeRecap, encodeRecap, quizCodeOf, recapPath, type RecapShare } from "@/lib/recap/code";
import { SITE_URL } from "@/lib/site";
import type { MateTaste } from "@/lib/match";
import Link from "next/link";
import FriendCompat from "@/components/quiz/FriendCompat";
import { makeReceiptCard, type ReceiptInput } from "@/lib/recap/receipt-card";
import { shareOrDownload } from "@/lib/share-file";
import Loader from "@/components/Loader";
import { ButtonLock, ChoiceLock, DirectionLock, NameDoor, NumberDial, Padlock, Stage } from "./Locks";
import Receipt from "./Receipt";
import RecapRecs from "./RecapRecs";
import s from "./recap.module.css";

// ─────────────────────────────────────────────────────────────
// 방탈출 영수증 뽑기 — 연말결산이 아니라 언제든 재미로 뽑는 영수증.
// 취향 찾기를 안 해도 된다. 영수증 안의 문답이 페르소나를 정한다.
// 자물쇠(전체 화면):
//   그림(끌리는 것) → 상황(푸는 방식) → 공포 레버(쫄보도)   ⇒ 종이 16종 × 쫄보도 5
//   → 숫자(몇 방) → 방향(서식지, 기록 있으면 건너뜀) → 버튼(겪은 썰) → 마지막 문(이름)
// 문답은 축마다 상황 3가지 중 하나를 그때그때 고른다.
// 아직 없는 것: 이미지 저장(9:16), 공유 주소.
// ─────────────────────────────────────────────────────────────

type Step = "draw" | "play" | "fear" | "dial" | "dir" | "buttons" | "name";
type Phase = "loading" | "intro" | "locks" | "done";

const IS_DEV = process.env.NODE_ENV === "development";

const DRAW_GENRE = { thrill: "공포", brain: "추리", story: "감성", explore: "모험" } as const;

// 영수증 아래 찍는 발행 시각 "2026.12.05 17:44"
function issuedAt(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}


// 추천에 쓸 나머지 취향 값: 저장된 진단 → 기록 → 기본값. 끌림·방식·공포는 문답으로 덮어쓴다.
function baseValues(): QuizValues {
  return {
    draw1: "thrill",
    draw2: "thrill",
    play1: "team",
    play2: "team",
    genre: "공포",
    fear: 3,
    difficulty: 3,
    hint: 3,
    atmosphere: "dark",
    players: 4,
    time: "any",
    playBonus: [],
  };
}

export default function RecapClient() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [catalog, setCatalog] = useState<CandidateTheme[]>([]);
  const [allRecords, setAllRecords] = useState<EscapeRecord[]>([]);
  // known = 진단이나 기록에서 온 값(장르 등을 그대로 쓴다). 아니면 기본값 + 문답으로 정한 장르.
  const [base, setBase] = useState<{ values: QuizValues; known: boolean; quizType: TypeId | null }>({
    values: baseValues(),
    known: false,
    quizType: null,
  });
  const [skipPersona, setSkipPersona] = useState(false); // 개발용 ?sample=
  const [friend, setFriend] = useState<RecapShare | null>(null); // 친구 영수증 링크(?from=)로 왔을 때
  const [seed, setSeed] = useState(0); // 다시 뽑기마다 질문·썰을 새로 고른다

  const [step, setStep] = useState<Step>("draw");
  const [draw, setDraw] = useState<Draw | null>(null);
  const [play, setPlay] = useState<Play | null>(null);
  const [fear, setFear] = useState(3);
  const [persona, setPersona] = useState<Persona>({}); // 2단 문답(본업·최애 포인트·인원·남은 10분)
  const [count, setCount] = useState(0);
  const [place, setPlace] = useState(ANYWHERE);
  const [picked, setPicked] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [paperType, setPaperType] = useState<TypeId | null>(null); // 개발용 종이 바꿔 보기
  const [issued, setIssued] = useState("");

  useEffect(() => {
    (async () => {
      let loggedIn = false;
      if (isSupabaseConfigured()) {
        try {
          const { data } = await createClient().auth.getUser();
          loggedIn = !!data.user;
        } catch {
          // 로그인 확인 실패 → 이 기기 기록으로
        }
      }
      const [records, cat] = await Promise.all([
        (loggedIn ? getRecords() : Promise.resolve(getLegacyLocalRecords())).catch(() => [] as EscapeRecord[]),
        getCatalog().catch(() => [] as CandidateTheme[]),
      ]);
      setAllRecords(records);
      setCatalog(cat);
      const saved = getSavedQuiz();
      if (saved?.values) setBase({ values: saved.values, known: true, quizType: (saved.typeId as TypeId) ?? null });
      else {
        const fromRecs = valuesFromRecords(records);
        if (fromRecs) setBase({ values: fromRecs.values, known: true, quizType: null });
      }

      const from = new URLSearchParams(window.location.search).get("from");
      if (from) setFriend(decodeRecap(from));

      // 취향 찾기 결과에서 "내 유형 종이로"(?type=&fear=) 왔으면 그 유형으로 바로(페르소나 문답 건너뜀)
      const qp = new URLSearchParams(window.location.search);
      const t = qp.get("type");
      const f = Number(qp.get("fear"));
      if (t && (TYPE_IDS as string[]).includes(t)) {
        const [d, p] = t.split("-") as [Draw, Play];
        setDraw(d);
        setPlay(p);
        if (f >= 1 && f <= 5) setFear(Math.round(f));
        setSkipPersona(true);
      }

      // 개발용: ?sample=thrill-team 이면 페르소나 문답을 건너뛴다
      const sample = IS_DEV ? new URLSearchParams(window.location.search).get("sample") : null;
      if (sample && (TYPE_IDS as string[]).includes(sample)) {
        const [d, p] = sample.split("-") as [Draw, Play];
        setDraw(d);
        setPlay(p);
        setFear(d === "thrill" ? 2 : 3);
        setSkipPersona(true);
      }
      setPhase("intro");
    })();
  }, []);

  // 이번 판에 물어볼 질문(다시 뽑기마다 새로). 2단 질문은 보기 순서만 섞는다.
  const questions = useMemo(
    () => ({
      draw: pickQuestion(DRAW_QUESTIONS),
      play: pickQuestion(PLAY_QUESTIONS),
      fear: pickQuestion(FEAR_QUESTIONS),
      payoff: pickQuestion([PAYOFF_QUESTION]),
      role: pickQuestion([ROLE_QUESTION]),
      clutch: pickQuestion([CLUTCH_QUESTION]),
      party: pickQuestion([PARTY_QUESTION]),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seed]
  );

  const recordStats = useMemo(() => (allRecords.length ? statsFromRecords(allRecords, catalog) : null), [allRecords, catalog]);
  const hasRecords = !!recordStats;
  const effPlace = recordStats ? recordStats.place : place;
  const typeId: TypeId | null = draw && play ? `${draw}-${play}` : null;

  const steps: Step[] = [
    ...(skipPersona ? [] : (["draw", "play", "fear"] as Step[])),
    "dial",
    ...(hasRecords ? [] : (["dir"] as Step[])),
    "buttons",
    "name",
  ];
  const stepNo = Math.max(1, steps.indexOf(step) + 1);

  const others = useMemo(() => otherPlaces(catalog), [catalog]);
  const grudgePool = useMemo(
    () => (typeId ? pickGrudges(typeId, effPlace) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [typeId, effPlace, seed]
  );

  function next(after: Step) {
    const i = steps.indexOf(after);
    if (i < steps.length - 1) setStep(steps[i + 1]);
    else {
      setIssued(issuedAt(new Date()));
      setPhase("done");
      trackAttributionEvent("recap_done");
      window.scrollTo(0, 0);
    }
  }

  function restart() {
    setSeed((x) => x + 1);
    setSkipPersona(false);
    setDraw(null);
    setPlay(null);
    setFear(3);
    setPersona({});
    setPicked([]);
    setPlace(ANYWHERE);
    setPaperType(null);
    setStep("draw");
    setPhase("intro");
  }

  const values: QuizValues | null = useMemo(() => {
    if (!draw || !play) return null;
    return {
      ...base.values,
      draw1: draw,
      draw2: draw,
      play1: play,
      play2: play,
      fear,
      genre: base.known ? base.values.genre : DRAW_GENRE[draw],
    };
  }, [base, draw, play, fear]);

  // ── 결과 계산 ──
  const stats: RecapStats | null = useMemo(() => {
    if (phase !== "done" || !values) return null;
    if (recordStats && count === recordStats.count) return recordStats;
    if (recordStats) return statsFromAnswers(count, recordStats.place, recordStats.brand, recordStats.topGenre, catalog);
    return statsFromAnswers(count, place, null, DRAW_GENRE[values.draw1], catalog);
  }, [phase, values, recordStats, count, place, catalog]);

  if (phase === "loading") return <Loader />;

  const glow = typeId ? paperFor(typeId).accent : draw ? paperFor(`${draw}-analyze`).accent : "#E49A4A";
  const lineOf = (p: string) => placeLine(placeFacts(catalog, p));

  if (phase === "intro") {
    const previews: TypeId[] = ["thrill-rush", "brain-team", "story-savor", "explore-rush", "story-team", "brain-savor"];
    return (
      <Stage done={0} total={steps.length} glow={glow}>
        <section className={`text-center ${s.doorIn}`}>
          <p className="text-[12px] font-extrabold tracking-[0.2em] text-[#E49A4A]">🧾 방탈출 영수증 뽑기</p>
          <h2 className="mt-2 font-display text-[28px] leading-tight [word-break:keep-all]">
            자물쇠 {steps.length}개를 풀면
            <br />
            너만의 영수증이 나와
          </h2>
          <p className="mt-2 text-[13px] text-white/65 [word-break:keep-all]">
            {skipPersona && typeId
              ? `${QUIZ_TYPES[typeId].title} 유형 그대로 · ${paperFor(typeId).kind}로 뽑아 줄게.`
              : "답에 따라 16가지 종이 중 하나가 뽑혀. 퇴마 정산서? 사건 조서? 탑승권?"}
          </p>
          {/* 어떤 종이가 나올지 모르는 맛: 종이 색 미리보기 부채 */}
          <div className="relative mx-auto mt-7 h-[120px] w-[260px]" aria-hidden>
            {previews.map((t, i) => {
              const p = paperFor(t);
              const angle = (i - (previews.length - 1) / 2) * 9;
              return (
                <div
                  key={t}
                  className="absolute bottom-0 left-1/2 h-[112px] w-[76px] origin-bottom rounded-md border-[2px] border-[#1D1D1D] px-1.5 pt-2 text-center shadow-[3px_3px_0_0_#000]"
                  style={{ background: p.bg, color: p.ink, transform: `translateX(-50%) rotate(${angle}deg)` }}
                >
                  <div className="mx-auto h-1.5 w-10 rounded-full" style={{ background: p.accent }} />
                  <p className="mt-1.5 text-[9px] font-extrabold leading-tight [word-break:keep-all]">{p.kind}</p>
                  <div className="mx-auto mt-2 h-[3px] w-12 rounded-full opacity-30" style={{ background: p.ink }} />
                  <div className="mx-auto mt-1 h-[3px] w-9 rounded-full opacity-30" style={{ background: p.ink }} />
                  <div className="mx-auto mt-1 h-[3px] w-11 rounded-full opacity-30" style={{ background: p.ink }} />
                </div>
              );
            })}
          </div>
          <div className="mt-6 flex justify-center gap-2" aria-hidden>
            {steps.map((x, i) => (
              <span key={x} className={s.swing} style={{ animationDelay: `${i * 0.2}s` }}>
                <Padlock open={false} size={28} />
              </span>
            ))}
          </div>
          {friend && (
            <p className="mt-4 rounded-2xl bg-[#E49A4A]/20 px-3 py-2.5 text-[13px] font-bold text-white/90 [word-break:keep-all]">
              🧾 {josa(friend.quiz.name, "이/가")} 보낸 영수증 받았지? 너도 뽑으면 둘 궁합 바로 보여 줄게.
            </p>
          )}
          {(hasRecords || base.quizType) && (
            <div className="mt-5 flex items-center gap-2 rounded-2xl bg-white/10 px-3 py-2.5 text-left">
              <Image src={MASCOT.image} alt="" width={36} height={36} className="h-9 w-9 shrink-0 object-contain" />
              <p className="text-[12.5px] leading-snug text-white/80 [word-break:keep-all]">
                {hasRecords ? `기록 ${recordStats!.count}개 찾았어. 방 수·서식지는 기록에서 읽을게. ` : ""}
                {base.quizType ? `취향 찾기에선 ‘${QUIZ_TYPES[base.quizType].title}’였지? 오늘은 뭐가 나올까.` : ""}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setCount(recordStats?.count ?? 0);
              setStep(steps[0]);
              setPhase("locks");
            }}
            className="rough mt-6 w-full rounded-xl border-[2px] border-[#1D1D1D] bg-[#E49A4A] py-3.5 font-extrabold text-[#1D1D1D] shadow-[4px_4px_0_0_#000]"
          >
            첫 번째 자물쇠 풀기
          </button>
          {IS_DEV && <DevTypes />}
        </section>
      </Stage>
    );
  }

  if (phase === "locks") {
    return (
      <Stage done={stepNo - 1} total={steps.length} glow={glow}>
        <div key={step}>
          {step === "draw" && (
            <ChoiceLock
              no={stepNo}
              q={questions.draw}
              sayOf={(v) => DRAW_SAY[v]}
              q2={questions.payoff}
              sayOf2={(w) => PAYOFF_SAY[w]}
              onPick={(v, w) => {
                setDraw(v);
                setPersona((p) => ({ ...p, payoff: w }));
                next("draw");
              }}
            />
          )}
          {step === "play" && (
            <ChoiceLock
              no={stepNo}
              q={questions.play}
              sayOf={(v) => PLAY_SAY[v]}
              q2={questions.role}
              sayOf2={(w) => ROLE_SAY[w]}
              onPick={(v, w) => {
                setPlay(v);
                setPersona((p) => ({ ...p, role: w }));
                next("play");
              }}
            />
          )}
          {step === "fear" && (
            <ChoiceLock
              no={stepNo}
              q={questions.fear}
              sayOf={(v) => FEAR_SAY[v]}
              q2={questions.clutch}
              sayOf2={(w) => CLUTCH_SAY[w]}
              onPick={(v, w) => {
                setFear(v);
                setPersona((p) => ({ ...p, clutch: w }));
                next("fear");
              }}
            />
          )}
          {step === "dial" && (
            <NumberDial
              no={stepNo}
              initial={recordStats?.count ?? 0}
              fromRecords={hasRecords}
              then={questions.party}
              thenSay={(v) => PARTY_SAY[v as Party]}
              onOpen={(n, extra) => {
                setCount(n);
                setPersona((p) => ({ ...p, party: extra as Party | undefined }));
                next("dial");
              }}
            />
          )}
          {step === "dir" && (
            <DirectionLock
              no={stepNo}
              others={others}
              lineOf={lineOf}
              onPick={(p) => {
                setPlace(p);
                next("dir");
              }}
            />
          )}
          {step === "buttons" && (
            <ButtonLock
              no={stepNo}
              grudges={grudgePool}
              onOpen={(ids) => {
                setPicked(ids);
                next("buttons");
              }}
            />
          )}
          {step === "name" && (
            <NameDoor
              no={stepNo}
              onDone={(n) => {
                setName(Array.from(n.replace(/[\u0000-\u001f\u007f]/g, "").trim()).slice(0, 12).join(""));
                next("name");
              }}
            />
          )}
        </div>
      </Stage>
    );
  }

  // ── 영수증 ──
  if (!stats || !values || !typeId) return null;
  const myShare: RecapShare = {
    quiz: {
      name: name || "친구",
      typeId,
      genre: values.genre,
      fear,
      difficulty: values.difficulty,
      hint: values.hint,
      players: values.players,
      time: values.time,
    },
    stats,
    grudges: picked,
    persona,
  };
  const mine = buildReceipt(myShare);
  // 개발용: 같은 숫자로 다른 종이 보기
  const shown = paperType ? buildReceipt({ ...myShare, quiz: { ...myShare.quiz, typeId: paperType } }) : mine;
  const pct = catalogShare(stats.count, catalog.length);
  const extra = { placeNote: lineOf(stats.place), countNote: pct ? `등록 테마 ${catalog.length}개의 ${pct}%만큼` : null };

  return (
    <div className="space-y-10">
      <div>
        <p className={`mb-3 text-center text-[12px] font-extrabold tracking-[0.2em] text-cream/55 ${s.fadeUp}`}>
          딸깍! 다 열었다 · 너는 <span style={{ color: shown.paper.accent }}>{shown.paper.kind}</span>
        </p>
        <div className="mx-auto h-3 max-w-[380px] rounded-full bg-[#1D1D1D]" aria-hidden />
        <div className="-mt-1.5 overflow-hidden px-2 pb-2 pt-1.5">
          <Receipt key={shown.paper.typeId} animate {...shown} {...extra} issued={issued} />
        </div>
      </div>

      <div className={`mx-auto max-w-[360px] space-y-2 ${s.fadeUp}`} style={{ animationDelay: "1.6s" }}>
        <div className="flex gap-2">
          <SaveImageButton input={{ ...shown, issued }} />
          <ShareLinkButton code={mine.code} name={mine.name} />
        </div>
        <button type="button" onClick={restart} className="w-full py-2 text-[13px] font-bold text-cream/60 underline underline-offset-2">
          다시 뽑기
        </button>
      </div>

      {friend && <FriendBox friend={friend} me={{ name: "나", genre: values.genre, fear, diff: values.difficulty }} myCode={mine.code} />}

      {IS_DEV && (
        <div className="mx-auto max-w-[360px] rounded-xl border border-dashed border-line p-3 text-center text-[11px] leading-6 text-cream/70">
          개발용 · 다른 종이 보기:{" "}
          {TYPE_IDS.map((t) => (
            <button key={t} type="button" onClick={() => setPaperType(t)} className={`mx-1 underline ${t === shown.typeId ? "font-extrabold text-cream" : ""}`}>
              {paperFor(t).kind}
            </button>
          ))}
          <br />
          <a href={recapPath(mine.code)} className="underline">
            공유 주소로 열어 보기
          </a>
        </div>
      )}

      <RecapRecs
        catalog={catalog}
        values={values}
        played={allRecords.map((r) => r.themeName)}
        place={stats.place}
        brand={stats.brand}
        nick={mine.scaredNick}
        typeTitle={mine.typeTitle}
      />
    </div>
  );
}

// 링크 공유: 휴대폰은 공유 창, 아니면 주소 복사
function ShareLinkButton({ code, name }: { code: string; name: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    // 지금 열어 둔 사이트 기준(로컬에서 만든 링크가 아직 배포 안 된 실제 사이트로 가서 깨지지 않게)
    const url = `${typeof window !== "undefined" ? window.location.origin : SITE_URL}${recapPath(code)}`;
    const text = `${name === "나" ? "내" : `${name}의`} 방탈출 영수증 🧾 너도 뽑아 봐`;
    trackAttributionEvent("recap_share");
    if (typeof navigator.share === "function") {
      try {
        // 문구와 주소를 줄바꿈으로 나눠 한 덩어리로(받는 앱이 둘을 이어 붙여 주소가 깨지지 않게)
        await navigator.share({ text: `${text}\n${url}` });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt("주소를 복사해 주세요", url);
    }
  }
  return (
    <button
      type="button"
      onClick={share}
      className="rough flex-1 rounded-xl border-[2px] border-[#1D1D1D] bg-panel py-3 text-sm font-extrabold shadow-[3px_3px_0_0_#1D1D1D]"
    >
      {copied ? "주소 복사했어요" : "🔗 링크 공유"}
    </button>
  );
}

// 친구 영수증 링크로 들어와서 내 것도 뽑았으면: 바로 궁합
function FriendBox({ friend, me, myCode }: { friend: RecapShare; me: MateTaste; myCode: string }) {
  const friendName = friend.quiz.name === "친구" ? "친구" : friend.quiz.name;
  const pair = `${quizCodeOf(recapCodeOf(friend))}.${quizCodeOf(myCode)}`;
  return (
    <div className="mx-auto max-w-[400px] space-y-2">
      <FriendCompat friend={friend.quiz} me={me} />
      <p className="text-center text-[12.5px] text-cream/65">
        {friendName} 영수증이랑 나란히 보기:{" "}
        <Link href={recapPath(recapCodeOf(friend))} className="font-extrabold underline underline-offset-2">
          {friendName} 영수증
        </Link>{" "}
        ·{" "}
        <Link href={`/team?m=${pair}`} className="font-extrabold underline underline-offset-2">
          팀 조합 보기
        </Link>
      </p>
    </div>
  );
}

const recapCodeOf = (r: RecapShare) => encodeRecap(r);

// 영수증 이미지(9:16) 저장·공유. 영수증이 보이면 미리 만들어 둔다(누른 직후에만 공유 창이 열려서).
function SaveImageButton({ input }: { input: ReceiptInput }) {
  const [file, setFile] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
  const key = `${input.paper.typeId}|${input.serial}|${input.name}|${input.issued}`;
  useEffect(() => {
    let alive = true;
    setFile(null);
    setFailed(false);
    makeReceiptCard(input)
      .then((blob) => alive && setFile(new File([blob], "talkkak-receipt.png", { type: "image/png" })))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  async function save() {
    if (!file) return;
    trackAttributionEvent("recap_share");
    await shareOrDownload(file, { title: `${input.name}의 방탈출 영수증` });
  }

  return (
    <button
      type="button"
      onClick={save}
      disabled={!file}
      className="rough flex-1 rounded-xl border-[2px] border-[#1D1D1D] bg-candy py-3 text-sm font-extrabold shadow-[3px_3px_0_0_#1D1D1D] disabled:opacity-60"
    >
      {file ? "🧾 이미지 저장" : failed ? "이미지를 못 만들었어요" : "이미지 만드는 중…"}
    </button>
  );
}

function DevTypes() {
  return (
    <p className="mt-6 text-[11px] leading-6 text-white/45">
      개발용(문답 건너뛰기):{" "}
      {TYPE_IDS.map((t) => (
        <a key={t} href={`/recap?sample=${t}`} className="mx-1 underline">
          {t}
        </a>
      ))}
    </p>
  );
}
