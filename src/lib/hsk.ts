export type Pos = "danh từ" | "động từ" | "tính từ" | "đại từ" | "số từ" | "phó từ" | "trợ từ" | "giới từ" | "liên từ" | "từ đếm" | "cụm từ";

export type Vocab = { id: string; hanzi: string; pinyin: string; pos: Pos; meaning: string };
export type Sentence = { id: string; hanzi: string; pinyin: string; meaning: string };
export type Sample = { hanzi: string; pinyin: string; meaning: string };

export type HskLesson = {
  id: string;
  level: number;
  index: number;
  title: string;
  icon: string;
  partial: boolean;
  words: Vocab[];
  sentences: Sentence[];
  grammar: { title: string; pattern: string; explain: string; examples: Sample[] };
  reading: { title: string; hanzi: string; pinyin: string; meaning: string };
};

type WordIn = [string, string, Pos, string];
type LineIn = [string, string, string];

function makeLesson(
  level: number,
  index: number,
  title: string,
  icon: string,
  words: WordIn[],
  sentences: LineIn[],
  grammar: HskLesson["grammar"],
  reading: HskLesson["reading"],
  partial = false,
): HskLesson {
  const id = `l${level}-${String(index).padStart(2, "0")}`;
  return {
    id,
    level,
    index,
    title,
    icon,
    partial,
    words: words.map(([hanzi, pinyin, pos, meaning], i) => ({ id: `${id}-w${i + 1}`, hanzi, pinyin, pos, meaning })),
    sentences: sentences.map(([hanzi, pinyin, meaning], i) => ({ id: `${id}-s${i + 1}`, hanzi, pinyin, meaning })),
    grammar,
    reading,
  };
}

const g = (title: string, pattern: string, explain: string, examples: LineIn[]): HskLesson["grammar"] => ({
  title,
  pattern,
  explain,
  examples: examples.map(([hanzi, pinyin, meaning]) => ({ hanzi, pinyin, meaning })),
});

const r = (title: string, hanzi: string, pinyin: string, meaning: string) => ({ title, hanzi, pinyin, meaning });

export const HSK_LEVELS = [
  { level: 1, hsk: "HSK 1", title: "Làm quen" },
  { level: 2, hsk: "HSK 2", title: "Đi xa hơn" },
  { level: 3, hsk: "HSK 3", title: "Tự tin nói" },
  { level: 4, hsk: "HSK 4", title: "Việc hằng ngày" },
  { level: 5, hsk: "HSK 5", title: "Ý kiến riêng" },
  { level: 6, hsk: "HSK 6", title: "Bàn chuyện phức tạp" },
  { level: 7, hsk: "HSK 7", title: "Đọc và tranh luận" },
  { level: 8, hsk: "HSK 8–9", title: "Thành thạo" },
] as const;

