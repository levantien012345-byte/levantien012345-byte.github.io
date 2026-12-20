import assert from "node:assert/strict";
import test from "node:test";
import { DICTIONARY_COUNTS, translateNameToChinese } from "./chinese-name";

test("chinese-name: dictionary coverage counts meet target", () => {
  assert.ok(DICTIONARY_COUNTS.vietnameseSurnames >= 60, "surnames: " + DICTIONARY_COUNTS.vietnameseSurnames);
  assert.ok(DICTIONARY_COUNTS.vietnameseNames >= 250, "vi names: " + DICTIONARY_COUNTS.vietnameseNames);
  assert.ok(DICTIONARY_COUNTS.internationalNames >= 350, "intl names: " + DICTIONARY_COUNTS.internationalNames);
  assert.ok(DICTIONARY_COUNTS.xinhuaSyllables >= 200, "xinhua syllables: " + DICTIONARY_COUNTS.xinhuaSyllables);
});

test("chinese-name: Vietnamese diacritic precision (never confuse accented pairs)", () => {
  const cases: [string, string, string][] = [
    ["Tiên", "仙", "Xiān"],
    ["Tiến", "进", "Jìn"],
    ["Tiền", "钱", "Qián"],
    ["Thiện", "善", "Shàn"],
    ["Thiên", "天", "Tiān"],
    ["Lê Văn Tiên", "黎文仙", "Lí Wénxiān"],
    ["Thành", "成", "Chéng"],
    ["Thanh", "清", "Qīng"],
    ["Thạnh", "盛", "Shèng"],
    ["Thắng", "胜", "Shèng"],
    ["Thẳng", "直", "Zhí"],
    ["Hùng", "雄", "Xióng"],
    ["Hưng", "兴", "Xīng"],
    ["Hương", "香", "Xiāng"],
    ["Hường", "红", "Hóng"],
    ["Hưởng", "享", "Xiǎng"],
    ["Hướng", "向", "Xiàng"],
    ["Phương", "芳", "Fāng"],
    ["Phượng", "凤", "Fèng"],
    ["Phong", "风", "Fēng"],
    ["Phúc", "福", "Fú"],
    ["Phú", "富", "Fù"],
    ["Phát", "发", "Fā"],
    ["Hòa", "和", "Hé"],
    ["Hoà", "和", "Hé"],
    ["Hoa", "花", "Huā"],
    ["Hoàng", "黄", "Huáng"],
    ["Huỳnh", "黄", "Huáng"],
    ["Huy", "辉", "Huī"],
    ["Hải", "海", "Hǎi"],
    ["Hà", "河", "Hé"],
    ["Hà Văn Minh", "何文明", "Hé Wénmíng"],
    ["Minh", "明", "Míng"],
    ["Lan", "兰", "Lán"],
    ["An", "安", "Ān"],
    ["Ân", "恩", "Ēn"],
    ["Anh", "英", "Yīng"],
    ["Ánh", "映", "Yìng"],
    ["Tuấn", "俊", "Jùn"],
    ["Tuân", "遵", "Zūn"],
    ["Tú", "秀", "Xiù"],
    ["Tùng", "松", "Sōng"],
    ["Nguyễn Thị Lan", "阮氏兰", "Ruǎn Shìlán"],
    ["Trần Quốc Bảo", "陈国宝", "Chén Guóbǎo"],
  ];

  for (const [input, hanzi, pinyin] of cases) {
    const r = translateNameToChinese(input, "vi");
    assert.equal(r.hanzi, hanzi, input + " hanzi");
    assert.equal(r.pinyin, pinyin, input + " pinyin");
    assert.equal(r.source, "dictionary", input + " source");
  }

  // Exact Vietnamese name works even when locale is omitted or en
  assert.equal(translateNameToChinese("Tiên").hanzi, "仙");
  assert.equal(translateNameToChinese("Tiến").hanzi, "进");
  assert.equal(translateNameToChinese("Lê Văn Tiên", "en").hanzi, "黎文仙");

  // Unaccented Vietnamese in vi locale
  const unacc = translateNameToChinese("Le Van Tien", "vi");
  assert.equal(unacc.hanzi, "黎文仙");
  assert.equal(unacc.pinyin, "Lí Wénxiān");
});

