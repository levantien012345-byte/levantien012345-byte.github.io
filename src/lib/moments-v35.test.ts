import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { LOCALES } from "../i18n";
import { NOTIF_REACTION_LABEL, commentPreview, notificationLine, notificationHref, type AppNotification } from "./live/social-logic";

const base = (extra: Partial<AppNotification>): AppNotification => ({ id: "n1", type: "like", from: "u2", name: "Aaa", face: "panda", at: 1, pid: "p1", ...extra });

test("v35: reaction notifications name the exact reaction and photo vs text post", () => {
  const love = notificationLine(base({ reaction: "love", hasPhoto: true }), "banner");
  assert.equal(love.template, "{name} vừa thả {reaction} vào ảnh của bạn");
  assert.equal(love.vars.reaction, "Yêu thích");
  assert.equal(love.vars.reactionKey, NOTIF_REACTION_LABEL.love);
  assert.equal(love.reaction?.emoji, "❤️");
  const haha = notificationLine(base({ reaction: "haha", hasPhoto: false }));
  assert.equal(haha.template, "{name} đã thả {reaction} vào bài viết của bạn");
  assert.equal(haha.reaction?.emoji, "😆");
  for (const id of ["like", "love", "care", "haha", "wow", "sad", "angry"] as const) {
    assert.equal(notificationLine(base({ reaction: id })).reaction?.id, id);
  }
});

test("v35: older like notifications without reaction fall back to 👍 Thích", () => {
  const old = notificationLine(base({}));
  assert.equal(old.reaction?.id, "like");
  assert.equal(old.reaction?.emoji, "👍");
  assert.equal(old.template, "{name} đã thả {reaction} vào bài viết của bạn");
  const oldComment = notificationLine(base({ type: "comment" }));
  assert.equal(oldComment.template, "{name} đã bình luận bài Khoảnh khắc của bạn");
});

test("v35: comment notifications show a short preview", () => {
  const line = notificationLine(base({ type: "comment", commentText: "Đẹp quá bạn ơi!" }));
  assert.equal(line.template, "{name} đã bình luận: “{text}”");
  assert.equal(line.vars.text, "Đẹp quá bạn ơi!");
  const long = commentPreview("a".repeat(200));
  assert.ok([...long].length <= 80);
  assert.ok(long.endsWith("…"));
  assert.equal(commentPreview("  xin   chào \n bạn "), "xin chào bạn");
  assert.equal(notificationHref(base({ type: "comment" })), "/tro-chuyen/khoanh-khac/?post=p1");
});

test("v35: rules allow the new optional notification fields", () => {
  const rules = JSON.parse(readFileSync("firebase/database.rules.json", "utf8"));
  const nid = rules.rules.notifications.$to.$nid;
  assert.ok(nid.reaction && nid.hasPhoto && nid.commentText);
  assert.match(nid.commentText[".validate"], /<= 80/);
});

test("v35: My Moments re-reads a post before changing visibility or deleting, and lists all three visibilities", () => {
  const social = readFileSync("src/lib/live/social.ts", "utf8");
  assert.match(social, /watchMyMoments/);
  assert.match(social, /moments\/all/);
  assert.match(social, /freshOwnMoment/);
  const ui = readFileSync("src/components/my-moments.tsx", "utf8");
  assert.match(ui, /freshOwnMoment\(post\)/);
  assert.match(ui, /setVisibility\(fresh, vis\)/);
  assert.match(ui, /deleteMoment\(fresh\)/);
  assert.match(readFileSync("src/components/profile-screen.tsx", "utf8"), /<MyMomentsCard \/>/);
});

const NEW_KEYS = [
  "{name} vừa thả {reaction} vào ảnh của bạn", "{name} đã thả {reaction} vào ảnh của bạn",
  "{name} vừa thả {reaction} vào bài viết của bạn", "{name} đã thả {reaction} vào bài viết của bạn",
  "{name} đã bình luận: “{text}”", "Vừa xong", "Chạm để xem bài viết", "Xem →", "Đóng thông báo", "Thông báo tương tác",
  "Khoảnh khắc của tôi", "Xem lại bài đã đăng · đổi quyền xem hoặc gỡ bài", "Xem lại 1 bài đã đăng · đổi quyền xem hoặc gỡ bài",
  "Xem lại {n} bài đã đăng · đổi quyền xem hoặc gỡ bài", "Bạn chưa đăng bài nào · đăng khoảnh khắc đầu tiên nhé!", "1 bài", "{n} bài",
  "Chưa kết nối được. Kiểm tra mạng rồi thử lại nhé.", "Bạn chưa đăng Khoảnh khắc nào.",
  "Đăng ảnh hoặc vài dòng để lưu lại khoảnh khắc học tiếng Trung của bạn.", "Đăng khoảnh khắc đầu tiên", "Hôm nay · {time}",
  "{n} ngày trước", "Xem bài viết", "Chỉ mình bạn nhìn thấy bài này", "1 bình luận", "{n} bình luận",
  "Chưa có lượt cảm xúc hay bình luận", "Xóa bài này?", "Bài sẽ bị gỡ khỏi Khoảnh khắc và không xem lại được.", "Gỡ / Xóa bài", "Đổi quyền xem",
  ...Object.values(NOTIF_REACTION_LABEL),
];