const hsk1: HskLesson[] = [
  makeLesson(1, 1, "Chào hỏi", "👋", [
    ["你好", "nǐ hǎo", "động từ", "Xin chào"],
    ["谢谢", "xièxie", "động từ", "Cảm ơn"],
    ["再见", "zàijiàn", "động từ", "Tạm biệt"],
    ["请", "qǐng", "động từ", "Mời / xin"],
    ["对不起", "duìbuqǐ", "động từ", "Xin lỗi"],
    ["没关系", "méi guānxi", "cụm từ", "Không sao"],
  ], [
    ["你好，我是小兰。", "Nǐ hǎo, wǒ shì Xiǎo Lán.", "Xin chào, tôi là Tiểu Lan."],
    ["谢谢你。", "Xièxie nǐ.", "Cảm ơn bạn."],
    ["对不起，我来晚了。", "Duìbuqǐ, wǒ lái wǎn le.", "Xin lỗi, tôi đến muộn."],
    ["没关系，再见。", "Méi guānxi, zàijiàn.", "Không sao, tạm biệt."],
  ], g("Chào rồi cảm ơn", "你好。……谢谢。", "Chào một câu, rồi cảm ơn nếu được giúp.", [
    ["你好，谢谢你。", "Nǐ hǎo, xièxie nǐ.", "Xin chào, cảm ơn bạn."],
  ]), r("Ở cửa", "你好。请进。谢谢你。再见。", "Nǐ hǎo. Qǐng jìn. Xièxie nǐ. Zàijiàn.", "Xin chào. Mời vào. Cảm ơn bạn. Tạm biệt.")),
  makeLesson(1, 2, "Tôi và bạn", "🙂", [
    ["我", "wǒ", "đại từ", "Tôi"],
    ["你", "nǐ", "đại từ", "Bạn"],
    ["他", "tā", "đại từ", "Anh ấy"],
    ["她", "tā", "đại từ", "Cô ấy"],
    ["我们", "wǒmen", "đại từ", "Chúng tôi"],
    ["名字", "míngzi", "danh từ", "Tên"],
  ], [
    ["我叫小龙。", "Wǒ jiào Xiǎo Lóng.", "Tôi tên Tiểu Long."],
    ["你叫什么名字？", "Nǐ jiào shénme míngzi?", "Bạn tên là gì?"],
    ["他是我朋友。", "Tā shì wǒ péngyou.", "Anh ấy là bạn tôi."],
    ["我们是同学。", "Wǒmen shì tóngxué.", "Chúng tôi là bạn học."],
  ], g("Hỏi tên", "你叫什么名字？", "叫 là được gọi là. 什么 hỏi cái gì.", [
    ["我叫阿明。", "Wǒ jiào Ā Míng.", "Tôi tên A Minh."],
  ]), r("Làm quen", "你叫什么名字？我叫小龙。她是我同学。", "Nǐ jiào shénme míngzi? Wǒ jiào Xiǎo Lóng. Tā shì wǒ tóngxué.", "Bạn tên gì? Tôi tên Tiểu Long. Cô ấy là bạn học của tôi.")),
  makeLesson(1, 3, "Số đếm", "🔢", [
    ["一", "yī", "số từ", "Một"],
    ["二", "èr", "số từ", "Hai"],
    ["三", "sān", "số từ", "Ba"],
    ["五", "wǔ", "số từ", "Năm"],
    ["八", "bā", "số từ", "Tám"],
    ["十", "shí", "số từ", "Mười"],
  ], [
    ["我要一个。", "Wǒ yào yí gè.", "Tôi muốn một cái."],
    ["现在八点。", "Xiànzài bā diǎn.", "Bây giờ là tám giờ."],
    ["我们三个人。", "Wǒmen sān gè rén.", "Chúng tôi ba người."],
    ["一共十块。", "Yígòng shí kuài.", "Tất cả mười đồng."],
  ], g("Số và từ đếm", "số + 个 + danh từ", "个 là từ đếm phổ biến cho người và đồ.", [
    ["两个朋友。", "Liǎng gè péngyou.", "Hai người bạn."],
  ]), r("Đếm người", "我们五个人。我要一个杯子。现在十点。", "Wǒmen wǔ gè rén. Wǒ yào yí gè bēizi. Xiànzài shí diǎn.", "Chúng tôi năm người. Tôi muốn một cái cốc. Bây giờ mười giờ.")),
  makeLesson(1, 4, "Hôm nay", "📅", [
    ["今天", "jīntiān", "danh từ", "Hôm nay"],
    ["明天", "míngtiān", "danh từ", "Ngày mai"],
    ["昨天", "zuótiān", "danh từ", "Hôm qua"],
    ["年", "nián", "danh từ", "Năm"],
    ["月", "yuè", "danh từ", "Tháng"],
    ["现在", "xiànzài", "danh từ", "Bây giờ"],
  ], [
    ["今天星期一。", "Jīntiān xīngqīyī.", "Hôm nay thứ hai."],
    ["明天我不去。", "Míngtiān wǒ bú qù.", "Ngày mai tôi không đi."],
    ["昨天很冷。", "Zuótiān hěn lěng.", "Hôm qua rất lạnh."],
    ["现在是三月。", "Xiànzài shì sān yuè.", "Bây giờ là tháng ba."],
  ], g("Nói ngày", "今天 / 明天 / 昨天", "Ba từ này đứng đầu câu, giống tiếng Việt.", [
    ["明天见。", "Míngtiān jiàn.", "Ngày mai gặp."],
  ]), r("Hẹn ngày", "今天很忙。明天我们学习。昨天我休息了。", "Jīntiān hěn máng. Míngtiān wǒmen xuéxí. Zuótiān wǒ xiūxi le.", "Hôm nay rất bận. Ngày mai chúng tôi học. Hôm qua tôi đã nghỉ.")),
  makeLesson(1, 5, "Gia đình", "🏠", [
    ["家", "jiā", "danh từ", "Nhà / gia đình"],
    ["爸爸", "bàba", "danh từ", "Bố"],
    ["妈妈", "māma", "danh từ", "Mẹ"],
    ["哥哥", "gēge", "danh từ", "Anh trai"],
    ["妹妹", "mèimei", "danh từ", "Em gái"],
    ["孩子", "háizi", "danh từ", "Con / trẻ"],
  ], [
    ["我家有四口人。", "Wǒ jiā yǒu sì kǒu rén.", "Nhà tôi có bốn người."],
    ["这是我妈妈。", "Zhè shì wǒ māma.", "Đây là mẹ tôi."],
    ["哥哥在工作。", "Gēge zài gōngzuò.", "Anh trai đang làm việc."],
    ["妹妹是学生。", "Mèimei shì xuésheng.", "Em gái là học sinh."],
  ], g("Có người trong nhà", "家有 + số + 口人", "口 là từ đếm cho người trong nhà.", [
    ["他家有三口人。", "Tā jiā yǒu sān kǒu rén.", "Nhà anh ấy có ba người."],
  ]), r("Ảnh gia đình", "这是我爸爸，这是我妈妈。我有一个妹妹。", "Zhè shì wǒ bàba, zhè shì wǒ māma. Wǒ yǒu yí gè mèimei.", "Đây là bố tôi, đây là mẹ tôi. Tôi có một em gái.")),
  makeLesson(1, 6, "Đồ quanh tôi", "✏️", [
    ["书", "shū", "danh từ", "Sách"],
    ["本子", "běnzi", "danh từ", "Vở"],
    ["笔", "bǐ", "danh từ", "Bút"],
    ["杯子", "bēizi", "danh từ", "Cốc"],
    ["电脑", "diànnǎo", "danh từ", "Máy tính"],
    ["手机", "shǒujī", "danh từ", "Điện thoại"],
  ], [
    ["这是我的书。", "Zhè shì wǒ de shū.", "Đây là sách của tôi."],
    ["我有一支笔。", "Wǒ yǒu yì zhī bǐ.", "Tôi có một cây bút."],
    ["杯子里有水。", "Bēizi lǐ yǒu shuǐ.", "Trong cốc có nước."],
    ["手机在桌子上。", "Shǒujī zài zhuōzi shàng.", "Điện thoại ở trên bàn."],
  ], g("Của tôi", "我的 + đồ", "的 nối người với đồ vật.", [
    ["这是你的本子吗？", "Zhè shì nǐ de běnzi ma?", "Đây là vở của bạn à?"],
  ]), r("Trên bàn", "桌子上有书和笔。电脑旁边是手机。", "Zhuōzi shàng yǒu shū hé bǐ. Diànnǎo pángbiān shì shǒujī.", "Trên bàn có sách và bút. Bên cạnh máy tính là điện thoại.")),
  makeLesson(1, 7, "Ăn cơm", "🍚", [
    ["吃", "chī", "động từ", "Ăn"],
    ["米饭", "mǐfàn", "danh từ", "Cơm"],
    ["面条", "miàntiáo", "danh từ", "Mì"],
    ["菜", "cài", "danh từ", "Món / rau"],
    ["肉", "ròu", "danh từ", "Thịt"],
    ["水果", "shuǐguǒ", "danh từ", "Trái cây"],
  ], [
    ["我吃米饭。", "Wǒ chī mǐfàn.", "Tôi ăn cơm."],
    ["你吃面条吗？", "Nǐ chī miàntiáo ma?", "Bạn ăn mì không?"],
    ["这个菜很好吃。", "Zhège cài hěn hǎochī.", "Món này rất ngon."],
    ["饭后吃水果。", "Fàn hòu chī shuǐguǒ.", "Sau cơm ăn trái cây."],
  ], g("Muốn ăn gì", "吃 + món", "Động từ 吃 đứng ngay trước món.", [
    ["我不吃肉。", "Wǒ bù chī ròu.", "Tôi không ăn thịt."],
  ]), r("Bữa trưa", "中午我吃米饭和菜。妹妹吃面条。水果也很甜。", "Zhōngwǔ wǒ chī mǐfàn hé cài. Mèimei chī miàntiáo. Shuǐguǒ yě hěn tián.", "Trưa tôi ăn cơm và món. Em gái ăn mì. Trái cây cũng ngọt.")),
  makeLesson(1, 8, "Uống gì", "🍵", [
    ["喝", "hē", "động từ", "Uống"],
    ["茶", "chá", "danh từ", "Trà"],
    ["水", "shuǐ", "danh từ", "Nước"],
    ["咖啡", "kāfēi", "danh từ", "Cà phê"],
    ["牛奶", "niúnǎi", "danh từ", "Sữa"],
    ["渴", "kě", "tính từ", "Khát"],
  ], [
    ["我渴了，想喝水。", "Wǒ kě le, xiǎng hē shuǐ.", "Tôi khát, muốn uống nước."],
    ["请喝茶。", "Qǐng hē chá.", "Mời uống trà."],
    ["他喝咖啡。", "Tā hē kāfēi.", "Anh ấy uống cà phê."],
    ["孩子喝牛奶。", "Háizi hē niúnǎi.", "Bé uống sữa."],
  ], g("Mời uống", "请喝 + đồ uống", "请 làm câu lịch sự hơn.", [
    ["请喝一杯茶。", "Qǐng hē yì bēi chá.", "Mời uống một tách trà."],
  ]), r("Nhà khách", "你渴吗？我渴了。请喝茶，我喝水。", "Nǐ kě ma? Wǒ kě le. Qǐng hē chá, wǒ hē shuǐ.", "Bạn khát không? Tôi khát rồi. Mời uống trà, tôi uống nước.")),
  makeLesson(1, 9, "Hỏi giá", "💰", [
    ["买", "mǎi", "động từ", "Mua"],
    ["卖", "mài", "động từ", "Bán"],
    ["多少", "duōshao", "đại từ", "Bao nhiêu"],
    ["钱", "qián", "danh từ", "Tiền"],
    ["贵", "guì", "tính từ", "Đắt"],
    ["便宜", "piányi", "tính từ", "Rẻ"],
  ], [
    ["这个多少钱？", "Zhège duōshao qián?", "Cái này bao nhiêu tiền?"],
    ["太贵了。", "Tài guì le.", "Đắt quá."],
    ["那个很便宜。", "Nàge hěn piányi.", "Cái kia rất rẻ."],
    ["我想买书。", "Wǒ xiǎng mǎi shū.", "Tôi muốn mua sách."],
  ], g("Hỏi giá", "多少钱？", "多少 hỏi số lượng hoặc giá. 钱 là tiền.", [
    ["苹果多少钱？", "Píngguǒ duōshao qián?", "Táo bao nhiêu tiền?"],
  ]), r("Ở quán", "这本书多少钱？十块，不贵。我想买。", "Zhè běn shū duōshao qián? Shí kuài, bú guì. Wǒ xiǎng mǎi.", "Quyển này bao nhiêu? Mười đồng, không đắt. Tôi muốn mua.")),
  makeLesson(1, 10, "Đi và đến", "🚶", [
    ["去", "qù", "động từ", "Đi"],
    ["来", "lái", "động từ", "Đến"],
    ["学校", "xuéxiào", "danh từ", "Trường"],
    ["走路", "zǒu lù", "động từ", "Đi bộ"],
    ["出租车", "chūzūchē", "danh từ", "Taxi"],
    ["飞机", "fēijī", "danh từ", "Máy bay"],
  ], [
    ["我去学校。", "Wǒ qù xuéxiào.", "Tôi đi học."],
    ["你来我家吧。", "Nǐ lái wǒ jiā ba.", "Bạn đến nhà tôi nhé."],
    ["我们走路去。", "Wǒmen zǒu lù qù.", "Chúng ta đi bộ."],
    ["他坐飞机来。", "Tā zuò fēijī lái.", "Anh ấy đến bằng máy bay."],
  ], g("Đi đâu", "去 + nơi", "去 đi khỏi đây. 来 đến chỗ người nói.", [
    ["我明天来学校。", "Wǒ míngtiān lái xuéxiào.", "Ngày mai tôi đến trường."],
  ]), r("Sáng đi học", "我走路去学校。妈妈坐出租车去工作。", "Wǒ zǒu lù qù xuéxiào. Māma zuò chūzūchē qù gōngzuò.", "Tôi đi bộ đến trường. Mẹ đi làm bằng taxi.")),
  makeLesson(1, 11, "Mấy giờ", "⏰", [
    ["点", "diǎn", "từ đếm", "Giờ"],
    ["分钟", "fēnzhōng", "danh từ", "Phút"],
    ["上午", "shàngwǔ", "danh từ", "Buổi sáng"],
    ["下午", "xiàwǔ", "danh từ", "Buổi chiều"],
    ["晚上", "wǎnshang", "danh từ", "Buổi tối"],
    ["星期", "xīngqī", "danh từ", "Thứ / tuần"],
  ], [
    ["现在三点。", "Xiànzài sān diǎn.", "Bây giờ là ba giờ."],
    ["上午九点上课。", "Shàngwǔ jiǔ diǎn shàngkè.", "Chín giờ sáng vào lớp."],
    ["下午我去商店。", "Xiàwǔ wǒ qù shāngdiàn.", "Chiều tôi đi cửa hàng."],
    ["晚上见。", "Wǎnshang jiàn.", "Tối gặp."],
  ], g("Nói giờ", "số + 点", "点 là tiếng đồng hồ. Buổi đứng trước số giờ.", [
    ["现在上午十点。", "Xiànzài shàngwǔ shí diǎn.", "Bây giờ mười giờ sáng."],
  ]), r("Thời khóa biểu", "上午八点上课，下午四点回家，晚上看书。", "Shàngwǔ bā diǎn shàngkè, xiàwǔ sì diǎn huí jiā, wǎnshang kàn shū.", "Tám giờ sáng học, bốn giờ chiều về nhà, tối đọc sách.")),
  makeLesson(1, 12, "Thời tiết", "⛅", [
    ["天气", "tiānqì", "danh từ", "Thời tiết"],
    ["热", "rè", "tính từ", "Nóng"],
    ["冷", "lěng", "tính từ", "Lạnh"],
    ["下雨", "xià yǔ", "động từ", "Mưa"],
    ["雪", "xuě", "danh từ", "Tuyết"],
    ["风", "fēng", "danh từ", "Gió"],
  ], [
    ["今天天气很好。", "Jīntiān tiānqì hěn hǎo.", "Thời tiết hôm nay rất đẹp."],
    ["太热了。", "Tài rè le.", "Nóng quá."],
    ["外面在下雨。", "Wàimiàn zài xià yǔ.", "Bên ngoài đang mưa."],
    ["冬天会下雪。", "Dōngtiān huì xià xuě.", "Mùa đông sẽ có tuyết."],
  ], g("Hỏi trời", "天气怎么样？", "怎么样 hỏi tình hình.", [
    ["今天很冷。", "Jīntiān hěn lěng.", "Hôm nay rất lạnh."],
  ]), r("Ra cửa", "今天不热。下午会下雨，风也大。", "Jīntiān bù rè. Xiàwǔ huì xià yǔ, fēng yě dà.", "Hôm nay không nóng. Chiều sẽ mưa, gió cũng lớn.")),
  makeLesson(1, 13, "Màu sắc", "🎨", [
    ["颜色", "yánsè", "danh từ", "Màu"],
    ["红色", "hóngsè", "danh từ", "Màu đỏ"],
    ["白色", "báisè", "danh từ", "Màu trắng"],
    ["黑色", "hēisè", "danh từ", "Màu đen"],
    ["蓝色", "lánsè", "danh từ", "Màu xanh dương"],
    ["绿色", "lǜsè", "danh từ", "Màu xanh lá"],
  ], [
    ["我喜欢蓝色。", "Wǒ xǐhuan lánsè.", "Tôi thích màu xanh dương."],
    ["红色的杯子是我的。", "Hóngsè de bēizi shì wǒ de.", "Cốc đỏ là của tôi."],
    ["他穿黑衣服。", "Tā chuān hēi yīfu.", "Anh ấy mặc áo đen."],
    ["这是什么颜色？", "Zhè shì shénme yánsè?", "Đây là màu gì?"],
  ], g("Màu của đồ", "màu + 的 + đồ", "的 nối màu với đồ vật.", [
    ["白色的书。", "Báisè de shū.", "Quyển sách trắng."],
  ]), r("Chọn cốc", "你喜欢什么颜色？我喜欢绿色。红色的太热了。", "Nǐ xǐhuan shénme yánsè? Wǒ xǐhuan lǜsè. Hóngsè de tài rè le.", "Bạn thích màu gì? Tôi thích xanh lá. Màu đỏ trông nóng quá.")),
  makeLesson(1, 14, "Ở đâu", "📍", [
    ["在", "zài", "động từ", "Ở"],
    ["哪儿", "nǎr", "đại từ", "Đâu"],
    ["这儿", "zhèr", "đại từ", "Đây"],
    ["那儿", "nàr", "đại từ", "Kia"],
    ["里", "lǐ", "danh từ", "Bên trong"],
    ["上", "shàng", "danh từ", "Bên trên"],
  ], [
    ["学校在哪儿？", "Xuéxiào zài nǎr?", "Trường ở đâu?"],
    ["我在这儿。", "Wǒ zài zhèr.", "Tôi ở đây."],
    ["书在桌子上。", "Shū zài zhuōzi shàng.", "Sách ở trên bàn."],
    ["猫在家里。", "Māo zài jiā lǐ.", "Mèo ở trong nhà."],
  ], g("Hỏi vị trí", "在哪儿？", "在 nói vị trí. 哪儿 là đâu.", [
    ["你的手机在哪儿？", "Nǐ de shǒujī zài nǎr?", "Điện thoại của bạn ở đâu?"],
  ]), r("Tìm đồ", "笔在哪儿？在本子上。杯子在那儿。", "Bǐ zài nǎr? Zài běnzi shàng. Bēizi zài nàr.", "Bút ở đâu? Ở trên vở. Cốc ở đằng kia.")),
  makeLesson(1, 15, "Học tiếng", "📚", [
    ["学习", "xuéxí", "động từ", "Học"],
    ["学生", "xuésheng", "danh từ", "Học sinh"],
    ["老师", "lǎoshī", "danh từ", "Giáo viên"],
    ["汉语", "Hànyǔ", "danh từ", "Tiếng Trung"],
    ["写", "xiě", "động từ", "Viết"],
    ["读", "dú", "động từ", "Đọc"],
  ], [
    ["我学习汉语。", "Wǒ xuéxí Hànyǔ.", "Tôi học tiếng Trung."],
    ["她是汉语老师。", "Tā shì Hànyǔ lǎoshī.", "Cô ấy là giáo viên tiếng Trung."],
    ["请写你的名字。", "Qǐng xiě nǐ de míngzi.", "Xin viết tên của bạn."],
    ["我们读课文。", "Wǒmen dú kèwén.", "Chúng tôi đọc bài khóa."],
  ], g("Học cái gì", "学习 + môn", "学习 dùng cho việc học có chủ đích.", [
    ["学生在学习。", "Xuésheng zài xuéxí.", "Học sinh đang học."],
  ]), r("Trong lớp", "老师说：请读，请写。我们学习汉语。", "Lǎoshī shuō: qǐng dú, qǐng xiě. Wǒmen xuéxí Hànyǔ.", "Thầy nói: mời đọc, mời viết. Chúng tôi học tiếng Trung.")),
  makeLesson(1, 16, "Tôi thích", "❤️", [
    ["喜欢", "xǐhuan", "động từ", "Thích"],
    ["爱", "ài", "động từ", "Yêu / rất thích"],
    ["想", "xiǎng", "động từ", "Muốn / nghĩ"],
    ["要", "yào", "động từ", "Cần / muốn"],
    ["看", "kàn", "động từ", "Xem / nhìn"],
    ["电影", "diànyǐng", "danh từ", "Phim"],
  ], [
    ["我喜欢看电影。", "Wǒ xǐhuan kàn diànyǐng.", "Tôi thích xem phim."],
    ["你想喝什么？", "Nǐ xiǎng hē shénme?", "Bạn muốn uống gì?"],
    ["我要一杯茶。", "Wǒ yào yì bēi chá.", "Tôi muốn một tách trà."],
    ["她很爱看书。", "Tā hěn ài kàn shū.", "Cô ấy rất thích đọc sách."],
  ], g("Thích làm gì", "喜欢 + động từ", "喜欢 có thể đứng trước một việc.", [
    ["我喜欢吃水果。", "Wǒ xǐhuan chī shuǐguǒ.", "Tôi thích ăn trái cây."],
  ]), r("Tối nay", "你想看电影吗？我想。我喜欢中国电影。", "Nǐ xiǎng kàn diànyǐng ma? Wǒ xiǎng. Wǒ xǐhuan Zhōngguó diànyǐng.", "Bạn muốn xem phim không? Muốn. Tôi thích phim Trung Quốc.")),
  makeLesson(1, 17, "Công việc", "💼", [
    ["工作", "gōngzuò", "danh từ", "Công việc"],
    ["医生", "yīshēng", "danh từ", "Bác sĩ"],
    ["忙", "máng", "tính từ", "Bận"],
    ["休息", "xiūxi", "động từ", "Nghỉ"],
    ["上班", "shàngbān", "động từ", "Đi làm"],
    ["同学", "tóngxué", "danh từ", "Bạn học"],
  ], [
    ["爸爸是医生。", "Bàba shì yīshēng.", "Bố là bác sĩ."],
    ["今天很忙。", "Jīntiān hěn máng.", "Hôm nay rất bận."],
    ["星期日我们休息。", "Xīngqīrì wǒmen xiūxi.", "Chủ nhật chúng tôi nghỉ."],
    ["我八点上班。", "Wǒ bā diǎn shàngbān.", "Tôi tám giờ đi làm."],
  ], g("Làm nghề gì", "是 + nghề", "是 nối người với nghề nghiệp.", [
    ["妈妈是老师。", "Māma shì lǎoshī.", "Mẹ là giáo viên."],
  ]), r("Một ngày", "我上午上班，下午不忙。晚上休息，看看书。", "Wǒ shàngwǔ shàngbān, xiàwǔ bù máng. Wǎnshang xiūxi, kànkan shū.", "Sáng tôi đi làm, chiều không bận. Tối nghỉ, đọc sách.")),
  makeLesson(1, 18, "Những nơi", "🏥", [
    ["医院", "yīyuàn", "danh từ", "Bệnh viện"],
    ["商店", "shāngdiàn", "danh từ", "Cửa hàng"],
    ["饭店", "fàndiàn", "danh từ", "Nhà hàng"],
    ["中国", "Zhōngguó", "danh từ", "Trung Quốc"],
    ["北京", "Běijīng", "danh từ", "Bắc Kinh"],
    ["哪儿", "nǎr", "đại từ", "Đâu"],
  ], [
    ["医院在前面。", "Yīyuàn zài qiánmiàn.", "Bệnh viện ở phía trước."],
    ["我们去饭店吃饭。", "Wǒmen qù fàndiàn chīfàn.", "Chúng tôi đi nhà hàng ăn cơm."],
    ["商店里人很多。", "Shāngdiàn lǐ rén hěn duō.", "Trong cửa hàng rất đông."],
    ["他在北京学习。", "Tā zài Běijīng xuéxí.", "Anh ấy học ở Bắc Kinh."],
  ], g("Đi một nơi", "去 + nơi + làm gì", "Nơi đứng giữa 去 và việc.", [
    ["去商店买水。", "Qù shāngdiàn mǎi shuǐ.", "Đi cửa hàng mua nước."],
  ]), r("Cuối tuần", "星期六我们去商店。中午在饭店吃饭。", "Xīngqīliù wǒmen qù shāngdiàn. Zhōngwǔ zài fàndiàn chīfàn.", "Thứ bảy chúng tôi đi cửa hàng. Trưa ăn ở nhà hàng.")),
  makeLesson(1, 19, "To, nhỏ, nhiều", "📏", [
    ["大", "dà", "tính từ", "To"],
    ["小", "xiǎo", "tính từ", "Nhỏ"],
    ["多", "duō", "tính từ", "Nhiều"],
    ["少", "shǎo", "tính từ", "Ít"],
    ["好", "hǎo", "tính từ", "Tốt"],
    ["怎么样", "zěnmeyàng", "đại từ", "Thế nào"],
  ], [
    ["这个太大了。", "Zhège tài dà le.", "Cái này to quá."],
    ["我要小的。", "Wǒ yào xiǎo de.", "Tôi muốn cái nhỏ."],
    ["人很多，椅子很少。", "Rén hěn duō, yǐzi hěn shǎo.", "Người rất nhiều, ghế rất ít."],
    ["你的汉语怎么样？", "Nǐ de Hànyǔ zěnmeyàng?", "Tiếng Trung của bạn thế nào?"],
  ], g("Rất", "很 + tính từ", "很 đứng trước tính từ. Không có 很, câu đôi khi nghe so sánh.", [
    ["今天很好。", "Jīntiān hěn hǎo.", "Hôm nay rất tốt."],
  ]), r("Chọn ghế", "这个椅子太小。那个很大，也很好。", "Zhège yǐzi tài xiǎo. Nàge hěn dà, yě hěn hǎo.", "Ghế này nhỏ quá. Cái kia rất to, cũng rất tốt.")),
  makeLesson(1, 20, "Ôn tập cấp 1", "🏆", [
    ["的", "de", "trợ từ", "Của / nối"],
    ["了", "le", "trợ từ", "Rồi"],
    ["吗", "ma", "trợ từ", "Không / à"],
    ["很", "hěn", "phó từ", "Rất"],
    ["和", "hé", "liên từ", "Và"],
    ["在", "zài", "giới từ", "Ở / đang"],
  ], [
    ["你是学生吗？", "Nǐ shì xuésheng ma?", "Bạn là học sinh à?"],
    ["我学习汉语了。", "Wǒ xuéxí Hànyǔ le.", "Tôi đã học tiếng Trung rồi."],
    ["爸爸和妈妈都在家。", "Bàba hé māma dōu zài jiā.", "Bố và mẹ đều ở nhà."],
    ["今天天气很好。", "Jīntiān tiānqì hěn hǎo.", "Thời tiết hôm nay rất đẹp."],
  ], g("Câu hỏi 吗", "……吗？", "吗 cuối câu biến câu trần thuật thành câu hỏi có-không.", [
    ["你忙吗？", "Nǐ máng ma?", "Bạn bận không?"],
  ]), r("Một ngày của tôi", "我是学生。上午去学校，下午回家吃饭。我很喜欢汉语。", "Wǒ shì xuésheng. Shàngwǔ qù xuéxiào, xiàwǔ huí jiā chīfàn. Wǒ hěn xǐhuan Hànyǔ.", "Tôi là học sinh. Sáng đến trường, chiều về nhà ăn cơm. Tôi rất thích tiếng Trung.")),
];

