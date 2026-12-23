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
  /** 3D S-curve ribbon SVG stops & styling */
  ribbonTop: string;
  ribbonMid: string;
  ribbonBottom: string;
  ribbonEdge: string;
  ribbonSideTop: string;
  ribbonSideBottom: string;
  ribbonDeep: string;
  ribbonGlow: string;
  /** Glossy frosted-ceramic 3D disc platform colors */
  discTop: string;
  discMid: string;
  discBottom: string;
  discSide: string;
  discSide2: string;
  discRim: string;
  discShadow: string;
  discGlow: string;
  /** Active node 3D MỞ button */
  ctaA: string;
  ctaB: string;
  ctaSide: string;
  /** Progress bar fill */
  barFill: string;
};

/**
 * v39 upgraded: 7 distinct studio-grade 3D per-level themes (L1–L7).
 * L1 (luminous purple) and L2 (luminous ocean-teal) match the approved v39 smooth-v2 mockups verbatim;
 * L3–L7 follow the exact same volumetric lighting & ceramic 3D depth craft with unique palettes.
 */
export const LEVEL_THEMES: Record<number, LevelTheme> = {
  1: {
    level: 1,
    name: "Tím",
    dot: "#9a78f8",
    solid: "#2c1796",
    bg: "linear-gradient(180deg, #4a3fd0 0%, #3d2cc4 22%, #3a22b8 55%, #2c1796 82%, #24127f 100%)",
    orbs: [
      { x: "18%", y: "22%", size: "260px", color: "rgba(150,120,255,0.52)" },
      { x: "86%", y: "40%", size: "300px", color: "rgba(96,150,255,0.36)" },
      { x: "30%", y: "78%", size: "340px", color: "rgba(176,110,255,0.38)" },
      { x: "80%", y: "92%", size: "260px", color: "rgba(80,200,255,0.22)" },
    ],
    ray: "rgba(210,190,255,0.20)",
    ribbonTop: "#9fd8ff",
    ribbonMid: "#b6a2ff",
    ribbonBottom: "#d3c2ff",
    ribbonEdge: "#f1ecff",
    ribbonSideTop: "#3a4fc4",
    ribbonSideBottom: "#5a34cf",
    ribbonDeep: "#2a1380",
    ribbonGlow: "#c9b6ff",
    discTop: "#cdb9ff",
    discMid: "#9a78f8",
    discBottom: "#6a45dc",
    discSide: "#4a27b4",
    discSide2: "#341a8c",
    discRim: "#efe8ff",
    discShadow: "rgba(18, 4, 70, 0.55)",
    discGlow: "rgba(200, 180, 255, 0.55)",
    ctaA: "#a98cff",
    ctaB: "#7a56ea",
    ctaSide: "#4d2dbd",
    barFill: "#d6c4ff",
  },
  2: {
    level: 2,
    name: "Xanh biển",
    dot: "#4cc3e2",
    solid: "#0b5680",
    bg: "linear-gradient(180deg, #1f9fc9 0%, #1486b4 22%, #0f6f9c 55%, #0b5680 82%, #083f63 100%)",
    orbs: [
      { x: "20%", y: "20%", size: "260px", color: "rgba(120,235,255,0.48)" },
      { x: "88%", y: "42%", size: "300px", color: "rgba(60,200,230,0.38)" },
      { x: "28%", y: "80%", size: "340px", color: "rgba(40,190,220,0.34)" },
      { x: "82%", y: "92%", size: "260px", color: "rgba(150,255,240,0.22)" },
    ],
    ray: "rgba(190,250,255,0.20)",
    ribbonTop: "#b6f6ff",
    ribbonMid: "#6fdcf2",
    ribbonBottom: "#9feeff",
    ribbonEdge: "#e8fdff",
    ribbonSideTop: "#0c6f99",
    ribbonSideBottom: "#0e86ad",
    ribbonDeep: "#053a58",
    ribbonGlow: "#8fe9fb",
    discTop: "#a9f0fb",
    discMid: "#4cc3e2",
    discBottom: "#1f8fbe",
    discSide: "#136a96",
    discSide2: "#0b4a70",
    discRim: "#e6fcff",
    discShadow: "rgba(2, 30, 52, 0.55)",
    discGlow: "rgba(150, 240, 255, 0.55)",
    ctaA: "#5fd3ee",
    ctaB: "#2399c6",
    ctaSide: "#0f6088",
    barFill: "#a9f0fb",
  },
  3: {
    level: 3,
    name: "Xanh lá",
    dot: "#3fd489",
    solid: "#125739",
    bg: "linear-gradient(180deg, #27a36a 0%, #1c8556 24%, #156c46 56%, #0f5234 82%, #0a3c25 100%)",
    orbs: [
      { x: "18%", y: "22%", size: "260px", color: "rgba(120,255,180,0.44)" },
      { x: "86%", y: "40%", size: "300px", color: "rgba(60,220,160,0.34)" },
      { x: "28%", y: "78%", size: "340px", color: "rgba(90,235,140,0.30)" },
      { x: "80%", y: "92%", size: "260px", color: "rgba(170,255,200,0.20)" },
    ],
    ray: "rgba(195,255,220,0.18)",
    ribbonTop: "#b8ffd9",
    ribbonMid: "#6aeaa5",
    ribbonBottom: "#9df7c6",
    ribbonEdge: "#ebfff4",
    ribbonSideTop: "#137548",
    ribbonSideBottom: "#0e5e39",
    ribbonDeep: "#073822",
    ribbonGlow: "#86f5ba",
    discTop: "#aefad0",
    discMid: "#3fd489",
    discBottom: "#1b8e57",
    discSide: "#12693f",
    discSide2: "#0a4a2b",
    discRim: "#e6fff1",
    discShadow: "rgba(4, 38, 22, 0.55)",
    discGlow: "rgba(140, 250, 190, 0.52)",
    ctaA: "#58e09a",
    ctaB: "#1fa664",
    ctaSide: "#0e6b3d",
    barFill: "#b8ffd9",
  },
  4: {
    level: 4,
    name: "Cam hổ phách",
    dot: "#f79c3e",
    solid: "#7a360f",
    bg: "linear-gradient(180deg, #d97729 0%, #bd5a1b 24%, #9c4414 56%, #7a330e 82%, #592308 100%)",
    orbs: [
      { x: "20%", y: "20%", size: "260px", color: "rgba(255,200,115,0.48)" },
      { x: "86%", y: "42%", size: "300px", color: "rgba(255,145,70,0.36)" },
      { x: "28%", y: "78%", size: "340px", color: "rgba(255,175,85,0.32)" },
      { x: "80%", y: "92%", size: "260px", color: "rgba(255,220,145,0.22)" },
    ],
    ray: "rgba(255,228,175,0.20)",
    ribbonTop: "#ffebb5",
    ribbonMid: "#ffc16e",
    ribbonBottom: "#ffdca3",
    ribbonEdge: "#fff7e0",
    ribbonSideTop: "#9e4914",
    ribbonSideBottom: "#7d350c",
    ribbonDeep: "#4a1d05",
    ribbonGlow: "#ffd08a",
    discTop: "#ffe0a8",
    discMid: "#f59d40",
    discBottom: "#b85814",
    discSide: "#8c3e0d",
    discSide2: "#612907",
    discRim: "#fff3db",
    discShadow: "rgba(48, 16, 3, 0.55)",
    discGlow: "rgba(255, 205, 130, 0.52)",
    ctaA: "#ffb55e",
    ctaB: "#db711d",
    ctaSide: "#94430c",
    barFill: "#ffebb5",
  },
  5: {
    level: 5,
    name: "Đỏ rượu vang",
    dot: "#e65c7e",
    solid: "#6b152a",
    bg: "linear-gradient(180deg, #b83254 0%, #992241 24%, #7d1934 56%, #611228 82%, #450b1c 100%)",
    orbs: [
      { x: "18%", y: "22%", size: "260px", color: "rgba(255,140,175,0.46)" },
      { x: "88%", y: "40%", size: "300px", color: "rgba(240,95,145,0.34)" },
      { x: "30%", y: "78%", size: "340px", color: "rgba(255,120,160,0.30)" },
      { x: "80%", y: "92%", size: "260px", color: "rgba(255,185,205,0.20)" },
    ],
    ray: "rgba(255,200,220,0.18)",
    ribbonTop: "#ffd1e0",
    ribbonMid: "#ff8ab0",
    ribbonBottom: "#ffb5ce",
    ribbonEdge: "#fff0f5",
    ribbonSideTop: "#8c1e3d",
    ribbonSideBottom: "#6b142d",
    ribbonDeep: "#3d0818",
    ribbonGlow: "#ffa3c2",
    discTop: "#ffc7da",
    discMid: "#eb5e8b",
    discBottom: "#a82450",
    discSide: "#7d1638",
    discSide2: "#570d26",
    discRim: "#ffebf2",
    discShadow: "rgba(42, 4, 16, 0.56)",
    discGlow: "rgba(255, 160, 195, 0.52)",
    ctaA: "#ff82ab",
    ctaB: "#cc3366",
    ctaSide: "#87193f",
    barFill: "#ffd1e0",
  },
  6: {
    level: 6,
    name: "Đen ánh vàng",
    dot: "#f2c14e",
    solid: "#14161f",
    bg: "linear-gradient(180deg, #2b2f40 0%, #1f2230 24%, #171a26 56%, #11131c 82%, #0a0c12 100%)",
    orbs: [
      { x: "20%", y: "20%", size: "260px", color: "rgba(255,208,102,0.34)" },
      { x: "86%", y: "42%", size: "300px", color: "rgba(235,175,70,0.24)" },
      { x: "28%", y: "78%", size: "340px", color: "rgba(255,195,90,0.22)" },
      { x: "82%", y: "92%", size: "260px", color: "rgba(255,230,150,0.16)" },
    ],
    ray: "rgba(255,225,145,0.16)",
    ribbonTop: "#fff0ba",
    ribbonMid: "#f5c451",
    ribbonBottom: "#ffe08a",
    ribbonEdge: "#fff9e0",
    ribbonSideTop: "#9c7019",
    ribbonSideBottom: "#75520e",
    ribbonDeep: "#382605",
    ribbonGlow: "#ffd670",
    discTop: "#ffe9a8",
    discMid: "#e8b339",
    discBottom: "#9e6e11",
    discSide: "#734e0a",
    discSide2: "#4d3305",
    discRim: "#fff6d6",
    discShadow: "rgba(0, 0, 0, 0.65)",
    discGlow: "rgba(255, 214, 112, 0.50)",
    ctaA: "#ffd369",
    ctaB: "#cf931d",
    ctaSide: "#875c0b",
    barFill: "#fff0ba",
  },
  7: {
    level: 7,
    name: "Chàm hoàng gia",
    dot: "#7b8cff",
    solid: "#171f5e",
    bg: "linear-gradient(180deg, #3244b8 0%, #263499 24%, #1d287d 56%, #151e63 82%, #0e154a 100%)",
    orbs: [
      { x: "18%", y: "22%", size: "260px", color: "rgba(155,175,255,0.48)" },
      { x: "86%", y: "40%", size: "300px", color: "rgba(255,220,140,0.28)" },
      { x: "30%", y: "78%", size: "340px", color: "rgba(120,150,255,0.34)" },
      { x: "80%", y: "92%", size: "260px", color: "rgba(255,232,175,0.22)" },
    ],
    ray: "rgba(220,230,255,0.20)",
    ribbonTop: "#dce6ff",
    ribbonMid: "#9cb5ff",
    ribbonBottom: "#ffe9b8",
    ribbonEdge: "#f5f8ff",
    ribbonSideTop: "#28399e",
    ribbonSideBottom: "#3e4fb8",
    ribbonDeep: "#0e164f",
    ribbonGlow: "#b8ccff",
    discTop: "#d6e2ff",
    discMid: "#7d96f7",
    discBottom: "#3c54c4",
    discSide: "#253999",
    discSide2: "#16246b",
    discRim: "#f0f5ff",
    discShadow: "rgba(6, 12, 48, 0.58)",
    discGlow: "rgba(180, 200, 255, 0.55)",
    ctaA: "#9eb3ff",
    ctaB: "#5570e0",
    ctaSide: "#2d42a6",
    barFill: "#ffe9b8",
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
