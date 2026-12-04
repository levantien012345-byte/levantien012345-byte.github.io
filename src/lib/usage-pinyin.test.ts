import assert from "node:assert/strict";
import test from "node:test";
import { usagePinyinEnabled, usagePinyinPieces, usagePinyinText } from "./usage-pinyin";

test("textbook pinyin is on for level 1 lesson 1 only", () => {
  assert.equal(usagePinyinEnabled("l1-01"), true);
  assert.equal(usagePinyinEnabled("l1-00"), false);
  assert.equal(usagePinyinEnabled("l1-02"), false);
  assert.equal(usagePinyinEnabled("l2-01"), false);
  assert.equal(usagePinyinEnabled(undefined), false);
});

test("a sentence is spaced, capitalized, and keeps dictionary tones", () => {
  assert.equal(usagePinyinText("妈很少骂我。"), "Mā hěn shǎo mà wǒ.");
  assert.equal(usagePinyinText("一个。"), "Yī gè.");
  assert.equal(usagePinyinText("不是。"), "Bù shì.");
  assert.equal(usagePinyinText("不一定。"), "Bù yī dìng.");
});

test("particles take the reading they have in the sentence", () => {
  assert.equal(usagePinyinText("我来了。"), "Wǒ lái le.");
  assert.equal(usagePinyinText("吃了饭。"), "Chī le fàn.");
  assert.equal(usagePinyinText("了解了。"), "Liǎo jiě le.");
  assert.equal(usagePinyinText("跑得很快。"), "Pǎo de hěn kuài.");
  assert.equal(usagePinyinText("得到了。"), "Dé dào le.");
  assert.equal(usagePinyinText("我得去。"), "Wǒ děi qù.");
});

test("level 1 lesson 1 usage sentences", () => {
  const lines: Array<[string, string, string, string[]]> = [
    ["我", "我叫小兰。", "Wǒ jiào xiǎo lán.", ["Wǒ"]],
    ["你", "你叫什么名字？", "Nǐ jiào shén me míng zi?", ["Nǐ"]],
    ["他", "他叫安。", "Tā jiào ān.", ["Tā"]],
    ["她", "她叫明。", "Tā jiào míng.", ["Tā"]],
    ["叫", "我叫小兰。", "Wǒ jiào xiǎo lán.", ["jiào"]],
    ["名字", "我的名字是兰。", "Wǒ de míng zi shì lán.", ["míng", "zi"]],
    ["是", "我是学生。", "Wǒ shì xué sheng.", ["shì"]],
  ];
  for (const [focus, sentence, line, highlighted] of lines) {
    assert.equal(usagePinyinText(sentence, focus), line, sentence);
    assert.deepEqual(usagePinyinPieces(sentence, focus).filter((piece) => piece.highlight).map((piece) => piece.text), highlighted, focus);
  }
});

test("the other level 1 lesson 1 examples use the same readings", () => {
  const lines: Array<[string, string]> = [
    ["我是学生。", "Wǒ shì xué sheng."],
    ["你是学生吗？", "Nǐ shì xué sheng ma?"],
    ["他是学生。", "Tā shì xué sheng."],
    ["她是学生。", "Tā shì xué sheng."],
    ["你叫安吗？", "Nǐ jiào ān ma?"],
    ["你的名字是安。", "Nǐ de míng zi shì ān."],
    ["他是安。", "Tā shì ān."],
  ];
  for (const [sentence, line] of lines) assert.equal(usagePinyinText(sentence), line, sentence);
});
