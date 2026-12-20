/**
 * Accurate automatic learner-name translation to Chinese (Hanzi + toned Pinyin)
 * across all 20 supported languages in Chinese SayHi.
 *
 * Priority order:
 * 1. Already Chinese (Hanzi) -> preserved as-is, Pinyin looked up if known.
 * 2. Exact-diacritic Vietnamese Hán-Việt dictionary (strict tone/diacritic accuracy:
 *    Tiên -> 仙 Xiān, Tiến -> 进 Jìn, Tiền -> 钱 Qián, Lê Văn Tiên -> 黎文仙 Lí Wénxiān).
 * 3. Official Xinhua (新华社《世界人名翻译大辞典》) International Names Dictionary
 *    covering 350+ high-frequency names across all 20 interface languages (Latin + native scripts).
 * 4. Native-script romanizer (Cyrillic, Arabic, Devanagari, Hangul, Hiragana/Katakana,
 *    Thai, Khmer, Lao) + Official Xinhua phonetic syllable transliteration fallback.
 */

export interface ChineseNameResult {
  original: string;
  hanzi: string;
  pinyin: string;
  source: "native" | "dictionary" | "phonetic";
}

type Entry = readonly [hanzi: string, pinyin: string];

// ---------------------------------------------------------------------------
// 1. Vietnamese Surnames (position 0 of multi-word Vietnamese names)
// ---------------------------------------------------------------------------
const VI_SURNAMES: Record<string, Entry> = {
  "nguyễn": ["阮", "Ruǎn"],
  "trần": ["陈", "Chén"],
  "lê": ["黎", "Lí"],
  "phạm": ["范", "Fàn"],
  "hoàng": ["黄", "Huáng"],
  "huỳnh": ["黄", "Huáng"],
  "phan": ["潘", "Pān"],
  "vũ": ["武", "Wǔ"],
  "võ": ["武", "Wǔ"],
  "đặng": ["邓", "Dèng"],
  "bùi": ["裴", "Péi"],
  "đỗ": ["杜", "Dù"],
  "hồ": ["胡", "Hú"],
  "ngô": ["吴", "Wú"],
  "dương": ["杨", "Yáng"],
  "lý": ["李", "Lǐ"],
  "đinh": ["丁", "Dīng"],
  "đoàn": ["段", "Duàn"],
  "đào": ["陶", "Táo"],
  "trịnh": ["郑", "Zhèng"],
  "tạ": ["谢", "Xiè"],
  "chu": ["朱", "Zhū"],
  "lưu": ["刘", "Liú"],
  "cao": ["高", "Gāo"],
  "lương": ["梁", "Liáng"],
  "trương": ["张", "Zhāng"],
  "thái": ["蔡", "Cài"],
  "hà": ["何", "Hé"],
  "tô": ["苏", "Sū"],
  "tăng": ["曾", "Zēng"],
  "phùng": ["冯", "Féng"],
  "vương": ["王", "Wáng"],
  "kiều": ["乔", "Qiáo"],
  "mai": ["梅", "Méi"],
  "la": ["罗", "Luó"],
  "lâm": ["林", "Lín"],
  "tống": ["宋", "Sòng"],
  "đường": ["唐", "Táng"],
  "hứa": ["许", "Xǔ"],
  "hàn": ["韩", "Hán"],
  "nghiêm": ["严", "Yán"],
  "doãn": ["尹", "Yǐn"],
  "triệu": ["赵", "Zhào"],
  "quách": ["郭", "Guō"],
  "mạc": ["莫", "Mò"],
  "lữ": ["吕", "Lǚ"],
  "lã": ["吕", "Lǚ"],
  "khổng": ["孔", "Kǒng"],
  "diệp": ["叶", "Yè"],
  "ngụy": ["魏", "Wèi"],
  "giang": ["江", "Jiāng"],
  "lục": ["陆", "Lù"],
  "châu": ["周", "Zhōu"],
  "từ": ["徐", "Xú"],
  "mã": ["马", "Mǎ"],
  "văn": ["文", "Wén"],
  "quản": ["管", "Guǎn"],
  "thạch": ["石", "Shí"],
  "trình": ["程", "Chéng"],
  "bạch": ["白", "Bái"],
  "tôn": ["孙", "Sūn"],
  "khúc": ["曲", "Qū"],
  "ông": ["翁", "Wēng"],
  "trầm": ["沈", "Shěn"],
  "đồng": ["童", "Tóng"],
  "bành": ["彭", "Péng"],
  "thi": ["施", "Shī"],
  "khuất": ["屈", "Qū"],
};

// ---------------------------------------------------------------------------
// 2. Exact-diacritic Vietnamese Hán-Việt Given & Middle Names (280+ entries)
//    Strictly distinguishes diacritics & tones (e.g. tiên != tiến != tiền).
// ---------------------------------------------------------------------------
const VI_NAMES: Record<string, Entry> = {
  // Middle names & common components
  "thị": ["氏", "Shì"],
  "văn": ["文", "Wén"],
  "hữu": ["友", "Yǒu"],
  "đức": ["德", "Dé"],
  "ngọc": ["玉", "Yù"],
  "quốc": ["国", "Guó"],
  "gia": ["家", "Jiā"],
  "bảo": ["宝", "Bǎo"],
  "đình": ["庭", "Tíng"],
  "xuân": ["春", "Chūn"],
  "hồng": ["红", "Hóng"],
  "kim": ["金", "Jīn"],
  "quang": ["光", "Guāng"],
  "công": ["公", "Gōng"],
  "nhật": ["日", "Rì"],
  "nguyệt": ["月", "Yuè"],
  "thế": ["世", "Shì"],
  "trọng": ["重", "Zhòng"],

  // A
  "an": ["安", "Ān"],
  "ân": ["恩", "Ēn"],
  "anh": ["英", "Yīng"],
  "ánh": ["映", "Yìng"],
  "ái": ["爱", "Ài"],
  "âu": ["欧", "Ōu"],

  // B
  "bá": ["伯", "Bó"],
  "bách": ["百", "Bǎi"],
  "bạch": ["白", "Bái"],
  "bằng": ["朋", "Péng"],
  "bích": ["碧", "Bì"],
  "biên": ["边", "Biān"],
  "bình": ["平", "Píng"],
  "bửu": ["宝", "Bǎo"],

  // C
  "ca": ["歌", "Gē"],
  "cẩm": ["锦", "Jǐn"],
  "cần": ["勤", "Qín"],
  "cảnh": ["景", "Jǐng"],
  "cao": ["高", "Gāo"],
  "cát": ["吉", "Jí"],
  "chấn": ["振", "Zhèn"],
  "châu": ["珠", "Zhū"],
  "chi": ["芝", "Zhī"],
  "chí": ["志", "Zhì"],
  "chiến": ["战", "Zhàn"],
  "chiêu": ["招", "Zhāo"],
  "chinh": ["征", "Zhēng"],
  "chính": ["正", "Zhèng"],
  "chương": ["章", "Zhāng"],
  "chung": ["忠", "Zhōng"],
  "cúc": ["菊", "Jú"],
  "cương": ["刚", "Gāng"],
  "cường": ["强", "Qiáng"],

  // D / Đ
  "danh": ["名", "Míng"],
  "dân": ["民", "Mín"],
  "di": ["怡", "Yí"],
  "diệp": ["叶", "Yè"],
  "diệu": ["妙", "Miào"],
  "doanh": ["盈", "Yíng"],
  "du": ["悠", "Yōu"],
  "dũng": ["勇", "Yǒng"],
  "dung": ["容", "Róng"],
  "duy": ["维", "Wéi"],
  "duyên": ["缘", "Yuán"],
  "dương": ["阳", "Yáng"],
  "đại": ["大", "Dà"],
  "đan": ["丹", "Dān"],
  "đăng": ["登", "Dēng"],
  "đạt": ["达", "Dá"],
  "đào": ["桃", "Táo"],
  "điền": ["田", "Tián"],
  "điệp": ["蝶", "Dié"],
  "định": ["定", "Dìng"],
  "đoan": ["端", "Duān"],
  "đông": ["东", "Dōng"],
  "đồng": ["同", "Tóng"],

  // G
  "giang": ["江", "Jiāng"],
  "giao": ["娇", "Jiāo"],
  "giáp": ["甲", "Jiǎ"],

  // H
  "hà": ["河", "Hé"],
  "hạ": ["夏", "Xià"],
  "hải": ["海", "Hǎi"],
  "hàm": ["涵", "Hán"],
  "hân": ["欣", "Xīn"],
  "hằng": ["恒", "Héng"],
  "hạnh": ["幸", "Xìng"],
  "hào": ["豪", "Háo"],
  "hảo": ["好", "Hǎo"],
  "hậu": ["厚", "Hòu"],
  "hiền": ["贤", "Xián"],
  "hiển": ["显", "Xiǎn"],
  "hiếu": ["孝", "Xiào"],
  "hiệp": ["协", "Xié"],
  "hoa": ["花", "Huā"],
  "hòa": ["和", "Hé"],
  "hoà": ["和", "Hé"],
  "hóa": ["化", "Huà"],
  "hoá": ["化", "Huà"],
  "hoài": ["怀", "Huái"],
  "hoàn": ["完", "Wán"],
  "hoàng": ["黄", "Huáng"],
  "hợp": ["合", "Hé"],
  "huân": ["勋", "Xūn"],
  "huấn": ["训", "Xùn"],
  "huệ": ["惠", "Huì"],
  "hùng": ["雄", "Xióng"],
  "hưng": ["兴", "Xīng"],
  "hương": ["香", "Xiāng"],
  "hường": ["红", "Hóng"],
  "hưởng": ["享", "Xiǎng"],
  "hướng": ["向", "Xiàng"],
  "huy": ["辉", "Huī"],
  "huyền": ["玄", "Xuán"],
  "huỳnh": ["黄", "Huáng"],

  // K
  "khả": ["可", "Kě"],
  "khải": ["凯", "Kǎi"],
  "khang": ["康", "Kāng"],
  "khanh": ["卿", "Qīng"],
  "khánh": ["庆", "Qìng"],
  "khiêm": ["谦", "Qiān"],
  "khoa": ["科", "Kē"],
  "khôi": ["魁", "Kuí"],
  "khuê": ["奎", "Kuí"],
  "khuyên": ["劝", "Quàn"],
  "kiên": ["坚", "Jiān"],
  "kiệt": ["杰", "Jié"],
  "kiều": ["娇", "Jiāo"],
  "kỳ": ["奇", "Qí"],
  "kỷ": ["纪", "Jì"],

  // L
  "lam": ["蓝", "Lán"],
  "lâm": ["林", "Lín"],
  "lan": ["兰", "Lán"],
  "lân": ["麟", "Lín"],
  "lành": ["良", "Liáng"],
  "lập": ["立", "Lì"],
  "lệ": ["丽", "Lì"],
  "liêm": ["廉", "Lián"],
  "liên": ["莲", "Lián"],
  "liễu": ["柳", "Liǔ"],
  "linh": ["灵", "Líng"],
  "lĩnh": ["领", "Lǐng"],
  "loan": ["鸾", "Luán"],
  "lộc": ["禄", "Lù"],
  "lợi": ["利", "Lì"],
  "long": ["龙", "Lóng"],
  "luân": ["伦", "Lún"],
  "luận": ["论", "Lùn"],
  "lực": ["力", "Lì"],
  "lương": ["良", "Liáng"],
  "ly": ["莉", "Lì"],
  "lý": ["理", "Lǐ"],

  // M
  "mai": ["梅", "Méi"],
  "mẫn": ["敏", "Mǐn"],
  "mạnh": ["孟", "Mèng"],
  "minh": ["明", "Míng"],
  "mộng": ["梦", "Mèng"],
  "mỹ": ["美", "Měi"],

  // N
  "nam": ["南", "Nán"],
  "nga": ["娥", "É"],
  "ngà": ["牙", "Yá"],
  "ngân": ["银", "Yín"],
  "nghị": ["毅", "Yì"],
  "nghĩa": ["义", "Yì"],
  "nguyên": ["原", "Yuán"],
  "nguyện": ["愿", "Yuàn"],
  "nhã": ["雅", "Yǎ"],
  "nhàn": ["闲", "Xián"],
  "nhân": ["仁", "Rén"],
  "nhi": ["儿", "Ér"],
  "nhiên": ["然", "Rán"],
  "như": ["如", "Rú"],
  "nhung": ["绒", "Róng"],
  "nhuận": ["润", "Rùn"],
  "niệm": ["念", "Niàn"],
  "ninh": ["宁", "Níng"],
  "nữ": ["女", "Nǚ"],

  // O
  "oanh": ["莺", "Yīng"],

  // P
  "phát": ["发", "Fā"],
  "phi": ["飞", "Fēi"],
  "phong": ["风", "Fēng"],
  "phú": ["富", "Fù"],
  "phúc": ["福", "Fú"],
  "phước": ["福", "Fú"],
  "phụng": ["凤", "Fèng"],
  "phương": ["芳", "Fāng"],
  "phượng": ["凤", "Fèng"],

  // Q
  "quân": ["军", "Jūn"],
  "quế": ["桂", "Guì"],
  "quý": ["贵", "Guì"],
  "quí": ["贵", "Guì"],
  "quyên": ["娟", "Juān"],
  "quyền": ["权", "Quán"],
  "quyết": ["决", "Jué"],
  "quỳnh": ["琼", "Qióng"],

  // S
  "san": ["珊", "Shān"],
  "sang": ["尚", "Shàng"],
  "sáng": ["创", "Chuàng"],
  "sinh": ["生", "Shēng"],
  "sơn": ["山", "Shān"],
  "sử": ["史", "Shǐ"],
  "sỹ": ["士", "Shì"],
  "sĩ": ["士", "Shì"],

  // T
  "tài": ["才", "Cái"],
  "tâm": ["心", "Xīn"],
  "tân": ["新", "Xīn"],
  "tấn": ["晋", "Jìn"],
  "tây": ["西", "Xī"],
  "thạch": ["石", "Shí"],
  "thái": ["泰", "Tài"],
  "thắm": ["深", "Shēn"],
  "thăng": ["升", "Shēng"],
  "thắng": ["胜", "Shèng"],
  "thẳng": ["直", "Zhí"],
  "thanh": ["清", "Qīng"],
  "thành": ["成", "Chéng"],
  "thạnh": ["盛", "Shèng"],
  "thảo": ["草", "Cǎo"],
  "thi": ["诗", "Shī"],
  "thiên": ["天", "Tiān"],
  "thiện": ["善", "Shàn"],
  "thịnh": ["盛", "Shèng"],
  "thơ": ["诗", "Shī"],
  "thọ": ["寿", "Shòu"],
  "thông": ["通", "Tōng"],
  "thu": ["秋", "Qiū"],
  "thư": ["书", "Shū"],
  "thuận": ["顺", "Shùn"],
  "thuần": ["纯", "Chún"],
  "thục": ["淑", "Shū"],
  "thùy": ["垂", "Chuí"],
  "thuỳ": ["垂", "Chuí"],
  "thúy": ["翠", "Cuì"],
  "thuý": ["翠", "Cuì"],
  "thủy": ["水", "Shuǐ"],
  "thuỷ": ["水", "Shuǐ"],
  "thương": ["商", "Shāng"],
  "thường": ["常", "Cháng"],
  "thượng": ["尚", "Shàng"],
  "tích": ["积", "Jī"],
  "tiên": ["仙", "Xiān"],
  "tiến": ["进", "Jìn"],
  "tiền": ["钱", "Qián"],
  "tiệp": ["捷", "Jié"],
  "tín": ["信", "Xìn"],
  "tình": ["情", "Qíng"],
  "toàn": ["全", "Quán"],
  "toán": ["算", "Suàn"],
  "trà": ["茶", "Chá"],
  "trâm": ["簪", "Zān"],
  "trầm": ["沉", "Chén"],
  "trân": ["珍", "Zhēn"],
  "trang": ["庄", "Zhuāng"],
  "trí": ["智", "Zhì"],
  "triết": ["哲", "Zhé"],
  "triều": ["朝", "Cháo"],
  "trinh": ["贞", "Zhēn"],
  "trình": ["程", "Chéng"],
  "trúc": ["竹", "Zhú"],
  "trung": ["忠", "Zhōng"],
  "trường": ["长", "Cháng"],
  "tú": ["秀", "Xiù"],
  "tuân": ["遵", "Zūn"],
  "tuấn": ["俊", "Jùn"],
  "tùng": ["松", "Sōng"],
  "tường": ["祥", "Xiáng"],
  "tuyên": ["宣", "Xuān"],
  "tuyền": ["泉", "Quán"],
  "tuyến": ["线", "Xiàn"],
  "tuyết": ["雪", "Xuě"],

  // U / V / X / Y
  "uyển": ["婉", "Wǎn"],
  "uyên": ["婉", "Wǎn"],
  "vân": ["云", "Yún"],
  "vi": ["薇", "Wēi"],
  "vĩ": ["伟", "Wěi"],
  "vỹ": ["伟", "Wěi"],
  "viên": ["圆", "Yuán"],
  "viễn": ["远", "Yuǎn"],
  "việt": ["越", "Yuè"],
  "vinh": ["荣", "Róng"],
  "vĩnh": ["永", "Yǒng"],
  "vũ": ["武", "Wǔ"],
  "vương": ["王", "Wáng"],
  "vượng": ["旺", "Wàng"],
  "vy": ["薇", "Wēi"],
  "xuyên": ["川", "Chuān"],
  "ý": ["意", "Yì"],
  "yên": ["安", "Ān"],
  "yến": ["燕", "Yàn"],
};