const hsk2: HskLesson[] = [
  makeLesson(2, 1, "Vì và nên", "💡", [
    ["因为", "yīnwèi", "liên từ", "Vì"],
    ["所以", "suǒyǐ", "liên từ", "Nên"],
    ["但是", "dànshì", "liên từ", "Nhưng"],
    ["虽然", "suīrán", "liên từ", "Tuy"],
    ["还是", "háishì", "phó từ", "Vẫn / hay là"],
    ["已经", "yǐjīng", "phó từ", "Đã"],
  ], [
    ["因为下雨，所以我坐车。", "Yīnwèi xià yǔ, suǒyǐ wǒ zuò chē.", "Vì mưa nên tôi đi xe."],
    ["虽然很忙，但是我很高兴。", "Suīrán hěn máng, dànshì wǒ hěn gāoxìng.", "Tuy bận nhưng tôi rất vui."],
    ["你喝茶还是喝水？", "Nǐ hē chá háishì hē shuǐ?", "Bạn uống trà hay nước?"],
    ["我已经吃了。", "Wǒ yǐjīng chī le.", "Tôi ăn rồi."],
  ], g("Vì nên", "因为……所以……", "Hai vế đi với nhau. Có thể bỏ 因为 nhưng giữ 所以.", [
    ["因为冷，所以关门。", "Yīnwèi lěng, suǒyǐ guān mén.", "Vì lạnh nên đóng cửa."],
  ]), r("Đổi kế hoạch", "因为今天很热，所以我们不去走路。我们还是在家看书吧。", "Yīnwèi jīntiān hěn rè, suǒyǐ wǒmen bú qù zǒu lù. Wǒmen háishì zài jiā kàn shū ba.", "Vì hôm nay nóng nên chúng tôi không đi bộ. Vẫn ở nhà đọc sách vậy.")),
  makeLesson(2, 2, "So sánh", "⚖️", [
    ["比", "bǐ", "giới từ", "Hơn"],
    ["最", "zuì", "phó từ", "Nhất"],
    ["一样", "yíyàng", "tính từ", "Giống nhau"],
    ["更", "gèng", "phó từ", "Còn hơn"],
    ["没有", "méiyǒu", "động từ", "Không bằng"],
    ["得", "de", "trợ từ", "Đến mức"],
  ], [
    ["今天比昨天热。", "Jīntiān bǐ zuótiān rè.", "Hôm nay nóng hơn hôm qua."],
    ["他跑得很快。", "Tā pǎo de hěn kuài.", "Anh ấy chạy rất nhanh."],
    ["这件最便宜。", "Zhè jiàn zuì piányi.", "Cái này rẻ nhất."],
    ["我和你一样高。", "Wǒ hé nǐ yíyàng gāo.", "Tôi cao bằng bạn."],
  ], g("Hơn", "A 比 B + tính từ", "Tính từ đứng sau, không thêm 很.", [
    ["茶比咖啡便宜。", "Chá bǐ kāfēi piányi.", "Trà rẻ hơn cà phê."],
  ]), r("Chọn áo", "红色的比蓝色的贵。白色的最便宜，也很好看。", "Hóngsè de bǐ lánsè de guì. Báisè de zuì piányi, yě hěn hǎokàn.", "Cái đỏ đắt hơn cái xanh. Cái trắng rẻ nhất, cũng đẹp.")),
  makeLesson(2, 3, "Cảm thấy", "💭", [
    ["觉得", "juéde", "động từ", "Cảm thấy"],
    ["希望", "xīwàng", "động từ", "Hy vọng"],
    ["知道", "zhīdào", "động từ", "Biết"],
    ["认识", "rènshi", "động từ", "Quen"],
    ["介绍", "jièshào", "động từ", "Giới thiệu"],
    ["可能", "kěnéng", "phó từ", "Có thể"],
  ], [
    ["我觉得这个很好。", "Wǒ juéde zhège hěn hǎo.", "Tôi thấy cái này rất tốt."],
    ["希望你明天来。", "Xīwàng nǐ míngtiān lái.", "Mong bạn ngày mai đến."],
    ["我认识他。", "Wǒ rènshi tā.", "Tôi quen anh ấy."],
    ["可能要下雨。", "Kěnéng yào xià yǔ.", "Có thể sắp mưa."],
  ], g("Tôi thấy", "我觉得 + câu", "觉得 nói ý kiến của mình, không phải sự thật chắc chắn.", [
    ["你觉得怎么样？", "Nǐ juéde zěnmeyàng?", "Bạn thấy thế nào?"],
  ]), r("Giới thiệu bạn", "我介绍一下，这是小雨。我觉得你们会认识的。", "Wǒ jièshào yíxià, zhè shì Xiǎo Yǔ. Wǒ juéde nǐmen huì rènshi de.", "Tôi giới thiệu, đây là Tiểu Vũ. Tôi nghĩ các bạn sẽ quen nhau.")),
  makeLesson(2, 4, "Chuẩn bị", "🎒", [
    ["准备", "zhǔnbèi", "động từ", "Chuẩn bị"],
    ["开始", "kāishǐ", "động từ", "Bắt đầu"],
    ["结束", "jiéshù", "động từ", "Kết thúc"],
    ["一起", "yìqǐ", "phó từ", "Cùng nhau"],
    ["帮忙", "bāngmáng", "động từ", "Giúp"],
    ["应该", "yīnggāi", "phó từ", "Nên"],
  ], [
    ["我们准备出发。", "Wǒmen zhǔnbèi chūfā.", "Chúng tôi chuẩn bị xuất phát."],
    ["课八点开始。", "Kè bā diǎn kāishǐ.", "Lớp bắt đầu lúc tám giờ."],
    ["你可以帮忙吗？", "Nǐ kěyǐ bāngmáng ma?", "Bạn giúp được không?"],
    ["我们应该休息一下。", "Wǒmen yīnggāi xiūxi yíxià.", "Chúng ta nên nghỉ một chút."],
  ], g("Nên", "应该 + động từ", "应该 là lời khuyên, không phải mệnh lệnh gắt.", [
    ["你应该早点儿睡。", "Nǐ yīnggāi zǎo diǎnr shuì.", "Bạn nên ngủ sớm một chút."],
  ]), r("Trước buổi học", "请准备书和笔。我们一起读。九点结束。", "Qǐng zhǔnbèi shū hé bǐ. Wǒmen yìqǐ dú. Jiǔ diǎn jiéshù.", "Mời chuẩn bị sách và bút. Chúng ta cùng đọc. Chín giờ kết thúc.")),
  makeLesson(2, 5, "Đi lại trong thành phố", "🚌", [
    ["离", "lí", "giới từ", "Cách"],
    ["远", "yuǎn", "tính từ", "Xa"],
    ["近", "jìn", "tính từ", "Gần"],
    ["往", "wǎng", "giới từ", "Về phía"],
    ["从", "cóng", "giới từ", "Từ"],
    ["到", "dào", "động từ", "Đến"],
  ], [
    ["学校离我家很近。", "Xuéxiào lí wǒ jiā hěn jìn.", "Trường rất gần nhà tôi."],
    ["从这儿到车站远吗？", "Cóng zhèr dào chēzhàn yuǎn ma?", "Từ đây đến ga xa không?"],
    ["往前走十分钟。", "Wǎng qián zǒu shí fēnzhōng.", "Đi thẳng mười phút."],
    ["我从家到公司要一个小时。", "Wǒ cóng jiā dào gōngsī yào yí gè xiǎoshí.", "Từ nhà đến công ty tôi mất một tiếng."],
  ], g("Cách bao xa", "A 离 B + xa/gần", "离 nói khoảng cách giữa hai nơi.", [
    ["银行离商店不远。", "Yínháng lí shāngdiàn bù yuǎn.", "Ngân hàng không xa cửa hàng."],
  ]), r("Hỏi đường", "请问，饭店离这儿远吗？不远，往左走就到。", "Qǐngwèn, fàndiàn lí zhèr yuǎn ma? Bù yuǎn, wǎng zuǒ zǒu jiù dào.", "Xin hỏi, nhà hàng cách đây xa không? Không xa, đi bên trái là tới.")),
  makeLesson(2, 6, "Mua quần áo", "👕", [
    ["衣服", "yīfu", "danh từ", "Quần áo"],
    ["穿", "chuān", "động từ", "Mặc"],
    ["件", "jiàn", "từ đếm", "Cái (áo)"],
    ["试", "shì", "động từ", "Thử"],
    ["合适", "héshì", "tính từ", "Vừa"],
    ["换", "huàn", "động từ", "Đổi"],
  ], [
    ["我想试这件衣服。", "Wǒ xiǎng shì zhè jiàn yīfu.", "Tôi muốn thử cái áo này."],
    ["有点儿小，能换吗？", "Yǒudiǎnr xiǎo, néng huàn ma?", "Hơi nhỏ, đổi được không?"],
    ["这件很合适。", "Zhè jiàn hěn héshì.", "Cái này rất vừa."],
    ["你穿蓝色很好看。", "Nǐ chuān lánsè hěn hǎokàn.", "Bạn mặc xanh rất đẹp."],
  ], g("Hơi", "有点儿 + tính từ", "有点儿 nói mức hơi, thường là điều không vừa ý.", [
    ["有点儿贵。", "Yǒudiǎnr guì.", "Hơi đắt."],
  ]), r("Phòng thử đồ", "这件有点儿大。请换一件小的。那件很合适。", "Zhè jiàn yǒudiǎnr dà. Qǐng huàn yí jiàn xiǎo de. Nà jiàn hěn héshì.", "Cái này hơi to. Xin đổi cái nhỏ hơn. Cái kia rất vừa.")),
  makeLesson(2, 7, "Nhà hàng", "🍜", [
    ["菜单", "càidān", "danh từ", "Thực đơn"],
    ["点菜", "diǎn cài", "động từ", "Gọi món"],
    ["服务员", "fúwùyuán", "danh từ", "Nhân viên"],
    ["味道", "wèidào", "danh từ", "Vị"],
    ["辣", "là", "tính từ", "Cay"],
    ["甜", "tián", "tính từ", "Ngọt"],
  ], [
    ["请给我菜单。", "Qǐng gěi wǒ càidān.", "Cho tôi thực đơn."],
    ["我们点两个菜。", "Wǒmen diǎn liǎng gè cài.", "Chúng tôi gọi hai món."],
    ["这个太辣了。", "Zhège tài là le.", "Cái này cay quá."],
    ["味道很好。", "Wèidào hěn hǎo.", "Vị rất ngon."],
  ], g("Gọi giúp", "请给 + người + đồ", "给 nói vật chuyển tới ai.", [
    ["请给他一杯水。", "Qǐng gěi tā yì bēi shuǐ.", "Cho anh ấy một cốc nước."],
  ]), r("Gọi món", "服务员，请点菜。我要一个不辣的。他要甜的。", "Fúwùyuán, qǐng diǎn cài. Wǒ yào yí gè bú là de. Tā yào tián de.", "Nhân viên ơi, gọi món. Tôi muốn món không cay. Anh ấy muốn món ngọt.")),
  makeLesson(2, 8, "Cơ thể và bệnh", "🤒", [
    ["身体", "shēntǐ", "danh từ", "Cơ thể"],
    ["生病", "shēng bìng", "động từ", "Bị ốm"],
    ["疼", "téng", "động từ", "Đau"],
    ["药", "yào", "danh từ", "Thuốc"],
    ["休息", "xiūxi", "động từ", "Nghỉ"],
    ["舒服", "shūfu", "tính từ", "Dễ chịu"],
  ], [
    ["我头疼。", "Wǒ tóu téng.", "Tôi đau đầu."],
    ["你生病了吗？", "Nǐ shēng bìng le ma?", "Bạn bị ốm à?"],
    ["吃了药就休息。", "Chī le yào jiù xiūxi.", "Uống thuốc rồi hãy nghỉ."],
    ["今天舒服一点儿了。", "Jīntiān shūfu yìdiǎnr le.", "Hôm nay dễ chịu hơn một chút."],
  ], g("Chỗ nào đau", "chỗ + 疼", "疼 đứng sau bộ phận cơ thể.", [
    ["我肚子疼。", "Wǒ dùzi téng.", "Tôi đau bụng."],
  ]), r("Xin nghỉ", "我生病了，头疼。今天想休息。已经吃过药了。", "Wǒ shēng bìng le, tóu téng. Jīntiān xiǎng xiūxi. Yǐjīng chī guo yào le.", "Tôi bị ốm, đau đầu. Hôm nay muốn nghỉ. Đã uống thuốc rồi.")),
  makeLesson(2, 9, "Thể thao", "⚽", [
    ["运动", "yùndòng", "danh từ", "Thể thao"],
    ["跑步", "pǎo bù", "động từ", "Chạy bộ"],
    ["游泳", "yóuyǒng", "động từ", "Bơi"],
    ["踢", "tī", "động từ", "Đá"],
    ["足球", "zúqiú", "danh từ", "Bóng đá"],
    ["健康", "jiànkāng", "tính từ", "Khỏe mạnh"],
  ], [
    ["我每天跑步。", "Wǒ měitiān pǎo bù.", "Tôi chạy bộ mỗi ngày."],
    ["周末我们踢足球。", "Zhōumò wǒmen tī zúqiú.", "Cuối tuần chúng tôi đá bóng."],
    ["游泳对身体好。", "Yóuyǒng duì shēntǐ hǎo.", "Bơi tốt cho cơ thể."],
    ["运动让人健康。", "Yùndòng ràng rén jiànkāng.", "Tập thể thao làm người khỏe."],
  ], g("Tốt cho", "对 + người/vật + 好", "对 nói đối tượng chịu tác động.", [
    ["喝水对身体好。", "Hē shuǐ duì shēntǐ hǎo.", "Uống nước tốt cho cơ thể."],
  ]), r("Sáng chủ nhật", "早上我们一起跑步。下午他去游泳。运动以后都很舒服。", "Zǎoshang wǒmen yìqǐ pǎo bù. Xiàwǔ tā qù yóuyǒng. Yùndòng yǐhòu dōu hěn shūfu.", "Sáng chúng tôi cùng chạy. Chiều anh ấy đi bơi. Sau khi tập ai cũng dễ chịu.")),
  makeLesson(2, 10, "Ở nhà", "🛋️", [
    ["房间", "fángjiān", "danh từ", "Phòng"],
    ["厨房", "chúfáng", "danh từ", "Bếp"],
    ["打扫", "dǎsǎo", "động từ", "Dọn dẹp"],
    ["干净", "gānjìng", "tính từ", "Sạch"],
    ["住", "zhù", "động từ", "Ở"],
    ["邻居", "línjū", "danh từ", "Hàng xóm"],
  ], [
    ["我住在二楼。", "Wǒ zhù zài èr lóu.", "Tôi ở tầng hai."],
    ["厨房很干净。", "Chúfáng hěn gānjìng.", "Bếp rất sạch."],
    ["周末打扫房间。", "Zhōumò dǎsǎo fángjiān.", "Cuối tuần dọn phòng."],
    ["邻居很友好。", "Línjū hěn yǒuhǎo.", "Hàng xóm rất thân thiện."],
  ], g("Ở tại", "住在 + nơi", "在 sau 住 nói địa điểm.", [
    ["他们住在北京。", "Tāmen zhù zài Běijīng.", "Họ ở Bắc Kinh."],
  ]), r("Nhà mới", "这是我的房间。厨房不大，但是很干净。邻居常来帮忙。", "Zhè shì wǒ de fángjiān. Chúfáng bú dà, dànshì hěn gānjìng. Línjū cháng lái bāngmáng.", "Đây là phòng tôi. Bếp không lớn nhưng rất sạch. Hàng xóm hay sang giúp.")),
  makeLesson(2, 11, "Điện thoại", "📱", [
    ["打电话", "dǎ diànhuà", "động từ", "Gọi điện"],
    ["接", "jiē", "động từ", "Nghe máy"],
    ["短信", "duǎnxìn", "danh từ", "Tin nhắn"],
    ["等", "děng", "động từ", "Đợi"],
    ["回来", "huí lái", "động từ", "Quay lại"],
    ["告诉", "gàosu", "động từ", "Bảo / nói cho"],
  ], [
    ["我给你打电话。", "Wǒ gěi nǐ dǎ diànhuà.", "Tôi gọi cho bạn."],
    ["他没接。", "Tā méi jiē.", "Anh ấy không nghe máy."],
    ["请等一下。", "Qǐng děng yíxià.", "Xin đợi một chút."],
    ["告诉我你的号码。", "Gàosu wǒ nǐ de hàomǎ.", "Cho tôi biết số của bạn."],
  ], g("Gọi cho ai", "给 + người + 打电话", "给 chỉ người nhận cuộc gọi.", [
    ["妈妈给我打了电话。", "Māma gěi wǒ dǎ le diànhuà.", "Mẹ đã gọi cho tôi."],
  ]), r("Nhỡ máy", "我打电话，他没接。我发了短信：请回来告诉我。", "Wǒ dǎ diànhuà, tā méi jiē. Wǒ fā le duǎnxìn: qǐng huílái gàosu wǒ.", "Tôi gọi, anh ấy không nghe. Tôi nhắn: về thì báo tôi.")),
  makeLesson(2, 12, "Kế hoạch", "🗓️", [
    ["计划", "jìhuà", "danh từ", "Kế hoạch"],
    ["打算", "dǎsuàn", "động từ", "Định"],
    ["决定", "juédìng", "động từ", "Quyết định"],
    ["改变", "gǎibiàn", "động từ", "Thay đổi"],
    ["最后", "zuìhòu", "danh từ", "Cuối cùng"],
    ["先", "xiān", "phó từ", "Trước"],
  ], [
    ["我打算去北京。", "Wǒ dǎsuàn qù Běijīng.", "Tôi định đi Bắc Kinh."],
    ["最后我们决定坐火车。", "Zuìhòu wǒmen juédìng zuò huǒchē.", "Cuối cùng chúng tôi quyết định đi tàu."],
    ["计划可以改变。", "Jìhuà kěyǐ gǎibiàn.", "Kế hoạch có thể đổi."],
    ["先吃饭，再出发。", "Xiān chīfàn, zài chūfā.", "Ăn cơm trước, rồi xuất phát."],
  ], g("Định làm", "打算 + động từ", "打算 là dự định, chưa chắc đã xảy ra.", [
    ["你打算什么时候走？", "Nǐ dǎsuàn shénme shíhou zǒu?", "Bạn định lúc nào đi?"],
  ]), r("Cuối tuần", "我们打算去公园。先坐车，再走路。如果下雨就改变计划。", "Wǒmen dǎsuàn qù gōngyuán. Xiān zuò chē, zài zǒu lù. Rúguǒ xià yǔ jiù gǎibiàn jìhuà.", "Chúng tôi định đi công viên. Đi xe trước, rồi đi bộ. Nếu mưa thì đổi kế hoạch.")),
  makeLesson(2, 13, "Du lịch", "🧳", [
    ["旅游", "lǚyóu", "động từ", "Du lịch"],
    ["机票", "jīpiào", "danh từ", "Vé máy bay"],
    ["酒店", "jiǔdiàn", "danh từ", "Khách sạn"],
    ["护照", "hùzhào", "danh từ", "Hộ chiếu"],
    ["地图", "dìtú", "danh từ", "Bản đồ"],
    ["安全", "ānquán", "tính từ", "An toàn"],
  ], [
    ["我想去中国旅游。", "Wǒ xiǎng qù Zhōngguó lǚyóu.", "Tôi muốn đi du lịch Trung Quốc."],
    ["机票不太贵。", "Jīpiào bú tài guì.", "Vé máy bay không đắt lắm."],
    ["酒店离车站很近。", "Jiǔdiàn lí chēzhàn hěn jìn.", "Khách sạn rất gần ga."],
    ["出门要带护照。", "Chūmén yào dài hùzhào.", "Ra khỏi nhà phải mang hộ chiếu."],
  ], g("Muốn đi du lịch", "想去 + nơi + 旅游", "旅游 là chuyến đi chơi, không phải đi làm.", [
    ["明年我们去北京旅游。", "Míngnián wǒmen qù Běijīng lǚyóu.", "Năm sau chúng tôi đi Bắc Kinh."],
  ]), r("Chuẩn bị vali", "地图在包里，护照也在。酒店已经订了，机票不太贵。", "Dìtú zài bāo lǐ, hùzhào yě zài. Jiǔdiàn yǐjīng dìng le, jīpiào bú tài guì.", "Bản đồ trong túi, hộ chiếu cũng vậy. Khách sạn đã đặt, vé không đắt lắm.")),
  makeLesson(2, 14, "Thời tiết và áo", "🧥", [
    ["天气预报", "tiānqì yùbào", "danh từ", "Dự báo thời tiết"],
    ["度", "dù", "từ đếm", "Độ"],
    ["带", "dài", "động từ", "Mang"],
    ["伞", "sǎn", "danh từ", "Ô"],
    ["外套", "wàitào", "danh từ", "Áo khoác"],
    ["舒服", "shūfu", "tính từ", "Dễ chịu"],
  ], [
    ["今天二十八度。", "Jīntiān èrshí bā dù.", "Hôm nay 28 độ."],
    ["看天气预报再出门。", "Kàn tiānqì yùbào zài chūmén.", "Xem dự báo rồi hãy ra ngoài."],
    ["请带伞。", "Qǐng dài sǎn.", "Nhớ mang ô."],
    ["穿外套比较舒服。", "Chuān wàitào bǐjiào shūfu.", "Mặc áo khoác dễ chịu hơn."],
  ], g("Rồi hãy", "先看……再……", "再 là bước tiếp theo.", [
    ["先看天气，再决定。", "Xiān kàn tiānqì, zài juédìng.", "Xem thời tiết trước rồi hãy quyết."],
  ]), r("Sáng lạnh", "天气预报说上午冷。我带了外套和伞。中午就舒服了。", "Tiānqì yùbào shuō shàngwǔ lěng. Wǒ dài le wàitào hé sǎn. Zhōngwǔ jiù shūfu le.", "Dự báo nói sáng lạnh. Tôi mang áo khoác và ô. Trưa thì dễ chịu.")),
  makeLesson(2, 15, "Cảm xúc", "😊", [
    ["高兴", "gāoxìng", "tính từ", "Vui"],
    ["生气", "shēng qì", "động từ", "Tức"],
    ["担心", "dānxīn", "động từ", "Lo"],
    ["放心", "fàngxīn", "động từ", "Yên tâm"],
    ["着急", "zháojí", "tính từ", "Sốt ruột"],
    ["笑", "xiào", "động từ", "Cười"],
  ], [
    ["我很高兴认识你。", "Wǒ hěn gāoxìng rènshi nǐ.", "Rất vui được quen bạn."],
    ["别生气。", "Bié shēng qì.", "Đừng tức."],
    ["妈妈很担心。", "Māma hěn dānxīn.", "Mẹ rất lo."],
    ["到了家就放心了。", "Dào le jiā jiù fàngxīn le.", "Về đến nhà là yên tâm."],
  ], g("Đừng", "别 + động từ", "别 là lời khuyên phủ định, nhẹ hơn 不要.", [
    ["别着急，慢慢来。", "Bié zháojí, mànmàn lái.", "Đừng sốt ruột, cứ từ từ."],
  ]), r("Trễ xe", "我迟到了，很着急。朋友笑着说别担心。我放心了。", "Wǒ chídào le, hěn zháojí. Péngyou xiào zhe shuō bié dānxīn. Wǒ fàngxīn le.", "Tôi đến muộn, rất sốt ruột. Bạn cười nói đừng lo. Tôi yên tâm.")),
  makeLesson(2, 16, "Nấu ăn", "🍳", [
    ["做饭", "zuò fàn", "động từ", "Nấu cơm"],
    ["洗", "xǐ", "động từ", "Rửa"],
    ["切", "qiē", "động từ", "Cắt"],
    ["盐", "yán", "danh từ", "Muối"],
    ["新鲜", "xīnxiān", "tính từ", "Tươi"],
    ["味道", "wèidào", "danh từ", "Hương vị"],
  ], [
    ["今晚我做饭。", "Jīnwǎn wǒ zuò fàn.", "Tối nay tôi nấu."],
    ["先洗菜，再切。", "Xiān xǐ cài, zài qiē.", "Rửa rau trước, rồi cắt."],
    ["少放一点儿盐。", "Shǎo fàng yìdiǎnr yán.", "Cho ít muối thôi."],
    ["蔬菜很新鲜。", "Shūcài hěn xīnxiān.", "Rau rất tươi."],
  ], g("Ít một chút", "少 + động từ + 一点儿", "一点儿 làm mức độ nhỏ lại.", [
    ["多喝一点儿水。", "Duō hē yìdiǎnr shuǐ.", "Uống thêm một chút nước."],
  ]), r("Bữa tối", "我洗碗，妹妹切菜。盐少一点，味道就好。", "Wǒ xǐ wǎn, mèimei qiē cài. Yán shǎo yìdiǎn, wèidào jiù hǎo.", "Tôi rửa bát, em gái cắt rau. Ít muối một chút thì ngon.")),
  makeLesson(2, 17, "Mua vé", "🎫", [
    ["票", "piào", "danh từ", "Vé"],
    ["火车站", "huǒchēzhàn", "danh từ", "Ga tàu"],
    ["地铁", "dìtiě", "danh từ", "Tàu điện ngầm"],
    ["张", "zhāng", "từ đếm", "Tờ"],
    ["换", "huàn", "động từ", "Đổi"],
    ["迟到", "chídào", "động từ", "Đến muộn"],
  ], [
    ["我买两张票。", "Wǒ mǎi liǎng zhāng piào.", "Tôi mua hai vé."],
    ["地铁站在哪儿？", "Dìtiě zhàn zài nǎr?", "Ga tàu điện ở đâu?"],
    ["别迟到。", "Bié chídào.", "Đừng đến muộn."],
    ["这张票能换吗？", "Zhè zhāng piào néng huàn ma?", "Vé này đổi được không?"],
  ], g("Từ đếm tờ", "số + 张 + 票", "张 dùng cho vé, giấy, vé xe.", [
    ["一张地铁票。", "Yì zhāng dìtiě piào.", "Một vé tàu điện."],
  ]), r("Ra ga", "我们在火车站见面。我已经买了两张票。别迟到。", "Wǒmen zài huǒchēzhàn jiànmiàn. Wǒ yǐjīng mǎi le liǎng zhāng piào. Bié chídào.", "Chúng ta gặp ở ga. Tôi đã mua hai vé. Đừng muộn.")),
  makeLesson(2, 18, "Giúp nhau", "🤝", [
    ["帮助", "bāngzhù", "động từ", "Giúp đỡ"],
    ["请教", "qǐngjiào", "động từ", "Xin chỉ giáo"],
    ["问题", "wèntí", "danh từ", "Vấn đề"],
    ["回答", "huídá", "động từ", "Trả lời"],
    ["懂", "dǒng", "động từ", "Hiểu"],
    ["清楚", "qīngchu", "tính từ", "Rõ"],
  ], [
    ["我有一个问题。", "Wǒ yǒu yí gè wèntí.", "Tôi có một câu hỏi."],
    ["请你帮我回答。", "Qǐng nǐ bāng wǒ huídá.", "Nhờ bạn trả lời giúp."],
    ["我没听懂。", "Wǒ méi tīng dǒng.", "Tôi chưa nghe hiểu."],
    ["请说得清楚一点儿。", "Qǐng shuō de qīngchu yìdiǎnr.", "Xin nói rõ hơn một chút."],
  ], g("Chưa hiểu", "没 + động từ + 懂", "没 phủ định việc đã xảy ra. 不懂 là không hiểu.", [
    ["这个字我不懂。", "Zhège zì wǒ bù dǒng.", "Chữ này tôi không hiểu."],
  ]), r("Trong lớp", "老师，我有问题。请说慢一点儿，我没听懂。", "Lǎoshī, wǒ yǒu wèntí. Qǐng shuō màn yìdiǎnr, wǒ méi tīng dǒng.", "Thầy ơi, tôi có câu hỏi. Xin nói chậm hơn, tôi chưa nghe hiểu.")),
  makeLesson(2, 19, "Thời gian biểu", "🕒", [
    ["经常", "jīngcháng", "phó từ", "Thường xuyên"],
    ["有时候", "yǒu shíhou", "phó từ", "Đôi khi"],
    ["总是", "zǒngshì", "phó từ", "Luôn luôn"],
    ["以前", "yǐqián", "danh từ", "Trước đây"],
    ["以后", "yǐhòu", "danh từ", "Sau này"],
    ["最近", "zuìjìn", "danh từ", "Gần đây"],
  ], [
    ["我经常跑步。", "Wǒ jīngcháng pǎo bù.", "Tôi thường chạy bộ."],
    ["他总是迟到。", "Tā zǒngshì chídào.", "Anh ấy luôn đến muộn."],
    ["以前我不住这儿。", "Yǐqián wǒ bú zhù zhèr.", "Trước đây tôi không ở đây."],
    ["最近很忙。", "Zuìjìn hěn máng.", "Gần đây rất bận."],
  ], g("Tần suất", "经常 / 有时候 / 总是", "Ba từ này đứng trước động từ.", [
    ["我有时候喝茶。", "Wǒ yǒu shíhou hē chá.", "Đôi khi tôi uống trà."],
  ]), r("Thay đổi", "以前我总是很晚睡。最近我经常早起。以后也想这样。", "Yǐqián wǒ zǒngshì hěn wǎn shuì. Zuìjìn wǒ jīngcháng zǎo qǐ. Yǐhòu yě xiǎng zhèyàng.", "Trước tôi luôn ngủ muộn. Gần đây tôi thường dậy sớm. Sau này cũng muốn vậy.")),
  makeLesson(2, 20, "Ôn tập cấp 2", "🏆", [
    ["如果", "rúguǒ", "liên từ", "Nếu"],
    ["就", "jiù", "phó từ", "Thì"],
    ["为了", "wèile", "giới từ", "Để"],
    ["关于", "guānyú", "giới từ", "Về"],
    ["除了", "chúle", "giới từ", "Ngoài"],
    ["还", "hái", "phó từ", "Còn"],
  ], [
    ["如果下雨，我就不去。", "Rúguǒ xià yǔ, wǒ jiù bú qù.", "Nếu mưa thì tôi không đi."],
    ["为了健康，我每天走路。", "Wèile jiànkāng, wǒ měitiān zǒu lù.", "Để khỏe, tôi đi bộ mỗi ngày."],
    ["除了汉语，我还学英语。", "Chúle Hànyǔ, wǒ hái xué Yīngyǔ.", "Ngoài tiếng Trung, tôi còn học tiếng Anh."],
    ["关于工作，我们明天再说。", "Guānyú gōngzuò, wǒmen míngtiān zài shuō.", "Về việc làm, ngày mai nói tiếp."],
  ], g("Nếu thì", "如果……就……", "就 đứng trước động từ của vế sau.", [
    ["如果你忙，就先休息。", "Rúguǒ nǐ máng, jiù xiān xiūxi.", "Nếu bạn bận thì nghỉ trước."],
  ]), r("Lời nhắn", "如果明天你有时间，我们就去书店。除了看书，还想喝杯茶。", "Rúguǒ míngtiān nǐ yǒu shíjiān, wǒmen jiù qù shūdiàn. Chúle kàn shū, hái xiǎng hē bēi chá.", "Nếu ngày mai bạn có giờ, chúng ta đi hiệu sách. Ngoài đọc sách, còn muốn uống một tách trà.")),
];

