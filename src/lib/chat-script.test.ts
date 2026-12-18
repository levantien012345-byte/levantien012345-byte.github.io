import assert from "node:assert/strict";
import test from "node:test";
import { CHAT_TOPICS, topicById } from "./chat-script";
import * as chatScript from "./chat-script";

test("chat topics are scripted rooms with lines and hints", () => {
  assert.ok(CHAT_TOPICS.length >= 12);
  const ids = new Set(CHAT_TOPICS.map((topic) => topic.id));
  assert.equal(ids.size, CHAT_TOPICS.length);
  for (const topic of CHAT_TOPICS) {
    assert.ok(topic.lines.length >= 4 && topic.lines.length <= 6, topic.id);
    assert.equal(topic.hints.length, 3, topic.id);
    for (const row of [topic, ...topic.lines, ...topic.hints]) {
      assert.ok(row.hanzi.length > 0 && row.pinyin.length > 0 && row.vi.length > 0 && row.th.length > 0);
    }
  }
  assert.ok(topicById("du-lich")?.hanzi.includes("旅行"));
  assert.ok(topicById("tien")?.vi.includes("Tiền"));
  assert.ok(topicById("giao-thong")?.hanzi.includes("公共交通"));
  assert.ok(topicById("loc-dep")?.hanzi.includes("滤镜"));
});

test("no simulated chat partners, word-guess game or sample Khoảnh khắc posts are left", () => {
  const exported = Object.keys(chatScript);
  for (const name of ["PARTNERS", "GUESS_WORDS", "MOMENT_POSTS", "DM_OPENERS", "DM_REPLIES", "partnersFor", "partnerById", "simulatedOnline", "customScript", "guessHit"]) {
    assert.equal(exported.includes(name), false, name);
  }
});