test("chinese-name: official Xinhua international names across all 20 languages", () => {
  const cases: [string, string, string, string][] = [
    // English
    ["David", "en", "大卫", "Dàwèi"],
    ["Anna", "en", "安娜", "Ānnà"],
    ["John", "en", "约翰", "Yuēhàn"],
    ["Michael", "en", "迈克尔", "Màikè'ěr"],
    ["Emily", "en", "艾米丽", "Àimǐlì"],
    // Spanish / Portuguese / Italian / French / German
    ["Carlos", "es", "卡洛斯", "Kǎluòsī"],
    ["José", "es", "何塞", "Hésāi"],
    ["João", "pt", "若昂", "Ruò'áng"],
    ["Marco", "it", "马可", "Mǎkě"],
    ["Pierre", "fr", "皮埃尔", "Pí'āi'ěr"],
    ["Hans", "de", "汉斯", "Hànsī"],
    // Russian (Latin + Cyrillic)
    ["Ivan", "ru", "伊万", "Yīwàn"],
    ["Иван", "ru", "伊万", "Yīwàn"],
    ["Дмитрий", "ru", "德米特里", "Démǐtèlǐ"],
    ["Анастасия", "ru", "阿纳斯塔西娅", "Ānàsītǎxīyà"],
    // Arabic (Latin + Arabic script)
    ["Ali", "ar", "阿里", "Ālǐ"],
    ["علي", "ar", "阿里", "Ālǐ"],
    ["محمد", "ar", "穆罕默德", "Mùhǎnmòdé"],
    ["فاطمة", "ar", "法蒂玛", "Fǎdìmǎ"],
    // Turkish
    ["Ahmet", "tr", "艾哈迈德", "Àihāmàidé"],
    ["Ayşe", "tr", "艾谢", "Àixiè"],
    ["Zeynep", "tr", "泽伊内普", "Zéyīnèipǔ"],
    // Polish
    ["Jan", "pl", "扬", "Yáng"],
    ["Paweł", "pl", "帕维尔", "Pàwéi'ěr"],
    ["Zofia", "pl", "索菲亚", "Suǒfēiyà"],
    // Hindi (Latin + Devanagari)
    ["Raj", "hi", "拉吉", "Lājí"],
    ["राज", "hi", "拉吉", "Lājí"],
    ["प्रिया", "hi", "普里娅", "Pǔlǐyà"],
    // Japanese (Romaji + Hiragana)
    ["Sakura", "ja", "樱", "Yīng"],
    ["さくら", "ja", "樱", "Yīng"],
    ["Kenji", "ja", "健二", "Jiàn'èr"],
    // Korean (Romanized + Hangul)
    ["Minjun", "ko", "敏俊", "Mǐnjùn"],
    ["민준", "ko", "敏俊", "Mǐnjùn"],
    ["Kim Minjun", "ko", "金敏俊", "Jīn Mǐnjùn"],
    // Thai (Romanized + Thai script)
    ["Somchai", "th", "颂猜", "Sòngcāi"],
    ["สมชาย", "th", "颂猜", "Sòngcāi"],
    // Indonesian / Malay / Filipino
    ["Budi", "id", "布迪", "Bùdí"],
    ["Aisyah", "ms", "艾莎", "Àishā"],
    ["Angelo", "fil", "安杰洛", "Ānjiéluò"],
    // Khmer / Lao
    ["Sokha", "km", "索卡", "Suǒkǎ"],
    ["សុខា", "km", "索卡", "Suǒkǎ"],
    ["Somphone", "lo", "颂蓬", "Sòngpéng"],
    ["ສົມພອນ", "lo", "颂蓬", "Sòngpéng"],
  ];

  for (const [input, locale, hanzi, pinyin] of cases) {
    const r = translateNameToChinese(input, locale);
    assert.equal(r.hanzi, hanzi, input + " (" + locale + ") hanzi");
    assert.equal(r.pinyin, pinyin, input + " (" + locale + ") pinyin");
    assert.equal(r.source, "dictionary", input + " source");
  }
});

test("chinese-name: already-Chinese (Hanzi) input is preserved intact", () => {
  const r1 = translateNameToChinese("仙", "vi");
  assert.equal(r1.hanzi, "仙");
  assert.equal(r1.pinyin, "Xiān");
  assert.equal(r1.source, "native");

  const r2 = translateNameToChinese("黎文仙", "vi");
  assert.equal(r2.hanzi, "黎文仙");
  assert.equal(r2.pinyin, "Lí Wénxiān");
  assert.equal(r2.source, "native");

  const r3 = translateNameToChinese("王明", "en");
  assert.equal(r3.hanzi, "王明");
  assert.equal(r3.pinyin, "Wáng Míng");
  assert.equal(r3.source, "native");
});

test("chinese-name: unlisted uncommon names across scripts transliterate cleanly to valid Hanzi + toned Pinyin", () => {
  const unlisted: [string, string][] = [
    ["Zorblax", "en"],
    ["Kamilia", "pl"],
    ["Серёжа", "ru"],
    ["منصور", "ar"],
    ["सिद्धार्थ", "hi"],
    ["지민호", "ko"],
    ["かなこ", "ja"],
    ["ธนพล", "th"],
    ["សុវណ្ណ", "km"],
    ["ສຸກສັນ", "lo"],
  ];

  const cjkRe = /^[\u3400-\u9fff·]+$/;
  for (const [name, locale] of unlisted) {
    const r = translateNameToChinese(name, locale);
    assert.ok(r.hanzi.length >= 1, name + " hanzi non-empty");
    assert.ok(cjkRe.test(r.hanzi), name + " valid CJK: " + r.hanzi);
    assert.ok(r.pinyin.length >= 1, name + " pinyin non-empty: " + r.pinyin);
    assert.equal(r.source, "phonetic", name + " source");
  }
});
