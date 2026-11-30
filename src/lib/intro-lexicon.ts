export type IntroGloss = {
  hanzi: string;
  pinyin: string;
  pos: string;
  vi: string;
  th: string;
  inSentence: string;
  usage: string;
  examples: { hanzi: string; pinyin: string; vi: string }[];
};

export const INTRO_LEXICON: IntroGloss[] = [
  {
    hanzi: "妈妈",
    pinyin: "māma",
    pos: "danh từ",
    vi: "mẹ",
    th: "แม่",
    inSentence: "Cách gọi mẹ thân mật, đủ hai chữ.",
    usage: "Dùng khi nói với mẹ hoặc kể về mẹ. Lịch sự hơn khi gọi một tiếng 妈.",
    examples: [
      { hanzi: "妈妈在家。", pinyin: "Māma zài jiā.", vi: "Mẹ ở nhà." },
      { hanzi: "我爱妈妈。", pinyin: "Wǒ ài māma.", vi: "Tôi yêu mẹ." },
    ],
  },
  {
    hanzi: "早饭",
    pinyin: "zǎofàn",
    pos: "danh từ",
    vi: "cơm sáng",
    th: "ข้าวเช้า",
    inSentence: "Bữa ăn buổi sáng.",
    usage: "Đứng sau 吃 hoặc làm chủ ngữ khi nói bữa sáng xong.",
    examples: [
      { hanzi: "吃早饭了吗？", pinyin: "Chī zǎofàn le ma?", vi: "Ăn sáng chưa?" },
      { hanzi: "早饭很好。", pinyin: "Zǎofàn hěn hǎo.", vi: "Cơm sáng ngon." },
    ],
  },
  {
    hanzi: "楼下",
    pinyin: "lóuxià",
    pos: "danh từ",
    vi: "dưới lầu",
    th: "ข้างล่าง",
    inSentence: "Nơi mẹ đang đứng đợi.",
    usage: "Chỉ tầng dưới hoặc chân cầu thang.",
    examples: [
      { hanzi: "我在楼下。", pinyin: "Wǒ zài lóuxià.", vi: "Tôi ở dưới lầu." },
      { hanzi: "下楼吧。", pinyin: "Xià lóu ba.", vi: "Xuống lầu đi." },
    ],
  },
  {
    hanzi: "小孩",
    pinyin: "xiǎohái",
    pos: "danh từ",
    vi: "trẻ con",
    th: "เด็ก",
    inSentence: "Người mẹ dắt đi xem ngựa.",
    usage: "Chỉ trẻ em trong lời nói hàng ngày.",
    examples: [
      { hanzi: "小孩在玩。", pinyin: "Xiǎohái zài wán.", vi: "Trẻ con đang chơi." },
      { hanzi: "这是小孩。", pinyin: "Zhè shì xiǎohái.", vi: "Đây là trẻ con." },
    ],
  },
  {
    hanzi: "休息",
    pinyin: "xiūxi",
    pos: "động từ",
    vi: "nghỉ ngơi",
    th: "พักผ่อน",
    inSentence: "Lời khuyên khi tay bị tê.",
    usage: "Nghỉ một lúc. Thường đi với 一下.",
    examples: [
      { hanzi: "休息一下。", pinyin: "Xiūxi yíxià.", vi: "Nghỉ một chút." },
      { hanzi: "我想休息。", pinyin: "Wǒ xiǎng xiūxi.", vi: "Tôi muốn nghỉ." },
    ],
  },
  {
    hanzi: "一下",
    pinyin: "yíxià",
    pos: "lượng từ",
    vi: "một chút",
    th: "สักครู่",
    inSentence: "Rút ngắn hành động nghỉ.",
    usage: "Đứng sau động từ: làm một chút.",
    examples: [
      { hanzi: "等一下。", pinyin: "Děng yíxià.", vi: "Đợi một chút." },
      { hanzi: "看一下。", pinyin: "Kàn yíxià.", vi: "Xem một chút." },
    ],
  },
  {
    hanzi: "很少",
    pinyin: "hěn shǎo",
    pos: "phó từ",
    vi: "hiếm khi",
    th: "นาน ๆ ครั้ง",
    inSentence: "Mẹ hầu như không mắng.",
    usage: "Đứng trước động từ để nói việc ít xảy ra.",
    examples: [
      { hanzi: "我很少迟到。", pinyin: "Wǒ hěn shǎo chídào.", vi: "Tôi hiếm khi trễ." },
      { hanzi: "他很少说。", pinyin: "Tā hěn shǎo shuō.", vi: "Anh ấy hiếm khi nói." },
    ],
  },
  {
    hanzi: "妈",
    pinyin: "mā",
    pos: "danh từ",
    vi: "mẹ",
    th: "แม่",
    inSentence: "Người được gọi hoặc đang làm việc trong câu.",
    usage: "Gọi mẹ hoặc nói về mẹ. Thanh 1, kéo dài và cao.",
    examples: [
      { hanzi: "妈，我回来了。", pinyin: "Mā, wǒ huílái le.", vi: "Mẹ ơi, con về rồi." },
      { hanzi: "妈在做饭。", pinyin: "Mā zài zuòfàn.", vi: "Mẹ đang nấu cơm." },
      { hanzi: "这是我妈。", pinyin: "Zhè shì wǒ mā.", vi: "Đây là mẹ tôi." },
    ],
  },
  {
    hanzi: "麻",
    pinyin: "má",
    pos: "tính từ",
    vi: "tê",
    th: "ชา",
    inSentence: "Cảm giác tê ở tay hoặc chân.",
    usage: "Đứng sau bộ phận cơ thể: 手麻, 腿麻. Thanh 2, đi lên.",
    examples: [
      { hanzi: "我的手麻。", pinyin: "Wǒ de shǒu má.", vi: "Tay tôi tê." },
      { hanzi: "腿有点儿麻。", pinyin: "Tuǐ yǒudiǎnr má.", vi: "Chân hơi tê." },
      { hanzi: "坐久了就麻。", pinyin: "Zuò jiǔ le jiù má.", vi: "Ngồi lâu là tê." },
    ],
  },
  {
    hanzi: "马",
    pinyin: "mǎ",
    pos: "danh từ",
    vi: "ngựa",
    th: "ม้า",
    inSentence: "Con vật được xem hoặc bị mắng.",
    usage: "Đếm bằng 匹: 一匹马. Thanh 3, hạ rồi nâng.",
    examples: [
      { hanzi: "那是一匹马。", pinyin: "Nà shì yì pǐ mǎ.", vi: "Kia là một con ngựa." },
      { hanzi: "马在跑。", pinyin: "Mǎ zài pǎo.", vi: "Ngựa đang chạy." },
      { hanzi: "小孩喜欢马。", pinyin: "Xiǎohái xǐhuan mǎ.", vi: "Trẻ con thích ngựa." },
    ],
  },
  {
    hanzi: "骂",
    pinyin: "mà",
    pos: "động từ",
    vi: "mắng",
    th: "ด่า",
    inSentence: "Hành động la rầy bằng lời.",
    usage: "骂 + người hoặc con vật. Thanh 4, xuống nhanh.",
    examples: [
      { hanzi: "不要骂人。", pinyin: "Búyào mà rén.", vi: "Đừng mắng người." },
      { hanzi: "他骂了马。", pinyin: "Tā mà le mǎ.", vi: "Anh ấy mắng con ngựa." },
      { hanzi: "妈妈不骂我。", pinyin: "Māma bú mà wǒ.", vi: "Mẹ không mắng tôi." },
    ],
  },
  { hanzi: "说", pinyin: "shuō", pos: "động từ", vi: "nói", th: "พูด", inSentence: "Động từ dẫn lời mẹ nói.", usage: "说 + nội dung.", examples: [{ hanzi: "你说吧。", pinyin: "Nǐ shuō ba.", vi: "Bạn nói đi." }, { hanzi: "妈妈说好。", pinyin: "Māma shuō hǎo.", vi: "Mẹ nói được." }] },
  { hanzi: "手", pinyin: "shǒu", pos: "danh từ", vi: "tay", th: "มือ", inSentence: "Bộ phận bị tê.", usage: "手 đứng trước 麻 khi tay tê.", examples: [{ hanzi: "我的手。", pinyin: "Wǒ de shǒu.", vi: "Tay tôi." }, { hanzi: "手不麻了。", pinyin: "Shǒu bù má le.", vi: "Tay hết tê rồi." }] },
  { hanzi: "他", pinyin: "tā", pos: "đại từ", vi: "anh ấy", th: "เขา", inSentence: "Người thực hiện hành động mắng.", usage: "Chủ ngữ chỉ người nam hoặc người nói chung.", examples: [{ hanzi: "他来了。", pinyin: "Tā lái le.", vi: "Anh ấy đến rồi." }, { hanzi: "他看马。", pinyin: "Tā kàn mǎ.", vi: "Anh ấy xem ngựa." }] },
  { hanzi: "好", pinyin: "hǎo", pos: "tính từ", vi: "tốt, xong", th: "ดี", inSentence: "Báo cơm sáng đã xong.", usage: "好了 nghĩa là xong rồi.", examples: [{ hanzi: "好了。", pinyin: "Hǎo le.", vi: "Xong rồi." }, { hanzi: "很好。", pinyin: "Hěn hǎo.", vi: "Tốt lắm." }] },
  { hanzi: "了", pinyin: "le", pos: "trợ từ", vi: "rồi", th: "แล้ว", inSentence: "Đánh dấu việc đã xảy ra.", usage: "Đứng sau động từ hoặc cuối câu.", examples: [{ hanzi: "吃了。", pinyin: "Chī le.", vi: "Ăn rồi." }, { hanzi: "好了。", pinyin: "Hǎo le.", vi: "Xong rồi." }] },
  { hanzi: "在", pinyin: "zài", pos: "giới từ", vi: "ở", th: "อยู่", inSentence: "Chỉ nơi mẹ đang đứng.", usage: "在 + nơi chốn.", examples: [{ hanzi: "我在家。", pinyin: "Wǒ zài jiā.", vi: "Tôi ở nhà." }, { hanzi: "书在桌上。", pinyin: "Shū zài zhuō shàng.", vi: "Sách ở trên bàn." }] },
  { hanzi: "等", pinyin: "děng", pos: "động từ", vi: "đợi", th: "รอ", inSentence: "Mẹ đợi người nói.", usage: "等 + người.", examples: [{ hanzi: "等我。", pinyin: "Děng wǒ.", vi: "Đợi tôi." }, { hanzi: "你等一下。", pinyin: "Nǐ děng yíxià.", vi: "Bạn đợi một chút." }] },
  { hanzi: "我", pinyin: "wǒ", pos: "đại từ", vi: "tôi", th: "ฉัน", inSentence: "Người mẹ đang đợi hoặc bị mắng.", usage: "Chủ ngữ hoặc tân ngữ chỉ bản thân.", examples: [{ hanzi: "我是学生。", pinyin: "Wǒ shì xuésheng.", vi: "Tôi là học sinh." }, { hanzi: "妈妈等我。", pinyin: "Māma děng wǒ.", vi: "Mẹ đợi tôi." }] },
  { hanzi: "不", pinyin: "bù", pos: "phó từ", vi: "không", th: "ไม่", inSentence: "Phủ định động từ.", usage: "Đứng ngay trước động từ hoặc tính từ.", examples: [{ hanzi: "不吃。", pinyin: "Bù chī.", vi: "Không ăn." }, { hanzi: "不好。", pinyin: "Bù hǎo.", vi: "Không tốt." }] },
  { hanzi: "吃", pinyin: "chī", pos: "động từ", vi: "ăn", th: "กิน", inSentence: "Hành động mẹ không làm với món quá tê.", usage: "吃 + thức ăn.", examples: [{ hanzi: "吃饭。", pinyin: "Chī fàn.", vi: "Ăn cơm." }, { hanzi: "我不吃。", pinyin: "Wǒ bù chī.", vi: "Tôi không ăn." }] },
  { hanzi: "太", pinyin: "tài", pos: "phó từ", vi: "quá", th: "เกินไป", inSentence: "Nhấn độ tê quá mức.", usage: "太 + tính từ.", examples: [{ hanzi: "太好了。", pinyin: "Tài hǎo le.", vi: "Tốt quá." }, { hanzi: "太大。", pinyin: "Tài dà.", vi: "To quá." }] },
  { hanzi: "的", pinyin: "de", pos: "trợ từ", vi: "của", th: "ของ", inSentence: "Nối người hoặc vật với phần sau.", usage: "A 的 B: B thuộc về A.", examples: [{ hanzi: "我的书。", pinyin: "Wǒ de shū.", vi: "Sách của tôi." }, { hanzi: "马的腿。", pinyin: "Mǎ de tuǐ.", vi: "Chân của ngựa." }] },
  { hanzi: "菜", pinyin: "cài", pos: "danh từ", vi: "món ăn", th: "กับข้าว", inSentence: "Món mẹ không ăn vì quá tê.", usage: "Chỉ món mặn hoặc rau.", examples: [{ hanzi: "这个菜很好。", pinyin: "Zhè ge cài hěn hǎo.", vi: "Món này ngon." }, { hanzi: "我不吃这菜。", pinyin: "Wǒ bù chī zhè cài.", vi: "Tôi không ăn món này." }] },
  { hanzi: "带", pinyin: "dài", pos: "động từ", vi: "dẫn", th: "พา", inSentence: "Mẹ đưa trẻ con đi.", usage: "带 + người + đi đâu.", examples: [{ hanzi: "妈妈带我。", pinyin: "Māma dài wǒ.", vi: "Mẹ dẫn tôi." }, { hanzi: "带小孩去。", pinyin: "Dài xiǎohái qù.", vi: "Dẫn trẻ con đi." }] },
  { hanzi: "去", pinyin: "qù", pos: "động từ", vi: "đi", th: "ไป", inSentence: "Hướng đi xem ngựa.", usage: "去 + nơi hoặc 去 + động từ.", examples: [{ hanzi: "去学校。", pinyin: "Qù xuéxiào.", vi: "Đi đến trường." }, { hanzi: "我去看。", pinyin: "Wǒ qù kàn.", vi: "Tôi đi xem." }] },
  { hanzi: "看", pinyin: "kàn", pos: "động từ", vi: "xem", th: "ดู", inSentence: "Hành động nhìn ngựa.", usage: "看 + vật hoặc người.", examples: [{ hanzi: "看书。", pinyin: "Kàn shū.", vi: "Đọc sách." }, { hanzi: "去看马。", pinyin: "Qù kàn mǎ.", vi: "Đi xem ngựa." }] },
  { hanzi: "这", pinyin: "zhè", pos: "đại từ", vi: "này", th: "นี้", inSentence: "Chỉ con ngựa ở gần.", usage: "这 + lượng từ + danh từ.", examples: [{ hanzi: "这是马。", pinyin: "Zhè shì mǎ.", vi: "Đây là ngựa." }, { hanzi: "这个好。", pinyin: "Zhè ge hǎo.", vi: "Cái này tốt." }] },
  { hanzi: "匹", pinyin: "pǐ", pos: "lượng từ", vi: "con", th: "ตัว", inSentence: "Lượng từ đếm ngựa.", usage: "Số + 匹 + 马.", examples: [{ hanzi: "一匹马。", pinyin: "Yì pǐ mǎ.", vi: "Một con ngựa." }, { hanzi: "两匹马。", pinyin: "Liǎng pǐ mǎ.", vi: "Hai con ngựa." }] },
  { hanzi: "腿", pinyin: "tuǐ", pos: "danh từ", vi: "chân", th: "ขา", inSentence: "Phần cơ thể của ngựa bị tê.", usage: "腿麻 là chân tê.", examples: [{ hanzi: "我的腿。", pinyin: "Wǒ de tuǐ.", vi: "Chân tôi." }, { hanzi: "腿麻了。", pinyin: "Tuǐ má le.", vi: "Chân tê rồi." }] },
  { hanzi: "那", pinyin: "nà", pos: "đại từ", vi: "kia", th: "นั่น", inSentence: "Chỉ con ngựa ở xa.", usage: "那 + lượng từ + danh từ.", examples: [{ hanzi: "那是马。", pinyin: "Nà shì mǎ.", vi: "Kia là ngựa." }, { hanzi: "那个小孩。", pinyin: "Nà ge xiǎohái.", vi: "Đứa trẻ kia." }] },
];

const BY_HANZI = new Map(INTRO_LEXICON.map((item) => [item.hanzi, item]));

export function lookupIntro(hanzi: string) {
  return BY_HANZI.get(hanzi) ?? null;
}

export function segmentIntro(sentence: string) {
  const keys = [...BY_HANZI.keys()].sort((a, b) => b.length - a.length);
  const parts: { text: string; gloss: IntroGloss | null }[] = [];
  let index = 0;
  while (index < sentence.length) {
    const hit = keys.find((key) => sentence.startsWith(key, index));
    if (hit) {
      parts.push({ text: hit, gloss: BY_HANZI.get(hit) ?? null });
      index += hit.length;
      continue;
    }
    parts.push({ text: sentence[index], gloss: null });
    index += 1;
  }
  return parts;
}
