// 이름 뒤 조사: 받침 있으면 앞쪽, 없으면 뒤쪽. "탈출왕" + 이랑/랑 → "탈출왕이랑", "쫄보" → "쫄보랑".
// 받침 판단은 마지막 글자로: 한글은 받침 유무, 숫자는 읽는 소리(1 일, 3 삼…).
// 영어·이모지처럼 알 수 없으면 "(이)랑"처럼 둘 다 적는다. 'ㄹ' 받침 + 으로/로 는 "로"(서울로).

const PAIRS = {
  "이/가": ["이", "가"],
  "을/를": ["을", "를"],
  "은/는": ["은", "는"],
  "과/와": ["과", "와"],
  "이랑/랑": ["이랑", "랑"],
  "아/야": ["아", "야"],
  "으로/로": ["으로", "로"],
} as const;

export type Josa = keyof typeof PAIRS;

// 0 영 · 1 일 · 2 이 · 3 삼 · 4 사 · 5 오 · 6 육 · 7 칠 · 8 팔 · 9 구
const DIGIT_JONG = [true, true, false, true, false, false, true, true, true, false];

// 받침 있음 true · 없음 false · 모름 null. ㄹ 받침이면 "rieul".
function finalSound(word: string): boolean | "rieul" | null {
  const ch = Array.from(word.trim()).at(-1);
  if (!ch) return null;
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const jong = (code - 0xac00) % 28;
    if (jong === 0) return false;
    return jong === 8 ? "rieul" : true;
  }
  if (/[0-9]/.test(ch)) {
    const d = Number(ch);
    return d === 1 || d === 7 || d === 8 ? "rieul" : DIGIT_JONG[d];
  }
  return null;
}

// 받침을 모를 때 쓰는 꼴
const UNKNOWN: Record<Josa, string> = {
  "이/가": "(이)가",
  "을/를": "을(를)",
  "은/는": "은(는)",
  "과/와": "과(와)",
  "이랑/랑": "(이)랑",
  "아/야": "아(야)",
  "으로/로": "(으)로",
};

export function josa(word: string, pair: Josa): string {
  const [withJong, without] = PAIRS[pair];
  const f = finalSound(word);
  if (f === null) return `${word}${UNKNOWN[pair]}`;
  if (pair === "으로/로" && f === "rieul") return `${word}${without}`;
  return `${word}${f ? withJong : without}`;
}