const laterTitles = [
  ["Chào xã giao", "Kể một ngày", "Đi chợ", "Hẹn bạn", "Xin lỗi lịch sự", "Khen và chê", "Kế hoạch tuần", "Ôn cấp 3"],
  ["Việc văn phòng", "Họp ngắn", "Email", "Đổi lịch", "Báo cáo", "Khách đến", "Nghỉ phép", "Ôn cấp 4"],
  ["Ý kiến", "Nguyên nhân", "Kết quả", "So sánh dài", "Kể chuyện", "Đọc tin", "Thảo luận", "Ôn cấp 5"],
  ["Bài luận ngắn", "Tranh luận", "Văn hóa", "Kinh tế đơn giản", "Môi trường", "Giáo dục", "Thành phố", "Ôn cấp 6"],
  ["Đọc báo", "Tóm tắt", "Phản biện", "Số liệu", "Bài nói", "Nghe dài", "Viết thư", "Ôn cấp 7"],
  ["Văn viết", "Ẩn dụ đơn giản", "Thuyết trình", "Phỏng vấn", "Dịch ý", "Sửa bài", "Chủ đề tự do", "Ôn cấp 8"],
];

function placeholder(level: number, index: number, title: string): HskLesson {
  return makeLesson(
    level,
    index,
    title,
    "📘",
    [
      ["学习", "xuéxí", "động từ", "Học"],
      ["复习", "fùxí", "động từ", "Ôn"],
    ],
    [
      [`这是第${index}课，我们继续学习。`, `Zhè shì dì ${index} kè, wǒmen jìxù xuéxí.`, `Đây là bài ${index}, chúng ta học tiếp.`],
      ["请先复习以前的词。", "Qǐng xiān fùxí yǐqián de cí.", "Hãy ôn từ cũ trước."],
    ],
    g("Bài đang viết thêm", "继续 + động từ", "Cấp này mới có khung. Từ vựng đầy đủ sẽ được thêm sau.", [
      ["我们继续学习。", "Wǒmen jìxù xuéxí.", "Chúng ta học tiếp."],
    ]),
    r("Ghi chú", "这一课还在准备中。请先复习。", "Zhè yì kè hái zài zhǔnbèi zhōng. Qǐng xiān fùxí.", "Bài này vẫn đang soạn. Hãy ôn trước."),
    true,
  );
}

function padTitles(titles: string[], level: number) {
  const out = [...titles];
  let extra = 1;
  while (out.length < 20) {
    out.splice(out.length - 1, 0, `Luyện ${level}.${extra}`);
    extra += 1;
  }
  return out.slice(0, 20);
}

const higher = laterTitles.flatMap((titles, offset) => {
  const level = offset + 3;
  return padTitles(titles, level).map((title, index) => placeholder(level, index + 1, title));
});

export const HSK_LESSONS: HskLesson[] = [...hsk1, ...hsk2, ...higher];

export function lessonsInLevel(level: number) {
  return HSK_LESSONS.filter((lesson) => lesson.level === level);
}

export function findLesson(id: string) {
  return HSK_LESSONS.find((lesson) => lesson.id === id) ?? null;
}

export function sentenceCount(level: number, partial = false) {
  return lessonsInLevel(level)
    .filter((lesson) => lesson.partial === partial)
    .reduce((sum, lesson) => sum + lesson.sentences.length, 0);
}

export const LEVEL1_SENTENCES = sentenceCount(1, false);
