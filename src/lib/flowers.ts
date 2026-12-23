import { FLOWER_XU } from "./live/config";
import type { Progress } from "./learn";

export type FlowerGiftRecord = {
  id: string;
  from: string;
  count: number;
  at: number;
};

export const FLOWER_EXCHANGE_XU = FLOWER_XU;

/**
 * v39: Saves received flowers into the learner's Gift Box (Ô quà tặng) instead of
 * auto-converting to xu and displaying "+4 xu" in group chat.
 */
export function receiveFlower(
  progress: Progress,
  gift: { id: string; from: string; count?: number; at?: number },
): { progress: Progress; added: number } {
  const count = Math.max(1, Math.floor(gift.count ?? 1));
  const existing = progress.flowerLog ?? [];
  if (gift.id && existing.some((item) => item.id === gift.id)) {
    return { progress, added: 0 };
  }
  const entry: FlowerGiftRecord = {
    id: gift.id || `flower-${Date.now()}`,
    from: gift.from?.trim() || "Bạn học",
    count,
    at: gift.at ?? Date.now(),
  };
  return {
    added: count,
    progress: {
      ...progress,
      flowers: Math.max(0, Math.floor(progress.flowers ?? 0)) + count,
      flowerLog: [entry, ...existing].slice(0, 30),
    },
  };
}

/**
 * v39: Exchanges `count` flowers from the Gift Box into `count * FLOWER_EXCHANGE_XU` xu.
 * Exchanged xu is kept permanently (like ad/flower xu) and never counted as studyXu.
 */
export function exchangeFlowers(
  progress: Progress,
  count: number,
): { progress: Progress; exchanged: number; gainedXu: number } {
  const available = Math.max(0, Math.floor(progress.flowers ?? 0));
  const want = Math.max(0, Math.floor(count));
  const exchanged = Math.min(available, want);
  if (exchanged <= 0) {
    return { progress, exchanged: 0, gainedXu: 0 };
  }
  const gainedXu = exchanged * FLOWER_EXCHANGE_XU;
  return {
    exchanged,
    gainedXu,
    progress: {
      ...progress,
      flowers: available - exchanged,
      xu: (progress.xu ?? 0) + gainedXu,
      xuEarned: (progress.xuEarned ?? 0) + gainedXu,
    },
  };
}
