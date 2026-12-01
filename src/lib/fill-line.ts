type Line = { vi: string; th: string };

/** Sentences whose word gloss does not sit inside the existing translation. */
const FIXED: Record<string, Line> = {
  "张老师是班主任。|老师": { vi: "Cô Trương ____ là giáo viên chủ nhiệm.", th: "คุณจาง ____ เป็นครูประจำชั้น" },
  "我会游泳。|会": { vi: "Tôi ____ bơi.", th: "ฉัน____ว่ายน้ำ" },
  "商店星期日也开着。|星期": { vi: "Cửa hàng ____ cũng mở.", th: "ร้าน____ก็เปิดอยู่" },
};

const FULL: Record<string, Line> = {
  "张老师是班主任。": { vi: "Cô Trương là giáo viên chủ nhiệm.", th: "ครูจางเป็นครูประจำชั้น" },
};

function stems(gloss: string) {
  const parts = gloss.replace(/\s*\([^)]*\)/g, "").split(/[,/]/).map((item) => item.trim()).filter((item) => item.length >= 2);
  const extra = parts.flatMap((item) => (item.startsWith("buổi ") ? [item.slice(5)] : []));
  return [...parts, ...extra];
}

function punch(sentence: string, gloss: string) {
  for (const stem of stems(gloss)) {
    const hay = sentence.toLowerCase();
    const needle = stem.toLowerCase();
    const at = hay.indexOf(needle);
    if (at < 0) continue;
    const thai = /[\u0e00-\u0e7f]/.test(stem);
    const before = at === 0 || /[\s,.]/.test(sentence[at - 1]);
    const afterAt = at + stem.length;
    const after = afterAt >= sentence.length || /[\s,.]/.test(sentence[afterAt]);
    if (!thai && (!before || !after)) continue;
    return `${sentence.slice(0, at)}____${sentence.slice(afterAt)}`;
  }
  return null;
}

/** Full sentence translation, plus the same line with the missing word shown as ____. */
export function fillLines(hanzi: string, answer: string, full: Line, word: Line) {
  const spoken = FULL[hanzi] ?? full;
  const prompt = FIXED[`${hanzi}|${answer}`] ?? {
    vi: punch(spoken.vi, word.vi) ?? spoken.vi,
    th: punch(spoken.th, word.th) ?? spoken.th,
  };
  return { full: spoken, prompt };
}
