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
    inSentence: "Đứa trẻ được nhắc trong câu.",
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
    inSentence: "Hành động nghỉ ngơi.",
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
    inSentence: "Ít khi, đứng trước việc mẹ làm.",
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
  { hanzi: "在", pinyin: "zài", pos: "giới từ", vi: "ở", th: "อยู่", inSentence: "Giới từ chỉ nơi chốn: ở đâu.", usage: "在 + nơi chốn.", examples: [{ hanzi: "我在家。", pinyin: "Wǒ zài jiā.", vi: "Tôi ở nhà." }, { hanzi: "书在桌上。", pinyin: "Shū zài zhuō shàng.", vi: "Sách ở trên bàn." }] },
  { hanzi: "等", pinyin: "děng", pos: "động từ", vi: "đợi", th: "รอ", inSentence: "Hành động đợi người hoặc việc.", usage: "等 + người.", examples: [{ hanzi: "等我。", pinyin: "Děng wǒ.", vi: "Đợi tôi." }, { hanzi: "你等一下。", pinyin: "Nǐ děng yíxià.", vi: "Bạn đợi một chút." }] },
  { hanzi: "我", pinyin: "wǒ", pos: "đại từ", vi: "tôi", th: "ฉัน", inSentence: "Người nói: tôi.", usage: "Tự xưng. Đứng đầu câu, hoặc sau động từ khi là người được nhắc: 等我.", examples: [{ hanzi: "我是学生。", pinyin: "Wǒ shì xuésheng.", vi: "Tôi là học sinh." }, { hanzi: "妈妈等我。", pinyin: "Māma děng wǒ.", vi: "Mẹ đợi tôi." }] },
  { hanzi: "不", pinyin: "bù", pos: "phó từ", vi: "không", th: "ไม่", inSentence: "Phủ định động từ.", usage: "Đứng ngay trước động từ hoặc tính từ.", examples: [{ hanzi: "不吃。", pinyin: "Bù chī.", vi: "Không ăn." }, { hanzi: "不好。", pinyin: "Bù hǎo.", vi: "Không tốt." }] },
  { hanzi: "吃", pinyin: "chī", pos: "động từ", vi: "ăn", th: "กิน", inSentence: "Hành động ăn.", usage: "吃 + thức ăn.", examples: [{ hanzi: "吃饭。", pinyin: "Chī fàn.", vi: "Ăn cơm." }, { hanzi: "我不吃。", pinyin: "Wǒ bù chī.", vi: "Tôi không ăn." }] },
  { hanzi: "太", pinyin: "tài", pos: "phó từ", vi: "quá", th: "เกินไป", inSentence: "Nhấn độ tê quá mức.", usage: "太 + tính từ.", examples: [{ hanzi: "太好了。", pinyin: "Tài hǎo le.", vi: "Tốt quá." }, { hanzi: "太大。", pinyin: "Tài dà.", vi: "To quá." }] },
  { hanzi: "的", pinyin: "de", pos: "trợ từ", vi: "của", th: "ของ", inSentence: "Nối người hoặc vật với phần sau.", usage: "A 的 B: B thuộc về A.", examples: [{ hanzi: "我的书。", pinyin: "Wǒ de shū.", vi: "Sách của tôi." }, { hanzi: "马的腿。", pinyin: "Mǎ de tuǐ.", vi: "Chân của ngựa." }] },
  { hanzi: "菜", pinyin: "cài", pos: "danh từ", vi: "món ăn", th: "กับข้าว", inSentence: "Món mẹ không ăn vì quá tê.", usage: "Chỉ món mặn hoặc rau.", examples: [{ hanzi: "这个菜很好。", pinyin: "Zhè ge cài hěn hǎo.", vi: "Món này ngon." }, { hanzi: "我不吃这菜。", pinyin: "Wǒ bù chī zhè cài.", vi: "Tôi không ăn món này." }] },
  { hanzi: "带", pinyin: "dài", pos: "động từ", vi: "dẫn", th: "พา", inSentence: "Dẫn ai đó đi cùng.", usage: "带 + người + đi đâu.", examples: [{ hanzi: "妈妈带我。", pinyin: "Māma dài wǒ.", vi: "Mẹ dẫn tôi." }, { hanzi: "带小孩去。", pinyin: "Dài xiǎohái qù.", vi: "Dẫn trẻ con đi." }] },
  { hanzi: "去", pinyin: "qù", pos: "động từ", vi: "đi", th: "ไป", inSentence: "Hướng đi xem ngựa.", usage: "去 + nơi hoặc 去 + động từ.", examples: [{ hanzi: "去学校。", pinyin: "Qù xuéxiào.", vi: "Đi đến trường." }, { hanzi: "我去看。", pinyin: "Wǒ qù kàn.", vi: "Tôi đi xem." }] },
  { hanzi: "看", pinyin: "kàn", pos: "động từ", vi: "xem", th: "ดู", inSentence: "Hành động nhìn ngựa.", usage: "看 + vật hoặc người.", examples: [{ hanzi: "看书。", pinyin: "Kàn shū.", vi: "Đọc sách." }, { hanzi: "去看马。", pinyin: "Qù kàn mǎ.", vi: "Đi xem ngựa." }] },
  { hanzi: "这", pinyin: "zhè", pos: "đại từ", vi: "này", th: "นี้", inSentence: "Chỉ con ngựa ở gần.", usage: "这 + lượng từ + danh từ.", examples: [{ hanzi: "这是马。", pinyin: "Zhè shì mǎ.", vi: "Đây là ngựa." }, { hanzi: "这个好。", pinyin: "Zhè ge hǎo.", vi: "Cái này tốt." }] },
  { hanzi: "匹", pinyin: "pǐ", pos: "lượng từ", vi: "con", th: "ตัว", inSentence: "Lượng từ đếm ngựa.", usage: "Số + 匹 + 马.", examples: [{ hanzi: "一匹马。", pinyin: "Yì pǐ mǎ.", vi: "Một con ngựa." }, { hanzi: "两匹马。", pinyin: "Liǎng pǐ mǎ.", vi: "Hai con ngựa." }] },
  { hanzi: "腿", pinyin: "tuǐ", pos: "danh từ", vi: "chân", th: "ขา", inSentence: "Phần cơ thể của ngựa bị tê.", usage: "腿麻 là chân tê.", examples: [{ hanzi: "我的腿。", pinyin: "Wǒ de tuǐ.", vi: "Chân tôi." }, { hanzi: "腿麻了。", pinyin: "Tuǐ má le.", vi: "Chân tê rồi." }] },
  { hanzi: "那", pinyin: "nà", pos: "đại từ", vi: "kia", th: "นั่น", inSentence: "Chỉ vật ở xa người nói.", usage: "那 + lượng từ + danh từ.", examples: [{ hanzi: "那是马。", pinyin: "Nà shì mǎ.", vi: "Kia là ngựa." }, { hanzi: "那个小孩。", pinyin: "Nà ge xiǎohái.", vi: "Đứa trẻ kia." }] },
  { hanzi: "是", pinyin: "shì", pos: "động từ", vi: "là", th: "คือ", inSentence: "Động từ nối: cái này là cái kia.", usage: "A 是 B. Phủ định là 不是.", examples: [{ hanzi: "我是学生。", pinyin: "Wǒ shì xuésheng.", vi: "Tôi là học sinh." }, { hanzi: "这是马。", pinyin: "Zhè shì mǎ.", vi: "Đây là ngựa." }] },
  { hanzi: "学生", pinyin: "xuésheng", pos: "danh từ", vi: "học sinh", th: "นักเรียน", inSentence: "Người đang đi học.", usage: "Đứng sau 是 để nói nghề hoặc vai trò.", examples: [{ hanzi: "我是学生。", pinyin: "Wǒ shì xuésheng.", vi: "Tôi là học sinh." }, { hanzi: "他是学生。", pinyin: "Tā shì xuésheng.", vi: "Anh ấy là học sinh." }] },
  { hanzi: "你", pinyin: "nǐ", pos: "đại từ", vi: "bạn", th: "คุณ", inSentence: "Người nghe.", usage: "Chủ ngữ khi hỏi hoặc gọi người đối diện.", examples: [{ hanzi: "你说吧。", pinyin: "Nǐ shuō ba.", vi: "Bạn nói đi." }, { hanzi: "你等一下。", pinyin: "Nǐ děng yíxià.", vi: "Bạn đợi một chút." }] },
  { hanzi: "爱", pinyin: "ài", pos: "động từ", vi: "yêu", th: "รัก", inSentence: "Tình cảm với mẹ.", usage: "爱 + người.", examples: [{ hanzi: "我爱妈妈。", pinyin: "Wǒ ài māma.", vi: "Tôi yêu mẹ." }, { hanzi: "妈妈爱我。", pinyin: "Māma ài wǒ.", vi: "Mẹ yêu tôi." }] },
  { hanzi: "家", pinyin: "jiā", pos: "danh từ", vi: "nhà", th: "บ้าน", inSentence: "Nơi mẹ hoặc tôi ở.", usage: "在家 là ở nhà.", examples: [{ hanzi: "妈妈在家。", pinyin: "Māma zài jiā.", vi: "Mẹ ở nhà." }, { hanzi: "我在家。", pinyin: "Wǒ zài jiā.", vi: "Tôi ở nhà." }] },
  { hanzi: "回来", pinyin: "huílái", pos: "động từ", vi: "về", th: "กลับมา", inSentence: "Trở về chỗ mẹ.", usage: "回来了 báo đã về.", examples: [{ hanzi: "我回来了。", pinyin: "Wǒ huílái le.", vi: "Tôi về rồi." }, { hanzi: "妈妈回来了。", pinyin: "Māma huílái le.", vi: "Mẹ về rồi." }] },
  { hanzi: "做饭", pinyin: "zuòfàn", pos: "động từ", vi: "nấu cơm", th: "ทำกับข้าว", inSentence: "Việc mẹ đang làm.", usage: "在做饭 là đang nấu.", examples: [{ hanzi: "妈在做饭。", pinyin: "Mā zài zuòfàn.", vi: "Mẹ đang nấu cơm." }, { hanzi: "我做饭。", pinyin: "Wǒ zuòfàn.", vi: "Tôi nấu cơm." }] },
  { hanzi: "下楼", pinyin: "xiàlóu", pos: "động từ", vi: "xuống lầu", th: "ลงข้างล่าง", inSentence: "Đi xuống tầng dưới.", usage: "Câu mời ngắn: 下楼吧.", examples: [{ hanzi: "下楼吧。", pinyin: "Xiàlóu ba.", vi: "Xuống lầu đi." }, { hanzi: "我下楼。", pinyin: "Wǒ xiàlóu.", vi: "Tôi xuống lầu." }] },
  { hanzi: "玩", pinyin: "wán", pos: "động từ", vi: "chơi", th: "เล่น", inSentence: "Việc trẻ con đang làm.", usage: "在玩 là đang chơi.", examples: [{ hanzi: "小孩在玩。", pinyin: "Xiǎohái zài wán.", vi: "Trẻ con đang chơi." }, { hanzi: "我想玩。", pinyin: "Wǒ xiǎng wán.", vi: "Tôi muốn chơi." }] },
  { hanzi: "迟到", pinyin: "chídào", pos: "động từ", vi: "đến muộn", th: "มาสาย", inSentence: "Việc ít khi xảy ra.", usage: "Đứng sau 很少.", examples: [{ hanzi: "我很少迟到。", pinyin: "Wǒ hěn shǎo chídào.", vi: "Tôi hiếm khi đến muộn." }, { hanzi: "他迟到了。", pinyin: "Tā chídào le.", vi: "Anh ấy đến muộn rồi." }] },
  { hanzi: "来", pinyin: "lái", pos: "động từ", vi: "đến", th: "มา", inSentence: "Đến nơi người nói.", usage: "来了 là đã đến.", examples: [{ hanzi: "他来了。", pinyin: "Tā lái le.", vi: "Anh ấy đến rồi." }, { hanzi: "你来。", pinyin: "Nǐ lái.", vi: "Bạn đến đi." }] },
  { hanzi: "很", pinyin: "hěn", pos: "phó từ", vi: "rất", th: "มาก", inSentence: "Nhấn mức độ của tính từ.", usage: "很 + tính từ.", examples: [{ hanzi: "很好。", pinyin: "Hěn hǎo.", vi: "Tốt lắm." }, { hanzi: "这个菜很好。", pinyin: "Zhè ge cài hěn hǎo.", vi: "Món này ngon." }] },
  { hanzi: "书", pinyin: "shū", pos: "danh từ", vi: "sách", th: "หนังสือ", inSentence: "Vật thuộc về tôi, hoặc thứ được xem.", usage: "看书 là đọc sách.", examples: [{ hanzi: "我的书。", pinyin: "Wǒ de shū.", vi: "Sách của tôi." }, { hanzi: "看书。", pinyin: "Kàn shū.", vi: "Đọc sách." }] },
  { hanzi: "桌上", pinyin: "zhuō shàng", pos: "danh từ", vi: "trên bàn", th: "บนโต๊ะ", inSentence: "Chỗ để sách.", usage: "在桌上 là ở trên bàn.", examples: [{ hanzi: "书在桌上。", pinyin: "Shū zài zhuō shàng.", vi: "Sách ở trên bàn." }, { hanzi: "菜在桌上。", pinyin: "Cài zài zhuō shàng.", vi: "Món ăn ở trên bàn." }] },
  { hanzi: "饭", pinyin: "fàn", pos: "danh từ", vi: "cơm", th: "ข้าว", inSentence: "Thức ăn trong 吃饭.", usage: "吃饭 là ăn cơm.", examples: [{ hanzi: "吃饭。", pinyin: "Chī fàn.", vi: "Ăn cơm." }, { hanzi: "饭好了。", pinyin: "Fàn hǎo le.", vi: "Cơm xong rồi." }] },
  { hanzi: "大", pinyin: "dà", pos: "tính từ", vi: "to", th: "ใหญ่", inSentence: "Kích thước quá mức.", usage: "太大 là to quá.", examples: [{ hanzi: "太大。", pinyin: "Tài dà.", vi: "To quá." }, { hanzi: "马很大。", pinyin: "Mǎ hěn dà.", vi: "Ngựa rất to." }] },
  { hanzi: "个", pinyin: "gè", pos: "lượng từ", vi: "cái", th: "อัน", inSentence: "Lượng từ đếm chung.", usage: "这/那 + 个 + danh từ.", examples: [{ hanzi: "这个好。", pinyin: "Zhè ge hǎo.", vi: "Cái này tốt." }, { hanzi: "那个小孩。", pinyin: "Nà ge xiǎohái.", vi: "Đứa trẻ kia." }] },
  { hanzi: "学校", pinyin: "xuéxiào", pos: "danh từ", vi: "trường học", th: "โรงเรียน", inSentence: "Nơi học sinh đến.", usage: "去学校 là đi học.", examples: [{ hanzi: "去学校。", pinyin: "Qù xuéxiào.", vi: "Đi đến trường." }, { hanzi: "学校很大。", pinyin: "Xuéxiào hěn dà.", vi: "Trường rất lớn." }] },
  { hanzi: "想", pinyin: "xiǎng", pos: "động từ", vi: "muốn", th: "อยาก", inSentence: "Ý muốn làm việc gì.", usage: "想 + động từ.", examples: [{ hanzi: "我想休息。", pinyin: "Wǒ xiǎng xiūxi.", vi: "Tôi muốn nghỉ." }, { hanzi: "我想玩。", pinyin: "Wǒ xiǎng wán.", vi: "Tôi muốn chơi." }] },
  { hanzi: "跑", pinyin: "pǎo", pos: "động từ", vi: "chạy", th: "วิ่ง", inSentence: "Ngựa đang chạy.", usage: "在跑 là đang chạy.", examples: [{ hanzi: "马在跑。", pinyin: "Mǎ zài pǎo.", vi: "Ngựa đang chạy." }, { hanzi: "小孩在跑。", pinyin: "Xiǎohái zài pǎo.", vi: "Trẻ con đang chạy." }] },
  { hanzi: "喜欢", pinyin: "xǐhuan", pos: "động từ", vi: "thích", th: "ชอบ", inSentence: "Trẻ con thích ngựa.", usage: "喜欢 + người hoặc vật.", examples: [{ hanzi: "小孩喜欢马。", pinyin: "Xiǎohái xǐhuan mǎ.", vi: "Trẻ con thích ngựa." }, { hanzi: "我喜欢妈。", pinyin: "Wǒ xǐhuan mā.", vi: "Tôi thích mẹ." }] },
  { hanzi: "不要", pinyin: "búyào", pos: "phó từ", vi: "đừng", th: "อย่า", inSentence: "Lời khuyên đừng mắng.", usage: "不要 + động từ.", examples: [{ hanzi: "不要骂人。", pinyin: "Búyào mà rén.", vi: "Đừng mắng người." }, { hanzi: "不要吃。", pinyin: "Búyào chī.", vi: "Đừng ăn." }] },
  { hanzi: "人", pinyin: "rén", pos: "danh từ", vi: "người", th: "คน", inSentence: "Người bị mắng.", usage: "骂人 là mắng người.", examples: [{ hanzi: "不要骂人。", pinyin: "Búyào mà rén.", vi: "Đừng mắng người." }, { hanzi: "他是好人。", pinyin: "Tā shì hǎo rén.", vi: "Anh ấy là người tốt." }] },
  { hanzi: "一", pinyin: "yī", pos: "số từ", vi: "một", th: "หนึ่ง", inSentence: "Số đếm trước lượng từ.", usage: "一 + lượng từ + danh từ. Trước 匹 đọc yì.", examples: [{ hanzi: "一匹马。", pinyin: "Yì pǐ mǎ.", vi: "Một con ngựa." }, { hanzi: "一个小孩。", pinyin: "Yí ge xiǎohái.", vi: "Một đứa trẻ." }] },
  { hanzi: "两", pinyin: "liǎng", pos: "số từ", vi: "hai", th: "สอง", inSentence: "Số hai trước lượng từ.", usage: "两 + lượng từ, không dùng 二.", examples: [{ hanzi: "两匹马。", pinyin: "Liǎng pǐ mǎ.", vi: "Hai con ngựa." }, { hanzi: "两个人。", pinyin: "Liǎng ge rén.", vi: "Hai người." }] },
  { hanzi: "有点儿", pinyin: "yǒudiǎnr", pos: "phó từ", vi: "hơi", th: "หน่อย", inSentence: "Mức độ nhẹ của tê.", usage: "有点儿 + tính từ.", examples: [{ hanzi: "腿有点儿麻。", pinyin: "Tuǐ yǒudiǎnr má.", vi: "Chân hơi tê." }, { hanzi: "有点儿大。", pinyin: "Yǒudiǎnr dà.", vi: "Hơi to." }] },
  { hanzi: "坐", pinyin: "zuò", pos: "động từ", vi: "ngồi", th: "นั่ง", inSentence: "Ngồi lâu nên tê.", usage: "坐久了 là ngồi lâu.", examples: [{ hanzi: "坐久了就麻。", pinyin: "Zuò jiǔ le jiù má.", vi: "Ngồi lâu là tê." }, { hanzi: "请坐。", pinyin: "Qǐng zuò.", vi: "Mời ngồi." }] },
  { hanzi: "久", pinyin: "jiǔ", pos: "tính từ", vi: "lâu", th: "นาน", inSentence: "Khoảng thời gian dài.", usage: "Động từ + 久了.", examples: [{ hanzi: "坐久了。", pinyin: "Zuò jiǔ le.", vi: "Ngồi lâu rồi." }, { hanzi: "等久了。", pinyin: "Děng jiǔ le.", vi: "Đợi lâu rồi." }] },
  { hanzi: "就", pinyin: "jiù", pos: "phó từ", vi: "thì", th: "ก็", inSentence: "Nối nguyên nhân với kết quả.", usage: "A 了就 B: vừa A thì B.", examples: [{ hanzi: "坐久了就麻。", pinyin: "Zuò jiǔ le jiù má.", vi: "Ngồi lâu là tê." }, { hanzi: "来了就吃。", pinyin: "Lái le jiù chī.", vi: "Đến rồi thì ăn." }] },
  { hanzi: "吧", pinyin: "ba", pos: "trợ từ", vi: "nhé", th: "เถอะ", inSentence: "Làm câu nhẹ hơn, như lời mời.", usage: "Cuối câu cầu khiến.", examples: [{ hanzi: "你说吧。", pinyin: "Nǐ shuō ba.", vi: "Bạn nói đi." }, { hanzi: "下楼吧。", pinyin: "Xiàlóu ba.", vi: "Xuống lầu đi." }] },
  { hanzi: "吗", pinyin: "ma", pos: "trợ từ", vi: "không", th: "ไหม", inSentence: "Đổi câu thành câu hỏi có-không.", usage: "Cuối câu trần thuật.", examples: [{ hanzi: "吃早饭了吗？", pinyin: "Chī zǎofàn le ma?", vi: "Ăn sáng chưa?" }, { hanzi: "你好吗？", pinyin: "Nǐ hǎo ma?", vi: "Bạn khỏe không?" }] },
  { hanzi: "请", pinyin: "qǐng", pos: "động từ", vi: "mời", th: "เชิญ", inSentence: "Lời mời lịch sự.", usage: "请 + động từ.", examples: [{ hanzi: "请坐。", pinyin: "Qǐng zuò.", vi: "Mời ngồi." }, { hanzi: "请看。", pinyin: "Qǐng kàn.", vi: "Mời xem." }] },
  { hanzi: "汉语", pinyin: "hànyǔ", pos: "danh từ", vi: "tiếng Trung", th: "ภาษาจีน", inSentence: "Tiếng Trung có bốn thanh điệu.", usage: "汉语 là tên ngôn ngữ.", examples: [{ hanzi: "汉语有四个声调。", pinyin: "Hànyǔ yǒu sì ge shēngdiào.", vi: "Tiếng Trung có bốn thanh điệu." }] },
  { hanzi: "有", pinyin: "yǒu", pos: "động từ", vi: "có", th: "มี", inSentence: "Có bốn thanh điệu.", usage: "有 + danh từ.", examples: [{ hanzi: "有四个声调。", pinyin: "Yǒu sì ge shēngdiào.", vi: "Có bốn thanh điệu." }] },
  { hanzi: "四个", pinyin: "sì ge", pos: "số lượng", vi: "bốn cái", th: "สี่อัน", inSentence: "Bốn thanh điệu.", usage: "四 + 个.", examples: [{ hanzi: "四个声调。", pinyin: "Sì ge shēngdiào.", vi: "Bốn thanh điệu." }] },
  { hanzi: "声调", pinyin: "shēngdiào", pos: "danh từ", vi: "thanh điệu", th: "วรรณยุกต์", inSentence: "Bốn thanh điệu của tiếng Trung.", usage: "Nói về thanh 1 đến 4.", examples: [{ hanzi: "四个声调。", pinyin: "Sì ge shēngdiào.", vi: "Bốn thanh điệu." }] },
  { hanzi: "第一", pinyin: "dì-yī", pos: "số thứ tự", vi: "thứ nhất", th: "ที่หนึ่ง", inSentence: "Thanh thứ nhất.", usage: "第 + số.", examples: [{ hanzi: "第一声。", pinyin: "Dì-yī shēng.", vi: "Thanh thứ nhất." }] },
  { hanzi: "声", pinyin: "shēng", pos: "danh từ", vi: "thanh", th: "เสียง", inSentence: "Thanh thứ nhất.", usage: "第一声 là thanh 1.", examples: [{ hanzi: "第一声高而平。", pinyin: "Dì-yī shēng gāo ér píng.", vi: "Thanh thứ nhất cao và bằng." }] },
  { hanzi: "高", pinyin: "gāo", pos: "tính từ", vi: "cao", th: "สูง", inSentence: "Thanh cao và bằng.", usage: "Mô tả độ cao của thanh.", examples: [{ hanzi: "高而平。", pinyin: "Gāo ér píng.", vi: "Cao mà bằng." }] },
  { hanzi: "而", pinyin: "ér", pos: "liên từ", vi: "mà", th: "และ", inSentence: "Cao mà bằng.", usage: "Nối hai tính chất.", examples: [{ hanzi: "高而平。", pinyin: "Gāo ér píng.", vi: "Cao mà bằng." }] },
  { hanzi: "平", pinyin: "píng", pos: "tính từ", vi: "bằng", th: "ราบ", inSentence: "Thanh bằng, không lên không xuống.", usage: "Thanh 1 là cao và bằng.", examples: [{ hanzi: "高而平。", pinyin: "Gāo ér píng.", vi: "Cao mà bằng." }] },
  { hanzi: "写", pinyin: "xiě", pos: "động từ", vi: "viết", th: "เขียน", inSentence: "Viết chữ Hán.", usage: "写 + chữ.", examples: [{ hanzi: "写汉字。", pinyin: "Xiě hànzì.", vi: "Viết chữ Hán." }] },
  { hanzi: "汉字", pinyin: "hànzì", pos: "danh từ", vi: "chữ Hán", th: "ตัวอักษรจีน", inSentence: "Viết chữ Hán phải xem nét.", usage: "汉字 là chữ viết.", examples: [{ hanzi: "写汉字要看笔画。", pinyin: "Xiě hànzì yào kàn bǐhuà.", vi: "Viết chữ Hán phải xem nét bút." }] },
  { hanzi: "要", pinyin: "yào", pos: "động từ", vi: "phải", th: "ต้อง", inSentence: "Phải xem nét bút.", usage: "要 + động từ.", examples: [{ hanzi: "要看笔画。", pinyin: "Yào kàn bǐhuà.", vi: "Phải xem nét bút." }] },
  { hanzi: "笔画", pinyin: "bǐhuà", pos: "danh từ", vi: "nét bút", th: "เส้นขีด", inSentence: "Xem nét khi viết.", usage: "笔画 là các nét của chữ.", examples: [{ hanzi: "看笔画。", pinyin: "Kàn bǐhuà.", vi: "Xem nét bút." }] },
  { hanzi: "叫", pinyin: "jiào", pos: "động từ", vi: "tên là", th: "ชื่อ", inSentence: "Đứng trước tên người.", usage: "我叫 + tên. Hỏi: 你叫什么名字？", examples: [{ hanzi: "我叫小兰。", pinyin: "Wǒ jiào Xiǎo Lán.", vi: "Tôi tên là Tiểu Lan." }, { hanzi: "你叫安吗？", pinyin: "Nǐ jiào Ān ma?", vi: "Bạn tên là An phải không?" }] },
  { hanzi: "名字", pinyin: "míngzi", pos: "danh từ", vi: "tên", th: "ชื่อ", inSentence: "Tên của một người.", usage: "我的名字是… Hỏi tên: 什么名字.", examples: [{ hanzi: "我的名字是兰。", pinyin: "Wǒ de míngzi shì Lán.", vi: "Tên tôi là Lan." }, { hanzi: "你的名字是安。", pinyin: "Nǐ de míngzi shì Ān.", vi: "Tên của bạn là An." }] },
  { hanzi: "她", pinyin: "tā", pos: "đại từ", vi: "cô ấy", th: "เธอ", inSentence: "Người nữ được nhắc đến.", usage: "Chủ ngữ chỉ người nữ. Cùng âm với 他.", examples: [{ hanzi: "她叫明。", pinyin: "Tā jiào Míng.", vi: "Cô ấy tên là Minh." }, { hanzi: "她是学生。", pinyin: "Tā shì xuésheng.", vi: "Cô ấy là học sinh." }] },
  { hanzi: "什么", pinyin: "shénme", pos: "đại từ", vi: "gì", th: "อะไร", inSentence: "Hỏi tên chưa biết.", usage: "什么 + danh từ để hỏi.", examples: [{ hanzi: "你叫什么名字？", pinyin: "Nǐ jiào shénme míngzi?", vi: "Bạn tên là gì?" }, { hanzi: "这是什么？", pinyin: "Zhè shì shénme?", vi: "Đây là gì?" }] },
  { hanzi: "呢", pinyin: "ne", pos: "trợ từ", vi: "còn", th: "ล่ะ", inSentence: "Hỏi lại người kia.", usage: "Cuối câu ngắn: 你呢？", examples: [{ hanzi: "你呢？", pinyin: "Nǐ ne?", vi: "Còn bạn?" }, { hanzi: "我是学生。你呢？", pinyin: "Wǒ shì xuésheng. Nǐ ne?", vi: "Tôi là học sinh. Còn bạn?" }] },
  { hanzi: "也", pinyin: "yě", pos: "phó từ", vi: "cũng", th: "ก็", inSentence: "Người kia cũng là học sinh.", usage: "也 đứng trước động từ.", examples: [{ hanzi: "他也是学生。", pinyin: "Tā yě shì xuésheng.", vi: "Anh ấy cũng là học sinh." }, { hanzi: "我也叫安。", pinyin: "Wǒ yě jiào Ān.", vi: "Tôi cũng tên là An." }] },
  { hanzi: "认识", pinyin: "rènshi", pos: "động từ", vi: "làm quen", th: "รู้จัก", inSentence: "Vui được làm quen.", usage: "认识你是 làm quen với bạn.", examples: [{ hanzi: "认识你很高兴。", pinyin: "Rènshi nǐ hěn gāoxìng.", vi: "Rất vui được làm quen với bạn." }, { hanzi: "我认识他。", pinyin: "Wǒ rènshi tā.", vi: "Tôi quen anh ấy." }] },
  { hanzi: "高兴", pinyin: "gāoxìng", pos: "tính từ", vi: "vui", th: "ดีใจ", inSentence: "Vui khi làm quen.", usage: "很高兴 là rất vui.", examples: [{ hanzi: "我很高兴。", pinyin: "Wǒ hěn gāoxìng.", vi: "Tôi rất vui." }, { hanzi: "认识你很高兴。", pinyin: "Rènshi nǐ hěn gāoxìng.", vi: "Rất vui được làm quen với bạn." }] },
  { hanzi: "小", pinyin: "xiǎo", pos: "tính từ", vi: "nhỏ", th: "เล็ก", inSentence: "Chữ đầu trong tên Tiểu Lan.", usage: "Đứng trước tên thân mật.", examples: [{ hanzi: "小兰", pinyin: "Xiǎo Lán", vi: "Tiểu Lan" }, { hanzi: "小孩", pinyin: "xiǎohái", vi: "trẻ con" }] },
  { hanzi: "兰", pinyin: "lán", pos: "danh từ", vi: "Lan", th: "หลาน", inSentence: "Tên Tiểu Lan.", usage: "Tên riêng trong bài giới thiệu.", examples: [{ hanzi: "我叫小兰。", pinyin: "Wǒ jiào Xiǎo Lán.", vi: "Tôi tên là Tiểu Lan." }, { hanzi: "我的名字是兰。", pinyin: "Wǒ de míngzi shì Lán.", vi: "Tên tôi là Lan." }] },
  { hanzi: "安", pinyin: "ān", pos: "danh từ", vi: "An", th: "อัน", inSentence: "Tên của người bạn.", usage: "Tên riêng. 我叫安.", examples: [{ hanzi: "我叫安。", pinyin: "Wǒ jiào Ān.", vi: "Tôi tên là An." }, { hanzi: "他是安。", pinyin: "Tā shì Ān.", vi: "Anh ấy là An." }] },
  { hanzi: "明", pinyin: "míng", pos: "danh từ", vi: "Minh", th: "หมิง", inSentence: "Tên của cô ấy.", usage: "Tên riêng. 她叫明.", examples: [{ hanzi: "她叫明。", pinyin: "Tā jiào Míng.", vi: "Cô ấy tên là Minh." }, { hanzi: "明是学生。", pinyin: "Míng shì xuésheng.", vi: "Minh là học sinh." }] },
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
