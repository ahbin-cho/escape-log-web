import { SITE_HOST, SITE_NAME } from "../site";
import { wrapWords } from "../month-card";
import type { Grudge, Paper } from "./data";
import { countTier, tierLevel } from "./data";
import { formatDuration, formatWon, type RecapStats } from "./estimate";
import { SCARED_LABEL } from "./roast";
import { STAT_KEYS, STAT_LABEL, type StatKey } from "./persona";

// ─────────────────────────────────────────────────────────────
// 영수증 이미지(1080×1920, 9:16). 인스타 스토리에 올리거나 사진첩에 저장한다.
// 브라우저 캔버스로 그려 서버 비용이 없다. 위 220px·아래 250px 은 인스타 화면이 덮으니 비운다.
// 무엇을 그릴지(receiptContent)는 순수 함수라 테스트하고, 어떻게 그릴지는 drawReceiptCard.
// ─────────────────────────────────────────────────────────────

export const CARD_W = 1080;
export const CARD_H = 1920;
export const SAFE_TOP = 220;
export const SAFE_BOTTOM = 250;

export interface ReceiptInput {
  paper: Paper;
  name: string;
  typeTitle: string;
  combo: string;
  stats: RecapStats;
  scared: number;
  grudges: Grudge[];
  roast: string;
  award: string;
  equivalents: string[];
  serial: string;
  issued?: string;
  abilities?: Record<StatKey, number>;
  tags?: string[];
  partner?: { kind: string; title: string };
}

export interface ReceiptContent {
  head: string; // 종이 이름 작은 글씨
  title: string;
  guest: string; // "의뢰인 쫄탱이 님 · Lv.3 소금 뿌리는 자"
  combo: string;
  rows: [string, string][];
  scared: { level: number; label: string };
  abilities: [string, number][]; // 능력치 [이름, 1~5]
  tags: string;
  partner: string;
  items: [string, string][]; // 겪은 썰(고른 것 전부)
  total: [string, string];
  equiv: string;
  award: string;
  roast: string;
  stamp: string;
  foot: string;
  note: string;
}

export function receiptContent(r: ReceiptInput): ReceiptContent {
  const { paper, stats } = r;
  const approx = stats.fromRecords ? "" : "약 ";
  const rows: [string, string][] = [
    [paper.countLabel, `${approx}${stats.count}방`],
    [paper.timeLabel, `${approx}${formatDuration(stats.minutes)}`],
    [paper.placeLabel, stats.place === "기타" ? "전국구" : stats.place],
  ];
  if (stats.brand) rows.push([paper.brandLabel, stats.brandCount ? `${stats.brand} (${stats.brandCount}방)` : stats.brand]);
  if (stats.topGenre) rows.push(["최애 장르", stats.topGenre]);
  if (stats.successRate != null) rows.push(["성공률 · 노힌트", `${stats.successRate}% · ${stats.noHint ?? 0}번`]);
  const items = r.grudges.map((g): [string, string] => [g.item, g.price]);
  return {
    head: `${paper.kind} · ${SITE_NAME}`,
    title: paper.title,
    guest: `${paper.guestLabel} ${r.name} 님 · Lv.${tierLevel(stats.count) + 1} ${countTier(stats.count, paper.frame)}`,
    combo: r.combo,
    rows,
    scared: { level: r.scared, label: SCARED_LABEL[r.scared] },
    abilities: r.abilities ? STAT_KEYS.map((k): [string, number] => [STAT_LABEL[k], r.abilities![k]]) : [],
    tags: (r.tags ?? []).join(" "),
    partner: r.partner ? `💞 환상의 짝꿍 종이 · ${r.partner.kind}(${r.partner.title})` : "",
    items,
    total: [`${paper.totalLabel}(1인·추정)`, formatWon(stats.spend)],
    equiv: r.equivalents.length ? `≈ ${r.equivalents.join(" · ")}` : "",
    award: `🏆 탈출귀 시상식 · ${r.award}`,
    roast: `“${r.roast}”`,
    stamp: paper.stamp,
    foot: `${r.issued ? `발행 ${r.issued} · ` : ""}No.${r.serial}`,
    note: "재미로 뽑는 영수증 · 금액·시간은 추정치",
  };
}

