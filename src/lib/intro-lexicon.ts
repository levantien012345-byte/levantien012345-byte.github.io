import { lookupChar } from "./char-dict";
import { COURSE_GLOSS } from "./course-gloss";
import { V2_LESSONS } from "./v2-lessons";

export type IntroGloss = {
  hanzi: string;
  pinyin: string;
  pos: string;
  vi: string;
  th: string;
  inSentence: string;
  usage: string;
  examples: { hanzi: string; pinyin: string; vi: string; th?: string }[];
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
    hanzi: "忙",
    pinyin: "máng",
    pos: "tính từ",
    vi: "bận",
    th: "ยุ่ง",
    inSentence: "Nói người đang có nhiều việc.",
    usage: "Đứng sau chủ ngữ: 我很忙, 你忙吗. Thanh 2, đi lên.",
    examples: [
      { hanzi: "我今天很忙。", pinyin: "Wǒ jīntiān hěn máng.", vi: "Hôm nay tôi rất bận." },
      { hanzi: "你忙吗？", pinyin: "Nǐ máng ma?", vi: "Bạn có bận không?" },
      { hanzi: "不忙，休息一下。", pinyin: "Bù máng, xiūxi yíxià.", vi: "Không bận, nghỉ một chút." },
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
  { hanzi: "手", pinyin: "shǒu", pos: "danh từ", vi: "tay", th: "มือ", inSentence: "Bộ phận cơ thể.", usage: "手 là tay.", examples: [{ hanzi: "我的手。", pinyin: "Wǒ de shǒu.", vi: "Tay tôi." }, { hanzi: "他的手很大。", pinyin: "Tā de shǒu hěn dà.", vi: "Tay anh ấy rất to." }] },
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
  { hanzi: "腿", pinyin: "tuǐ", pos: "danh từ", vi: "chân", th: "ขา", inSentence: "Phần cơ thể của ngựa.", usage: "腿 là chân.", examples: [{ hanzi: "我的腿。", pinyin: "Wǒ de tuǐ.", vi: "Chân tôi." }, { hanzi: "马的腿很长。", pinyin: "Mǎ de tuǐ hěn cháng.", vi: "Chân ngựa rất dài." }] },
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
  { hanzi: "有点儿", pinyin: "yǒudiǎnr", pos: "phó từ", vi: "hơi", th: "หน่อย", inSentence: "Mức độ nhẹ.", usage: "有点儿 + tính từ.", examples: [{ hanzi: "我有点儿忙。", pinyin: "Wǒ yǒudiǎnr máng.", vi: "Tôi hơi bận." }, { hanzi: "有点儿大。", pinyin: "Yǒudiǎnr dà.", vi: "Hơi to." }] },
  { hanzi: "坐", pinyin: "zuò", pos: "động từ", vi: "ngồi", th: "นั่ง", inSentence: "Ngồi xuống nghỉ.", usage: "坐 là ngồi.", examples: [{ hanzi: "坐在这里。", pinyin: "Zuò zài zhèlǐ.", vi: "Ngồi ở đây." }, { hanzi: "请坐。", pinyin: "Qǐng zuò.", vi: "Mời ngồi." }] },
  { hanzi: "久", pinyin: "jiǔ", pos: "tính từ", vi: "lâu", th: "นาน", inSentence: "Khoảng thời gian dài.", usage: "Động từ + 久了.", examples: [{ hanzi: "坐久了。", pinyin: "Zuò jiǔ le.", vi: "Ngồi lâu rồi." }, { hanzi: "等久了。", pinyin: "Děng jiǔ le.", vi: "Đợi lâu rồi." }] },
  { hanzi: "就", pinyin: "jiù", pos: "phó từ", vi: "thì", th: "ก็", inSentence: "Nối nguyên nhân với kết quả.", usage: "A 了就 B: vừa A thì B.", examples: [{ hanzi: "我吃了就走。", pinyin: "Wǒ chī le jiù zǒu.", vi: "Tôi ăn xong thì đi." }, { hanzi: "来了就吃。", pinyin: "Lái le jiù chī.", vi: "Đến rồi thì ăn." }] },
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
  { hanzi: "老师", pinyin: "lǎoshī", pos: "danh từ", vi: "giáo viên", th: "ครู", inSentence: "Người dạy học.", usage: "我是老师。", examples: [{ hanzi: "我是老师。", pinyin: "Wǒ shì lǎoshī.", vi: "Tôi là giáo viên." }] },
  { hanzi: "医生", pinyin: "yīshēng", pos: "danh từ", vi: "bác sĩ", th: "หมอ", inSentence: "Người chữa bệnh.", usage: "他是医生。", examples: [{ hanzi: "他是医生。", pinyin: "Tā shì yīshēng.", vi: "Anh ấy là bác sĩ." }] },
  { hanzi: "工作", pinyin: "gōngzuò", pos: "danh từ", vi: "công việc", th: "งาน", inSentence: "Việc làm hằng ngày.", usage: "做什么工作。", examples: [{ hanzi: "你做什么工作？", pinyin: "Nǐ zuò shénme gōngzuò?", vi: "Bạn làm việc gì?" }] },
  { hanzi: "做", pinyin: "zuò", pos: "động từ", vi: "làm", th: "ทำ", inSentence: "Làm một việc.", usage: "做 + việc.", examples: [{ hanzi: "你做什么？", pinyin: "Nǐ zuò shénme?", vi: "Bạn làm gì?" }] },
  { hanzi: "中国", pinyin: "Zhōngguó", pos: "danh từ", vi: "Trung Quốc", th: "จีน", inSentence: "Tên nước.", usage: "中国人 là người Trung Quốc.", examples: [{ hanzi: "他是中国人。", pinyin: "Tā shì Zhōngguó rén.", vi: "Anh ấy là người Trung Quốc." }] },
  { hanzi: "哪", pinyin: "nǎ", pos: "đại từ", vi: "nào", th: "ไหน", inSentence: "Hỏi lựa chọn.", usage: "哪 + danh từ.", examples: [{ hanzi: "你是哪国人？", pinyin: "Nǐ shì nǎ guó rén?", vi: "Bạn là người nước nào?" }] },
  { hanzi: "国", pinyin: "guó", pos: "danh từ", vi: "nước", th: "ประเทศ", inSentence: "Đất nước.", usage: "哪国 là nước nào.", examples: [{ hanzi: "哪国？", pinyin: "Nǎ guó?", vi: "Nước nào?" }] },
  { hanzi: "越南", pinyin: "Yuènán", pos: "danh từ", vi: "Việt Nam", th: "เวียดนาม", inSentence: "Tên nước.", usage: "越南人 là người Việt.", examples: [{ hanzi: "我是越南人。", pinyin: "Wǒ shì Yuènán rén.", vi: "Tôi là người Việt Nam." }] },
  { hanzi: "美国", pinyin: "Měiguó", pos: "danh từ", vi: "nước Mỹ", th: "อเมริกา", inSentence: "Tên nước.", usage: "美国人 là người Mỹ.", examples: [{ hanzi: "她是美国人。", pinyin: "Tā shì Měiguó rén.", vi: "Cô ấy là người Mỹ." }] },
  { hanzi: "爸爸", pinyin: "bàba", pos: "danh từ", vi: "bố", th: "พ่อ", inSentence: "Người bố.", usage: "我爸爸。", examples: [{ hanzi: "他是我爸爸。", pinyin: "Tā shì wǒ bàba.", vi: "Anh ấy là bố tôi." }] },
  { hanzi: "哥哥", pinyin: "gēge", pos: "danh từ", vi: "anh trai", th: "พี่ชาย", inSentence: "Anh trai.", usage: "我哥哥。", examples: [{ hanzi: "他是我哥哥。", pinyin: "Tā shì wǒ gēge.", vi: "Anh ấy là anh trai tôi." }] },
  { hanzi: "姐姐", pinyin: "jiějie", pos: "danh từ", vi: "chị gái", th: "พี่สาว", inSentence: "Chị gái.", usage: "我姐姐。", examples: [{ hanzi: "她是我姐姐。", pinyin: "Tā shì wǒ jiějie.", vi: "Cô ấy là chị gái tôi." }] },
  { hanzi: "弟弟", pinyin: "dìdi", pos: "danh từ", vi: "em trai", th: "น้องชาย", inSentence: "Em trai.", usage: "我弟弟。", examples: [{ hanzi: "他是我弟弟。", pinyin: "Tā shì wǒ dìdi.", vi: "Anh ấy là em trai tôi." }] },
  { hanzi: "妹妹", pinyin: "mèimei", pos: "danh từ", vi: "em gái", th: "น้องสาว", inSentence: "Em gái.", usage: "我妹妹。", examples: [{ hanzi: "我没有妹妹。", pinyin: "Wǒ méiyǒu mèimei.", vi: "Tôi không có em gái." }] },
  { hanzi: "会", pinyin: "huì", pos: "động từ", vi: "biết làm", th: "เป็น", inSentence: "Có kỹ năng.", usage: "会 + động từ. Phủ định 不会.", examples: [{ hanzi: "我会说汉语。", pinyin: "Wǒ huì shuō Hànyǔ.", vi: "Tôi nói được tiếng Trung." }] },
  { hanzi: "英语", pinyin: "Yīngyǔ", pos: "danh từ", vi: "tiếng Anh", th: "ภาษาอังกฤษ", inSentence: "Tên ngôn ngữ.", usage: "说英语。", examples: [{ hanzi: "我说英语。", pinyin: "Wǒ shuō Yīngyǔ.", vi: "Tôi nói tiếng Anh." }] },
  { hanzi: "一点儿", pinyin: "yìdiǎnr", pos: "cụm từ", vi: "một chút", th: "นิดหน่อย", inSentence: "Mức độ ít.", usage: "Đứng sau động từ.", examples: [{ hanzi: "说一点儿。", pinyin: "Shuō yìdiǎnr.", vi: "Nói một chút." }] },
  { hanzi: "今天", pinyin: "jīntiān", pos: "danh từ", vi: "hôm nay", th: "วันนี้", inSentence: "Ngày hiện tại.", usage: "今天是…", examples: [{ hanzi: "今天是一号。", pinyin: "Jīntiān shì yī hào.", vi: "Hôm nay là mùng một." }] },
  { hanzi: "月", pinyin: "yuè", pos: "danh từ", vi: "tháng", th: "เดือน", inSentence: "Tháng trong ngày.", usage: "Số + 月.", examples: [{ hanzi: "五月。", pinyin: "Wǔ yuè.", vi: "Tháng năm." }] },
  { hanzi: "号", pinyin: "hào", pos: "danh từ", vi: "ngày", th: "วันที่", inSentence: "Số ngày khi nói.", usage: "Số + 号.", examples: [{ hanzi: "一号。", pinyin: "Yī hào.", vi: "Mùng một." }] },
  { hanzi: "日", pinyin: "rì", pos: "danh từ", vi: "ngày", th: "วัน", inSentence: "Số ngày khi viết.", usage: "Số + 日.", examples: [{ hanzi: "三十日。", pinyin: "Sānshí rì.", vi: "Ngày ba mươi." }] },
  { hanzi: "年", pinyin: "nián", pos: "danh từ", vi: "năm", th: "ปี", inSentence: "Năm dương lịch.", usage: "Số + 年.", examples: [{ hanzi: "今年。", pinyin: "Jīnnián.", vi: "Năm nay." }] },
  { hanzi: "昨天", pinyin: "zuótiān", pos: "danh từ", vi: "hôm qua", th: "เมื่อวาน", inSentence: "Ngày hôm trước.", usage: "昨天是…", examples: [{ hanzi: "昨天很好。", pinyin: "Zuótiān hěn hǎo.", vi: "Hôm qua tốt." }] },
  { hanzi: "明天", pinyin: "míngtiān", pos: "danh từ", vi: "ngày mai", th: "พรุ่งนี้", inSentence: "Ngày hôm sau.", usage: "明天我…", examples: [{ hanzi: "明天我休息。", pinyin: "Míngtiān wǒ xiūxi.", vi: "Ngày mai tôi nghỉ." }] },
  { hanzi: "生日", pinyin: "shēngrì", pos: "danh từ", vi: "sinh nhật", th: "วันเกิด", inSentence: "Ngày sinh.", usage: "…的生日。", examples: [{ hanzi: "今天是她的生日。", pinyin: "Jīntiān shì tā de shēngrì.", vi: "Hôm nay là sinh nhật cô ấy." }] },
  { hanzi: "快乐", pinyin: "kuàilè", pos: "tính từ", vi: "vui", th: "มีความสุข", inSentence: "Lời chúc vui.", usage: "生日快乐。", examples: [{ hanzi: "生日快乐！", pinyin: "Shēngrì kuàilè!", vi: "Sinh nhật vui vẻ!" }] },
  { hanzi: "岁", pinyin: "suì", pos: "từ đếm", vi: "tuổi", th: "ปี", inSentence: "Đếm tuổi.", usage: "Số + 岁.", examples: [{ hanzi: "我二十岁。", pinyin: "Wǒ èrshí suì.", vi: "Tôi hai mươi tuổi." }] },
  { hanzi: "今年", pinyin: "jīnnián", pos: "danh từ", vi: "năm nay", th: "ปีนี้", inSentence: "Năm hiện tại.", usage: "今年多大。", examples: [{ hanzi: "你今年多大？", pinyin: "Nǐ jīnnián duō dà?", vi: "Năm nay bạn bao nhiêu tuổi?" }] },
  { hanzi: "多大", pinyin: "duō dà", pos: "cụm từ", vi: "bao nhiêu tuổi", th: "อายุเท่าไหร่", inSentence: "Hỏi tuổi.", usage: "今年多大？", examples: [{ hanzi: "你多大？", pinyin: "Nǐ duō dà?", vi: "Bạn bao nhiêu tuổi?" }] },
  { hanzi: "祝", pinyin: "zhù", pos: "động từ", vi: "chúc", th: "อวยพร", inSentence: "Lời chúc.", usage: "祝 + người + điều chúc.", examples: [{ hanzi: "祝你生日快乐！", pinyin: "Zhù nǐ shēngrì kuàilè!", vi: "Chúc bạn sinh nhật vui vẻ!" }] },
  { hanzi: "星期", pinyin: "xīngqī", pos: "danh từ", vi: "thứ", th: "วัน", inSentence: "Ngày trong tuần.", usage: "星期 + số.", examples: [{ hanzi: "今天星期五。", pinyin: "Jīntiān xīngqīwǔ.", vi: "Hôm nay thứ sáu." }] },
  { hanzi: "星期五", pinyin: "xīngqīwǔ", pos: "danh từ", vi: "thứ sáu", th: "วันศุกร์", inSentence: "Ngày thứ sáu.", usage: "今天星期五。", examples: [{ hanzi: "今天星期五。", pinyin: "Jīntiān xīngqīwǔ.", vi: "Hôm nay thứ sáu." }] },
  { hanzi: "星期六", pinyin: "xīngqīliù", pos: "danh từ", vi: "thứ bảy", th: "วันเสาร์", inSentence: "Ngày thứ bảy.", usage: "星期六我们去。", examples: [{ hanzi: "星期六我们去吗？", pinyin: "Xīngqīliù wǒmen qù ma?", vi: "Thứ bảy chúng ta đi không?" }] },
  { hanzi: "周末", pinyin: "zhōumò", pos: "danh từ", vi: "cuối tuần", th: "วันหยุดสุดสัปดาห์", inSentence: "Thứ bảy và chủ nhật.", usage: "周末你想做什么？", examples: [{ hanzi: "周末你想做什么？", pinyin: "Zhōumò nǐ xiǎng zuò shénme?", vi: "Cuối tuần bạn muốn làm gì?" }] },
  { hanzi: "电影", pinyin: "diànyǐng", pos: "danh từ", vi: "phim", th: "หนัง", inSentence: "Phim chiếu.", usage: "看电影。", examples: [{ hanzi: "我想去看电影。", pinyin: "Wǒ xiǎng qù kàn diànyǐng.", vi: "Tôi muốn đi xem phim." }] },
  { hanzi: "一起", pinyin: "yìqǐ", pos: "phó từ", vi: "cùng nhau", th: "ด้วยกัน", inSentence: "Làm cùng người khác.", usage: "Đứng trước động từ.", examples: [{ hanzi: "我们一起去吧。", pinyin: "Wǒmen yìqǐ qù ba.", vi: "Chúng ta cùng đi nhé." }] },
  { hanzi: "现在", pinyin: "xiànzài", pos: "danh từ", vi: "bây giờ", th: "ตอนนี้", inSentence: "Thời điểm này.", usage: "现在几点？", examples: [{ hanzi: "现在几点？", pinyin: "Xiànzài jǐ diǎn?", vi: "Bây giờ mấy giờ?" }] },
  { hanzi: "点", pinyin: "diǎn", pos: "từ đếm", vi: "giờ", th: "โมง", inSentence: "Giờ đồng hồ.", usage: "Số + 点.", examples: [{ hanzi: "三点。", pinyin: "Sān diǎn.", vi: "Ba giờ." }] },
  { hanzi: "分", pinyin: "fēn", pos: "từ đếm", vi: "phút", th: "นาที", inSentence: "Phút trong giờ.", usage: "Số + 分.", examples: [{ hanzi: "十分。", pinyin: "Shí fēn.", vi: "Mười phút." }] },
  { hanzi: "半", pinyin: "bàn", pos: "danh từ", vi: "rưỡi", th: "ครึ่ง", inSentence: "Nửa giờ.", usage: "Đứng sau 点.", examples: [{ hanzi: "三点半。", pinyin: "Sān diǎn bàn.", vi: "Ba giờ rưỡi." }] },
  { hanzi: "分钟", pinyin: "fēnzhōng", pos: "danh từ", vi: "phút", th: "นาที", inSentence: "Khoảng thời gian tính bằng phút.", usage: "Số + 分钟.", examples: [{ hanzi: "十分钟。", pinyin: "Shí fēnzhōng.", vi: "Mười phút." }] },
  { hanzi: "小时", pinyin: "xiǎoshí", pos: "danh từ", vi: "tiếng đồng hồ", th: "ชั่วโมง", inSentence: "Khoảng thời gian tính bằng giờ.", usage: "Số + 个 + 小时.", examples: [{ hanzi: "两个小时。", pinyin: "Liǎng ge xiǎoshí.", vi: "Hai tiếng." }] },
  { hanzi: "早上", pinyin: "zǎoshang", pos: "danh từ", vi: "buổi sáng", th: "ตอนเช้า", inSentence: "Buổi sáng.", usage: "Đứng trước giờ hoặc việc.", examples: [{ hanzi: "我早上起床。", pinyin: "Wǒ zǎoshang qǐchuáng.", vi: "Sáng tôi dậy." }] },
  { hanzi: "中午", pinyin: "zhōngwǔ", pos: "danh từ", vi: "buổi trưa", th: "ตอนเที่ยง", inSentence: "Buổi trưa.", usage: "中午吃饭。", examples: [{ hanzi: "中午我吃饭。", pinyin: "Zhōngwǔ wǒ chīfàn.", vi: "Trưa tôi ăn cơm." }] },
  { hanzi: "下午", pinyin: "xiàwǔ", pos: "danh từ", vi: "buổi chiều", th: "ตอนบ่าย", inSentence: "Buổi chiều.", usage: "下午工作。", examples: [{ hanzi: "下午我去工作。", pinyin: "Xiàwǔ wǒ qù gōngzuò.", vi: "Chiều tôi đi làm." }] },
  { hanzi: "晚上", pinyin: "wǎnshang", pos: "danh từ", vi: "buổi tối", th: "ตอนเย็น", inSentence: "Buổi tối.", usage: "晚上睡觉。", examples: [{ hanzi: "晚上睡觉。", pinyin: "Wǎnshang shuìjiào.", vi: "Tối đi ngủ." }] },
  { hanzi: "起床", pinyin: "qǐchuáng", pos: "động từ", vi: "thức dậy", th: "ตื่นนอน", inSentence: "Rời giường buổi sáng.", usage: "几点起床。", examples: [{ hanzi: "我七点起床。", pinyin: "Wǒ qī diǎn qǐchuáng.", vi: "Tôi bảy giờ dậy." }] },
  { hanzi: "睡觉", pinyin: "shuìjiào", pos: "động từ", vi: "đi ngủ", th: "นอน", inSentence: "Đi ngủ.", usage: "几点睡觉。", examples: [{ hanzi: "我十一点睡觉。", pinyin: "Wǒ shíyī diǎn shuìjiào.", vi: "Tôi mười một giờ đi ngủ." }] },
  { hanzi: "水", pinyin: "shuǐ", pos: "danh từ", vi: "nước", th: "น้ำ", inSentence: "Nước uống.", usage: "一杯水。", examples: [{ hanzi: "一杯水。", pinyin: "Yì bēi shuǐ.", vi: "Một cốc nước." }] },
  { hanzi: "茶", pinyin: "chá", pos: "danh từ", vi: "trà", th: "ชา", inSentence: "Trà uống.", usage: "一杯茶。", examples: [{ hanzi: "我要茶。", pinyin: "Wǒ yào chá.", vi: "Tôi lấy trà." }] },
  { hanzi: "咖啡", pinyin: "kāfēi", pos: "danh từ", vi: "cà phê", th: "กาแฟ", inSentence: "Cà phê.", usage: "要咖啡。", examples: [{ hanzi: "他要咖啡。", pinyin: "Tā yào kāfēi.", vi: "Anh ấy lấy cà phê." }] },
  { hanzi: "喝", pinyin: "hē", pos: "động từ", vi: "uống", th: "ดื่ม", inSentence: "Uống nước.", usage: "喝 + đồ uống.", examples: [{ hanzi: "你喝什么？", pinyin: "Nǐ hē shénme?", vi: "Bạn uống gì?" }] },
  { hanzi: "杯", pinyin: "bēi", pos: "từ đếm", vi: "cốc", th: "แก้ว", inSentence: "Đếm cốc, tách.", usage: "一杯 + đồ uống.", examples: [{ hanzi: "一杯茶。", pinyin: "Yì bēi chá.", vi: "Một tách trà." }] },
  { hanzi: "我们", pinyin: "wǒmen", pos: "đại từ", vi: "chúng tôi", th: "เรา", inSentence: "Người nói và người đi cùng.", usage: "我们一起去。", examples: [{ hanzi: "我们一起去吧。", pinyin: "Wǒmen yìqǐ qù ba.", vi: "Chúng ta cùng đi nhé." }] },
  { hanzi: "没有", pinyin: "méiyǒu", pos: "động từ", vi: "không có", th: "ไม่มี", inSentence: "Phủ định của 有.", usage: "没有 + danh từ.", examples: [{ hanzi: "我没有妹妹。", pinyin: "Wǒ méiyǒu mèimei.", vi: "Tôi không có em gái." }] },
  { hanzi: "还是", pinyin: "háishi", pos: "liên từ", vi: "hay là", th: "หรือ", inSentence: "Hỏi chọn một trong hai.", usage: "A 还是 B.", examples: [{ hanzi: "茶还是咖啡？", pinyin: "Chá háishi kāfēi?", vi: "Trà hay cà phê?" }] },
  { hanzi: "几", pinyin: "jǐ", pos: "đại từ", vi: "mấy", th: "กี่", inSentence: "Hỏi số ít.", usage: "几 + từ đếm.", examples: [{ hanzi: "几点？", pinyin: "Jǐ diǎn?", vi: "Mấy giờ?" }] },
  { hanzi: "四", pinyin: "sì", pos: "số từ", vi: "bốn", th: "สี่", inSentence: "Số bốn.", usage: "四个。", examples: [{ hanzi: "四个人。", pinyin: "Sì ge rén.", vi: "Bốn người." }] },
  { hanzi: "五", pinyin: "wǔ", pos: "số từ", vi: "năm", th: "ห้า", inSentence: "Số năm.", usage: "五月。", examples: [{ hanzi: "五月。", pinyin: "Wǔ yuè.", vi: "Tháng năm." }] },
  { hanzi: "二", pinyin: "èr", pos: "số từ", vi: "hai", th: "สอง", inSentence: "Số hai.", usage: "二号。", examples: [{ hanzi: "二号。", pinyin: "Èr hào.", vi: "Mùng hai." }] },
  { hanzi: "三", pinyin: "sān", pos: "số từ", vi: "ba", th: "สาม", inSentence: "Số ba.", usage: "三点。", examples: [{ hanzi: "三点。", pinyin: "Sān diǎn.", vi: "Ba giờ." }] },
  { hanzi: "六", pinyin: "liù", pos: "số từ", vi: "sáu", th: "หก", inSentence: "Số sáu.", usage: "六点。", examples: [{ hanzi: "六点。", pinyin: "Liù diǎn.", vi: "Sáu giờ." }] },
  { hanzi: "七", pinyin: "qī", pos: "số từ", vi: "bảy", th: "เจ็ด", inSentence: "Số bảy.", usage: "七点。", examples: [{ hanzi: "七点。", pinyin: "Qī diǎn.", vi: "Bảy giờ." }] },
  { hanzi: "十", pinyin: "shí", pos: "số từ", vi: "mười", th: "สิบ", inSentence: "Số mười.", usage: "十岁。", examples: [{ hanzi: "十岁。", pinyin: "Shí suì.", vi: "Mười tuổi." }] },
  { hanzi: "十一", pinyin: "shíyī", pos: "số từ", vi: "mười một", th: "สิบเอ็ด", inSentence: "Số mười một.", usage: "十一点。", examples: [{ hanzi: "十一点。", pinyin: "Shíyī diǎn.", vi: "Mười một giờ." }] },
  { hanzi: "二十", pinyin: "èrshí", pos: "số từ", vi: "hai mươi", th: "ยี่สิบ", inSentence: "Số hai mươi.", usage: "二十岁。", examples: [{ hanzi: "二十岁。", pinyin: "Èrshí suì.", vi: "Hai mươi tuổi." }] },
  { hanzi: "三十", pinyin: "sānshí", pos: "số từ", vi: "ba mươi", th: "สามสิบ", inSentence: "Số ba mươi.", usage: "三十日。", examples: [{ hanzi: "三十日。", pinyin: "Sānshí rì.", vi: "Ngày ba mươi." }] },
  { hanzi: "四十", pinyin: "sìshí", pos: "số từ", vi: "bốn mươi", th: "สี่สิบ", inSentence: "Số bốn mươi.", usage: "四十五。", examples: [{ hanzi: "四十五。", pinyin: "Sìshíwǔ.", vi: "Bốn mươi lăm." }] },
  { hanzi: "四十五", pinyin: "sìshíwǔ", pos: "số từ", vi: "bốn mươi lăm", th: "สี่สิบห้า", inSentence: "Số phút.", usage: "六点四十五。", examples: [{ hanzi: "六点四十五。", pinyin: "Liù diǎn sìshíwǔ.", vi: "Sáu giờ bốn mươi lăm." }] },
  { hanzi: "五月", pinyin: "wǔ yuè", pos: "danh từ", vi: "tháng năm", th: "เดือนห้า", inSentence: "Tháng năm.", usage: "五月一号。", examples: [{ hanzi: "五月一号。", pinyin: "Wǔ yuè yī hào.", vi: "Mùng một tháng năm." }] },
  { hanzi: "四月", pinyin: "sì yuè", pos: "danh từ", vi: "tháng tư", th: "เดือนสี่", inSentence: "Tháng tư.", usage: "四月三十日。", examples: [{ hanzi: "四月三十日。", pinyin: "Sì yuè sānshí rì.", vi: "Ngày ba mươi tháng tư." }] },
  { hanzi: "一号", pinyin: "yī hào", pos: "danh từ", vi: "mùng một", th: "วันที่หนึ่ง", inSentence: "Ngày mùng một.", usage: "五月一号。", examples: [{ hanzi: "今天是一号。", pinyin: "Jīntiān shì yī hào.", vi: "Hôm nay là mùng một." }] },
  { hanzi: "二号", pinyin: "èr hào", pos: "danh từ", vi: "mùng hai", th: "วันที่สอง", inSentence: "Ngày mùng hai.", usage: "五月二号。", examples: [{ hanzi: "明天是二号。", pinyin: "Míngtiān shì èr hào.", vi: "Ngày mai là mùng hai." }] },
  { hanzi: "七点", pinyin: "qī diǎn", pos: "danh từ", vi: "bảy giờ", th: "เจ็ดโมง", inSentence: "Bảy giờ.", usage: "早上七点。", examples: [{ hanzi: "我七点起床。", pinyin: "Wǒ qī diǎn qǐchuáng.", vi: "Tôi bảy giờ dậy." }] },
  { hanzi: "三点", pinyin: "sān diǎn", pos: "danh từ", vi: "ba giờ", th: "สามโมง", inSentence: "Ba giờ.", usage: "三点半。", examples: [{ hanzi: "现在三点半。", pinyin: "Xiànzài sān diǎn bàn.", vi: "Bây giờ ba giờ rưỡi." }] },
  { hanzi: "十一点", pinyin: "shíyī diǎn", pos: "danh từ", vi: "mười một giờ", th: "ห้าทุ่ม", inSentence: "Mười một giờ.", usage: "晚上十一点。", examples: [{ hanzi: "十一点睡觉。", pinyin: "Shíyī diǎn shuìjiào.", vi: "Mười một giờ đi ngủ." }] },
  { hanzi: "吃饭", pinyin: "chīfàn", pos: "động từ", vi: "ăn cơm", th: "กินข้าว", inSentence: "Bữa ăn.", usage: "中午吃饭。", examples: [{ hanzi: "中午我吃饭。", pinyin: "Zhōngwǔ wǒ chīfàn.", vi: "Trưa tôi ăn cơm." }] },
  { hanzi: "看", pinyin: "kàn", pos: "động từ", vi: "xem", th: "ดู", inSentence: "Xem phim.", usage: "看电影。", examples: [{ hanzi: "去看电影。", pinyin: "Qù kàn diànyǐng.", vi: "Đi xem phim." }] },
  { hanzi: "请", pinyin: "qǐng", pos: "động từ", vi: "xin", th: "ขอ", inSentence: "Lời yêu cầu lịch sự.", usage: "请 + động từ.", examples: [{ hanzi: "请给我水。", pinyin: "Qǐng gěi wǒ shuǐ.", vi: "Xin cho tôi nước." }] },
  { hanzi: "给", pinyin: "gěi", pos: "động từ", vi: "cho", th: "ให้", inSentence: "Đưa cho ai.", usage: "给 + người.", examples: [{ hanzi: "给我一杯水。", pinyin: "Gěi wǒ yì bēi shuǐ.", vi: "Cho tôi một cốc nước." }] },
  { hanzi: "再", pinyin: "zài", pos: "phó từ", vi: "thêm", th: "อีก", inSentence: "Làm thêm một lần.", usage: "Đứng trước động từ.", examples: [{ hanzi: "再来一杯。", pinyin: "Zài lái yì bēi.", vi: "Thêm một cốc nữa." }] },
];

const BY_HANZI = new Map(INTRO_LEXICON.map((item) => [item.hanzi, item]));

function fromCourse(hanzi: string): IntroGloss | null {
  const row = COURSE_GLOSS[hanzi];
  if (!row) return null;
  return { hanzi, pinyin: row[0], pos: "từ", vi: row[1], th: row[2], inSentence: row[1], usage: "", examples: [] };
}

/** v2 lesson words carry their own part of speech and example (scripts/course-src/v2). */
const V2_GLOSS = new Map<string, IntroGloss>();
for (const lesson of Object.values(V2_LESSONS)) {
  for (const word of lesson.words) {
    V2_GLOSS.set(word.hanzi, {
      hanzi: word.hanzi,
      pinyin: word.pinyin,
      pos: word.pos,
      vi: word.meaning.vi,
      th: word.meaning.th,
      inSentence: word.meaning.vi,
      usage: "",
      examples: [{ hanzi: word.example.hanzi, pinyin: word.example.pinyin, vi: word.example.vi, th: word.example.th }],
    });
  }
}

const KEYS = [...new Set([...BY_HANZI.keys(), ...V2_GLOSS.keys(), ...Object.keys(COURSE_GLOSS)])].sort((a, b) => b.length - a.length);

export function lookupIntro(hanzi: string) {
  return BY_HANZI.get(hanzi) ?? null;
}

/** Lesson word first, then the per-character dictionary. */
export function lookupGloss(hanzi: string) {
  return lookupIntro(hanzi) ?? V2_GLOSS.get(hanzi) ?? fromCourse(hanzi) ?? lookupChar(hanzi);
}

/** The Phân tích page. Null when the query is empty or the word is unknown. */
export function resolveAnalysis(hanzi: string | null | undefined) {
  const word = hanzi?.trim();
  if (!word) return null;
  return lookupGloss(word);
}

export function segmentIntro(sentence: string) {
  return segmentWithExtra(sentence, []);
}

/** Lesson words are tried first when they are at least as long as the dictionary hit. */
export function segmentWithExtra(sentence: string, extra: string[]) {
  const extras = [...new Set(extra.filter((word) => word.length > 0))].sort((a, b) => b.length - a.length);
  const parts: { text: string; gloss: IntroGloss | null }[] = [];
  let index = 0;
  while (index < sentence.length) {
    const extraHit = extras.find((key) => sentence.startsWith(key, index));
    const dictHit = KEYS.find((key) => sentence.startsWith(key, index));
    const hit = extraHit && (!dictHit || extraHit.length >= dictHit.length) ? extraHit : dictHit;
    if (hit) {
      parts.push({ text: hit, gloss: lookupGloss(hit) });
      index += hit.length;
      continue;
    }
    const char = sentence[index] ?? "";
    parts.push({ text: char, gloss: lookupChar(char) });
    index += 1;
  }
  return parts;
}
