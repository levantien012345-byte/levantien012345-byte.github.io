import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { nodesInLevel } from "./course";
import { emptyProgress } from "./learn";
import { exchangeFlowers, FLOWER_EXCHANGE_XU, receiveFlower } from "./flowers";
import { ALL_NODE_ICONS, LEVEL_THEMES, nodeIconForTopic } from "./home-themes";
import { VOCAB_PHOTOS, vocabPhoto } from "./vocab-photos";

const read = (file: string) => readFileSync(file, "utf8");

test("v39: Home screen has 7 distinct per-level backgrounds (L1–L7), standalone split-level view, 3D S-curve ribbon, and 18 crisp 3D .webp topic icons", () => {
  const bgs = new Set<string>();
  const solids = new Set<string>();
  for (let lv = 1; lv <= 7; lv++) {
    const theme = LEVEL_THEMES[lv];
    assert.ok(theme, "Missing theme for L" + lv);
    assert.ok(theme.orbs.length >= 4, "L" + lv + " must have volumetric orbs");
    bgs.add(theme.bg);
    solids.add(theme.solid);
  }
  assert.equal(bgs.size, 7, "Every level L1–L7 must have a unique background gradient");
  assert.equal(solids.size, 7, "Every level L1–L7 must have a unique solid background");

  const home = read("src/components/home-screen.tsx");
  assert.ok(home.includes("data-home-3d"));
  assert.ok(home.includes("nodesInLevel(mapLevel)"), "Must render ONLY the currently selected level");
  assert.ok(!home.includes("levelData.map"), "Must NOT concatenate all 7 levels in one scroll container");
  assert.ok(!home.includes("onScroll"), "Must NOT use onScroll React setState");
  assert.ok(home.includes("data-level-pill") && home.includes("data-level-option"), "Must have L1–L7 level switcher");
  assert.ok(home.includes("data-level-section="));
  assert.ok(home.includes("<HomeAdButton />"));
  assert.ok(home.includes("data-xu-pill"));
  assert.ok(home.includes("Ribbon3D"));
  assert.ok(home.includes("data-open-current"));

  assert.equal(ALL_NODE_ICONS.length, 18);
  for (const src of ALL_NODE_ICONS) {
    assert.ok(existsSync("public" + src), "Missing 3D node icon file public" + src);
  }
  assert.equal(nodeIconForTopic("Tổng quan về tiếng Trung", "l1-00"), "/images/nodes/l1-00-modau.webp");
  assert.equal(nodeIconForTopic("Giới thiệu bản thân", "l1-01"), "/images/nodes/l1-01-gioi-thieu-ban-than.webp");
  assert.equal(nodeIconForTopic("Hỏi về nghề nghiệp", "l1-02"), "/images/nodes/l1-02-hoi-ve-nghe-nghiep.webp");
  assert.equal(nodeIconForTopic("Quốc tịch", "l1-03"), "/images/nodes/l1-03-quoc-tich.webp");
  assert.equal(nodeIconForTopic("Bạn mới", "l2-01"), "/images/nodes/l2-01-ban-moi.webp");
  assert.equal(nodeIconForTopic("Ăn trưa", "l2-02"), "/images/nodes/l2-02-an-trua.webp");
  assert.equal(nodeIconForTopic("So sánh", "l2-03"), "/images/nodes/l2-03-so-sanh.webp");
  assert.equal(nodeIconForTopic("Bắt kịp chuyến bay", "l2-04"), "/images/nodes/l2-04-bat-kip-chuyen-bay.webp");
  for (let lv = 1; lv <= 7; lv++) {
    for (const n of nodesInLevel(lv)) {
      const icon = nodeIconForTopic(n.topic.title, n.topic.slug);
      assert.ok(icon.startsWith("/images/nodes/") && icon.endsWith(".webp"), "Every topic must map to a crisp 3D .webp");
    }
  }
});