// Unaccented Vietnamese fallback (ONLY used when locale === "vi" and exact accented match misses)
const VI_UNACCENTED_SURNAMES: Record<string, Entry> = {
  nguyen: ["阮", "Ruǎn"],
  tran: ["陈", "Chén"],
  le: ["黎", "Lí"],
  pham: ["范", "Fàn"],
  hoang: ["黄", "Huáng"],
  huynh: ["黄", "Huáng"],
  phan: ["潘", "Pān"],
  vu: ["武", "Wǔ"],
  vo: ["武", "Wǔ"],
  dang: ["邓", "Dèng"],
  bui: ["裴", "Péi"],
  do: ["杜", "Dù"],
  ho: ["胡", "Hú"],
  ngo: ["吴", "Wú"],
  duong: ["杨", "Yáng"],
  ly: ["李", "Lǐ"],
  dinh: ["丁", "Dīng"],
  doan: ["段", "Duàn"],
  dao: ["陶", "Táo"],
  trinh: ["郑", "Zhèng"],
  ta: ["谢", "Xiè"],
  chu: ["朱", "Zhū"],
  luu: ["刘", "Liú"],
  cao: ["高", "Gāo"],
  luong: ["梁", "Liáng"],
  truong: ["张", "Zhāng"],
  thai: ["蔡", "Cài"],
  ha: ["何", "Hé"],
  to: ["苏", "Sū"],
  tang: ["曾", "Zēng"],
  phung: ["冯", "Féng"],
  vuong: ["王", "Wáng"],
  trieu: ["赵", "Zhào"],
  quach: ["郭", "Guō"],
  lam: ["林", "Lín"],
  tong: ["宋", "Sòng"],
};

const VI_UNACCENTED_NAMES: Record<string, Entry> = {
  van: ["文", "Wén"],
  thi: ["氏", "Shì"],
  huu: ["友", "Yǒu"],
  duc: ["德", "Dé"],
  ngoc: ["玉", "Yù"],
  quoc: ["国", "Guó"],
  gia: ["家", "Jiā"],
  bao: ["宝", "Bǎo"],
  xuan: ["春", "Chūn"],
  hong: ["红", "Hóng"],
  kim: ["金", "Jīn"],
  quang: ["光", "Guāng"],
  minh: ["明", "Míng"],
  lan: ["兰", "Lán"],
  nam: ["南", "Nán"],
  an: ["安", "Ān"],
  anh: ["英", "Yīng"],
  huy: ["辉", "Huī"],
  linh: ["灵", "Líng"],
  trang: ["庄", "Zhuāng"],
  trung: ["忠", "Zhōng"],
  khoa: ["科", "Kē"],
  duy: ["维", "Wéi"],
  dat: ["达", "Dá"],
  phuc: ["福", "Fú"],
  long: ["龙", "Lóng"],
  khanh: ["庆", "Qìng"],
  dung: ["勇", "Yǒng"],
  cuong: ["强", "Qiáng"],
  thao: ["草", "Cǎo"],
  thuy: ["水", "Shuǐ"],
  tuan: ["俊", "Jùn"],
  tung: ["松", "Sōng"],
  vy: ["薇", "Wēi"],
  nhi: ["儿", "Ér"],
  nhung: ["绒", "Róng"],
  quynh: ["琼", "Qióng"],
  ngan: ["银", "Yín"],
  nghia: ["义", "Yì"],
  nhat: ["日", "Rì"],
  binh: ["平", "Píng"],
  chau: ["珠", "Zhū"],
  giang: ["江", "Jiāng"],
  hai: ["海", "Hǎi"],
  hieu: ["孝", "Xiào"],
  huong: ["香", "Xiāng"],
  khang: ["康", "Kāng"],
  kiet: ["杰", "Jié"],
  kien: ["坚", "Jiān"],
  loc: ["禄", "Lù"],
  mai: ["梅", "Méi"],
  manh: ["孟", "Mèng"],
  phong: ["风", "Fēng"],
  phuong: ["芳", "Fāng"],
  quan: ["军", "Jūn"],
  son: ["山", "Shān"],
  tai: ["才", "Cái"],
  tam: ["心", "Xīn"],
  tan: ["新", "Xīn"],
  thang: ["胜", "Shèng"],
  thanh: ["清", "Qīng"],
  thinh: ["盛", "Shèng"],
  thu: ["秋", "Qiū"],
  tien: ["仙", "Xiān"],
  toan: ["全", "Quán"],
  tri: ["智", "Zhì"],
  trong: ["重", "Zhòng"],
  truong: ["长", "Cháng"],
  tu: ["秀", "Xiù"],
  tuyen: ["泉", "Quán"],
  tuyet: ["雪", "Xuě"],
  uyen: ["婉", "Wǎn"],
  viet: ["越", "Yuè"],
  vinh: ["荣", "Róng"],
  yen: ["燕", "Yàn"],
  hung: ["雄", "Xióng"],
  hoa: ["花", "Huā"],
  hien: ["贤", "Xián"],
  nga: ["娥", "É"],
  oanh: ["莺", "Yīng"],
  phat: ["发", "Fā"],
  phu: ["富", "Fù"],
  lien: ["莲", "Lián"],
  loan: ["鸾", "Luán"],
  bich: ["碧", "Bì"],
  chi: ["芝", "Zhī"],
  cuc: ["菊", "Jú"],
  diep: ["叶", "Yè"],
  dieu: ["妙", "Miào"],
  hang: ["恒", "Héng"],
  hanh: ["幸", "Xìng"],
  hue: ["惠", "Huì"],
  my: ["美", "Měi"],
  nhan: ["仁", "Rén"],
  nguyet: ["月", "Yuè"],
  tram: ["簪", "Zān"],
  truc: ["竹", "Zhú"],
  huyen: ["玄", "Xuán"],
};

