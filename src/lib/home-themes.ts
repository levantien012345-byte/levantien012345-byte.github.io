export type LevelOrb = {
  x: string;
  y: string;
  size: string;
  color: string;
};

export type LevelTheme = {
  level: number;
  name: string;
  /** Swatch dot color for the L1–L7 level switcher */
  dot: string;
  /** Full-bleed atmospheric gradient background. Unique per level L1–L7. */
  bg: string;
  /** Solid fallback color for mobile overscroll / theme tint. */
  solid: string;
  /** Volumetric atmospheric light orbs */
  orbs: readonly LevelOrb[];
  /** Soft diagonal volumetric light ray color */
  ray: string;
  /** Soft horizon atmospheric bloom color */
  horizonGlow: string;
  /** 3D S-curve ribbon SVG stops & styling */
  ribbonTop: string;
  ribbonMid: string;
  ribbonBottom: string;
  ribbonEdge: string;
  ribbonSideTop: string;
  ribbonSideBottom: string;
  ribbonDeep: string;
  ribbonGlow: string;
  /** Glossy frosted-glass 3D disc platform colors */
  discTop: string;
  discMid: string;
  discBottom: string;
  discSide: string;
  discSide2: string;
  discRim: string;
  discShadow: string;
  discGlow: string;
  /** Active node 3D accent & solid white Mở pill text color */
  ctaA: string;
  ctaB: string;
  ctaSide: string;
  pillText: string;
  /** Progress bar fill */
  barFill: string;
};

/**
 * v47 upgraded: 7 dramatically rich, eye-catching, visually distinct per-level worlds (L1–L7).
 * Each level has its own atmospheric multi-stop sky, layered scenic backdrop, S-curve ribbon palette,
 * frosted-glass 3D pedestal disc finish, and white-pill Mở button accent color.
 */
