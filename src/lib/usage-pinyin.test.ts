import assert from "node:assert/strict";
import test from "node:test";
import { usagePinyinEnabled, usagePinyinPieces, usagePinyinText } from "./usage-pinyin";

test("textbook pinyin is on for every lesson in levels 1 to 7", () => {
  assert.equal(usagePinyinEnabled("l1-00"), true);
  assert.equal(usagePinyinEnabled("l1-01"), true);
  assert.equal(usagePinyinEnabled("l2-24"), true);
  assert.equal(usagePinyinEnabled("l3-01"), true);
  assert.equal(usagePinyinEnabled("l3-18"), true);
  assert.equal(usagePinyinEnabled("l4-24"), true);
  assert.equal(usagePinyinEnabled("l5-01"), true);
  assert.equal(usagePinyinEnabled("l6-12"), true);
  assert.equal(usagePinyinEnabled("l7-24"), true);
  assert.equal(usagePinyinEnabled("l8-01"), false);
  assert.equal(usagePinyinEnabled(undefined), false);
});

test("a sentence is spaced, capitalized, and keeps dictionary tones", () => {
  assert.equal(usagePinyinText("妈很少骂我。"), "Mā hěn shǎo mà wǒ.");
  assert.equal(usagePinyinText("一个。"), "Yī ge.");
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

test("polyphones and neutral tones follow the sentence, not the bare character", () => {
  assert.equal(usagePinyinText("你们班谁最高？"), "Nǐ men bān shéi zuì gāo?");
  assert.equal(usagePinyinText("我今天没有空。"), "Wǒ jīn tiān méi yǒu kòng.");
  assert.equal(usagePinyinText("我今天才慢慢明白年假。"), "Wǒ jīn tiān cái màn màn míng bai nián jià.");
  assert.equal(usagePinyinText("小兰把补觉解释得很具体。"), "Xiǎo lán bǎ bǔ jiào jiě shì de hěn jù tǐ.");
  assert.equal(usagePinyinText("请你用得分再说得清楚些。"), "Qǐng nǐ yòng dé fēn zài shuō de qīng chu xiē.");
  assert.equal(usagePinyinText("老师去过越南。"), "Lǎo shī qù guo yuè nán.");
  assert.equal(usagePinyinText("周末好好放松。"), "Zhōu mò hǎo hāo fàng sōng.");
  assert.equal(usagePinyinText("这个房子多少钱？"), "Zhè ge fáng zi duō shao qián?");
  assert.equal(usagePinyinText("护照和登机牌在这儿。"), "Hù zhào hé dēng jī pái zài zhè er.");
  assert.equal(usagePinyinText("老师让大家一定记住儿子。"), "Lǎo shī ràng dà jiā yī dìng jì zhù ér zi.");
  assert.equal(usagePinyinText("我今天才慢慢明白女儿。"), "Wǒ jīn tiān cái màn màn míng bai nǚ ér.");
  assert.equal(usagePinyinText("水在杯子里。"), "Shuǐ zài bēi zi li.");
  assert.equal(usagePinyinText("你去哪里？"), "Nǐ qù nǎ lǐ?");
  assert.equal(usagePinyinText("我们讨论阿里巴巴的时候很认真。"), "Wǒ men tǎo lùn ā lǐ bā bā de shí hou hěn rèn zhēn.");
  assert.equal(usagePinyinText("我不知道地址。"), "Wǒ bù zhī dao dì zhǐ.");
  assert.equal(usagePinyinText("老师让大家一定记住亲子。"), "Lǎo shī ràng dà jiā yī dìng jì zhù qīn zǐ.");
  const holiday = usagePinyinPieces("我今天才慢慢明白年假。", "年假").filter((piece) => piece.highlight).map((piece) => piece.text);
  assert.deepEqual(holiday, ["nián", "jià"]);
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