// ---------------------------------------------------------------------------
// 3. Official Xinhua International Names Dictionary (350+ names across all 20 languages)
// ---------------------------------------------------------------------------
const INTL_NAMES: Record<string, Entry> = {
  // --- English (Male) ---
  david: ["大卫", "Dàwèi"],
  john: ["约翰", "Yuēhàn"],
  michael: ["迈克尔", "Màikè'ěr"],
  mike: ["迈克", "Màikè"],
  james: ["詹姆斯", "Zhānmǔsī"],
  jim: ["吉姆", "Jímǔ"],
  jimmy: ["吉米", "Jímǐ"],
  robert: ["罗伯特", "Luóbótè"],
  rob: ["罗布", "Luóbù"],
  bob: ["鲍勃", "Bàobó"],
  william: ["威廉", "Wēilián"],
  will: ["威尔", "Wēi'ěr"],
  bill: ["比尔", "Bǐ'ěr"],
  richard: ["理查德", "Lǐchádé"],
  thomas: ["托马斯", "Tuōmǎsī"],
  tom: ["汤姆", "Tāngmǔ"],
  tommy: ["汤米", "Tāngmǐ"],
  daniel: ["丹尼尔", "Dānní'ěr"],
  dan: ["丹", "Dān"],
  danny: ["丹尼", "Dānní"],
  matthew: ["马修", "Mǎxiū"],
  matt: ["马特", "Mǎtè"],
  andrew: ["安德鲁", "Āndélǔ"],
  andy: ["安迪", "Āndí"],
  joseph: ["约瑟夫", "Yuēsèfū"],
  joe: ["乔", "Qiáo"],
  christopher: ["克里斯托弗", "Kèlǐsītuōfú"],
  chris: ["克里斯", "Kèlǐsī"],
  alex: ["亚历克斯", "Yàlìkèsī"],
  alexander: ["亚历山大", "Yàlìshāndà"],
  ben: ["本", "Běn"],
  benjamin: ["本杰明", "Běnjiémíng"],
  sam: ["萨姆", "Sàmǔ"],
  samuel: ["塞缪尔", "Sāimiù'ěr"],
  jack: ["杰克", "Jiékè"],
  jackson: ["杰克逊", "Jiékèxùn"],
  peter: ["彼得", "Bǐdé"],
  paul: ["保罗", "Bǎoluó"],
  mark: ["马克", "Mǎkè"],
  kevin: ["凯文", "Kǎiwén"],
  brian: ["布莱恩", "Bùlái'ēn"],
  eric: ["埃里克", "Āilǐkè"],
  jason: ["杰森", "Jiésēn"],
  ryan: ["瑞安", "Ruì'ān"],
  george: ["乔治", "Qiáozhì"],
  henry: ["亨利", "Hēnglì"],
  charles: ["查尔斯", "Chá'ěrsī"],
  charlie: ["查理", "Chálǐ"],
  edward: ["爱德华", "Àidéhuá"],
  adam: ["亚当", "Yàdāng"],
  steve: ["史蒂夫", "Shǐdìfū"],
  steven: ["史蒂文", "Shǐdìwén"],
  stephen: ["斯蒂芬", "Sīdìfēn"],
  nick: ["尼克", "Níkè"],
  nicholas: ["尼古拉斯", "Nígǔlāsī"],
  anthony: ["安东尼", "Āndōngní"],
  tony: ["托尼", "Tuōní"],
  josh: ["乔什", "Qiáoshí"],
  joshua: ["约书亚", "Yuēshūyà"],
  justin: ["贾斯汀", "Jiǎsītīng"],
  brandon: ["布兰登", "Bùlándēng"],
  ethan: ["伊森", "Yīsēn"],
  noah: ["诺亚", "Nuòyà"],
  liam: ["利亚姆", "Lìyàmǔ"],
  oliver: ["奥利弗", "Àolìfú"],
  harry: ["哈利", "Hālì"],
  leo: ["利奥", "Lì'ào"],
  nathan: ["内森", "Nèisēn"],
  aaron: ["亚伦", "Yàlún"],
  jacob: ["雅各布", "Yǎgèbù"],
  luke: ["卢克", "Lúkè"],
  owen: ["欧文", "Ōuwén"],
  dylan: ["迪伦", "Dílún"],
  tyler: ["泰勒", "Tàilè"],
  jordan: ["乔丹", "Qiáodān"],
  frank: ["弗兰克", "Fúlánkè"],
  patrick: ["帕特里克", "Pàtèlǐkè"],
  tim: ["蒂姆", "Dìmǔ"],
  timothy: ["蒂莫西", "Dìmòxī"],
  simon: ["西蒙", "Xīméng"],
  martin: ["马丁", "Mǎdīng"],
  victor: ["维克多", "Wéikèduō"],
  vincent: ["文森特", "Wénsēntè"],
  oscar: ["奥斯卡", "Àosīkǎ"],
  arthur: ["亚瑟", "Yàsè"],
  albert: ["阿尔伯特", "Ā'ěrbótè"],
  alan: ["艾伦", "Àilún"],
  allen: ["艾伦", "Àilún"],
  carl: ["卡尔", "Kǎ'ěr"],
  gary: ["加里", "Jiālǐ"],
  scott: ["斯科特", "Sīkētè"],
  sean: ["肖恩", "Xiào'ēn"],
  shawn: ["肖恩", "Xiào'ēn"],
  bruce: ["布鲁斯", "Bùlǔsī"],
  ray: ["雷", "Léi"],
  jay: ["杰伊", "Jiéyī"],
  smith: ["史密斯", "Shǐmìsī"],
  johnson: ["约翰逊", "Yuēhànxùn"],
  brown: ["布朗", "Bùlǎng"],
  taylor: ["泰勒", "Tàilè"],

  // --- English (Female) ---
  anna: ["安娜", "Ānnà"],
  anne: ["安妮", "Ānnī"],
  annie: ["安妮", "Ānnī"],
  sarah: ["莎拉", "Shālā"],
  sara: ["莎拉", "Shālā"],
  emily: ["艾米丽", "Àimǐlì"],
  emma: ["艾玛", "Àimǎ"],
  jessica: ["杰西卡", "Jiéxīkǎ"],
  lisa: ["丽莎", "Lìshā"],
  mary: ["玛丽", "Mǎlì"],
  sophia: ["索菲亚", "Suǒfēiyà"],
  olivia: ["奥利维亚", "Àolìwéiyà"],
  hannah: ["汉娜", "Hànnà"],
  grace: ["格蕾丝", "Gélěisī"],
  chloe: ["克洛伊", "Kèluòyī"],
  amy: ["艾米", "Àimǐ"],
  lucy: ["露西", "Lùxī"],
  kate: ["凯特", "Kǎitè"],
  katie: ["凯蒂", "Kǎidì"],
  katherine: ["凯瑟琳", "Kǎisèlín"],
  catherine: ["凯瑟琳", "Kǎisèlín"],
  lily: ["莉莉", "Lìlì"],
  mia: ["米娅", "Mǐyà"],
  alice: ["爱丽丝", "Àilìsī"],
  jennifer: ["珍妮弗", "Zhēnnīfú"],
  jenny: ["珍妮", "Zhēnnī"],
  elizabeth: ["伊丽莎白", "Yīlìshābái"],
  rachel: ["瑞秋", "Ruìqiū"],
  laura: ["劳拉", "Láolā"],
  lauren: ["劳伦", "Láolún"],
  megan: ["梅根", "Méigēn"],
  nicole: ["妮可", "Nīkě"],
  ashley: ["阿什莉", "Āshílì"],
  amanda: ["阿曼达", "Āmàndá"],
  samantha: ["萨曼莎", "Sàmànshā"],
  victoria: ["维多利亚", "Wéiduōlìyà"],
  charlotte: ["夏洛特", "Xiàluòtè"],
  amelia: ["阿米莉亚", "Āmǐlìyà"],
  isabella: ["伊莎贝拉", "Yīshābèilā"],
  ella: ["艾拉", "Àilā"],
  ava: ["艾娃", "Àiwá"],
  claire: ["克莱尔", "Kèlái'ěr"],
  helen: ["海伦", "Hǎilún"],
  susan: ["苏珊", "Sūshān"],
  linda: ["琳达", "Líndá"],
  karen: ["凯伦", "Kǎilún"],
  nancy: ["南希", "Nánxī"],
  kelly: ["凯莉", "Kǎilì"],
  julia: ["朱莉娅", "Zhūlìyà"],
  julie: ["朱莉", "Zhūlì"],
  diana: ["戴安娜", "Dài'ānnà"],
  eva: ["伊娃", "Yīwá"],
  rose: ["罗斯", "Luósī"],
  ruby: ["露比", "Lùbǐ"],
  zoe: ["佐伊", "Zuǒyī"],
  natalie: ["娜塔莉", "Nàtǎlì"],
  rebecca: ["丽贝卡", "Lìbèikǎ"],
  stephanie: ["斯蒂芬妮", "Sīdìfēnnī"],
  caroline: ["卡罗琳", "Kǎluólín"],
  angela: ["安吉拉", "Ānjílā"],
  michelle: ["米歇尔", "Mǐxiē'ěr"],
  christina: ["克里斯蒂娜", "Kèlǐsīdìnà"],
  wendy: ["温迪", "Wēndí"],
  cindy: ["辛迪", "Xīndí"],
  vicky: ["维姬", "Wéijī"],
  joy: ["乔伊", "Qiáoyī"],
  jane: ["简", "Jiǎn"],
  elena: ["叶莲娜", "Yèliánnà"],

  // --- Spanish / Portuguese ---
  carlos: ["卡洛斯", "Kǎluòsī"],
  maria: ["玛丽亚", "Mǎlìyà"],
  "maría": ["玛丽亚", "Mǎlìyà"],
  jose: ["何塞", "Hésāi"],
  "josé": ["何塞", "Hésāi"],
  juan: ["胡安", "Hú'ān"],
  luis: ["路易斯", "Lùyìsī"],
  sofia: ["索菲亚", "Suǒfēiyà"],
  "sofía": ["索菲亚", "Suǒfēiyà"],
  diego: ["迭戈", "Diégē"],
  miguel: ["米格尔", "Mǐgé'ěr"],
  pedro: ["佩德罗", "Pèidéluó"],
  pablo: ["巴勃罗", "Bābóluó"],
  lucas: ["卢卡斯", "Lúkǎsī"],
  gabriel: ["加布里埃尔", "Jiābùlǐ'āi'ěr"],
  rafael: ["拉斐尔", "Lāfěi'ěr"],
  alejandro: ["亚历杭德罗", "Yàlìhángdéluó"],
  mateo: ["马特奥", "Mǎtè'ào"],
  santiago: ["圣地亚哥", "Shèngdìyàgē"],
  javier: ["哈维尔", "Hāwéi'ěr"],
  fernando: ["费尔南多", "Fèi'ěrnánduō"],
  ricardo: ["里卡多", "Lǐkǎduō"],
  rodrigo: ["罗德里戈", "Luódélǐgē"],
  sergio: ["塞尔希奥", "Sāi'ěrxī'ào"],
  antonio: ["安东尼奥", "Āndōngní'ào"],
  ana: ["安娜", "Ānnà"],
  carmen: ["卡门", "Kǎmén"],
  lucia: ["露西亚", "Lùxīyà"],
  "lucía": ["露西亚", "Lùxīyà"],
  paula: ["保拉", "Bǎolā"],
  valentina: ["瓦伦蒂娜", "Wǎlúndìnà"],
  camila: ["卡米拉", "Kǎmǐlā"],
  daniela: ["丹妮拉", "Dānnīlā"],
  joao: ["若昂", "Ruò'áng"],
  "joão": ["若昂", "Ruò'áng"],
  thiago: ["蒂亚戈", "Dìyàgē"],
  bruno: ["布鲁诺", "Bùlǔnuò"],
  beatriz: ["贝娅特丽丝", "Bèiyàtèlìsī"],
  mariana: ["玛丽安娜", "Mǎlì'ānnà"],
  larissa: ["拉里萨", "Lālǐsà"],

  // --- Italian ---
  marco: ["马可", "Mǎkě"],
  luca: ["卢卡", "Lúkǎ"],
  matteo: ["马泰奥", "Mǎtài'ào"],
  giulia: ["朱莉娅", "Zhūlìyà"],
  lorenzo: ["洛伦佐", "Luòlúnzuǒ"],
  francesco: ["弗朗切斯科", "Fúlǎngqiēsīkē"],
  alessandro: ["亚历山德罗", "Yàlìshāndéluó"],
  andrea: ["安德烈亚", "Āndélièyà"],
  davide: ["达维德", "Dáwéidé"],
  federico: ["费德里科", "Fèidélǐkē"],
  chiara: ["基娅拉", "Jīyàlā"],
  francesca: ["弗朗切斯卡", "Fúlǎngqiēsīkǎ"],
  martina: ["玛蒂娜", "Mǎdìnà"],
  elisa: ["埃莉萨", "Āilìsà"],
  valentino: ["瓦伦蒂诺", "Wǎlúndìnuò"],
  giovanni: ["乔瓦尼", "Qiáowǎní"],

  // --- French ---
  pierre: ["皮埃尔", "Pí'āi'ěr"],
  jean: ["让", "Ràng"],
  marie: ["玛丽", "Mǎlì"],
  camille: ["卡米耶", "Kǎmǐyē"],
  louis: ["路易", "Lùyì"],
  sophie: ["苏菲", "Sūfēi"],
  julien: ["朱利安", "Zhūlì'ān"],
  nicolas: ["尼古拉", "Nígǔlā"],
  antoine: ["安托万", "Āntuōwàn"],
  hugo: ["雨果", "Yǔguǒ"],
  theo: ["泰奥", "Tài'ào"],
  "théo": ["泰奥", "Tài'ào"],
  maxime: ["马克西姆", "Mǎkèxīmǔ"],
  clara: ["克拉拉", "Kèlālā"],
  lea: ["蕾娅", "Lěiyà"],
  "léa": ["蕾娅", "Lěiyà"],
  manon: ["玛农", "Mǎnóng"],
  "chloé": ["克洛伊", "Kèluòyī"],
  celine: ["席琳", "Xílín"],
  "céline": ["席琳", "Xílín"],
  juliette: ["朱丽叶", "Zhūlìyè"],
  mathilde: ["玛蒂尔德", "Mǎdì'ěrdé"],
  marc: ["马克", "Mǎkè"],
  pauline: ["波琳", "Bōlín"],

  // --- German ---
  hans: ["汉斯", "Hànsī"],
  max: ["马克斯", "Mǎkèsī"],
  lukas: ["卢卡斯", "Lúkǎsī"],
  felix: ["费利克斯", "Fèilìkèsī"],
  lena: ["莱娜", "Láinà"],
  jonas: ["约纳斯", "Yuēnàsī"],
  leon: ["莱昂", "Lái'áng"],
  finn: ["芬恩", "Fēn'ēn"],
  moritz: ["莫里茨", "Mòlǐcí"],
  stefan: ["斯特凡", "Sītèfán"],
  sebastian: ["塞巴斯蒂安", "Sāibāsīdì'ān"],
  florian: ["弗洛里安", "Fúluòlǐ'ān"],
  tobias: ["托比亚斯", "Tuōbǐyàsī"],
  jan: ["扬", "Yáng"],
  katharina: ["卡塔琳娜", "Kǎtǎlínnà"],
  franziska: ["弗朗齐斯卡", "Fúlǎngqísīkǎ"],
  klara: ["克拉拉", "Kèlālā"],

  // --- Russian (Latin + Cyrillic) ---
  ivan: ["伊万", "Yīwàn"],
  "иван": ["伊万", "Yīwàn"],
  "александр": ["亚历山大", "Yàlìshāndà"],
  sasha: ["萨沙", "Sàshā"],
  "саша": ["萨沙", "Sàshā"],
  dmitry: ["德米特里", "Démǐtèlǐ"],
  dmitri: ["德米特里", "Démǐtèlǐ"],
  "дмитрий": ["德米特里", "Démǐtèlǐ"],
  sergey: ["谢尔盖", "Xiè'ěrgài"],
  sergei: ["谢尔盖", "Xiè'ěrgài"],
  "сергей": ["谢尔盖", "Xiè'ěrgài"],
  andrey: ["安德烈", "Āndéliè"],
  andrei: ["安德烈", "Āndéliè"],
  "андрей": ["安德烈", "Āndéliè"],
  maxim: ["马克西姆", "Mǎkèxīmǔ"],
  "максим": ["马克西姆", "Mǎkèxīmǔ"],
  vladimir: ["弗拉基米尔", "Fúlājīmǐ'ěr"],
  "владимир": ["弗拉基米尔", "Fúlājīmǐ'ěr"],
  mikhail: ["米哈伊尔", "Mǐhāyī'ěr"],
  "михаил": ["米哈伊尔", "Mǐhāyī'ěr"],
  alexei: ["阿列克谢", "Ālièkèxiè"],
  alexey: ["阿列克谢", "Ālièkèxiè"],
  "алексей": ["阿列克谢", "Ālièkèxiè"],
  nikita: ["尼基塔", "Níjītǎ"],
  "никита": ["尼基塔", "Níjītǎ"],
  artem: ["阿尔乔姆", "Ā'ěrqiáomǔ"],
  "артём": ["阿尔乔姆", "Ā'ěrqiáomǔ"],
  "артем": ["阿尔乔姆", "Ā'ěrqiáomǔ"],
  "анна": ["安娜", "Ānnà"],
  "мария": ["玛丽亚", "Mǎlìyà"],
  anastasia: ["阿纳斯塔西娅", "Ānàsītǎxīyà"],
  "анастасия": ["阿纳斯塔西娅", "Ānàsītǎxīyà"],
  "елена": ["叶莲娜", "Yèliánnà"],
  olga: ["奥尔加", "Ào'ěrjiā"],
  "ольга": ["奥尔加", "Ào'ěrjiā"],
  natalia: ["娜塔莉亚", "Nàtǎlìyà"],
  "наталья": ["娜塔莉亚", "Nàtǎlìyà"],
  "наталия": ["娜塔莉亚", "Nàtǎlìyà"],
  ekaterina: ["叶卡捷琳娜", "Yèkǎjiélínnà"],
  "екатерина": ["叶卡捷琳娜", "Yèkǎjiélínnà"],
  tatiana: ["塔季扬娜", "Tǎjìyángnà"],
  "татьяна": ["塔季扬娜", "Tǎjìyángnà"],
  irina: ["伊琳娜", "Yīlínnà"],
  "ирина": ["伊琳娜", "Yīlínnà"],
  svetlana: ["斯韦特兰娜", "Sīwéitèlánnà"],
  "светлана": ["斯韦特兰娜", "Sīwéitèlánnà"],
  daria: ["达里娅", "Dálǐyà"],
  "дарья": ["达里娅", "Dálǐyà"],

  // --- Arabic (Latin + Arabic script) ---
  ali: ["阿里", "Ālǐ"],
  "علي": ["阿里", "Ālǐ"],
  mohammed: ["穆罕默德", "Mùhǎnmòdé"],
  mohammad: ["穆罕默德", "Mùhǎnmòdé"],
  muhammad: ["穆罕默德", "Mùhǎnmòdé"],
  "محمد": ["穆罕默德", "Mùhǎnmòdé"],
  ahmed: ["艾哈迈德", "Àihāmàidé"],
  ahmad: ["艾哈迈德", "Àihāmàidé"],
  "أحمد": ["艾哈迈德", "Àihāmàidé"],
  "احمد": ["艾哈迈德", "Àihāmàidé"],
  omar: ["奥马尔", "Àomǎ'ěr"],
  "عمر": ["奥马尔", "Àomǎ'ěr"],
  hassan: ["哈桑", "Hāsāng"],
  "حسن": ["哈桑", "Hāsāng"],
  hussein: ["侯赛因", "Hóusàiyīn"],
  "حسين": ["侯赛因", "Hóusàiyīn"],
  khalid: ["哈立德", "Hālìdé"],
  khaled: ["哈立德", "Hālìdé"],
  "خالد": ["哈立德", "Hālìdé"],
  youssef: ["优素福", "Yōusùfú"],
  yusuf: ["优素福", "Yōusùfú"],
  "يوسف": ["优素福", "Yōusùfú"],
  tariq: ["塔里克", "Tǎlǐkè"],
  "طارق": ["塔里克", "Tǎlǐkè"],
  ibrahim: ["易卜拉欣", "Yìbǔlāxīn"],
  "إبراهيم": ["易卜拉欣", "Yìbǔlāxīn"],
  karim: ["卡里姆", "Kǎlǐmǔ"],
  "كريم": ["卡里姆", "Kǎlǐmǔ"],
  amir: ["阿米尔", "Āmǐ'ěr"],
  "أمير": ["阿米尔", "Āmǐ'ěr"],
  sami: ["萨米", "Sàmǐ"],
  "سامي": ["萨米", "Sàmǐ"],
  fatima: ["法蒂玛", "Fǎdìmǎ"],
  "فاطمة": ["法蒂玛", "Fǎdìmǎ"],
  aisha: ["阿伊莎", "Āyīshā"],
  "عائشة": ["阿伊莎", "Āyīshā"],
  "سارة": ["莎拉", "Shālā"],
  layla: ["莱拉", "Láilā"],
  leila: ["莱拉", "Láilā"],
  "ليلى": ["莱拉", "Láilā"],
  noor: ["努尔", "Nǔ'ěr"],
  nur: ["努尔", "Nǔ'ěr"],
  "نور": ["努尔", "Nǔ'ěr"],
  zainab: ["扎伊纳布", "Zhāyīnàbù"],
  "زينب": ["扎伊纳布", "Zhāyīnàbù"],
  mariam: ["玛丽亚姆", "Mǎlìyàmǔ"],
  maryam: ["玛丽亚姆", "Mǎlìyàmǔ"],
  "مريم": ["玛丽亚姆", "Mǎlìyàmǔ"],
  amina: ["阿米娜", "Āmǐnà"],
  "أمينة": ["阿米娜", "Āmǐnà"],
  yasmin: ["亚斯敏", "Yàsīmǐn"],
  "ياسمين": ["亚斯敏", "Yàsīmǐn"],

  // --- Turkish ---
  ahmet: ["艾哈迈德", "Àihāmàidé"],
  mehmet: ["穆罕默德", "Mùhǎnmòdé"],
  mustafa: ["穆斯塔法", "Mùsītǎfǎ"],
  emre: ["埃姆雷", "Āimǔléi"],
  can: ["詹", "Zhān"],
  burak: ["布拉克", "Bùlākè"],
  murat: ["穆拉特", "Mùlātè"],
  zeynep: ["泽伊内普", "Zéyīnèipǔ"],
  "ayşe": ["艾谢", "Àixiè"],
  ayse: ["艾谢", "Àixiè"],
  fatma: ["法特玛", "Fǎtèmǎ"],
  elif: ["埃利夫", "Āilìfū"],
  merve: ["梅尔韦", "Méi'ěrwéi"],
  deniz: ["德尼兹", "Dénízī"],
  kerem: ["凯雷姆", "Kǎiléimǔ"],
  omer: ["奥马尔", "Àomǎ'ěr"],
  "ömer": ["奥马尔", "Àomǎ'ěr"],
  berk: ["贝尔克", "Bèi'ěrkè"],
  selin: ["塞琳", "Sāilín"],
  esra: ["埃斯拉", "Āisīlā"],
  ece: ["埃杰", "Āijié"],
  hakan: ["哈坎", "Hākǎn"],
  cem: ["杰姆", "Jiémǔ"],

  // --- Polish ---
  piotr: ["彼得", "Bǐdé"],
  "paweł": ["帕维尔", "Pàwéi'ěr"],
  pawel: ["帕维尔", "Pàwéi'ěr"],
  tomasz: ["托马什", "Tuōmǎshí"],
  jakub: ["雅各布", "Yǎgèbù"],
  kacper: ["卡茨佩尔", "Kǎcípèi'ěr"],
  "michał": ["米哈乌", "Mǐhāwū"],
  michal: ["米哈乌", "Mǐhāwū"],
  krzysztof: ["克日什托夫", "Kèrìshítuōfū"],
  marek: ["马雷克", "Mǎléikè"],
  "łukasz": ["卢卡什", "Lúkǎshí"],
  lukasz: ["卢卡什", "Lúkǎshí"],
  mateusz: ["马特乌什", "Mǎtèwūshí"],
  dawid: ["大卫", "Dàwèi"],
  zofia: ["索菲亚", "Suǒfēiyà"],
  maja: ["玛雅", "Mǎyǎ"],
  katarzyna: ["卡塔日娜", "Kǎtǎrìnà"],
  agnieszka: ["阿格涅什卡", "Āgénièshíkǎ"],
  "małgorzata": ["玛乌戈扎塔", "Mǎwūgēzhātǎ"],
  karolina: ["卡罗琳娜", "Kǎluólínnà"],
  aleksandra: ["亚历山德拉", "Yàlìshāndélā"],
  magdalena: ["玛格达莱娜", "Mǎgédáláinà"],
  wojciech: ["沃伊切赫", "Wòyīqiēhè"],

  // --- Hindi (Latin + Devanagari) ---
  raj: ["拉吉", "Lājí"],
  "राज": ["拉吉", "Lājí"],
  amit: ["阿米特", "Āmǐtè"],
  "अमित": ["阿米特", "Āmǐtè"],
  rahul: ["拉胡尔", "Lāhú'ěr"],
  "राहुल": ["拉胡尔", "Lāhú'ěr"],
  rohit: ["罗希特", "Luōxītè"],
  "रोहित": ["罗希特", "Luōxītè"],
  arjun: ["阿琼", "Āqióng"],
  "अर्जुन": ["阿琼", "Āqióng"],
  vikram: ["维克拉姆", "Wéikèlāmǔ"],
  "विक्रम": ["维克拉姆", "Wéikèlāmǔ"],
  ravi: ["拉维", "Lāwéi"],
  "रवि": ["拉维", "Lāwéi"],
  vijay: ["维杰", "Wéijié"],
  "विजय": ["维杰", "Wéijié"],
  sanjay: ["桑杰", "Sāngjié"],
  "संजय": ["桑杰", "Sāngjié"],
  deepak: ["迪帕克", "Dípàkè"],
  "दीपक": ["迪帕克", "Dípàkè"],
  nikhil: ["尼基尔", "Níjī'ěr"],
  "निखिल": ["尼基尔", "Níjī'ěr"],
  aditya: ["阿迪蒂亚", "Ādídìyà"],
  "आदित्य": ["阿迪蒂亚", "Ādídìyà"],
  priya: ["普里娅", "Pǔlǐyà"],
  "प्रिया": ["普里娅", "Pǔlǐyà"],
  ananya: ["阿南娅", "Ānányà"],
  "अनन्या": ["阿南娅", "Ānányà"],
  pooja: ["普贾", "Pǔjiǎ"],
  puja: ["普贾", "Pǔjiǎ"],
  "पूजा": ["普贾", "Pǔjiǎ"],
  neha: ["尼哈", "Níhā"],
  "नेहा": ["尼哈", "Níhā"],
  kavita: ["卡维塔", "Kǎwéitǎ"],
  "कविता": ["卡维塔", "Kǎwéitǎ"],
  aarti: ["阿蒂", "Ādì"],
  "आरती": ["阿蒂", "Ādì"],
  anjali: ["安贾莉", "Ānjiǎlì"],
  "अंजलि": ["安贾莉", "Ānjiǎlì"],
  shreya: ["施蕾娅", "Shīlěiyà"],
  "श्रेया": ["施蕾娅", "Shīlěiyà"],
  divya: ["迪维娅", "Díwéiyà"],
  "दिव्या": ["迪维娅", "Díwéiyà"],
  sunita: ["苏妮塔", "Sūnītǎ"],
  "सुनीता": ["苏妮塔", "Sūnītǎ"],

  // --- Japanese (Romaji + Hiragana + Katakana) ---
  sakura: ["樱", "Yīng"],
  "さくら": ["樱", "Yīng"],
  "サクラ": ["樱", "Yīng"],
  haruto: ["阳翔", "Yángxiáng"],
  "はると": ["阳翔", "Yángxiáng"],
  yuto: ["悠斗", "Yōudòu"],
  "ゆうと": ["悠斗", "Yōudòu"],
  ren: ["莲", "Lián"],
  "れん": ["莲", "Lián"],
  kenji: ["健二", "Jiàn'èr"],
  "けんじ": ["健二", "Jiàn'èr"],
  takeshi: ["武", "Wǔ"],
  "たけし": ["武", "Wǔ"],
  hiroshi: ["宏", "Hóng"],
  "ひろし": ["宏", "Hóng"],
  daiki: ["大辉", "Dàhuī"],
  "だいき": ["大辉", "Dàhuī"],
  yuki: ["雪", "Xuě"],
  "ゆき": ["雪", "Xuě"],
  yui: ["结衣", "Jiéyī"],
  "ゆい": ["结衣", "Jiéyī"],
  aoi: ["葵", "Kuí"],
  "あおい": ["葵", "Kuí"],
  hana: ["花", "Huā"],
  "はな": ["花", "Huā"],
  mei: ["芽衣", "Yáyī"],
  "めい": ["芽衣", "Yáyī"],
  akira: ["明", "Míng"],
  "あきら": ["明", "Míng"],
  haruka: ["遥", "Yáo"],
  "はるか": ["遥", "Yáo"],
  misaki: ["美咲", "Měixiào"],
  "みさき": ["美咲", "Měixiào"],
  tanaka: ["田中", "Tiánzhōng"],
  "たなか": ["田中", "Tiánzhōng"],
  sato: ["佐藤", "Zuǒténg"],
  "さとう": ["佐藤", "Zuǒténg"],
  suzuki: ["铃木", "Língmù"],
  "すずき": ["铃木", "Língmù"],
  takahashi: ["高桥", "Gāoqiáo"],
  yamamoto: ["山本", "Shānběn"],

  // --- Korean (Romanized + Hangul) ---
  minjun: ["敏俊", "Mǐnjùn"],
  "민준": ["敏俊", "Mǐnjùn"],
  seojun: ["瑞俊", "Ruìjùn"],
  "서준": ["瑞俊", "Ruìjùn"],
  jihoon: ["智勋", "Zhìxūn"],
  "지훈": ["智勋", "Zhìxūn"],
  hyunwoo: ["贤宇", "Xiányǔ"],
  "현우": ["贤宇", "Xiányǔ"],
  junho: ["俊浩", "Jùnhào"],
  "준호": ["俊浩", "Jùnhào"],
  taehyung: ["泰亨", "Tàihēng"],
  "태형": ["泰亨", "Tàihēng"],
  jisoo: ["智秀", "Zhìxiù"],
  jisu: ["智秀", "Zhìxiù"],
  "지수": ["智秀", "Zhìxiù"],
  seoyeon: ["瑞妍", "Ruìyán"],
  "서연": ["瑞妍", "Ruìyán"],
  jiyeon: ["智妍", "Zhìyán"],
  "지연": ["智妍", "Zhìyán"],
  minji: ["敏智", "Mǐnzhì"],
  "민지": ["敏智", "Mǐnzhì"],
  yuna: ["允儿", "Yǔn'ér"],
  "유나": ["允儿", "Yǔn'ér"],
  soyeon: ["素妍", "Sùyán"],
  "소연": ["素妍", "Sùyán"],
  haeun: ["夏恩", "Xià'ēn"],
  "하은": ["夏恩", "Xià'ēn"],
  eunji: ["恩智", "Ēnzhì"],
  "은지": ["恩智", "Ēnzhì"],
  kim: ["金", "Jīn"],
  "김": ["金", "Jīn"],
  lee: ["李", "Lǐ"],
  "이": ["李", "Lǐ"],
  park: ["朴", "Piáo"],
  "박": ["朴", "Piáo"],
  choi: ["崔", "Cuī"],
  "최": ["崔", "Cuī"],
  jung: ["郑", "Zhèng"],
  "정": ["郑", "Zhèng"],
  kang: ["姜", "Jiāng"],
  "강": ["姜", "Jiāng"],

  // --- Thai (Romanized + Thai script) ---
  somchai: ["颂猜", "Sòngcāi"],
  "สมชาย": ["颂猜", "Sòngcāi"],
  somsak: ["颂萨", "Sòngsà"],
  "สมศักดิ์": ["颂萨", "Sòngsà"],
  arthit: ["阿提", "Ātí"],
  "อาทิตย์": ["阿提", "Ātí"],
  nattapong: ["纳塔蓬", "Nàtǎpéng"],
  "ณัฐพงศ์": ["纳塔蓬", "Nàtǎpéng"],
  ploy: ["普洛伊", "Pǔluòyī"],
  "พลอย": ["普洛伊", "Pǔluòyī"],
  pim: ["萍", "Píng"],
  "พิม": ["萍", "Píng"],
  mali: ["玛丽", "Mǎlì"],
  "มะลิ": ["玛丽", "Mǎlì"],
  siriporn: ["西里蓬", "Xīlǐpéng"],
  "ศิริพร": ["西里蓬", "Xīlǐpéng"],
  niran: ["尼兰", "Nílán"],
  "นิรันดร์": ["尼兰", "Nílán"],
  kanya: ["甘雅", "Gānyǎ"],
  "กัญญา": ["甘雅", "Gānyǎ"],
  chai: ["猜", "Cāi"],
  "ชาย": ["猜", "Cāi"],
  fah: ["法", "Fǎ"],
  "ฟ้า": ["法", "Fǎ"],
  mint: ["敏特", "Mǐntè"],
  "มิ้นท์": ["敏特", "Mǐntè"],
  fern: ["芬", "Fēn"],
  "เฟิร์น": ["芬", "Fēn"],
  bank: ["班克", "Bānkè"],
  "แบงค์": ["班克", "Bānkè"],

  // --- Indonesian / Malay / Filipino ---
  budi: ["布迪", "Bùdí"],
  rizky: ["里兹基", "Lǐzījī"],
  putra: ["普特拉", "Pǔtèlā"],
  dewi: ["黛薇", "Dàiwēi"],
  siti: ["西蒂", "Xīdì"],
  putri: ["普特里", "Pǔtèlǐ"],
  aisyah: ["艾莎", "Àishā"],
  agus: ["阿古斯", "Āgǔsī"],
  dimas: ["迪马斯", "Dímǎsī"],
  fajar: ["法贾尔", "Fǎjiǎ'ěr"],
  indah: ["因达", "Yīndá"],
  ratna: ["拉特纳", "Lātènà"],
  farah: ["法拉", "Fǎlā"],
  hakim: ["哈基姆", "Hājīmǔ"],
  danish: ["丹尼什", "Dānníshí"],
  angelo: ["安杰洛", "Ānjiéluò"],
  bea: ["贝娅", "Bèiyà"],
  paolo: ["保罗", "Bǎoluó"],
  marko: ["马可", "Mǎkě"],
  carlo: ["卡洛", "Kǎluò"],
  bianca: ["比安卡", "Bǐ'ānkǎ"],

  // --- Khmer (Romanized + Khmer script) ---
  sokha: ["索卡", "Suǒkǎ"],
  "សុខា": ["索卡", "Suǒkǎ"],
  dara: ["达拉", "Dálā"],
  "តារា": ["达拉", "Dálā"],
  bopha: ["波帕", "Bōpà"],
  "បុប្ផា": ["波帕", "Bōpà"],
  sophea: ["索菲娅", "Suǒfēiyà"],
  "សុភា": ["索菲娅", "Suǒfēiyà"],
  vanna: ["万纳", "Wànnà"],
  "វណ្ណា": ["万纳", "Wànnà"],
  piseth: ["披塞", "Pīsāi"],
  "ពិសិដ្ឋ": ["披塞", "Pīsāi"],
  channary: ["占纳丽", "Zhànnàlì"],
  "ចាន់ណារី": ["占纳丽", "Zhànnàlì"],

  // --- Lao (Romanized + Lao script) ---
  somphone: ["颂蓬", "Sòngpéng"],
  "ສົມພອນ": ["颂蓬", "Sòngpéng"],
  kham: ["坎", "Kǎn"],
  "ຄຳ": ["坎", "Kǎn"],
  noy: ["诺伊", "Nuòyī"],
  "ນ້ອຍ": ["诺伊", "Nuòyī"],
  phouthone: ["普通", "Pǔtōng"],
  "ພູທອນ": ["普通", "Pǔtōng"],
  bounmy: ["本米", "Běnmǐ"],
  "ບຸນມີ": ["本米", "Běnmǐ"],
  chansy: ["占西", "Zhànxī"],
  "ຈັນສີ": ["占西", "Zhànxī"],
};