function table(locale: string) {
  if (locale === "en") return JSON.parse(readFileSync("src/i18n/en.json", "utf8")) as Record<string, string>;
  const merged: Record<string, string> = {};
  for (const f of readdirSync("public/i18n").filter((f) => new RegExp("^" + locale + "-\\d+\\.json$").test(f))) {
    Object.assign(merged, JSON.parse(readFileSync(join("public/i18n", f), "utf8")));
  }
  return merged;
}
const placeholders = (s: string) => (s.match(/\{[a-zA-Z0-9_]+\}/g) ?? []).sort();
const VI_STRICT = /[ăđơưĂĐƠƯảạẳẵặẩẫậẻẽẹểễệỉĩịỏọổỗộởỡợủũụửữựỷỹỵẢẠẲẴẶẨẪẬẺẼẸỂỄỆỈĨỊỎỌỔỖỘỞỠỢỦŨỤỬỮỰỶỸỴ]/;

test("v35: every new Moments string is translated in all 19 non-Vietnamese languages", () => {
  const others = LOCALES.filter((l) => l !== "vi");
  assert.equal(others.length, 19);
  for (const locale of others) {
    const rows = table(locale);
    for (const key of NEW_KEYS) {
      const value = rows[key];
      assert.ok(typeof value === "string" && value.trim(), locale + ': missing "' + key + '"');
      assert.notEqual(value.trim(), key, locale + ': "' + key + '" is still Vietnamese');
      assert.ok(!VI_STRICT.test(value), locale + ': "' + key + '" -> "' + value + '" still has Vietnamese letters');
      assert.deepEqual(placeholders(value), placeholders(key), locale + ': placeholders differ for "' + key + '"');
    }
  }
  // the English table used at runtime is the split parts
  const parts = Object.assign({}, ...[1, 2, 3, 4].map((n) => JSON.parse(readFileSync("src/i18n/en-parts/en-" + n + ".json", "utf8"))));
  for (const key of NEW_KEYS) assert.equal(parts[key], table("en")[key], "en-parts missing " + key);
});

test("v35 compact toast: queue keeps one bar, newest first, deduped by id", async () => {
  const { mergeToastQueue, toastMoreCount } = await import("./live/social-logic");
  const n = (id: string, at: number) => base({ id, at });
  let q = mergeToastQueue([], [n("a", 10)]);
  assert.deepEqual(q.map((x) => x.id), ["a"]);
  assert.equal(toastMoreCount(q), 0); // single: tap opens the post
  q = mergeToastQueue(q, [n("b", 20), n("c", 30)]);
  assert.deepEqual(q.map((x) => x.id), ["c", "b", "a"]); // newest first
  assert.equal(toastMoreCount(q), 2); // badge "+2"
  q = mergeToastQueue(q, [n("b", 20), n("d", 25)]);
  assert.deepEqual(q.map((x) => x.id), ["c", "d", "b", "a"]); // duplicate "b" ignored
  assert.equal(toastMoreCount([]), 0);
  const ui = readFileSync("src/components/moments-toast.tsx", "utf8");
  assert.match(ui, /toast-more|data-toast-more/);
  assert.match(ui, /\+\{count - 1\}/);
  assert.match(ui, /if \(multi\) setExpanded/);
  assert.match(ui, /truncate text-\[13px\]/);
  assert.doesNotMatch(ui, /Chạm để xem bài viết/);
});

test("v35 compact toast: new short labels are translated in all 19 non-Vietnamese languages", () => {
  for (const locale of LOCALES.filter((l) => l !== "vi")) {
    const rows = table(locale);
    for (const key of ["Xem", "{n} thông báo mới"]) {
      const value = rows[key];
      assert.ok(typeof value === "string" && value.trim(), locale + ': missing "' + key + '"');
      assert.notEqual(value.trim(), key);
      assert.ok(!VI_STRICT.test(value), locale + ': "' + key + '" still Vietnamese');
      assert.deepEqual(placeholders(value), placeholders(key));
    }
  }
});
