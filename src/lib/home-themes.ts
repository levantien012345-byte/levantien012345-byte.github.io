export type LevelTheme = {
  level: number;
  name: string;
  /** Full-bleed background CSS (radial + linear gradient). Unique per level L1–L7. */
  bg: string;
  /** Solid fallback color for mobile overscroll / theme tint. */
  solid: string;
  /** 3D S-curve ribbon SVG stops & styling */
  ribbonTop: string;
  ribbonMid: string;
  ribbonBottom: string;
  ribbonEdgeTop: string;
  ribbonEdgeBottom: string;
  ribbonSideTop: string;
  ribbonSideBottom: string;
  ribbonGlow: string;
  /** Glossy 3D disc platform colors */
  discTop: string;
  discMid: string;
  discBottom: string;
  discRim: string;
  discShadow: string;
  /** Active node MỞ button */
  ctaBg: string;
  ctaBorder: string;
  /** Progress bar fill */
  barFill: string;
};

/**
 * v39: 7 distinct per-level themes (L1–L7). No two levels share the same background.
 */
export const LEVEL_THEMES: Record<number, LevelTheme> = {
  1: {
    level: 1,
    name: "Tím",
    solid: "#3d22bb",
    bg: "radial-gradient(120% 34% at 50% -8%, #148fa6 0%, #1f6aa8 40%, rgba(43,60,180,0) 75%), linear-gradient(180deg, #2f57b4 0%, #3a2fbd 14%, #3d22bb 48%, #341aa8 100%)",
    ribbonTop: "#86c8f2",
    ribbonMid: "#a48cfb",
    ribbonBottom: "#c3aaff",
    ribbonEdgeTop: "#c8f1ff",
    ribbonEdgeBottom: "#efe6ff",
    ribbonSideTop: "#3b5fc0",
    ribbonSideBottom: "#5a36c9",
    ribbonGlow: "#b9a2ff",
    discTop: "#b89bff",
    discMid: "#8f6df5",
    discBottom: "#5f39c9",
    discRim: "#dccbff",
    discShadow: "rgba(22, 6, 82, 0.48)",
    ctaBg: "rgba(128, 102, 232, 0.85)",
    ctaBorder: "rgba(220, 203, 255, 0.48)",
    barFill: "#d6c4ff",
  },
  2: {
    level: 2,
    name: "Xanh dương",
    solid: "#126894",
    bg: "radial-gradient(120% 36% at 50% -6%, #24b3d4 0%, #1682b0 42%, rgba(18,104,148,0) 78%), linear-gradient(180deg, #1b88b8 0%, #146f9d 25%, #105882 65%, #0c4469 100%)",
    ribbonTop: "#9ef4ff",
    ribbonMid: "#57d1ff",
    ribbonBottom: "#38b6f5",
    ribbonEdgeTop: "#dcffff",
    ribbonEdgeBottom: "#baefff",
    ribbonSideTop: "#1371a3",
    ribbonSideBottom: "#0c4f78",
    ribbonGlow: "#6ce0ff",
    discTop: "#6fd8ff",
    discMid: "#36aef0",
    discBottom: "#106b9e",
    discRim: "#bdf0ff",
    discShadow: "rgba(5, 36, 61, 0.48)",
    ctaBg: "rgba(42, 146, 201, 0.88)",
    ctaBorder: "rgba(186, 239, 255, 0.48)",
    barFill: "#9ef4ff",
  },
  3: {
    level: 3,
    name: "Xanh lá",
    solid: "#1d6f4b",
    bg: "radial-gradient(120% 36% at 50% -6%, #2fb878 0%, #208c5c 42%, rgba(29,111,75,0) 78%), linear-gradient(180deg, #259161 0%, #1d754e 28%, #155c3d 68%, #0f472f 100%)",
    ribbonTop: "#aefad0",
    ribbonMid: "#5ee89f",
    ribbonBottom: "#3ad183",
    ribbonEdgeTop: "#e2fff0",
    ribbonEdgeBottom: "#b8ffd9",
    ribbonSideTop: "#17754a",
    ribbonSideBottom: "#0e5233",
    ribbonGlow: "#79f2b3",
    discTop: "#6eeea9",
    discMid: "#33c77a",
    discBottom: "#147545",
    discRim: "#c2ffe0",
    discShadow: "rgba(6, 46, 27, 0.48)",
    ctaBg: "rgba(46, 158, 102, 0.88)",
    ctaBorder: "rgba(184, 255, 217, 0.48)",
    barFill: "#aefad0",
  },
  4: {
    level: 4,
    name: "Cam nâu",
    solid: "#9c4a1a",
    bg: "radial-gradient(120% 36% at 50% -6%, #eb8f34 0%, #c46522 42%, rgba(156,74,26,0) 78%), linear-gradient(180deg, #bf6224 0%, #9e4b19 30%, #7d3811 68%, #5e280a 100%)",
    ribbonTop: "#ffe5a8",
    ribbonMid: "#ffbc66",
    ribbonBottom: "#f59638",
    ribbonEdgeTop: "#fff4d6",
    ribbonEdgeBottom: "#ffdca8",
    ribbonSideTop: "#9e4d16",
    ribbonSideBottom: "#6e310b",
    ribbonGlow: "#ffc97a",
    discTop: "#ffc978",
    discMid: "#f09335",
    discBottom: "#9e460f",
    discRim: "#ffe4b5",
    discShadow: "rgba(56, 20, 4, 0.5)",
    ctaBg: "rgba(212, 114, 40, 0.88)",
    ctaBorder: "rgba(255, 224, 173, 0.48)",
    barFill: "#ffe2a3",
  },
  5: {
    level: 5,
    name: "Đỏ đô",
    solid: "#7d1c32",
    bg: "radial-gradient(120% 36% at 50% -6%, #d93b60 0%, #a32645 42%, rgba(125,28,50,0) 78%), linear-gradient(180deg, #9e2644 0%, #801c35 30%, #631328 68%, #4a0c1d 100%)",
    ribbonTop: "#ffd1dc",
    ribbonMid: "#ff8fab",
    ribbonBottom: "#f05b81",
    ribbonEdgeTop: "#ffe8ee",
    ribbonEdgeBottom: "#ffc2d2",
    ribbonSideTop: "#851b37",
    ribbonSideBottom: "#590f23",
    ribbonGlow: "#ffa3ba",
    discTop: "#ff9eb7",
    discMid: "#eb597f",
    discBottom: "#8f1b3a",
    discRim: "#ffd1de",
    discShadow: "rgba(48, 5, 18, 0.52)",
    ctaBg: "rgba(189, 51, 86, 0.88)",
    ctaBorder: "rgba(255, 209, 222, 0.48)",
    barFill: "#ffc9d7",
  },
  6: {
    level: 6,
    name: "Xám đen · Vàng",
    solid: "#1b1d26",
    bg: "radial-gradient(120% 36% at 50% -6%, #454b66 0%, #2a2e40 42%, rgba(27,29,38,0) 78%), linear-gradient(180deg, #2b2f40 0%, #202330 30%, #171923 68%, #101118 100%)",
    ribbonTop: "#fff4b0",
    ribbonMid: "#ffd84d",
    ribbonBottom: "#f2b21b",
    ribbonEdgeTop: "#fffbe0",
    ribbonEdgeBottom: "#ffe999",
    ribbonSideTop: "#946b0e",
    ribbonSideBottom: "#5e4206",
    ribbonGlow: "#ffe26e",
    discTop: "#ffe275",
    discMid: "#f0b726",
    discBottom: "#8c620a",
    discRim: "#fff3ba",
    discShadow: "rgba(0, 0, 0, 0.62)",
    ctaBg: "rgba(217, 158, 22, 0.9)",
    ctaBorder: "rgba(255, 240, 173, 0.52)",
    barFill: "#ffe680",
  },
  7: {
    level: 7,
    name: "Chàm hoàng gia",
    solid: "#241d52",
    bg: "radial-gradient(120% 36% at 50% -6%, #5c4bb8 0%, #3a2d82 42%, rgba(36,29,82,0) 78%), linear-gradient(180deg, #3b2f80 0%, #2a2161 30%, #1e1747 68%, #151033 100%)",
    ribbonTop: "#fff0c4",
    ribbonMid: "#edd184",
    ribbonBottom: "#d4ae50",
    ribbonEdgeTop: "#fff9e6",
    ribbonEdgeBottom: "#fae7b5",
    ribbonSideTop: "#7d6423",
    ribbonSideBottom: "#4f3d12",
    ribbonGlow: "#f5dc95",
    discTop: "#f7df99",
    discMid: "#d9b355",
    discBottom: "#7a5e19",
    discRim: "#fff1c7",
    discShadow: "rgba(10, 6, 36, 0.58)",
    ctaBg: "rgba(181, 145, 58, 0.9)",
    ctaBorder: "rgba(255, 241, 199, 0.52)",
    barFill: "#f7df99",
  },
};