export const LEVEL_THEMES: Record<number, LevelTheme> = {
  1: {
    level: 1,
    name: "Thảo nguyên ngọc",
    dot: "#3ce5b6",
    solid: "#073d42",
    bg: "linear-gradient(180deg, #1fc2a6 0%, #159c8c 24%, #0e7672 52%, #095257 78%, #063840 100%)",
    orbs: [
      { x: "18%", y: "18%", size: "300px", color: "rgba(165,255,228,0.48)" },
      { x: "86%", y: "34%", size: "340px", color: "rgba(255,244,176,0.28)" },
      { x: "26%", y: "74%", size: "360px", color: "rgba(56,232,196,0.34)" },
      { x: "82%", y: "90%", size: "280px", color: "rgba(120,255,240,0.24)" },
    ],
    ray: "rgba(215,255,240,0.22)",
    horizonGlow: "rgba(126,255,214,0.30)",
    ribbonTop: "#c8fff0",
    ribbonMid: "#6af0d2",
    ribbonBottom: "#a4ffea",
    ribbonEdge: "#f0fffb",
    ribbonSideTop: "#0c7c70",
    ribbonSideBottom: "#0e9482",
    ribbonDeep: "#04383b",
    ribbonGlow: "#86fce0",
    discTop: "#d4fff5",
    discMid: "#5be4c6",
    discBottom: "#1b9b88",
    discSide: "#106f68",
    discSide2: "#084c4c",
    discRim: "#f2fffc",
    discShadow: "rgba(2, 34, 38, 0.56)",
    discGlow: "rgba(130, 255, 224, 0.62)",
    ctaA: "#6df2d5",
    ctaB: "#1da38e",
    ctaSide: "#0d665b",
    pillText: "#0a6b5c",
    barFill: "#b8ffec",
  },
  2: {
    level: 2,
    name: "Đầm sen hoàng hôn",
    dot: "#b488ff",
    solid: "#210e66",
    bg: "linear-gradient(180deg, #6b46e5 0%, #5230cf 24%, #4020b2 54%, #2d1488 80%, #1d0c5e 100%)",
    orbs: [
      { x: "20%", y: "18%", size: "300px", color: "rgba(216,158,255,0.48)" },
      { x: "84%", y: "36%", size: "320px", color: "rgba(255,132,216,0.32)" },
      { x: "28%", y: "76%", size: "360px", color: "rgba(148,120,255,0.38)" },
      { x: "80%", y: "92%", size: "280px", color: "rgba(124,196,255,0.24)" },
    ],
    ray: "rgba(232,204,255,0.22)",
    horizonGlow: "rgba(220,140,255,0.30)",
    ribbonTop: "#f0d4ff",
    ribbonMid: "#c29eff",
    ribbonBottom: "#e2ccff",
    ribbonEdge: "#faf2ff",
    ribbonSideTop: "#4930b8",
    ribbonSideBottom: "#6738d6",
    ribbonDeep: "#1e0c66",
    ribbonGlow: "#d9b8ff",
    discTop: "#ebd8ff",
    discMid: "#a67dff",
    discBottom: "#673fd6",
    discSide: "#4523a8",
    discSide2: "#2d147a",
    discRim: "#f7efff",
    discShadow: "rgba(16, 4, 58, 0.58)",
    discGlow: "rgba(210, 178, 255, 0.62)",
    ctaA: "#b996ff",
    ctaB: "#7a4ce8",
    ctaSide: "#4c26b3",
    pillText: "#4b24b5",
    barFill: "#e4ceff",
  },
  3: {
    level: 3,
    name: "Phố cổ đèn lồng",
    dot: "#ff7278",
    solid: "#4e1026",
    bg: "linear-gradient(180deg, #d84b55 0%, #b82f46 24%, #91203d 54%, #6a1532 80%, #480c22 100%)",
    orbs: [
      { x: "22%", y: "20%", size: "300px", color: "rgba(255,196,130,0.44)" },
      { x: "84%", y: "36%", size: "340px", color: "rgba(255,120,136,0.36)" },
      { x: "30%", y: "78%", size: "360px", color: "rgba(255,168,108,0.30)" },
      { x: "80%", y: "92%", size: "260px", color: "rgba(255,216,158,0.22)" },
    ],
    ray: "rgba(255,222,190,0.22)",
    horizonGlow: "rgba(255,176,120,0.32)",
    ribbonTop: "#ffe9c8",
    ribbonMid: "#ffba94",
    ribbonBottom: "#ffd8b8",
    ribbonEdge: "#fff6eb",
    ribbonSideTop: "#9c263b",
    ribbonSideBottom: "#b83546",
    ribbonDeep: "#4a0c1e",
    ribbonGlow: "#ffd0a8",
    discTop: "#ffe6d4",
    discMid: "#ff8c7a",
    discBottom: "#cc3e4d",
    discSide: "#942134",
    discSide2: "#661224",
    discRim: "#fff4ed",
    discShadow: "rgba(44, 4, 16, 0.58)",
    discGlow: "rgba(255, 194, 164, 0.60)",
    ctaA: "#ff9e86",
    ctaB: "#d64550",
    ctaSide: "#8f1f2f",
    pillText: "#9e2034",
    barFill: "#ffe0c2",
  },
  4: {
    level: 4,
    name: "Núi mây lam ngọc",
    dot: "#52c4ff",
    solid: "#092d5c",
    bg: "linear-gradient(180deg, #2594e3 0%, #1976c7 24%, #135aa6 54%, #0d4182 80%, #082b5c 100%)",
    orbs: [
      { x: "18%", y: "18%", size: "320px", color: "rgba(164,234,255,0.48)" },
      { x: "86%", y: "38%", size: "320px", color: "rgba(102,204,255,0.36)" },
      { x: "26%", y: "76%", size: "360px", color: "rgba(92,180,255,0.32)" },
      { x: "82%", y: "90%", size: "280px", color: "rgba(190,244,255,0.24)" },
    ],
    ray: "rgba(210,244,255,0.24)",
    horizonGlow: "rgba(138,224,255,0.32)",
    ribbonTop: "#d6f6ff",
    ribbonMid: "#82d8ff",
    ribbonBottom: "#b8ebff",
    ribbonEdge: "#f2fbff",
    ribbonSideTop: "#1263a8",
    ribbonSideBottom: "#1778c2",
    ribbonDeep: "#062a59",
    ribbonGlow: "#a4e4ff",
    discTop: "#daf4ff",
    discMid: "#62c4ff",
    discBottom: "#207ed1",
    discSide: "#125a9e",
    discSide2: "#0a3d73",
    discRim: "#f2fbff",
    discShadow: "rgba(3, 22, 54, 0.58)",
    discGlow: "rgba(148, 226, 255, 0.62)",
    ctaA: "#75d2ff",
    ctaB: "#2588db",
    ctaSide: "#125699",
    pillText: "#0f5499",
    barFill: "#c8f0ff",
  },
  5: {
    level: 5,
    name: "Đô thị ánh đêm",
    dot: "#66e8ff",
    solid: "#0e0d33",
    bg: "linear-gradient(180deg, #2d2c7d 0%, #212066 24%, #181750 54%, #11103b 80%, #0a0926 100%)",
    orbs: [
      { x: "18%", y: "20%", size: "300px", color: "rgba(64,244,255,0.38)" },
      { x: "84%", y: "36%", size: "340px", color: "rgba(255,78,210,0.32)" },
      { x: "28%", y: "78%", size: "340px", color: "rgba(116,136,255,0.36)" },
      { x: "80%", y: "90%", size: "280px", color: "rgba(56,232,240,0.26)" },
    ],
    ray: "rgba(162,240,255,0.20)",
    horizonGlow: "rgba(118,128,255,0.32)",
    ribbonTop: "#b8fbff",
    ribbonMid: "#8fa6ff",
    ribbonBottom: "#d6b8ff",
    ribbonEdge: "#eefdff",
    ribbonSideTop: "#2b3896",
    ribbonSideBottom: "#4c32a8",
    ribbonDeep: "#0a0b30",
    ribbonGlow: "#9ee8ff",
    discTop: "#cef6ff",
    discMid: "#6e92ff",
    discBottom: "#3c42ba",
    discSide: "#262885",
    discSide2: "#17185c",
    discRim: "#edfaff",
    discShadow: "rgba(5, 5, 28, 0.65)",
    discGlow: "rgba(118, 224, 255, 0.60)",
    ctaA: "#7ce6ff",
    ctaB: "#4e64eb",
    ctaSide: "#2b3699",
    pillText: "#272780",
    barFill: "#a8f4ff",
  },
  6: {
    level: 6,
    name: "Hoàng cung kim quang",
    dot: "#ffca52",
    solid: "#452009",
    bg: "linear-gradient(180deg, #c97f1d 0%, #a86215 24%, #864811 54%, #64310d 80%, #441e08 100%)",
    orbs: [
      { x: "20%", y: "18%", size: "320px", color: "rgba(255,232,148,0.46)" },
      { x: "86%", y: "38%", size: "320px", color: "rgba(255,186,86,0.36)" },
      { x: "28%", y: "76%", size: "360px", color: "rgba(255,212,118,0.30)" },
      { x: "80%", y: "92%", size: "260px", color: "rgba(255,240,180,0.22)" },
    ],
    ray: "rgba(255,240,186,0.24)",
    horizonGlow: "rgba(255,212,112,0.32)",
    ribbonTop: "#fff6cc",
    ribbonMid: "#ffd678",
    ribbonBottom: "#ffeaab",
    ribbonEdge: "#fffdf0",
    ribbonSideTop: "#945610",
    ribbonSideBottom: "#ad6916",
    ribbonDeep: "#472106",
    ribbonGlow: "#ffe296",
    discTop: "#fff2c2",
    discMid: "#f5b841",
    discBottom: "#ba7314",
    discSide: "#874e0b",
    discSide2: "#5c3206",
    discRim: "#fffbeb",
    discShadow: "rgba(38, 16, 2, 0.62)",
    discGlow: "rgba(255, 224, 130, 0.62)",
    ctaA: "#ffda78",
    ctaB: "#cf8819",
    ctaSide: "#85520a",
    pillText: "#8a480a",
    barFill: "#fff0ba",
  },
  7: {
    level: 7,
    name: "Đỉnh sao cực quang",
    dot: "#7ef2d4",
    solid: "#070b24",
    bg: "linear-gradient(180deg, #162b63 0%, #112050 24%, #0c163d 54%, #080f2e 80%, #05081d 100%)",
    orbs: [
      { x: "20%", y: "18%", size: "340px", color: "rgba(74,242,208,0.34)" },
      { x: "82%", y: "34%", size: "340px", color: "rgba(178,128,255,0.36)" },
      { x: "28%", y: "76%", size: "360px", color: "rgba(104,174,255,0.30)" },
      { x: "80%", y: "90%", size: "280px", color: "rgba(148,255,232,0.24)" },
    ],
    ray: "rgba(196,244,255,0.20)",
    horizonGlow: "rgba(116,232,226,0.28)",
    ribbonTop: "#e2fcff",
    ribbonMid: "#a6d8ff",
    ribbonBottom: "#d8c8ff",
    ribbonEdge: "#f7feff",
    ribbonSideTop: "#1f3c8c",
    ribbonSideBottom: "#3846a6",
    ribbonDeep: "#070e33",
    ribbonGlow: "#bceeff",
    discTop: "#e4f8ff",
    discMid: "#82b8ff",
    discBottom: "#3c5cc4",
    discSide: "#23398c",
    discSide2: "#142261",
    discRim: "#f5fcff",
    discShadow: "rgba(3, 6, 26, 0.68)",
    discGlow: "rgba(164, 234, 255, 0.64)",
    ctaA: "#9ee8ff",
    ctaB: "#4e76e6",
    ctaSide: "#28429e",
    pillText: "#1a357d",
    barFill: "#d6f6ff",
  },
};