// ---------------------------------------------------------------------------
// 4. Standard Xinhua Foreign-Name Phonetic Syllable Table
//    (clean, standard, pleasant-meaning characters ONLY)
// ---------------------------------------------------------------------------
const XINHUA_SYLLABLES: Record<string, Entry> = {
  // Pure vowels & vowel-initial
  a: ["阿", "ā"],
  ai: ["艾", "ài"],
  an: ["安", "ān"],
  ang: ["昂", "áng"],
  ao: ["奥", "ào"],
  e: ["埃", "āi"],
  ei: ["艾", "ài"],
  en: ["恩", "ēn"],
  er: ["尔", "ěr"],
  i: ["伊", "yī"],
  ia: ["亚", "yà"],
  ian: ["扬", "yáng"],
  in: ["因", "yīn"],
  ing: ["英", "yīng"],
  io: ["约", "yuē"],
  o: ["奥", "ào"],
  on: ["昂", "áng"],
  ong: ["翁", "wēng"],
  ou: ["欧", "ōu"],
  u: ["乌", "wū"],
  un: ["温", "wēn"],
  // B
  ba: ["巴", "bā"],
  bai: ["拜", "bài"],
  ban: ["班", "bān"],
  bang: ["邦", "bāng"],
  bao: ["保", "bǎo"],
  be: ["贝", "bèi"],
  bei: ["贝", "bèi"],
  ben: ["本", "běn"],
  ber: ["伯", "bó"],
  bi: ["比", "bǐ"],
  bian: ["比安", "bǐ'ān"],
  bin: ["宾", "bīn"],
  bo: ["波", "bō"],
  bon: ["邦", "bāng"],
  bor: ["博", "bó"],
  bu: ["布", "bù"],
  b: ["布", "bù"],
  // C / CH
  ca: ["卡", "kǎ"],
  cai: ["凯", "kǎi"],
  can: ["坎", "kǎn"],
  ce: ["塞", "sāi"],
  cha: ["查", "chá"],
  chai: ["猜", "cāi"],
  chan: ["钱", "qián"],
  che: ["切", "qiē"],
  chen: ["钦", "qīn"],
  chi: ["奇", "qí"],
  cho: ["乔", "qiáo"],
  chu: ["丘", "qiū"],
  ch: ["奇", "qí"],
  ci: ["西", "xī"],
  co: ["科", "kē"],
  cu: ["库", "kù"],
  c: ["克", "kè"],
  // D
  da: ["达", "dá"],
  dai: ["戴", "dài"],
  dan: ["丹", "dān"],
  dao: ["道", "dào"],
  de: ["德", "dé"],
  dei: ["戴", "dài"],
  den: ["登", "dēng"],
  der: ["德", "dé"],
  di: ["迪", "dí"],
  dia: ["迪亚", "díyà"],
  din: ["丁", "dīng"],
  do: ["多", "duō"],
  don: ["唐", "táng"],
  dor: ["多尔", "duō'ěr"],
  du: ["杜", "dù"],
  d: ["德", "dé"],
  // F
  fa: ["法", "fǎ"],
  fai: ["菲", "fēi"],
  fan: ["范", "fàn"],
  fe: ["费", "fèi"],
  fei: ["菲", "fēi"],
  fen: ["芬", "fēn"],
  fer: ["弗", "fú"],
  fi: ["菲", "fēi"],
  fin: ["芬", "fēn"],
  fo: ["福", "fú"],
  for: ["福尔", "fú'ěr"],
  fu: ["弗", "fú"],
  f: ["夫", "fū"],
  // G
  ga: ["加", "jiā"],
  gai: ["盖", "gài"],
  gan: ["甘", "gān"],
  gao: ["高", "gāo"],
  ge: ["格", "gé"],
  gei: ["盖", "gài"],
  gen: ["根", "gēn"],
  ger: ["格尔", "gé'ěr"],
  gi: ["吉", "jí"],
  go: ["戈", "gē"],
  gon: ["贡", "gòng"],
  gor: ["戈尔", "gē'ěr"],
  gu: ["古", "gǔ"],
  gun: ["贡", "gòng"],
  g: ["格", "gé"],
  // H
  ha: ["哈", "hā"],
  hai: ["海", "hǎi"],
  han: ["汉", "hàn"],
  hao: ["豪", "háo"],
  he: ["赫", "hè"],
  hei: ["海", "hǎi"],
  hen: ["亨", "hēng"],
  her: ["赫尔", "hè'ěr"],
  hi: ["希", "xī"],
  hin: ["欣", "xīn"],
  ho: ["霍", "huò"],
  hon: ["洪", "hóng"],
  hor: ["霍尔", "huò'ěr"],
  hu: ["胡", "hú"],
  hua: ["华", "huá"],
  hun: ["亨", "hēng"],
  h: ["赫", "hè"],
  // J
  ja: ["雅", "yǎ"],
  jai: ["杰", "jié"],
  jan: ["詹", "zhān"],
  je: ["杰", "jié"],
  jen: ["珍", "zhēn"],
  jer: ["杰尔", "jié'ěr"],
  ji: ["吉", "jí"],
  jia: ["加", "jiā"],
  jin: ["金", "jīn"],
  jo: ["乔", "qiáo"],
  jon: ["琼", "qióng"],
  ju: ["朱", "zhū"],
  jun: ["俊", "jùn"],
  j: ["吉", "jí"],
  // K
  ka: ["卡", "kǎ"],
  kai: ["凯", "kǎi"],
  kan: ["坎", "kǎn"],
  kao: ["考", "kǎo"],
  ke: ["科", "kē"],
  kei: ["凯", "kǎi"],
  ken: ["肯", "kěn"],
  ker: ["克尔", "kè'ěr"],
  kha: ["卡", "kǎ"],
  khe: ["赫", "hè"],
  khi: ["希", "xī"],
  kho: ["霍", "huò"],
  khu: ["胡", "hú"],
  ki: ["基", "jī"],
  kin: ["金", "jīn"],
  ko: ["科", "kē"],
  kon: ["康", "kāng"],
  kor: ["科尔", "kē'ěr"],
  ku: ["库", "kù"],
  kun: ["昆", "kūn"],
  k: ["克", "kè"],
  // L
  la: ["拉", "lā"],
  lai: ["莱", "lái"],
  lan: ["兰", "lán"],
  lang: ["朗", "lǎng"],
  lao: ["劳", "láo"],
  le: ["勒", "lè"],
  lei: ["雷", "léi"],
  len: ["伦", "lún"],
  ler: ["勒", "lè"],
  li: ["利", "lì"],
  lia: ["莉亚", "lìyà"],
  lian: ["连", "lián"],
  lin: ["林", "lín"],
  lo: ["洛", "luò"],
  lon: ["隆", "lóng"],
  lor: ["洛尔", "luò'ěr"],
  lu: ["卢", "lú"],
  lun: ["伦", "lún"],
  l: ["尔", "ěr"],
  // M
  ma: ["马", "mǎ"],
  mai: ["麦", "mài"],
  man: ["曼", "màn"],
  mao: ["毛", "máo"],
  me: ["梅", "méi"],
  mei: ["梅", "méi"],
  men: ["门", "mén"],
  mer: ["默", "mò"],
  mi: ["米", "mǐ"],
  mia: ["米娅", "mǐyà"],
  min: ["敏", "mǐn"],
  mo: ["莫", "mò"],
  mon: ["蒙", "méng"],
  mor: ["莫尔", "mò'ěr"],
  mu: ["姆", "mǔ"],
  mun: ["蒙", "méng"],
  m: ["姆", "mǔ"],
  // N
  na: ["纳", "nà"],
  nai: ["奈", "nài"],
  nan: ["南", "nán"],
  nao: ["诺", "nuò"],
  ne: ["内", "nèi"],
  nei: ["内", "nèi"],
  nen: ["嫩", "nèn"],
  ner: ["纳", "nà"],
  ni: ["尼", "ní"],
  nia: ["尼亚", "níyà"],
  nin: ["宁", "níng"],
  no: ["诺", "nuò"],
  non: ["农", "nóng"],
  nor: ["诺尔", "nuò'ěr"],
  nu: ["努", "nǔ"],
  nun: ["农", "nóng"],
  n: ["恩", "ēn"],
  // P
  pa: ["帕", "pà"],
  pai: ["派", "pài"],
  pan: ["潘", "pān"],
  pao: ["保", "bǎo"],
  pe: ["佩", "pèi"],
  pei: ["佩", "pèi"],
  pen: ["彭", "péng"],
  per: ["佩尔", "pèi'ěr"],
  pha: ["帕", "pà"],
  phi: ["菲", "fēi"],
  pho: ["波", "bō"],
  phu: ["普", "pǔ"],
  pi: ["皮", "pí"],
  pin: ["平", "píng"],
  po: ["波", "bō"],
  pon: ["蓬", "péng"],
  por: ["波尔", "bō'ěr"],
  pu: ["普", "pǔ"],
  p: ["普", "pǔ"],
  // Q
  qa: ["卡", "kǎ"],
  qi: ["奇", "qí"],
  qu: ["库", "kù"],
  q: ["克", "kè"],
  // R
  ra: ["拉", "lā"],
  rai: ["莱", "lái"],
  ran: ["兰", "lán"],
  rao: ["劳", "láo"],
  re: ["雷", "léi"],
  rei: ["雷", "léi"],
  ren: ["伦", "lún"],
  ri: ["里", "lǐ"],
  ria: ["里亚", "lǐyà"],
  rin: ["琳", "lín"],
  ro: ["罗", "luó"],
  ron: ["朗", "lǎng"],
  ru: ["鲁", "lǔ"],
  rui: ["瑞", "ruì"],
  run: ["伦", "lún"],
  r: ["尔", "ěr"],
  // S / SH
  sa: ["萨", "sà"],
  sai: ["赛", "sài"],
  san: ["桑", "sāng"],
  sao: ["绍", "shào"],
  se: ["塞", "sāi"],
  sei: ["塞", "sāi"],
  sen: ["森", "sēn"],
  ser: ["塞尔", "sāi'ěr"],
  sha: ["沙", "shā"],
  shai: ["赛", "sài"],
  shan: ["珊", "shān"],
  she: ["谢", "xiè"],
  shen: ["申", "shēn"],
  shi: ["希", "xī"],
  sho: ["肖", "xiào"],
  shu: ["舒", "shū"],
  sh: ["什", "shí"],
  si: ["西", "xī"],
  sia: ["西亚", "xīyà"],
  sin: ["辛", "xīn"],
  so: ["索", "suǒ"],
  son: ["森", "sēn"],
  sor: ["索尔", "suǒ'ěr"],
  su: ["苏", "sū"],
  sun: ["孙", "sūn"],
  s: ["斯", "sī"],
  // T / TH
  ta: ["塔", "tǎ"],
  tai: ["泰", "tài"],
  tan: ["坦", "tǎn"],
  tao: ["陶", "táo"],
  te: ["特", "tè"],
  tei: ["泰", "tài"],
  ten: ["滕", "téng"],
  ter: ["特", "tè"],
  tha: ["塔", "tǎ"],
  the: ["塞", "sāi"],
  thi: ["提", "tí"],
  tho: ["托", "tuō"],
  thu: ["图", "tú"],
  th: ["斯", "sī"],
  ti: ["提", "tí"],
  tia: ["蒂亚", "dìyà"],
  tin: ["汀", "tīng"],
  to: ["托", "tuō"],
  ton: ["顿", "dùn"],
  tor: ["托尔", "tuō'ěr"],
  ts: ["茨", "cí"],
  tu: ["图", "tú"],
  tun: ["顿", "dùn"],
  t: ["特", "tè"],
  // V
  va: ["瓦", "wǎ"],
  vai: ["维", "wéi"],
  van: ["万", "wàn"],
  ve: ["韦", "wéi"],
  vei: ["维", "wéi"],
  ven: ["文", "wén"],
  ver: ["韦尔", "wéi'ěr"],
  vi: ["维", "wéi"],
  via: ["维亚", "wéiyà"],
  vin: ["文", "wén"],
  vo: ["沃", "wò"],
  von: ["冯", "féng"],
  vu: ["武", "wǔ"],
  v: ["夫", "fū"],
  // W
  wa: ["瓦", "wǎ"],
  wai: ["怀", "huái"],
  wan: ["万", "wàn"],
  we: ["韦", "wéi"],
  wei: ["威", "wēi"],
  wen: ["文", "wén"],
  wer: ["韦尔", "wéi'ěr"],
  wi: ["威", "wēi"],
  win: ["温", "wēn"],
  wo: ["沃", "wò"],
  wu: ["乌", "wū"],
  w: ["乌", "wū"],
  // X
  xa: ["萨", "sà"],
  xe: ["塞", "sāi"],
  xi: ["西", "xī"],
  xo: ["索", "suǒ"],
  xu: ["苏", "sū"],
  x: ["克斯", "kèsī"],
  // Y
  ya: ["雅", "yǎ"],
  yan: ["扬", "yáng"],
  yao: ["尧", "yáo"],
  ye: ["叶", "yè"],
  yen: ["延", "yán"],
  yi: ["伊", "yī"],
  yin: ["因", "yīn"],
  yo: ["约", "yuē"],
  yon: ["永", "yǒng"],
  yu: ["优", "yōu"],
  yun: ["云", "yún"],
  y: ["伊", "yī"],
  // Z / ZH
  za: ["扎", "zhā"],
  zai: ["赛", "sài"],
  zan: ["赞", "zàn"],
  ze: ["泽", "zé"],
  zen: ["森", "sēn"],
  zha: ["扎", "zhā"],
  zhe: ["哲", "zhé"],
  zhi: ["智", "zhì"],
  zho: ["卓", "zhuó"],
  zhu: ["朱", "zhū"],
  zi: ["齐", "qí"],
  zin: ["津", "jīn"],
  zo: ["佐", "zuǒ"],
  zu: ["祖", "zǔ"],
  z: ["兹", "zī"],
};

