import type { Entitlement } from "./purchase";
import { reviewUnlockAll } from "./review-unlock";

/**
 * Build 15: the whole Luyện nói section (/noi/, /noi/luyen/, /noi/hoi-thoai/, /noi/phong/) opens only with an
 * active learning package (1 tháng = 30 days, 12 tháng = 365 days, Trọn đời = no end). When the package ends
 * (expiresAt in the past) the section locks again. In-lesson vocabulary and sentence cards (/bai/) are not part of it.
 */
export function packageActive(entitlement: Pick<Entitlement, "premium" | "expiresAt"> | null | undefined, now = Date.now()) {
  if (!entitlement?.premium) return false;
  if (!entitlement.expiresAt) return true;
  const end = Date.parse(entitlement.expiresAt);
  return Number.isFinite(end) && end > now;
}

/** True when Luyện nói is locked: no active package (and no review build that opens everything). */
export function speakingLocked({ entitlement, pass = false, unlockAll = false, now = Date.now() }: { entitlement?: Pick<Entitlement, "premium" | "expiresAt"> | null; pass?: boolean; unlockAll?: boolean; now?: number }) {
  if (unlockAll || reviewUnlockAll()) return false;
  return !(pass || packageActive(entitlement, now));
}