export function themeForLevel(level: number): LevelTheme {
  return LEVEL_THEMES[level] ?? LEVEL_THEMES[1];
}

const NODE_ICON_MATCHERS: Array<{ pattern: RegExp; src: string }> = [
  { pattern: /chào|mở đầu|tổng quan|giới thiệu|bạn mới|làm quen/i, src: "/images/nodes/chaohoi.webp" },
  { pattern: /cà phê|ăn|uống|trà|món|bữa|nhà hàng|trưa|tối|sáng/i, src: "/images/nodes/quancafe.webp" },
  { pattern: /gia đình|nhà|bố|mẹ|anh|em|người thân|thành viên/i, src: "/images/nodes/giadinh.webp" },
  { pattern: /sức khỏe|bệnh|thuốc|bác sĩ|khám|cơ thể|thể thao/i, src: "/images/nodes/suckhoe.webp" },
  { pattern: /mua|bán|chợ|siêu thị|quần|áo|giá|tiền|quà|đồ/i, src: "/images/nodes/muasam.webp" },
  { pattern: /thời tiết|mùa|mưa|nắng|lạnh|nóng|du lịch|đường/i, src: "/images/nodes/thoitiet.webp" },
];

/** Returns a bundled 3D .webp illustration path when the topic matches one of the 6 3D node icons, else null. */
export function nodeIconForTopic(title: string, slug: string): string | null {
  const hay = `${title} ${slug}`;
  for (const item of NODE_ICON_MATCHERS) {
    if (item.pattern.test(hay)) return item.src;
  }
  return null;
}