// ---------------------------------------------------------------------------
// 5. Hanzi -> Pinyin map (for already-Chinese input preservation)
// ---------------------------------------------------------------------------
const EXTRA_HANZI_PINYIN: Record<string, string> = {
  "王": "wáng", "李": "lǐ", "张": "zhāng", "刘": "liú", "陈": "chén", "杨": "yáng", "赵": "zhào", "黄": "huáng",
  "周": "zhōu", "吴": "wú", "徐": "xú", "孙": "sūn", "胡": "hú", "朱": "zhū", "高": "gāo", "林": "lín",
  "何": "hé", "郭": "guō", "马": "mǎ", "罗": "luó", "梁": "liáng", "宋": "sòng", "郑": "zhèng", "谢": "xiè",
  "韩": "hán", "唐": "táng", "冯": "féng", "于": "yú", "董": "dǒng", "萧": "xiāo", "程": "chéng", "曹": "cáo",
  "袁": "yuán", "邓": "dèng", "许": "xǔ", "傅": "fù", "沈": "shěn", "曾": "zēng", "彭": "péng", "吕": "lǚ",
  "苏": "sū", "卢": "lú", "蒋": "jiǎng", "蔡": "cài", "贾": "jiǎ", "丁": "dīng", "魏": "wèi", "薛": "xuē",
  "叶": "yè", "阎": "yán", "余": "yú", "潘": "pān", "杜": "dù", "戴": "dài", "夏": "xià", "钟": "zhōng",
  "汪": "wāng", "田": "tián", "任": "rèn", "姜": "jiāng", "范": "fàn", "方": "fāng", "石": "shí", "姚": "yáo",
  "谭": "tán", "廖": "liào", "邹": "zōu", "熊": "xióng", "金": "jīn", "陆": "lù", "郝": "hǎo", "孔": "kǒng",
  "白": "bái", "崔": "cuī", "康": "kāng", "毛": "máo", "邱": "qiū", "秦": "qín", "江": "jiāng", "史": "shǐ",
  "顾": "gù", "侯": "hóu", "邵": "shào", "孟": "mèng", "龙": "lóng", "万": "wàn", "段": "duàn", "雷": "léi",
  "钱": "qián", "汤": "tāng", "尹": "yǐn", "黎": "lí", "易": "yì", "常": "cháng", "武": "wǔ", "乔": "qiáo",
  "贺": "hè", "赖": "lài", "龚": "gōng", "文": "wén", "阮": "ruǎn", "裴": "péi", "陶": "táo", "仙": "xiān",
  "小": "xiǎo", "大": "dà", "中": "zhōng", "明": "míng", "华": "huá", "伟": "wěi", "芳": "fāng", "娜": "nà",
  "敏": "mǐn", "静": "jìng", "丽": "lì", "强": "qiáng", "磊": "lěi", "军": "jūn", "洋": "yáng", "勇": "yǒng",
  "艳": "yàn", "杰": "jié", "娟": "juān", "涛": "tāo", "超": "chāo", "秀": "xiù", "霞": "xiá", "平": "píng",
  "刚": "gāng", "桂": "guì", "英": "yīng", "玉": "yù", "萍": "píng", "毅": "yì", "浩": "hào", "宇": "yǔ",
  "轩": "xuān", "涵": "hán", "悦": "yuè", "晨": "chén", "阳": "yáng", "翔": "xiáng", "悠": "yōu", "斗": "dòu",
  "结": "jié", "衣": "yī", "芽": "yá", "佐": "zuǒ", "藤": "téng", "铃": "líng", "木": "mù", "樱": "yīng",
  "雪": "xuě", "葵": "kuí", "花": "huā", "莲": "lián", "健": "jiàn", "二": "èr", "进": "jìn", "安": "ān",
  "兰": "lán", "美": "měi", "玲": "líng", "欣": "xīn", "怡": "yí", "佳": "jiā", "琪": "qí", "琳": "lín",
  "博": "bó", "瑞": "ruì", "泽": "zé", "豪": "háo", "天": "tiān", "乐": "lè", "子": "zǐ", "思": "sī",
  "雨": "yǔ", "晴": "qíng", "可": "kě", "心": "xīn", "诗": "shī", "雅": "yǎ", "婷": "tíng",
};

