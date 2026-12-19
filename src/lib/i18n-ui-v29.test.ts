import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { LOCALES, LOCALE_NAMES } from "../i18n";
import { languageLabel } from "../components/language-picker";

// v29: the newer UI (Account & Backup, Study Rank & VIP, live rooms, -5% package offer, avatars) is
// translated in all 16 non-Vietnamese languages, the language picker shows no Vietnamese outside
// Vietnamese, and no Thai lesson text (studio packs, Thai course source, Thai table) keeps Vietnamese words.

const LANGS = ["en", "th", "ar", "de", "es", "fil", "fr", "id", "it", "ja", "km", "ko", "lo", "ms", "pt", "ru"];
const EN = JSON.parse(readFileSync("src/i18n/en.json", "utf8")) as Record<string, string>;

function table(locale: string) {
  if (locale === "en") return EN;
  const merged: Record<string, string> = {};
  for (const n of readdirSync("public/i18n").filter((f) => new RegExp(`^${locale}-\\d+\\.json$`).test(f))) {
    Object.assign(merged, JSON.parse(readFileSync(join("public/i18n", n), "utf8")));
  }
  return merged;
}

const UI_KEYS = [
  // Account & Backup
  "Tài khoản & Sao lưu", "Liên kết email để lưu tiến độ & gói học", "Liên kết Email", "Đăng nhập", "Khôi phục dữ liệu",
  "Xóa tài khoản", "Đăng xuất", "Đồng bộ ngay", "Đã sao lưu", "Chưa đồng bộ", "Đồng bộ gần nhất: {time}", "Xóa tài khoản?",
  "Xóa vĩnh viễn", "Email của bạn", "Mật khẩu (tối thiểu 6 ký tự)", "Lưu & Liên kết", "Đăng nhập & Khôi phục", "Để sau",
  "Email không đúng định dạng.", "Mật khẩu cần ít nhất 6 ký tự.", "Email hoặc mật khẩu chưa đúng.", "Máy chủ sao lưu chưa sẵn sàng.",
  // Study Rank & VIP, profile
  "Hạng học tập & VIP", "VIP {n} · Xem 7 cấp", "VIP tăng theo tổng kim cương đã mua ({spent}đ / {next}đ để lên {label}).",
  "Bạn đã đạt cấp VIP cao nhất (VIP 7).", "Ẩn cấp độ", "Ẩn thời gian học", "Sửa tên", "Lưu", "Điều khoản sử dụng",
  "Bạch Kim", "Lục Bảo", "Kim Cương", "Cao Thủ",
  // Live rooms, gifts, moments
  "Tạo phòng mới", "Tạo phòng ngay", "Bật mic", "Tắt mic", "Ghế nói", "Duyệt: Bật", "Duyệt: Tắt", "{n} người nghe",
  "Đang chờ chủ phòng duyệt...", "Hủy yêu cầu", "Rời phòng?", "Người nghe ({n})", "Tặng quà", "Chặn", "Bẹp!", "cho bạn", "cho {name}",
  "Xem quy định phòng trò chuyện", "Chọn cảm xúc", "Trượt ngón tay để chọn", "Yêu thích", "Thương thương", "Buồn", "Phẫn nộ",
  "{n} phút học", "{h} giờ {m} phút học", "{h} giờ học",
  // Packages and -5% offer
  "Bạn đã có gói học", "Mua gói ưu đãi -5%", "Ưu đãi giảm 5% trong 24 giờ cho cả 3 gói.", "Kết thúc sau", "Phổ biến", "Còn",
  "Mua gói -5%", "Ưu đãi giảm 5% cho cả 3 gói",
  // Avatars
  "Mèo máy", "Mèo lấp lánh", "Mèo áo mưa", "Chim non",
];

const placeholders = (s: string) => (s.match(/\{[a-zA-Z0-9_]+\}/g) ?? []).sort();
// Letters only Vietnamese uses (safe for French/Portuguese, which use â ê ô).
const VI_STRICT = /[ăđơưĂĐƠƯảạẳẵặẩẫậẻẽẹểễệỉĩịỏọổỗộởỡợủũụửữựỷỹỵẢẠẲẴẶẨẪẬẺẼẸỂỄỆỈĨỊỎỌỔỖỘỞỠỢỦŨỤỬỮỰỶỸỴ]/;

test("v29: new UI strings are translated in all 16 non-Vietnamese languages, with placeholders kept", () => {
  for (const locale of LANGS) {
    const rows = table(locale);
    for (const key of UI_KEYS) {
      const value = rows[key];
      assert.ok(typeof value === "string" && value.trim(), `${locale}: missing "${key}"`);
      assert.notEqual(value.trim(), key, `${locale}: "${key}" is still Vietnamese`);
      assert.ok(!VI_STRICT.test(value), `${locale}: "${key}" -> "${value}" still has Vietnamese letters`);
      assert.deepEqual(placeholders(value), placeholders(key), `${locale}: placeholders differ for "${key}"`);
    }
  }
});

