/**
 * Built-in avatars (v19): four original pictures, shown in circles.
 * Older versions saved emoji ids (long = dragon, lan = flower, sen = lotus, den = lantern);
 * those are mapped to the new pictures so existing users always see a valid avatar.
 */
export const SYSTEM_AVATARS = [
  { id: "robot-cat", label: "Mèo máy", src: "/avatars/robot-cat.webp" },
  { id: "sparkle-kitten", label: "Mèo lấp lánh", src: "/avatars/sparkle-kitten.webp" },
  { id: "rain-kitten", label: "Mèo áo mưa", src: "/avatars/rain-kitten.webp" },
  { id: "baby-bird", label: "Chim non", src: "/avatars/baby-bird.webp" },
] as const;

export type SystemAvatarId = (typeof SYSTEM_AVATARS)[number]["id"];

const OLD_IDS: Record<string, SystemAvatarId> = {
  long: "robot-cat",
  lan: "sparkle-kitten",
  sen: "rain-kitten",
  den: "baby-bird",
};

/** The picture for a saved avatar id (old emoji ids included); unknown ids get the first picture. */
export function systemAvatar(id: string | null | undefined) {
  const key = (id ?? "").trim();
  const mapped = OLD_IDS[key] ?? key;
  return SYSTEM_AVATARS.find((item) => item.id === mapped) ?? SYSTEM_AVATARS[0];
}