const HANZI_PINYIN: Record<string, string> = { ...EXTRA_HANZI_PINYIN };
for (const dict of [VI_SURNAMES, VI_NAMES, XINHUA_SYLLABLES]) {
  for (const [hz, py] of Object.values(dict)) {
    if (hz.length === 1 && !HANZI_PINYIN[hz]) HANZI_PINYIN[hz] = py.toLowerCase();
  }
}

// ---------------------------------------------------------------------------
// 6. Native-Script Romanizers (Cyrillic, Arabic, Devanagari, Hangul, Kana, Thai, Khmer, Lao)
// ---------------------------------------------------------------------------
const CYRILLIC: Record<string, string> = {
  "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "yo", "ж": "zh", "з": "z",
  "и": "i", "й": "y", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r",
  "с": "s", "т": "t", "у": "u", "ф": "f", "х": "kh", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "sh",
  "ъ": "", "ы": "i", "ь": "", "э": "e", "ю": "yu", "я": "ya",
};

const ARABIC: Record<string, string> = {
  "ا": "a", "أ": "a", "إ": "i", "آ": "a", "ب": "b", "ت": "t", "ة": "a", "ث": "th",
  "ج": "j", "ح": "h", "خ": "kh", "د": "d", "ذ": "d", "ر": "r", "ز": "z", "س": "s",
  "ش": "sh", "ص": "s", "ض": "d", "ط": "t", "ظ": "z", "ع": "a", "غ": "g", "ف": "f",
  "ق": "k", "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h", "و": "u", "ي": "i",
  "ى": "a", "ئ": "i", "ؤ": "u",
};

