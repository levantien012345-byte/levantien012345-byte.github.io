/**
 * Rose gift animation (Build 12): pure helpers. The room writes one event per rose to
 * rooms/{rid}/gifts/{id} = { from, to, at, type: "rose", fromName, toName } and every member's phone listens.
 */

export const ROSE_IMAGE = "/images/rose-gift.webp";
export const ROSE_TYPE = "rose";
/** A gift older than this is never animated (a late joiner must not replay old roses). */
export const ROSE_MAX_AGE_MS = 10_000;
export const ROSE_FLIGHT_MS = 1_800;
export const ROSE_SIZE = 48;

export type RoseEvent = { id: string; from: string; to: string; at: number; type?: string };
export type Box = { left: number; top: number; width: number; height: number };
export type Point = { x: number; y: number };
export type Viewport = { width: number; height: number };
export type RoseFlight = { start: Point; control: Point; end: Point };

/** Gifts without a type are the older flower gifts: they now show as a rose too. */
export function isRoseGift(gift: Pick<RoseEvent, "type">) {
  return gift.type === undefined || gift.type === ROSE_TYPE;
}

/** Rose, bomb or egg (gifts without a type are older flower gifts, shown as roses). */
export function isAnimatedGift(gift: Pick<RoseEvent, "type">) {
  return isRoseGift(gift) || gift.type === "bomb" || gift.type === "egg";
}

/** Animate only roses sent after I joined (server clock) and not more than 10 seconds ago. */
export function shouldAnimateRose(gift: Pick<RoseEvent, "type" | "at">, joinedAt: number, now: number) {
  if (!isRoseGift(gift) || typeof gift.at !== "number" || !Number.isFinite(gift.at)) return false;
  if (gift.at < joinedAt) return false;
  return now - gift.at <= ROSE_MAX_AGE_MS;
}

/** Just above an avatar: the rose sits on its top edge. */
export function anchorAbove(box: Box, size = ROSE_SIZE): Point {
  return { x: box.left + box.width / 2, y: Math.max(size / 2 + 4, box.top - size / 2 - 2) };
}

/**
 * Start and end of the flight and the control point of its arc.
 * A missing avatar (not on screen, person already left) falls back to the top-left (sender side) or the centre (recipient side),
 * at the height of the other avatar when there is one, so the rose always flies somewhere sensible and nothing throws.
 */
export function resolveRoseFlight(sender: Box | null, recipient: Box | null, viewport: Viewport, size = ROSE_SIZE): RoseFlight {
  const rowY = (sender ? anchorAbove(sender, size).y : null) ?? (recipient ? anchorAbove(recipient, size).y : null) ?? 110;
  const start = sender ? anchorAbove(sender, size) : { x: size, y: rowY };
  const end = recipient ? anchorAbove(recipient, size) : { x: viewport.width / 2, y: rowY };
  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  const lift = Math.max(70, Math.min(170, distance * 0.45));
  const control = { x: (start.x + end.x) / 2, y: Math.max(size / 2 + 4, Math.min(start.y, end.y) - lift) };
  return { start, control, end };
}

/** Point on the quadratic arc, t from 0 to 1. */
export function pointOnArc(flight: RoseFlight, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * flight.start.x + 2 * u * t * flight.control.x + t * t * flight.end.x,
    y: u * u * flight.start.y + 2 * u * t * flight.control.y + t * t * flight.end.y,
  };
}

export type RoseFrame = { offset: number; x: number; y: number; scale: number; rotate: number; opacity: number };

/**
 * Timeline of one rose over ROSE_FLIGHT_MS (offset 0..1): pop above the sender, fly along the arc,
 * land above the recipient (the bloom starts at ARRIVE), then fade out.
 */
export const ROSE_POP_END = 0.16;
export const ROSE_FLY_END = 0.78;

export function roseFrames(flight: RoseFlight, steps = 24): RoseFrame[] {
  const { start, end } = flight;
  const frames: RoseFrame[] = [
    { offset: 0, x: start.x, y: start.y, scale: 0.5, rotate: -12, opacity: 0 },
    { offset: ROSE_POP_END * 0.6, x: start.x, y: start.y - 6, scale: 1.4, rotate: -8, opacity: 1 },
    { offset: ROSE_POP_END, x: start.x, y: start.y, scale: 1.2, rotate: -8, opacity: 1 },
  ];
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const eased = t * t * (3 - 2 * t);
    const point = pointOnArc(flight, eased);
    frames.push({ offset: ROSE_POP_END + (ROSE_FLY_END - ROSE_POP_END) * t, x: point.x, y: point.y, scale: 1.2 - 0.2 * eased, rotate: -8 + 18 * eased, opacity: 1 });
  }
  frames.push({ offset: 0.88, x: end.x, y: end.y - 4, scale: 1.3, rotate: 6, opacity: 1 });
  frames.push({ offset: 1, x: end.x, y: end.y - 10, scale: 1.1, rotate: 4, opacity: 0 });
  return frames;
}

/** Text of the chat line for the Vietnamese key (the other languages come from the i18n tables). */
export const ROSE_LINE_KEY = "{from} vừa tặng hoa hồng cho {to} 🌹";

/** v23: animate every room gift (rose, bomb, egg) sent after I joined and not more than 10 seconds ago. */
export function shouldAnimateGift(gift: Pick<RoseEvent, "type" | "at">, joinedAt: number, now: number) {
  if (!isAnimatedGift(gift) || typeof gift.at !== "number" || !Number.isFinite(gift.at)) return false;
  if (gift.at < joinedAt) return false;
  return now - gift.at <= ROSE_MAX_AGE_MS;
}