// ── 그리기(브라우저 전용) ──

const TITLE = '"SBAggroB", "Pretendard", sans-serif';
const BODY = '"Pretendard", system-ui, sans-serif';
const INK = "#1D1D1D";

async function loadFonts() {
  try {
    await Promise.all([
      document.fonts.load('700 80px "SBAggroB"', "퇴마 정산서 영수증"),
      document.fonts.load('800 40px "Pretendard"', "방탈출 영수증"),
      document.fonts.load('500 30px "Pretendard"', "방탈출 영수증"),
    ]);
    await document.fonts.ready;
  } catch {
    // 글꼴을 못 불러와도 기본 글꼴로 그린다
  }
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function fit(c: CanvasRenderingContext2D, text: string, family: string, weight: number, start: number, min: number, maxW: number): number {
  let size = start;
  c.font = `${weight} ${size}px ${family}`;
  while (c.measureText(text).width > maxW && size > min) {
    size -= 2;
    c.font = `${weight} ${size}px ${family}`;
  }
  return size;
}

// 영수증 한 장을 (0,0) 기준으로 그린다. draw=false 면 높이만 잰다.
function paint(c: CanvasRenderingContext2D, k: ReceiptContent, p: Paper, W: number, draw: boolean, mascot: HTMLImageElement | null): number {
  const P = 64; // 안쪽 여백
  const inner = W - P * 2;
  let y = 70;
  const text = (s: string, x: number, yy: number, font: string, color: string, align: CanvasTextAlign = "left") => {
    if (!draw) return;
    c.font = font;
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(s, x, yy);
  };
  const dash = (double = false) => {
    if (draw) {
      c.save();
      c.strokeStyle = p.ink;
      c.globalAlpha = 0.45;
      c.lineWidth = double ? 3 : 2.5;
      c.setLineDash(double ? [] : [12, 9]);
      c.beginPath();
      c.moveTo(P, y);
      c.lineTo(W - P, y);
      c.stroke();
      if (double) {
        c.beginPath();
        c.moveTo(P, y + 8);
        c.lineTo(W - P, y + 8);
        c.stroke();
      }
      c.restore();
    }
    y += double ? 40 : 34;
  };

  c.textBaseline = "alphabetic";
  // 머리
  text(k.head, W / 2, y, `800 26px ${BODY}`, p.accent, "center");
  y += 78;
  if (draw) fit(c, k.title, TITLE, 700, 76, 48, inner);
  text(k.title, W / 2, y, c.font, p.ink, "center");
  y += 44;

  // 칭호 상자
  c.font = `800 25px ${BODY}`;
  const guestH = 38;
  c.font = `700 46px ${TITLE}`;
  const comboLines = wrapWords((s) => c.measureText(s).width, k.combo, inner - 48, 2);
  // 태그 줄은 마지막 칭호 줄 50px 아래, 상자 아래 여백 22px
  const lastCombo = 32 + guestH + 46 + (comboLines.length - 1) * 58;
  const boxH = k.tags ? lastCombo + 50 + 22 : 32 + guestH + comboLines.length * 58 + 22;
  if (draw) {
    c.save();
    c.fillStyle = `${p.accent}1A`;
    c.strokeStyle = `${p.accent}88`;
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(P, y, inner, boxH, 18);
    c.fill();
    c.stroke();
    c.restore();
  }
  text(k.guest, W / 2, y + 32 + 24, `700 25px ${BODY}`, p.ink, "center");
  comboLines.forEach((l, i) => text(l, W / 2, y + 32 + guestH + 46 + i * 58, `700 46px ${TITLE}`, p.accent, "center"));
  if (k.tags) {
    if (draw) fit(c, k.tags, BODY, 800, 28, 20, inner - 48);
    text(k.tags, W / 2, y + lastCombo + 50, draw ? c.font : "", p.accent, "center");
  }
  y += boxH + 34;
  dash();

  // 숫자 줄
  for (const [kk, v] of k.rows) {
    y += 12;
    text(kk, P, y + 20, `500 32px ${BODY}`, `${p.ink}BB`);
    if (draw) fit(c, v, BODY, 800, 34, 24, inner * 0.6);
    text(v, W - P, y + 20, draw ? c.font : "", p.ink, "right");
    y += 44;
  }
  // 쫄보도 점
  y += 12;
  text("쫄보도", P, y + 20, `500 32px ${BODY}`, `${p.ink}BB`);
  c.font = `800 34px ${BODY}`;
  const lw = c.measureText(k.scared.label).width;
  text(k.scared.label, W - P, y + 20, `800 34px ${BODY}`, p.ink, "right");
  if (draw) {
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.fillStyle = p.accent;
      c.globalAlpha = i < k.scared.level ? 1 : 0.22;
      c.arc(W - P - lw - 26 - (4 - i) * 32, y + 8, 12, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 1;
    }
  }
  y += 56;

  if (k.abilities.length) {
    dash();
    for (const [name, lv] of k.abilities) {
      text(name, P, y + 18, `500 29px ${BODY}`, `${p.ink}BB`);
      if (draw) {
        for (let i = 0; i < 5; i++) {
          c.fillStyle = p.accent;
          c.globalAlpha = i < lv ? 1 : 0.2;
          c.fillRect(W - P - (5 - i) * 34 + 4, y - 4, 26, 26);
          c.globalAlpha = 1;
        }
      }
      y += 44;
    }
    y += 10;
  }

  if (k.items.length) {
    dash();
    for (const [kk, v] of k.items) {
      text(kk, P, y + 18, `500 29px ${BODY}`, `${p.ink}BB`);
      text(v, W - P, y + 18, `800 29px ${BODY}`, p.ink, "right");
      y += 46;
    }
    y += 10;
  }

  dash(true);
  text(k.total[0], P, y + 26, `800 30px ${BODY}`, p.ink);
  if (draw) fit(c, k.total[1], TITLE, 700, 66, 44, inner * 0.55);
  text(k.total[1], W - P, y + 34, draw ? c.font : "", p.accent, "right");
  y += 62;
  if (k.equiv) {
    text(k.equiv, W - P, y + 14, `500 26px ${BODY}`, `${p.ink}AA`, "right");
    y += 40;
  }
  y += 6;
  dash(true);

  // 시상식 알약
  c.font = `800 28px ${BODY}`;
  const aw = Math.min(inner, c.measureText(k.award).width + 56);
  if (draw) {
    c.fillStyle = p.accent;
    c.beginPath();
    c.roundRect(W / 2 - aw / 2, y, aw, 54, 27);
    c.fill();
  }
  text(k.award, W / 2, y + 37, `800 28px ${BODY}`, "#FFFFFF", "center");
  y += 88;

  // 총평
  c.font = `700 40px ${TITLE}`;
  const roastLines = wrapWords((s) => c.measureText(s).width, k.roast, inner, 3);
  roastLines.forEach((l, i) => text(l, W / 2, y + 30 + i * 54, `700 40px ${TITLE}`, p.ink, "center"));
  y += roastLines.length * 54 + 34;
  if (k.partner) {
    if (draw) fit(c, k.partner, BODY, 700, 27, 20, inner);
    text(k.partner, W / 2, y + 6, draw ? c.font : "", p.ink, "center");
    y += 44;
  }

  // 바코드 + 도장
  const barY = y + 40;
  if (draw) {
    const n = Number(k.foot.replace(/\D/g, "").slice(-4)) || 1234;
    let x = P;
    for (let i = 0; i < 34; i++) {
      const w = ((n * (i + 7)) % 5) + 1;
      if (i % 7 !== 3) {
        c.fillStyle = p.ink;
        c.fillRect(x, barY, w > 3 ? 6 : w > 1 ? 4 : 2, 80);
      }
      x += (w > 3 ? 6 : w > 1 ? 4 : 2) + 5;
    }
    // 도장
    const sx = W - P - 90;
    const sy = barY + 30;
    c.save();
    c.translate(sx, sy);
    c.rotate(-0.25);
    c.globalAlpha = 0.9;
    c.strokeStyle = p.accent;
    c.lineWidth = 6;
    c.beginPath();
    c.arc(0, 0, 88, 0, Math.PI * 2);
    c.stroke();
    if (mascot) c.drawImage(mascot, -36, -66, 72, 72);
    c.font = `800 28px ${BODY}`;
    c.fillStyle = p.accent;
    c.textAlign = "center";
    c.fillText(k.stamp, 0, 44);
    c.restore();
  }
  y = barY + 130;
  text(k.foot, P, y, `500 24px ${BODY}`, `${p.ink}99`);
  y += 34;
  text(`${k.note} · ${SITE_HOST}`, P, y, `500 24px ${BODY}`, `${p.ink}99`);
  y += 50;
  return y;
}

export async function drawReceiptCard(canvas: HTMLCanvasElement, r: ReceiptInput): Promise<void> {
  const k = receiptContent(r);
  const p = r.paper;
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const c = canvas.getContext("2d")!;
  await loadFonts();
  const mascot = await loadImage("/mascot.png");

  // 배경: 유형 색 + 은은한 점무늬
  c.fillStyle = p.accent;
  c.fillRect(0, 0, CARD_W, CARD_H);
  c.fillStyle = "rgba(255,255,255,0.10)";
  for (let yy = 0; yy < CARD_H; yy += 36) for (let xx = (yy / 36) % 2 ? 18 : 0; xx < CARD_W; xx += 36) {
    c.beginPath();
    c.arc(xx, yy, 3, 0, Math.PI * 2);
    c.fill();
  }

  // 영수증 크기 재기 → 안전 영역에 맞게 줄이기
  const W = 860;
  const H = paint(c, k, p, W, false, null);
  const room = CARD_H - SAFE_TOP - SAFE_BOTTOM - 110; // 아래 주소 한 줄 자리
  const scale = Math.min(1, room / H);
  const cx = CARD_W / 2;
  const cy = SAFE_TOP + 10 + room / 2;

  c.save();
  c.translate(cx, cy);
  c.rotate((-1.2 * Math.PI) / 180); // 살짝만 기울인다(많이 기울이면 줄이 어긋나 보임)
  c.scale(scale, scale);
  c.translate(-W / 2, -H / 2);
  // 그림자
  c.fillStyle = INK;
  c.fillRect(14, 14, W, H);
  // 종이 + 아래 톱니
  c.fillStyle = p.bg;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(W, 0);
  c.lineTo(W, H);
  const tooth = 20;
  for (let x = W; x > 0; x -= tooth) {
    c.lineTo(x - tooth / 2, H - tooth / 2);
    c.lineTo(x - tooth, H);
  }
  c.closePath();
  c.fill();
  // 양옆 띠(유형 색)
  c.fillStyle = p.accent;
  c.fillRect(0, 0, 14, H - tooth / 2);
  c.fillRect(W - 14, 0, 14, H - tooth / 2);
  paint(c, k, p, W, true, mascot);
  c.restore();

  // 아래: 어디서 뽑는지(인스타 답장 칸에 가리지 않게 안전 영역 안)
  c.textAlign = "center";
  c.fillStyle = "rgba(255,255,255,0.95)";
  c.font = `700 38px ${TITLE}`;
  c.fillText(`나도 뽑기 👉 ${SITE_HOST}/recap`, CARD_W / 2, CARD_H - SAFE_BOTTOM - 24);
  c.textAlign = "left";
}

export async function makeReceiptCard(r: ReceiptInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  await drawReceiptCard(canvas, r);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("이미지를 만들지 못했어요"))), "image/png")
  );
}