const DEVA_VOWELS: Record<string, string> = {
  "अ": "a", "आ": "a", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u", "ऋ": "ri",
  "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
};
const DEVA_MATRAS: Record<string, string> = {
  "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri",
  "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
};
const DEVA_CONSONANTS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "g", "ङ": "ng",
  "च": "ch", "छ": "ch", "ज": "j", "झ": "j", "ञ": "n",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "d", "ण": "n",
  "त": "t", "थ": "th", "द": "d", "ध": "d", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "b", "म": "m",
  "य": "y", "र": "r", "ल": "l", "व": "v",
  "श": "sh", "ष": "sh", "स": "s", "ह": "h",
};

const HANGUL_INIT = ["g", "k", "n", "d", "t", "r", "m", "b", "p", "s", "s", "", "j", "ch", "ch", "k", "t", "p", "h"];
const HANGUL_MED = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
const HANGUL_FIN = ["", "k", "k", "k", "n", "n", "n", "t", "l", "l", "l", "l", "l", "l", "l", "l", "m", "p", "p", "s", "s", "ng", "t", "t", "k", "t", "p", "t"];

const KANA: Record<string, string> = {
  "あ": "a", "い": "i", "う": "u", "え": "e", "お": "o",
  "か": "ka", "き": "ki", "く": "ku", "け": "ke", "こ": "ko",
  "さ": "sa", "し": "shi", "す": "su", "せ": "se", "そ": "so",
  "た": "ta", "ち": "chi", "つ": "tsu", "て": "te", "と": "to",
  "な": "na", "に": "ni", "ぬ": "nu", "ね": "ne", "の": "no",
  "は": "ha", "ひ": "hi", "ふ": "fu", "へ": "he", "ほ": "ho",
  "ま": "ma", "み": "mi", "む": "mu", "め": "me", "も": "mo",
  "や": "ya", "ゆ": "yu", "よ": "yo",
  "ら": "ra", "り": "ri", "る": "ru", "れ": "re", "ろ": "ro",
  "わ": "wa", "を": "o", "ん": "n",
  "が": "ga", "ぎ": "gi", "ぐ": "gu", "げ": "ge", "ご": "go",
  "ざ": "za", "じ": "ji", "ず": "zu", "ぜ": "ze", "ぞ": "zo",
  "だ": "da", "ぢ": "ji", "づ": "zu", "で": "de", "ど": "do",
  "ば": "ba", "び": "bi", "ぶ": "bu", "べ": "be", "ぼ": "bo",
  "ぱ": "pa", "ぴ": "pi", "ぷ": "pu", "ぺ": "pe", "ぽ": "po",
  "きゃ": "kya", "きゅ": "kyu", "きょ": "kyo",
  "しゃ": "sha", "しゅ": "shu", "しょ": "sho",
  "ちゃ": "cha", "ちゅ": "chu", "ちょ": "cho",
  "にゃ": "nya", "にゅ": "nyu", "にょ": "nyo",
  "ひゃ": "hya", "ひゅ": "hyu", "ひょ": "hyo",
  "みゃ": "mya", "みゅ": "myu", "みょ": "myo",
  "りゃ": "rya", "りゅ": "ryu", "りょ": "ryo",
  "ぎゃ": "gya", "ぎゅ": "gyu", "ぎょ": "gyo",
  "じゃ": "ja", "じゅ": "ju", "じょ": "jo",
  "びゃ": "bya", "びゅ": "byu", "びょ": "byo",
  "ぴゃ": "pya", "ぴゅ": "pyu", "ぴょ": "pyo",
};

const THAI_CONS: Record<string, string> = {
  "ก": "k", "ข": "kh", "ค": "kh", "ฆ": "kh", "ง": "ng",
  "จ": "j", "ฉ": "ch", "ช": "ch", "ซ": "s", "ฌ": "ch", "ญ": "y",
  "ฎ": "d", "ฏ": "t", "ฐ": "th", "ฑ": "th", "ฒ": "th", "ณ": "n",
  "ด": "d", "ต": "t", "ถ": "th", "ท": "th", "ธ": "th", "น": "n",
  "บ": "b", "ป": "p", "ผ": "ph", "ฝ": "f", "พ": "ph", "ฟ": "f", "ภ": "ph", "ม": "m",
  "ย": "y", "ร": "r", "ล": "l", "ว": "w",
  "ศ": "s", "ษ": "s", "ส": "s", "ห": "h", "ฬ": "l", "อ": "a", "ฮ": "h",
};
const THAI_VOWELS: Record<string, string> = {
  "ะ": "a", "ั": "a", "า": "a", "ำ": "am", "ิ": "i", "ี": "i", "ึ": "u", "ื": "u", "ุ": "u", "ู": "u",
  "เ": "e", "แ": "ae", "โ": "o", "ใ": "ai", "ไ": "ai",
};

const KHMER_CONS: Record<string, string> = {
  "ក": "k", "ខ": "kh", "គ": "k", "ឃ": "kh", "ង": "ng",
  "ច": "ch", "ឆ": "ch", "ជ": "j", "ឈ": "ch", "ញ": "n",
  "ដ": "d", "ឋ": "th", "ឌ": "d", "ឍ": "th", "ណ": "n",
  "ត": "t", "ថ": "th", "ទ": "t", "ធ": "th", "ន": "n",
  "ប": "b", "ផ": "ph", "ព": "p", "ភ": "ph", "ម": "m",
  "យ": "y", "រ": "r", "ល": "l", "វ": "v", "ស": "s", "ហ": "h", "ឡ": "l", "អ": "a",
};
const KHMER_VOWELS: Record<string, string> = {
  "ា": "a", "ិ": "i", "ី": "i", "ឹ": "u", "ឺ": "u", "ុ": "u", "ូ": "u", "ួ": "ua",
  "ើ": "e", "ឿ": "ea", "ៀ": "ia", "េ": "e", "ែ": "e", "ៃ": "ai", "ោ": "o", "ៅ": "ao", "ំ": "am", "ះ": "a",
};

const LAO_CONS: Record<string, string> = {
  "ກ": "k", "ຂ": "kh", "ຄ": "kh", "ງ": "ng", "ຈ": "ch", "ສ": "s", "ຊ": "s", "ຍ": "y",
  "ດ": "d", "ຕ": "t", "ຖ": "th", "ທ": "th", "ນ": "n", "ບ": "b", "ປ": "p", "ຜ": "ph",
  "ຝ": "f", "ພ": "ph", "ຟ": "f", "ມ": "m", "ຢ": "y", "ຣ": "r", "ລ": "l", "ວ": "w",
  "ຫ": "h", "ອ": "a", "ຮ": "h",
};
const LAO_VOWELS: Record<string, string> = {
  "ະ": "a", "ັ": "a", "າ": "a", "ຳ": "am", "ິ": "i", "ີ": "i", "ຶ": "u", "ື": "u", "ຸ": "u", "ູ": "u",
  "ເ": "e", "ແ": "ae", "ໂ": "o", "ໃ": "ai", "ໄ": "ai",
};

