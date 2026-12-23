/**
 * v39: 1-to-1 concrete photo-style square illustrations for vocabulary words.
 * Currently covers all 4 words in l1-00 (Mở đầu — Tổng quan về tiếng Trung).
 */
export const VOCAB_PHOTOS: Record<string, string> = {
  "l1-00-w1": "/images/vocab/l1-00/l1-00-w1.webp", // 妈 (mā) — mẹ
  "l1-00-w2": "/images/vocab/l1-00/l1-00-w2.webp", // 忙 (máng) — bận
  "l1-00-w3": "/images/vocab/l1-00/l1-00-w3.webp", // 马 (mǎ) — ngựa
  "l1-00-w4": "/images/vocab/l1-00/l1-00-w4.webp", // 骂 (mà) — mắng
};

export function vocabPhoto(word: { id: string } | string | null | undefined): string | null {
  if (!word) return null;
  const id = typeof word === "string" ? word : word.id;
  return VOCAB_PHOTOS[id] ?? null;
}
