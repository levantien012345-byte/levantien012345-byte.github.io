import assert from "node:assert/strict";
import test from "node:test";
import { cleanName, cleanText, hasProfanity } from "./moderation";

test("masks Vietnamese, English, Thai and Chinese profanity", () => {
  assert.equal(cleanText("đụ má mày").masked, true);
  assert.equal(cleanText("what the FUCK").text, "what the ***");
  assert.equal(cleanText("f.u.c.k you").masked, true);
  assert.equal(cleanText("vcl luôn").text.startsWith("***"), true);
  assert.equal(hasProfanity("ไอ้เหี้ย"), true);
  assert.equal(hasProfanity("你这个傻逼"), true);
});

test("ordinary words stay", () => {
  for (const ok of ["Tôi đeo kính", "lon bia", "con cá", "我们去操场吧", "Xin chào, 你好!", "class", "Scunthorpe is a town", "hello cocoa"]) {
    assert.equal(hasProfanity(ok), false, ok);
  }
});

test("links are masked", () => {
  assert.equal(cleanText("vào www.example.com nha").masked, true);
  assert.equal(cleanText("https://x.y/z").masked, true);
});

test("names", () => {
  assert.equal(cleanName("  Tiên  "), "Tiên");
  assert.equal(cleanName("bitch"), null);
  assert.equal(cleanName(""), null);
  assert.equal([...(cleanName("a".repeat(40)) ?? "")].length, 20);
});