function romanizeScript(word: string): string {
  // Katakana -> Hiragana first
  const s = word.replace(/[\u30A1-\u30F6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));

  // Cyrillic
  if (/[\u0400-\u04FF]/.test(s)) {
    return [...s.toLowerCase()].map((c) => CYRILLIC[c] ?? (/[a-z]/.test(c) ? c : "")).join("");
  }

  // Arabic
  if (/[\u0600-\u06FF]/.test(s)) {
    const stripped = s.replace(/[\u064B-\u065F\u0670\u0640]/g, "");
    let out = "";
    for (const c of stripped) out += ARABIC[c] ?? "";
    return out.replace(/([bcdfghjklmnpqrstvwxyz])([bcdfghjklmnpqrstvwxyz])/g, "$1a$2");
  }

  // Devanagari (Hindi)
  if (/[\u0900-\u097F]/.test(s)) {
    const chars = [...s];
    let out = "";
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      if (DEVA_VOWELS[c]) {
        out += DEVA_VOWELS[c];
      } else if (DEVA_CONSONANTS[c]) {
        out += DEVA_CONSONANTS[c];
        const next = chars[i + 1];
        if (next === "्") {
          i++;
        } else if (next && DEVA_MATRAS[next]) {
          out += DEVA_MATRAS[next];
          i++;
        } else if (i < chars.length - 1) {
          out += "a";
        }
      } else if (c === "ं" || c === "ँ") {
        out += "n";
      }
    }
    return out;
  }

  // Hangul (Korean)
  if (/[\uAC00-\uD7A3]/.test(s)) {
    let out = "";
    for (const ch of s) {
      const code = ch.charCodeAt(0);
      if (code >= 0xac00 && code <= 0xd7a3) {
        const idx = code - 0xac00;
        const init = Math.floor(idx / 588);
        const med = Math.floor((idx % 588) / 28);
        const fin = idx % 28;
        out += HANGUL_INIT[init] + HANGUL_MED[med] + HANGUL_FIN[fin];
      } else if (/[a-zA-Z]/.test(ch)) {
        out += ch.toLowerCase();
      }
    }
    return out;
  }

  // Hiragana / Katakana (Japanese)
  if (/[\u3040-\u309F]/.test(s)) {
    let out = "";
    for (let i = 0; i < s.length; i++) {
      const two = s.slice(i, i + 2);
      if (KANA[two]) {
        out += KANA[two];
        i++;
      } else if (KANA[s[i]]) {
        out += KANA[s[i]];
      }
    }
    return out;
  }

  // Thai
  if (/[\u0E00-\u0E7F]/.test(s)) {
    const clean = s.replace(/[\u0E48-\u0E4E\u0E3A]/g, "");
    let out = "";
    let pendingVowel = "";
    for (let i = 0; i < clean.length; i++) {
      const c = clean[i];
      if (c === "เ" || c === "แ" || c === "โ" || c === "ใ" || c === "ไ") {
        pendingVowel = THAI_VOWELS[c];
      } else if (THAI_CONS[c]) {
        out += THAI_CONS[c];
        if (pendingVowel) {
          out += pendingVowel;
          pendingVowel = "";
        } else if (i + 1 < clean.length && !THAI_VOWELS[clean[i + 1]] && !["น", "ม", "ง", "ก", "ด", "บ", "ย", "ว"].includes(c)) {
          out += "a";
        }
      } else if (THAI_VOWELS[c]) {
        out += THAI_VOWELS[c];
      }
    }
    return out + pendingVowel;
  }

  // Khmer
  if (/[\u1780-\u17FF]/.test(s)) {
    const clean = s.replace(/[\u17C9-\u17D3]/g, "");
    let out = "";
    for (let i = 0; i < clean.length; i++) {
      const c = clean[i];
      if (c === "្") continue;
      if (KHMER_CONS[c]) {
        out += KHMER_CONS[c];
        const next = clean[i + 1];
        if (next && KHMER_VOWELS[next]) {
          out += KHMER_VOWELS[next];
          i++;
        } else if (i < clean.length - 1 && next !== "្") {
          out += "a";
        }
      } else if (KHMER_VOWELS[c]) {
        out += KHMER_VOWELS[c];
      }
    }
    return out;
  }

  // Lao
  if (/[\u0E80-\u0EFF]/.test(s)) {
    const clean = s.replace(/[\u0EC8-\u0ECD]/g, "");
    let out = "";
    let pendingVowel = "";
    for (let i = 0; i < clean.length; i++) {
      const c = clean[i];
      if (c === "ເ" || c === "ແ" || c === "ໂ" || c === "ໃ" || c === "ໄ") {
        pendingVowel = LAO_VOWELS[c];
      } else if (LAO_CONS[c]) {
        out += LAO_CONS[c];
        if (pendingVowel) {
          out += pendingVowel;
          pendingVowel = "";
        } else if (i + 1 < clean.length && !LAO_VOWELS[clean[i + 1]]) {
          out += "a";
        }
      } else if (LAO_VOWELS[c]) {
        out += LAO_VOWELS[c];
      }
    }
    return out + pendingVowel;
  }

  // Latin folding (Polish, Turkish, German, French, Spanish, Portuguese, Italian, etc.)
  return s
    .toLowerCase()
    .replace(/ł/g, "l")
    .replace(/ß/g, "s")
    .replace(/ş/g, "sh")
    .replace(/ç/g, "ch")
    .replace(/ğ/g, "")
    .replace(/ı/g, "i")
    .replace(/ñ/g, "ny")
    .replace(/ą/g, "an")
    .replace(/ę/g, "en")
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z]/g, "");
}

// ---------------------------------------------------------------------------
// 7. Phonetic Transliterator (Latin -> Xinhua Hanzi + toned Pinyin)
// ---------------------------------------------------------------------------
function capitalizePinyin(py: string): string {
  if (!py) return "";
  return py.charAt(0).toUpperCase() + py.slice(1);
}

function joinPinyinSyllables(parts: string[]): string {
  let out = "";
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i].toLowerCase();
    if (!p) continue;
    if (i === 0) {
      out = capitalizePinyin(p);
    } else {
      const startsVowel = /^[aeoāáǎàēéěèōóǒò]/i.test(p);
      out += (startsVowel ? "'" : "") + p;
    }
  }
  return out;
}

function phoneticTransliterateWord(word: string): Entry {
  const latin = romanizeScript(word)
    .replace(/([a-z])\1+/g, "$1")
    .replace(/ck/g, "k")
    .replace(/ph/g, "f")
    .replace(/qu/g, "ku")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/ae/g, "ai")
    .replace(/eo/g, "o")
    .replace(/eu/g, "u")
    .replace(/y(?=[bcdfghjklmnpqrstvwxz]|$)/g, "i");

  if (!latin) return ["安", "Ān"];

  const hanziParts: string[] = [];
  const pinyinParts: string[] = [];
  let i = 0;
  while (i < latin.length && hanziParts.length < 5) {
    let matched: Entry | null = null;
    let step = 0;
    for (let len = Math.min(4, latin.length - i); len >= 1; len--) {
      const sub = latin.slice(i, i + len);
      if (XINHUA_SYLLABLES[sub]) {
        if (len >= 3 && /[nmr]$/.test(sub) && i + len < latin.length && /[aeiou]/.test(latin[i + len])) {
          continue;
        }
        matched = XINHUA_SYLLABLES[sub];
        step = len;
        break;
      }
    }
    if (matched) {
      hanziParts.push(matched[0]);
      pinyinParts.push(matched[1]);
      i += step;
    } else {
      i += 1;
    }
  }

  if (!hanziParts.length) return ["安", "Ān"];
  return [hanziParts.join(""), joinPinyinSyllables(pinyinParts)];
}

// ---------------------------------------------------------------------------
// 8. Helpers for Vietnamese detection & main entry point
// ---------------------------------------------------------------------------
const VI_SPECIFIC_DIACRITIC = /[ăđơưảạằắẳẵặầấẩẫậẻẽẹểễệỉĩịỏọổỗộởỡợủũụửữựỷỹỵ]/i;
const HAS_CJK = /[\u3400-\u9fff]/;

function lookupVietnameseTokens(tokens: string[], allowUnaccented: boolean): Entry[] | null {
  const results: Entry[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const key = tokens[i].normalize("NFC").toLowerCase();
    let entry: Entry | undefined;
    if (i === 0 && tokens.length >= 2) {
      entry = VI_SURNAMES[key] ?? VI_NAMES[key];
      if (!entry && allowUnaccented) entry = VI_UNACCENTED_SURNAMES[key] ?? VI_UNACCENTED_NAMES[key];
    } else {
      entry = VI_NAMES[key] ?? VI_SURNAMES[key];
      if (!entry && allowUnaccented) entry = VI_UNACCENTED_NAMES[key] ?? VI_UNACCENTED_SURNAMES[key];
    }
    if (!entry) return null;
    results.push(entry);
  }
  return results;
}

function formatVietnameseResult(entries: Entry[]): { hanzi: string; pinyin: string } {
  const hanzi = entries.map((e) => e[0]).join("");
  if (entries.length === 1) return { hanzi, pinyin: entries[0][1] };
  if (entries.length === 2) return { hanzi, pinyin: entries[0][1] + " " + entries[1][1] };
  const surname = entries[0][1];
  const given = joinPinyinSyllables(entries.slice(1).map((e) => e[1]));
  return { hanzi, pinyin: surname + " " + given };
}

function lookupNativeHanziPinyin(hanzi: string): string {
  const chars = [...hanzi].filter((c) => HAS_CJK.test(c));
  if (!chars.length) return "";
  const pys = chars.map((c) => HANZI_PINYIN[c] ?? "");
  if (pys.every((p) => !p)) return "";
  if (chars.length === 3 && pys.every(Boolean)) {
    return capitalizePinyin(pys[0]) + " " + joinPinyinSyllables(pys.slice(1));
  }
  return pys.map((p) => (p ? capitalizePinyin(p) : "")).filter(Boolean).join(" ");
}

/**
 * Translate any learner's name (in any of the 20 supported languages) into
 * an accurate Chinese name (Hanzi + toned Pinyin).
 */
export function translateNameToChinese(rawName: string, locale?: string): ChineseNameResult {
  const original = rawName.trim().replace(/\s+/g, " ");
  if (!original) return { original: "", hanzi: "", pinyin: "", source: "native" };

  // 1. Already Chinese (Hanzi) -> preserve exact Hanzi!
  if (HAS_CJK.test(original)) {
    const hanziOnly = [...original].filter((c) => HAS_CJK.test(c)).join("");
    return {
      original,
      hanzi: hanziOnly,
      pinyin: lookupNativeHanziPinyin(hanziOnly),
      source: "native",
    };
  }

  const tokens = original
    .split(/[\s\-·•.,]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (!tokens.length) return { original, hanzi: "", pinyin: "", source: "native" };

  const isViLocale = locale === "vi";
  const hasViDiacritic = VI_SPECIFIC_DIACRITIC.test(original);

  // 2. Vietnamese Hán-Việt (exact diacritics FIRST!)
  if (isViLocale || hasViDiacritic) {
    const exactVi = lookupVietnameseTokens(tokens, false);
    if (exactVi) {
      const { hanzi, pinyin } = formatVietnameseResult(exactVi);
      return { original, hanzi, pinyin, source: "dictionary" };
    }
  }

  // Also check full multi-word Vietnamese names even if locale !== "vi" (e.g. "Lê Văn Tiên")
  if (!isViLocale && tokens.length >= 2) {
    const firstKey = tokens[0].normalize("NFC").toLowerCase();
    if (VI_SURNAMES[firstKey]) {
      const exactVi = lookupVietnameseTokens(tokens, false);
      if (exactVi) {
        const { hanzi, pinyin } = formatVietnameseResult(exactVi);
        return { original, hanzi, pinyin, source: "dictionary" };
      }
    }
  }

  // 3. International Xinhua Dictionary (exact match for full string or per-token)
  const fullKey = original.normalize("NFC").toLowerCase();
  if (INTL_NAMES[fullKey]) {
    const [hanzi, pinyin] = INTL_NAMES[fullKey];
    return { original, hanzi, pinyin, source: "dictionary" };
  }

  const intlEntries: (Entry | null)[] = tokens.map((t) => {
    const k = t.normalize("NFC").toLowerCase();
    return INTL_NAMES[k] ?? null;
  });

  if (intlEntries.every((e) => e !== null)) {
    const entries = intlEntries as Entry[];
    if (entries.length === 1) {
      return { original, hanzi: entries[0][0], pinyin: entries[0][1], source: "dictionary" };
    }
    const isEastAsianFull = entries.length === 2 && entries[0][0].length === 1 && entries[1][0].length <= 2;
    const hanzi = entries.map((e) => e[0]).join(isEastAsianFull ? "" : "·");
    const pinyin = entries.map((e) => e[1]).join(" ");
    return { original, hanzi, pinyin, source: "dictionary" };
  }

  // 4. Exact-diacritic Vietnamese fallback for single-word Vietnamese names without locale (e.g. "Tiên", "Minh")
  const exactViAny = lookupVietnameseTokens(tokens, false);
  if (exactViAny) {
    const { hanzi, pinyin } = formatVietnameseResult(exactViAny);
    return { original, hanzi, pinyin, source: "dictionary" };
  }

  // 5. Unaccented Vietnamese fallback when locale === "vi" (e.g. "Le Van Tien")
  if (isViLocale) {
    const unaccVi = lookupVietnameseTokens(tokens, true);
    if (unaccVi) {
      const { hanzi, pinyin } = formatVietnameseResult(unaccVi);
      return { original, hanzi, pinyin, source: "dictionary" };
    }
  }

  // 6. Mixed or unlisted tokens -> dictionary where available + Xinhua phonetic fallback
  let usedDict = false;
  const finalEntries: Entry[] = tokens.map((t, idx) => {
    if (intlEntries[idx]) {
      usedDict = true;
      return intlEntries[idx]!;
    }
    const k = t.normalize("NFC").toLowerCase();
    if (isViLocale) {
      const vi = (idx === 0 && tokens.length >= 2 ? VI_SURNAMES[k] ?? VI_NAMES[k] : VI_NAMES[k] ?? VI_SURNAMES[k])
        ?? (idx === 0 && tokens.length >= 2 ? VI_UNACCENTED_SURNAMES[k] ?? VI_UNACCENTED_NAMES[k] : VI_UNACCENTED_NAMES[k] ?? VI_UNACCENTED_SURNAMES[k]);
      if (vi) {
        usedDict = true;
        return vi;
      }
    }
    return phoneticTransliterateWord(t);
  });

  if (finalEntries.length === 1) {
    return {
      original,
      hanzi: finalEntries[0][0],
      pinyin: finalEntries[0][1],
      source: usedDict ? "dictionary" : "phonetic",
    };
  }

  const isEastAsianFull = finalEntries.length === 2 && finalEntries[0][0].length === 1 && finalEntries[1][0].length <= 2;
  return {
    original,
    hanzi: finalEntries.map((e) => e[0]).join(isEastAsianFull ? "" : "·"),
    pinyin: finalEntries.map((e) => e[1]).join(" "),
    source: usedDict ? "dictionary" : "phonetic",
  };
}

export const DICTIONARY_COUNTS = {
  vietnameseSurnames: Object.keys(VI_SURNAMES).length,
  vietnameseNames: Object.keys(VI_NAMES).length,
  internationalNames: Object.keys(INTL_NAMES).length,
  xinhuaSyllables: Object.keys(XINHUA_SYLLABLES).length,
};