// Minimal WebP header reader: returns [width, height, isRGB] for VP8 / VP8L / VP8X.
function webpInfo(file: string): { width: number; height: number; rgb: boolean } {
  const b = readFileSync(file);
  const chunk = b.toString("ascii", 12, 16);
  if (chunk === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff, rgb: true };
  if (chunk === "VP8L") {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1, rgb: true };
  }
  if (chunk === "VP8X") return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1, rgb: true };
  return { width: 0, height: 0, rgb: false };
}

test("v45: All 172 L1 words (l1-00..l1-24) and all 208 L2 words (l2-01..l2-24) have 1-to-1 512x512 photo illustrations; L3+ has none yet", () => {
  type Level = { lessons: { id: string; parts: { words?: { id: string }[] }[] }[] };
  const idsOf = (lv: number) => (JSON.parse(read("public/course/level-" + lv + ".json")) as Level).lessons.flatMap((l) => l.parts.flatMap((p) => (p.words ?? []).map((w) => w.id)));
  const l1 = idsOf(1);
  const l2 = idsOf(2);
  assert.equal(l1.length, 172);
  assert.equal(l2.length, 208);
  const ids = [...l1, ...l2];
  assert.deepEqual(Object.keys(VOCAB_PHOTOS).sort(), [...ids].sort());
  assert.equal(Object.keys(VOCAB_PHOTOS).length, 380);
  for (const id of ids) assert.equal(vocabPhoto(id), "/images/vocab/" + id.split("-w")[0] + "/" + id + ".webp");
  for (const id of ids) {
    const p = vocabPhoto(id);
    assert.ok(p, "Missing photo for " + id);
    assert.ok(existsSync("public" + p), "Missing file public" + p);
    const b = readFileSync("public" + p);
    assert.equal(b.toString("ascii", 0, 4), "RIFF", id + " is not RIFF");
    assert.equal(b.toString("ascii", 8, 12), "WEBP", id + " is not WEBP");
    const info = webpInfo("public" + p);
    assert.equal(info.width, 512, id + " width");
    assert.equal(info.height, 512, id + " height");
    assert.ok(info.rgb, id + " must be RGB WebP");
  }
  const l3 = idsOf(3);
  assert.equal(vocabPhoto("l3-01-w1"), null, "L3+ photos are not made yet in v45");
  for (const id of l3) assert.equal(vocabPhoto(id), null, "L3+ word " + id + " must have no photo yet");
  const vocab = read("src/components/vocab-rounds.tsx");
  assert.ok(vocab.includes("vocabPhoto(word)"));
  assert.ok(vocab.includes("data-vocab-photo"));
});

test("v39: Account & Backup card has direct 2-tab switcher (Đăng ký / Liên kết | Đăng nhập) and visible Đăng xuất when linked", () => {
  const card = read("src/components/account-backup-card.tsx");
  assert.ok(card.includes("data-account-tabs"));
  assert.ok(card.includes('text("Đăng ký / Liên kết")'));
  assert.ok(card.includes('text("Đăng nhập")'));
  assert.ok(card.includes("data-account-signout"));
  assert.ok(card.includes('text("Đăng xuất")'));
  assert.ok(!card.includes('useState<"idle" | "link" | "signin">("idle")'));
});