export function themeForLevel(level: number): LevelTheme {
  return LEVEL_THEMES[level] ?? LEVEL_THEMES[1];
}

/** Exact slug -> retina-crisp 3D .webp mapping for the approved L1 & L2 starter topics. */
const SLUG_NODE_ICONS: Record<string, string> = {
  "l1-00": "/images/nodes/l1-00-modau.webp",
  "l1-01": "/images/nodes/l1-01-gioi-thieu-ban-than.webp",
  "l1-02": "/images/nodes/l1-02-hoi-ve-nghe-nghiep.webp",
  "l1-03": "/images/nodes/l1-03-quoc-tich.webp",
  "l2-01": "/images/nodes/l2-01-ban-moi.webp",
  "l2-02": "/images/nodes/l2-02-an-trua.webp",
  "l2-03": "/images/nodes/l2-03-so-sanh.webp",
  "l2-04": "/images/nodes/l2-04-bat-kip-chuyen-bay.webp",
};

/** All 18 studio-grade 440x440 3D .webp topic illustrations. */
export const ALL_NODE_ICONS: readonly string[] = [
  "/images/nodes/l1-00-modau.webp",
  "/images/nodes/l1-01-gioi-thieu-ban-than.webp",
  "/images/nodes/l1-02-hoi-ve-nghe-nghiep.webp",
  "/images/nodes/l1-03-quoc-tich.webp",
  "/images/nodes/l2-01-ban-moi.webp",
  "/images/nodes/l2-02-an-trua.webp",
  "/images/nodes/l2-03-so-sanh.webp",
  "/images/nodes/l2-04-bat-kip-chuyen-bay.webp",
  "/images/nodes/theme-family.webp",
  "/images/nodes/theme-coffee.webp",
  "/images/nodes/theme-shopping.webp",
  "/images/nodes/theme-weather.webp",
  "/images/nodes/theme-health.webp",
  "/images/nodes/theme-study.webp",
  "/images/nodes/theme-phone.webp",
  "/images/nodes/theme-time.webp",
  "/images/nodes/theme-sports.webp",
  "/images/nodes/theme-celebration.webp",
];