test("v29: en.json and src/i18n/en-parts stay in sync", () => {
  const parts: Record<string, string> = {};
  for (const f of readdirSync("src/i18n/en-parts").filter((n) => n.endsWith(".json"))) {
    Object.assign(parts, JSON.parse(readFileSync(join("src/i18n/en-parts", f), "utf8")));
  }
  assert.deepEqual(parts, EN);
});

const LATIN = "A-Za-z\\u00c0-\\u024f\\u1e00-\\u1eff";
// A Latin word (2+ letters, optionally Vietnamese marks) glued to or next to Thai. Single letters
// such as the grammar placeholders "A" / "B" ("วาง A เป็นเกณฑ์") are fine.
const WORD = `[${LATIN}][${LATIN}\u0300-\u036f]+`;
const MIXED_THAI = new RegExp(`[\\u0e00-\\u0e7f]\\s?${WORD}|${WORD}\\s?[\\u0e00-\\u0e7f]`);
const THAI = /[\u0e00-\u0e7f]/;

test("v29: studio packs and Thai course sources have no Thai text with embedded Vietnamese/Latin words", () => {
  const files = [
    ...readdirSync("src/lib").filter((f) => /^studio-pack.*\.ts$/.test(f)).map((f) => join("src/lib", f)),
    ...readdirSync("scripts/course-src/th").filter((f) => f.endsWith(".json")).map((f) => join("scripts/course-src/th", f)),
  ];
  assert.ok(files.length >= 5);
  for (const file of files) {
    const src = readFileSync(file, "utf8");
    const bad: string[] = [];
    if (file.endsWith(".json")) {
      for (const [k, v] of Object.entries(JSON.parse(src) as Record<string, unknown>)) {
        if (typeof v === "string" && THAI.test(v) && (MIXED_THAI.test(v) || VI_STRICT.test(v))) bad.push(`${k} => ${v}`);
      }
    } else {
      for (const m of src.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)) {
        const s = m[1];
        if (THAI.test(s) && (MIXED_THAI.test(s) || VI_STRICT.test(s))) bad.push(s);
      }
    }
    assert.deepEqual(bad.slice(0, 5), [], `${file}: ${bad.length} Thai strings with Vietnamese/Latin words`);
  }
});

test("v29: generated course JSON has no Thai gloss that still contains Vietnamese", () => {
  for (const f of readdirSync("public/course").filter((n) => /^level-\d+\.json$/.test(n))) {
    const bad: string[] = [];
    const walk = (x: unknown, key = "") => {
      if (Array.isArray(x)) x.forEach((v) => walk(v, key));
      else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) walk(v, k);
      else if (typeof x === "string" && key === "th" && VI_STRICT.test(x.replace(/Lê Văn Tiên/g, ""))) bad.push(x);
    };
    walk(JSON.parse(readFileSync(join("public/course", f), "utf8")));
    assert.deepEqual(bad.slice(0, 5), [], `public/course/${f}: ${bad.length} Thai glosses with Vietnamese`);
  }
});

test("v29: translation tables of all 16 non-Vietnamese languages have no leftover Vietnamese words", () => {
  for (const locale of LANGS) {
    const rows = table(locale);
    const bad = Object.entries(rows).filter(([k, v]) => {
      const value = v.replace(/Lê Văn Tiên/g, "");
      if (VI_STRICT.test(value)) return true;
      return v.trim() === k.trim() && /[ăâđêôơư]/.test(k) && !k.includes("Lê Văn Tiên");
    });
    assert.deepEqual(bad.slice(0, 5), [], `${locale}: ${bad.length} leaking entries`);
  }
  const th = table("th");
  const mixedIntros = Object.entries(th).filter(([k, v]) => k.startsWith("Tiểu Lan và An ngồi xuống") && MIXED_THAI.test(v));
  assert.deepEqual(mixedIntros, [], "Thai reading intros still contain Vietnamese lesson titles");
});

test("v29: language picker shows Vietnamese names only when the interface is Vietnamese", () => {
  for (const ui of LOCALES) {
    for (const code of LOCALES) {
      const label = languageLabel(code, ui);
      if (ui === "vi") {
        assert.ok(label === LOCALE_NAMES[code] || label.startsWith(LOCALE_NAMES[code] + " · "), label);
      } else {
        assert.equal(label, LOCALE_NAMES[code], `${ui}: ${code} -> ${label}`);
        // "Tiếng Việt" is Vietnamese's own name; every other option must not carry a Vietnamese name.
        if (code !== "vi") assert.ok(!/Tiếng/.test(label), `${ui}: Vietnamese leaked into ${label}`);
      }
    }
  }
  assert.equal(languageLabel("en", "vi"), "English · Tiếng Anh");
  const picker = readFileSync("src/components/language-picker.tsx", "utf8");
  assert.ok(picker.includes("languageLabel(code, locale)") && picker.includes("languageLabel(locale, locale)"), "picker must pass the UI locale");
});
