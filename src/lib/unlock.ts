/** Set NEXT_PUBLIC_UNLOCK_ALL=true only for a review build. Store builds leave it unset. */
export const UNLOCK_ALL = process.env.NEXT_PUBLIC_UNLOCK_ALL === "true";