/** Semantic topic keyword -> crisp 3D .webp illustration mapping across L1–L7. */
const TOPIC_NODE_ICONS: Array<{ pattern: RegExp; src: string }> = [
  { pattern: /tổng quan|mở đầu|chào hỏi|làm quen|chào/i, src: "/images/nodes/l1-00-modau.webp" },
  { pattern: /giới thiệu bản thân|tên|tuổi|tính cách|bản thân/i, src: "/images/nodes/l1-01-gioi-thieu-ban-than.webp" },
  { pattern: /nghề nghiệp|công việc|văn phòng|đồng nghiệp|tăng ca|phỏng vấn|hội nghị|làm việc|sửa chữa/i, src: "/images/nodes/l1-02-hoi-ve-nghe-nghiep.webp" },
  { pattern: /quốc tịch|đất nước|ngôn ngữ|thế giới|nước ngoài|lệ giang/i, src: "/images/nodes/l1-03-quoc-tich.webp" },
  { pattern: /bạn mới|bạn cũ|gặp mặt|tình cảm|lãng mạn|nói chuyện|từ chối|giúp đỡ/i, src: "/images/nodes/l2-01-ban-moi.webp" },
  { pattern: /ăn trưa|ăn tối|bữa ăn|món ăn|nhà hàng|ăn ít|nấu ăn|đồ ăn/i, src: "/images/nodes/l2-02-an-trua.webp" },
  { pattern: /so sánh|cạnh tranh|lựa chọn|quan niệm|thái độ/i, src: "/images/nodes/l2-03-so-sanh.webp" },
  { pattern: /chuyến bay|du lịch|check-in|sân bay|lái xe|mua xe|đi làm|đường|xe/i, src: "/images/nodes/l2-04-bat-kip-chuyen-bay.webp" },
  { pattern: /gia đình|nhà|thuê nhà|bố|mẹ|anh|em|kết hôn|em bé|tuổi già|thú cưng/i, src: "/images/nodes/theme-family.webp" },
  { pattern: /cà phê|trà|uống|bữa sáng|quán/i, src: "/images/nodes/theme-coffee.webp" },
  { pattern: /mua|bán|chợ|siêu thị|tiền|lương|chi tiêu|tiêu dùng|tài sản|giá|quần|áo|cắt tóc/i, src: "/images/nodes/theme-shopping.webp" },
  { pattern: /thời tiết|mùa|mưa|nắng|lạnh|nóng|ô nhiễm|môi trường|thiên nhiên/i, src: "/images/nodes/theme-weather.webp" },
  { pattern: /sức khỏe|bệnh|khám|thuốc|bác sĩ|giấc ngủ|nằm mơ|mệt mỏi|cơ thể/i, src: "/images/nodes/theme-health.webp" },
  { pattern: /học|thi cử|trường|giáo dục|sách|đọc|viết/i, src: "/images/nodes/theme-study.webp" },
  { pattern: /điện thoại|mạng xã hội|livestream|nhắn tin|gọi|internet/i, src: "/images/nodes/theme-phone.webp" },
  { pattern: /thời gian|giờ|ngày|tháng|năm|lịch|cuối tuần|trì hoãn|kế hoạch/i, src: "/images/nodes/theme-time.webp" },
  { pattern: /gym|thể dục|thể thao|chạy|bóng|tập/i, src: "/images/nodes/theme-sports.webp" },
  { pattern: /quà|cầu hôn|đám cưới|ước nguyện|năm mới|phim|nhạc|lễ|cúp/i, src: "/images/nodes/theme-celebration.webp" },
];

export function nodeIconForTopic(title: string, slug: string): string {
  if (SLUG_NODE_ICONS[slug]) return SLUG_NODE_ICONS[slug];
  for (const item of TOPIC_NODE_ICONS) {
    if (item.pattern.test(title)) return item.src;
  }
  // Deterministic fallback across our 18 studio-grade 3D .webp icons (never falls back to flat emoji)
  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  return ALL_NODE_ICONS[hash % ALL_NODE_ICONS.length];
}