test("v39: Gift Box stores received flowers and exchanges with clean - / + stepper (1 flower = +4 xu)", () => {
  const p = emptyProgress();
  const r1 = receiveFlower(p, { id: "g1", from: "Minh Anh", count: 1, at: 1000 });
  assert.equal(r1.added, 1);
  assert.equal(r1.progress.flowers, 1);
  const dup = receiveFlower(r1.progress, { id: "g1", from: "Minh Anh", count: 1, at: 1001 });
  assert.equal(dup.added, 0);
  const r2 = receiveFlower(r1.progress, { id: "g2", from: "Hoàng Nam", count: 4, at: 2000 });
  assert.equal(r2.progress.flowers, 5);
  assert.equal(r2.progress.xu, 0, "Receiving flowers must NOT auto-convert to xu");

  const ex = exchangeFlowers(r2.progress, 3);
  assert.equal(ex.exchanged, 3);
  assert.equal(ex.gainedXu, 3 * FLOWER_EXCHANGE_XU);
  assert.equal(ex.progress.flowers, 2);
  assert.equal(ex.progress.xu, 12);
  assert.equal(ex.progress.studyXu ?? 0, 0, "Flower xu is kept permanently, not studyXu");

  const sheet = read("src/components/live/gift-box-sheet.tsx");
  assert.ok(sheet.includes("data-flower-stepper"));
  assert.ok(sheet.includes("data-flower-minus"));
  assert.ok(sheet.includes("data-flower-plus"));
  assert.ok(sheet.includes("data-flower-exchange-btn"));
});

test("v39: Group chat flower gifts NEVER show '+4 xu' text anywhere", () => {
  const inbox = read("src/components/live/gift-inbox.tsx");
  assert.ok(!inbox.includes("+{xu} xu"));
  assert.ok(!inbox.includes("+4 xu"));
  assert.ok(!inbox.includes("grantXu"));
  assert.ok(inbox.includes("receiveFlower"));
  assert.ok(inbox.includes("Đã lưu vào Ô quà tặng"));

  const room = read("src/components/live/live-room.tsx");
  assert.ok(!room.includes('kind === "rose" ? "+4 xu"'));
});

test("v39: Unsubscribed study plan views show the room creation & topic unlock note", () => {
  const pkg = read("src/components/package-sheet.tsx");
  assert.ok(pkg.includes("Mua gói học để có thể tạo phòng trò chuyện và mở khóa toàn bộ chủ đề học."));
  assert.ok(pkg.includes("export function UnsubscribedPackageNote"));
  assert.ok(read("src/components/speaking-gate.tsx").includes("UnsubscribedPackageNote"));
  assert.ok(read("src/components/profile-package-card.tsx").includes("UnsubscribedPackageNote"));
  assert.ok(read("src/components/live/live-topics.tsx").includes("UnsubscribedPackageNote"));
});

test("v39: Every new string is translated in all 19 non-Vietnamese languages", () => {
  const load = (files: string[]) => Object.assign({}, ...files.map((f) => JSON.parse(read(f)))) as Record<string, string>;
  const parts: Record<string, number> = { th: 5, ja: 4, ko: 4, id: 3, ms: 3, fil: 4, km: 5, lo: 5, es: 4, fr: 4, de: 3, pt: 3, it: 3, ru: 4, ar: 4, tr: 3, pl: 3, hi: 5 };
  const tables: Record<string, Record<string, string>> = {
    en: load([1, 2, 3, 4].map((n) => "src/i18n/en-parts/en-" + n + ".json")),
  };
  for (const [loc, count] of Object.entries(parts)) {
    tables[loc] = load(Array.from({ length: count }, (_, i) => "public/i18n/" + loc + "-" + (i + 1) + ".json"));
  }
  const keys = [
    "Hoàn thành {n}%",
    "Chủ đề {done}/{total}",
    "Từ vựng {learned}/{total}",
    "MỞ",
    "Đăng ký / Liên kết",
    "Đăng ký & Liên kết",
    "Ô quà tặng",
    "Hoa bạn đã nhận",
    "Chọn số hoa muốn đổi",
    "Đổi {n} hoa → +{xu} xu",
    "{name} đã tặng 1 bông hoa 🌹 cho bạn",
    "Đã lưu vào Ô quà tặng",
    "Mua gói học để có thể tạo phòng trò chuyện và mở khóa toàn bộ chủ đề học.",
  ];
  for (const [loc, table] of Object.entries(tables)) {
    for (const key of keys) {
      assert.ok(table[key] && table[key].trim().length > 0, "Missing " + loc + " translation for " + key);
    }
  }
});
