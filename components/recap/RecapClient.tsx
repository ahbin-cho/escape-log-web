"use client";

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
import { ANYWHERE, TYPE_IDS, allGrudges, comboTitle, otherPlaces, paperFor, pickGrudges, placeFacts, placeLine } from "@/lib/recap/data";
import { catalogShare, equivalents, statsFromAnswers, statsFromRecords, type RecapStats } from "@/lib/recap/estimate";
import { award, roast, scaredLevel, SCARED_NICK } from "@/lib/recap/roast";
import { valuesFromRecords } from "@/lib/recap/input";
import { DRAW_QUESTIONS, DRAW_SAY, FEAR_QUESTIONS, FEAR_SAY, PLAY_QUESTIONS, PLAY_SAY, pickQuestion } from "@/lib/recap/persona";
import { trackAttributionEvent } from "@/lib/track";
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

function serialOf(text: string): string {
  let h = 7;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return String(1000 + (h % 9000));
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
  const [seed, setSeed] = useState(0); // 다시 뽑기마다 질문·썰을 새로 고른다

  const [step, setStep] = useState<Step>("draw");
  const [draw, setDraw] = useState<Draw | null>(null);
  const [play, setPlay] = useState<Play | null>(null);
  const [fear, setFear] = useState(3);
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

  // 이번 판에 물어볼 질문(다시 뽑기마다 새로)
  const questions = useMemo(
    () => ({ draw: pickQuestion(DRAW_QUESTIONS), play: pickQuestion(PLAY_QUESTIONS), fear: pickQuestion(FEAR_QUESTIONS) }),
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
            답에 따라 16가지 종이 중 하나가 뽑혀. 퇴마 정산서? 사건 조서? 탑승권?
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
              onPick={(v) => {
                setDraw(v);
                next("draw");
              }}
            />
          )}
          {step === "play" && (
            <ChoiceLock
              no={stepNo}
              q={questions.play}
              sayOf={(v) => PLAY_SAY[v]}
              onPick={(v) => {
                setPlay(v);
                next("play");
              }}
            />
          )}
          {step === "fear" && (
            <ChoiceLock
              no={stepNo}
              q={questions.fear}
              sayOf={(v) => FEAR_SAY[v]}
              onPick={(v) => {
                setFear(v);
                next("fear");
              }}
            />
          )}
          {step === "dial" && (
            <NumberDial
              no={stepNo}
              initial={recordStats?.count ?? 0}
              fromRecords={hasRecords}
              onOpen={(n) => {
                setCount(n);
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
  if (!stats || !values || !typeId || !draw || !play) return null;
  const type = QUIZ_TYPES[typeId];
  const scared = scaredLevel(fear);
  const input = {
    draw,
    play,
    count: stats.count,
    spend: stats.spend,
    scared,
    successRate: stats.successRate,
    grudges: picked,
    place: stats.place,
    typeTitle: type.title,
  };
  const shownType = paperType ?? typeId;
  const paper = paperFor(shownType);
  // 영수증 품목 순서는 고른 순서가 아니라 정해 둔 순서(공유 주소로 다시 그려도 같게)
  const grudges = allGrudges(typeId, stats.place).filter((g) => picked.includes(g.id));
  const combo = comboTitle({ place: stats.place, scaredNick: SCARED_NICK[scared], typeTitle: QUIZ_TYPES[shownType].title });
  const share = catalogShare(stats.count, catalog.length);
  const cardInput: ReceiptInput = {
    paper,
    name: name || "나",
    typeTitle: QUIZ_TYPES[shownType].title,
    combo,
    stats,
    scared,
    grudges,
    roast: roast(input),
    award: award({ ...input, brand: stats.brand, brandCount: stats.brandCount }),
    equivalents: equivalents(stats),
    serial: serialOf(`${typeId}${fear}${stats.count}${picked.join("")}${name}`),
    issued,
  };

  return (
    <div className="space-y-10">
      <div>
        <p className={`mb-3 text-center text-[12px] font-extrabold tracking-[0.2em] text-cream/55 ${s.fadeUp}`}>
          딸깍! 다 열었다 · 너는 <span style={{ color: paper.accent }}>{paper.kind}</span>
        </p>
        <div className="mx-auto h-3 max-w-[380px] rounded-full bg-[#1D1D1D]" aria-hidden />
        <div className="-mt-1.5 overflow-hidden px-2 pb-2 pt-1.5">
          <Receipt
            key={paper.typeId}
            animate
            paper={paper}
            issued={issued}
            name={name || "나"}
            typeTitle={QUIZ_TYPES[shownType].title}
            stats={stats}
            scared={scared}
            grudges={grudges}
            roast={roast(input)}
            award={award({ ...input, brand: stats.brand, brandCount: stats.brandCount })}
            combo={combo}
            placeNote={lineOf(stats.place)}
            countNote={share ? `등록 테마 ${catalog.length}개의 ${share}%만큼` : null}
            equivalents={equivalents(stats)}
            serial={serialOf(`${typeId}${fear}${stats.count}${picked.join("")}${name}`)}
          />
        </div>
      </div>

      <div className={`mx-auto flex max-w-[360px] gap-2 ${s.fadeUp}`} style={{ animationDelay: "1.6s" }}>
        <SaveImageButton input={cardInput} />
        <button
          type="button"
          onClick={restart}
          className="rough flex-1 rounded-xl border-[2px] border-[#1D1D1D] bg-panel py-3 text-sm font-extrabold shadow-[3px_3px_0_0_#1D1D1D]"
        >
          다시 뽑기
        </button>
      </div>

      {IS_DEV && (
        <div className="mx-auto max-w-[360px] rounded-xl border border-dashed border-line p-3 text-center text-[11px] leading-6 text-cream/70">
          개발용 · 다른 종이 보기:{" "}
          {TYPE_IDS.map((t) => (
            <button key={t} type="button" onClick={() => setPaperType(t)} className={`mx-1 underline ${t === shownType ? "font-extrabold text-cream" : ""}`}>
              {paperFor(t).kind}
            </button>
          ))}
        </div>
      )}

      <RecapRecs
        catalog={catalog}
        values={values}
        played={allRecords.map((r) => r.themeName)}
        place={stats.place}
        brand={stats.brand}
        nick={SCARED_NICK[scared]}
        typeTitle={type.title}
      />
    </div>
  );
}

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
