import { L1_REST_PACKS } from "./studio-pack-l1-rest";
import { L2_PACKS } from "./studio-pack-l2";
import { L3_PACKS } from "./studio-pack-l3";
import { L4_PACKS } from "./studio-pack-l4";

export type StudioLine = { speaker: string; hanzi: string; pinyin: string; vi: string; th: string };
export type StudioChip = { label: string; hint: string; color: string };
export type StudioExample = { hanzi: string; vi: string; th: string; image: string };
export type StudioArrange = { tokens: string[]; answer: string; pinyin: string; vi: string };

export type StudioPack = {
  lines: StudioLine[];
  chips: StudioChip[];
  grammar: StudioExample[];
  arrangeMid: StudioArrange;
  arrangeEnd: StudioArrange;
};

const C = ["#E23D2B", "#C98412", "#0F8F72", "#7C5CBF"];

function chip(label: string, hint: string, index: number): StudioChip {
  return { label, hint, color: C[index % C.length] };
}

function line(speaker: string, hanzi: string, pinyin: string, vi: string, th: string): StudioLine {
  return { speaker, hanzi, pinyin, vi, th };
}

/** l1-02 through l1-11, plus l1-12 through l1-24 in L1_REST_PACKS.
 * Clips belong in public/bai-khoa/<id>/line-01.webp … line-08.webp. */
const STUDIO_EARLY: Record<string, StudioPack> = {
  "l1-02": {
    lines: [
      line("小兰", "你做什么工作？", "Nǐ zuò shénme gōngzuò?", "Bạn làm việc gì?", "คุณทำงานอะไร"),
      line("安", "我是老师。你呢？", "Wǒ shì lǎoshī. Nǐ ne?", "Tôi là giáo viên. Còn bạn?", "ฉันเป็นครู แล้วคุณล่ะ"),
      line("小兰", "我是学生。", "Wǒ shì xuésheng.", "Tôi là học sinh.", "ฉันเป็นนักเรียน"),
      line("安", "他是医生吗？", "Tā shì yīshēng ma?", "Anh ấy là bác sĩ phải không?", "เขาเป็นหมอไหม"),
      line("小兰", "他是医生。", "Tā shì yīshēng.", "Anh ấy là bác sĩ.", "เขาเป็นหมอ"),
      line("安", "她是老师吗？", "Tā shì lǎoshī ma?", "Cô ấy là giáo viên phải không?", "เธอเป็นครูไหม"),
      line("小兰", "她是学生。", "Tā shì xuésheng.", "Cô ấy là học sinh.", "เธอเป็นนักเรียน"),
      line("安", "你的工作很好。", "Nǐ de gōngzuò hěn hǎo.", "Công việc của bạn tốt lắm.", "งานของคุณดีมาก"),
    ],
    chips: [chip("做", "làm", 0), chip("什么", "gì", 1), chip("工作", "việc", 2), chip("是", "là", 3)],
    grammar: [
      { hanzi: "你做什么工作？", vi: "Bạn làm việc gì?", th: "คุณทำงานอะไร", image: "1f4bc" },
      { hanzi: "我是老师。", vi: "Tôi là giáo viên.", th: "ฉันเป็นครู", image: "1f3eb" },
      { hanzi: "他是医生。", vi: "Anh ấy là bác sĩ.", th: "เขาเป็นหมอ", image: "1f3e5" },
    ],
    arrangeMid: { tokens: ["工作", "什么", "做", "你"], answer: "你做什么工作", pinyin: "Nǐ zuò shénme gōngzuò?", vi: "Bạn làm việc gì?" },
    arrangeEnd: { tokens: ["老师", "是", "我"], answer: "我是老师", pinyin: "Wǒ shì lǎoshī.", vi: "Tôi là giáo viên." },
  },
  "l1-03": {
    lines: [
      line("小兰", "你是哪国人？", "Nǐ shì nǎ guó rén?", "Bạn là người nước nào?", "คุณเป็นคนประเทศอะไร"),
      line("安", "我是越南人。", "Wǒ shì Yuènán rén.", "Tôi là người Việt Nam.", "ฉันเป็นคนเวียดนาม"),
      line("小兰", "他是中国人吗？", "Tā shì Zhōngguó rén ma?", "Anh ấy là người Trung Quốc phải không?", "เขาเป็นคนจีนไหม"),
      line("安", "他是中国人。", "Tā shì Zhōngguó rén.", "Anh ấy là người Trung Quốc.", "เขาเป็นคนจีน"),
      line("小兰", "她是美国人。", "Tā shì Měiguó rén.", "Cô ấy là người Mỹ.", "เธอเป็นคนอเมริกา"),
      line("安", "你妈妈是哪国人？", "Nǐ māma shì nǎ guó rén?", "Mẹ bạn là người nước nào?", "แม่คุณเป็นคนประเทศอะไร"),
      line("小兰", "我妈妈是越南人。", "Wǒ māma shì Yuènán rén.", "Mẹ tôi là người Việt Nam.", "แม่ฉันเป็นคนเวียดนาม"),
      line("安", "我也是越南人。", "Wǒ yě shì Yuènán rén.", "Tôi cũng là người Việt Nam.", "ฉันก็เป็นคนเวียดนาม"),
    ],
    chips: [chip("哪", "nào", 0), chip("国", "nước", 1), chip("人", "người", 2), chip("是", "là", 3)],
    grammar: [
      { hanzi: "你是哪国人？", vi: "Bạn là người nước nào?", th: "คุณเป็นคนประเทศอะไร", image: "1f30d" },
      { hanzi: "我是越南人。", vi: "Tôi là người Việt Nam.", th: "ฉันเป็นคนเวียดนาม", image: "1f1fb-1f1f3" },
      { hanzi: "他是中国人。", vi: "Anh ấy là người Trung Quốc.", th: "เขาเป็นคนจีน", image: "1f1e8-1f1f3" },
    ],
    arrangeMid: { tokens: ["人", "国", "哪", "是", "你"], answer: "你是哪国人", pinyin: "Nǐ shì nǎ guó rén?", vi: "Bạn là người nước nào?" },
    arrangeEnd: { tokens: ["人", "越南", "是", "我"], answer: "我是越南人", pinyin: "Wǒ shì Yuènán rén.", vi: "Tôi là người Việt Nam." },
  },
  "l1-04": {
    lines: [
      line("小兰", "她是我妈妈。", "Tā shì wǒ māma.", "Cô ấy là mẹ tôi.", "เธอเป็นแม่ฉัน"),
      line("安", "他是我爸爸。", "Tā shì wǒ bàba.", "Anh ấy là bố tôi.", "เขาเป็นพ่อฉัน"),
      line("小兰", "她是我姐姐。", "Tā shì wǒ jiějie.", "Cô ấy là chị gái tôi.", "เธอเป็นพี่สาวฉัน"),
      line("安", "他是我哥哥吗？", "Tā shì wǒ gēge ma?", "Anh ấy là anh trai tôi phải không?", "เขาเป็นพี่ชายฉันไหม"),
      line("小兰", "他是我弟弟。", "Tā shì wǒ dìdi.", "Anh ấy là em trai tôi.", "เขาเป็นน้องชายฉัน"),
      line("安", "你家有几个人？", "Nǐ jiā yǒu jǐ ge rén?", "Nhà bạn có mấy người?", "บ้านคุณมีกี่คน"),
      line("小兰", "我家有四个人。", "Wǒ jiā yǒu sì ge rén.", "Nhà tôi có bốn người.", "บ้านฉันมีสี่คน"),
      line("安", "我没有妹妹。", "Wǒ méiyǒu mèimei.", "Tôi không có em gái.", "ฉันไม่มีน้องสาว"),
    ],
    chips: [chip("家", "nhà", 0), chip("有", "có", 1), chip("个", "người", 2), chip("没有", "không có", 3)],
    grammar: [
      { hanzi: "她是我妈妈。", vi: "Cô ấy là mẹ tôi.", th: "เธอเป็นแม่ฉัน", image: "1f469" },
      { hanzi: "我家有四个人。", vi: "Nhà tôi có bốn người.", th: "บ้านฉันมีสี่คน", image: "1f3e0" },
      { hanzi: "我没有妹妹。", vi: "Tôi không có em gái.", th: "ฉันไม่มีน้องสาว", image: "1f467" },
    ],
    arrangeMid: { tokens: ["妈妈", "我", "是", "她"], answer: "她是我妈妈", pinyin: "Tā shì wǒ māma.", vi: "Cô ấy là mẹ tôi." },
    arrangeEnd: { tokens: ["人", "四", "个", "有", "家", "我"], answer: "我家有四个人", pinyin: "Wǒ jiā yǒu sì ge rén.", vi: "Nhà tôi có bốn người." },
  },
  "l1-05": {
    lines: [
      line("小兰", "你会说汉语吗？", "Nǐ huì shuō Hànyǔ ma?", "Bạn nói được tiếng Trung không?", "คุณพูดภาษาจีนได้ไหม"),
      line("安", "我会说一点儿汉语。", "Wǒ huì shuō yìdiǎnr Hànyǔ.", "Tôi nói được một chút tiếng Trung.", "ฉันพูดภาษาจีนได้นิดหน่อย"),
      line("小兰", "你会说英语吗？", "Nǐ huì shuō Yīngyǔ ma?", "Bạn nói được tiếng Anh không?", "คุณพูดภาษาอังกฤษได้ไหม"),
      line("安", "我不会说英语。", "Wǒ bú huì shuō Yīngyǔ.", "Tôi không nói được tiếng Anh.", "ฉันพูดภาษาอังกฤษไม่ได้"),
      line("小兰", "他会说英语。", "Tā huì shuō Yīngyǔ.", "Anh ấy nói được tiếng Anh.", "เขาพูดภาษาอังกฤษได้"),
      line("安", "她会说汉语吗？", "Tā huì shuō Hànyǔ ma?", "Cô ấy nói được tiếng Trung không?", "เธอพูดภาษาจีนได้ไหม"),
      line("小兰", "她会说一点儿英语。", "Tā huì shuō yìdiǎnr Yīngyǔ.", "Cô ấy nói được một chút tiếng Anh.", "เธอพูดภาษาอังกฤษได้นิดหน่อย"),
      line("安", "你说汉语吧。", "Nǐ shuō Hànyǔ ba.", "Bạn nói tiếng Trung đi.", "คุณพูดภาษาจีนเถอะ"),
    ],
    chips: [chip("会", "biết", 0), chip("不会", "không biết", 1), chip("说", "nói", 2), chip("一点儿", "một chút", 3)],
    grammar: [
      { hanzi: "我会说一点儿汉语。", vi: "Tôi nói được một chút tiếng Trung.", th: "ฉันพูดภาษาจีนได้นิดหน่อย", image: "1f4ac" },
      { hanzi: "我不会说英语。", vi: "Tôi không nói được tiếng Anh.", th: "ฉันพูดภาษาอังกฤษไม่ได้", image: "1f1ec-1f1e7" },
      { hanzi: "她会说一点儿英语。", vi: "Cô ấy nói được một chút tiếng Anh.", th: "เธอพูดภาษาอังกฤษได้นิดหน่อย", image: "1f5e3" },
    ],
    arrangeMid: { tokens: ["汉语", "说", "会", "你"], answer: "你会说汉语", pinyin: "Nǐ huì shuō Hànyǔ ma?", vi: "Bạn nói được tiếng Trung không?" },
    arrangeEnd: { tokens: ["英语", "说", "不会", "我"], answer: "我不会说英语", pinyin: "Wǒ bú huì shuō Yīngyǔ.", vi: "Tôi không nói được tiếng Anh." },
  },
  "l1-06": {
    lines: [
      line("小兰", "今天是几月几号？", "Jīntiān shì jǐ yuè jǐ hào?", "Hôm nay ngày mấy tháng mấy?", "วันนี้วันที่เท่าไหร่"),
      line("安", "今天是五月一号。", "Jīntiān shì wǔ yuè yī hào.", "Hôm nay là mùng một tháng năm.", "วันนี้วันที่หนึ่งเดือนห้า"),
      line("小兰", "昨天是四月三十日。", "Zuótiān shì sì yuè sānshí rì.", "Hôm qua là ngày ba mươi tháng tư.", "เมื่อวานวันที่สามสิบเดือนสี่"),
      line("安", "明天是五月二号。", "Míngtiān shì wǔ yuè èr hào.", "Ngày mai là mùng hai tháng năm.", "พรุ่งนี้วันที่สองเดือนห้า"),
      line("小兰", "今天是五月一号。", "Jīntiān shì wǔ yuè yī hào.", "Hôm nay là mùng một tháng năm.", "วันนี้วันที่หนึ่งเดือนห้า"),
      line("安", "昨天很好。", "Zuótiān hěn hǎo.", "Hôm qua tốt.", "เมื่อวานดี"),
      line("小兰", "明天我休息。", "Míngtiān wǒ xiūxi.", "Ngày mai tôi nghỉ.", "พรุ่งนี้ฉันพัก"),
      line("安", "今天是一号。", "Jīntiān shì yī hào.", "Hôm nay là mùng một.", "วันนี้วันที่หนึ่ง"),
    ],
    chips: [chip("月", "tháng", 0), chip("号", "ngày", 1), chip("昨天", "hôm qua", 2), chip("明天", "ngày mai", 3)],
    grammar: [
      { hanzi: "今天是五月一号。", vi: "Hôm nay là mùng một tháng năm.", th: "วันนี้วันที่หนึ่งเดือนห้า", image: "1f4c5" },
      { hanzi: "昨天是四月三十日。", vi: "Hôm qua là ngày ba mươi tháng tư.", th: "เมื่อวานวันที่สามสิบเดือนสี่", image: "1f4c6" },
      { hanzi: "明天是五月二号。", vi: "Ngày mai là mùng hai tháng năm.", th: "พรุ่งนี้วันที่สองเดือนห้า", image: "1f5d3" },
    ],
    arrangeMid: { tokens: ["一号", "五月", "是", "今天"], answer: "今天是五月一号", pinyin: "Jīntiān shì wǔ yuè yī hào.", vi: "Hôm nay là mùng một tháng năm." },
    arrangeEnd: { tokens: ["二号", "五月", "是", "明天"], answer: "明天是五月二号", pinyin: "Míngtiān shì wǔ yuè èr hào.", vi: "Ngày mai là mùng hai tháng năm." },
  },
  "l1-07": {
    lines: [
      line("小兰", "今天是她的生日。", "Jīntiān shì tā de shēngrì.", "Hôm nay là sinh nhật cô ấy.", "วันนี้เป็นวันเกิดของเธอ"),
      line("安", "祝你生日快乐！", "Zhù nǐ shēngrì kuàilè!", "Chúc bạn sinh nhật vui vẻ!", "สุขสันต์วันเกิด"),
      line("小兰", "你今年多大？", "Nǐ jīnnián duō dà?", "Năm nay bạn bao nhiêu tuổi?", "ปีนี้คุณอายุเท่าไหร่"),
      line("安", "我二十岁。", "Wǒ èrshí suì.", "Tôi hai mươi tuổi.", "ฉันอายุยี่สิบ"),
      line("小兰", "她十岁。", "Tā shí suì.", "Cô ấy mười tuổi.", "เธออายุสิบ"),
      line("安", "你妹妹今年多大？", "Nǐ mèimei jīnnián duō dà?", "Em gái bạn năm nay bao nhiêu tuổi?", "น้องสาวคุณปีนี้อายุเท่าไหร่"),
      line("小兰", "她也十岁。", "Tā yě shí suì.", "Cô ấy cũng mười tuổi.", "เธอก็อายุสิบ"),
      line("安", "生日快乐！", "Shēngrì kuàilè!", "Sinh nhật vui vẻ!", "สุขสันต์วันเกิด"),
    ],
    chips: [chip("生日", "sinh nhật", 0), chip("祝", "chúc", 1), chip("多大", "bao nhiêu tuổi", 2), chip("岁", "tuổi", 3)],
    grammar: [
      { hanzi: "祝你生日快乐！", vi: "Chúc bạn sinh nhật vui vẻ!", th: "สุขสันต์วันเกิด", image: "1f382" },
      { hanzi: "你今年多大？", vi: "Năm nay bạn bao nhiêu tuổi?", th: "ปีนี้คุณอายุเท่าไหร่", image: "1f382" },
      { hanzi: "我二十岁。", vi: "Tôi hai mươi tuổi.", th: "ฉันอายุยี่สิบ", image: "1f9d1" },
    ],
    arrangeMid: { tokens: ["多大", "今年", "你"], answer: "你今年多大", pinyin: "Nǐ jīnnián duō dà?", vi: "Năm nay bạn bao nhiêu tuổi?" },
    arrangeEnd: { tokens: ["快乐", "生日", "你", "祝"], answer: "祝你生日快乐", pinyin: "Zhù nǐ shēngrì kuàilè!", vi: "Chúc bạn sinh nhật vui vẻ!" },
  },
  "l1-08": {
    lines: [
      line("小兰", "今天星期几？", "Jīntiān xīngqī jǐ?", "Hôm nay thứ mấy?", "วันนี้วันอะไร"),
      line("安", "今天星期五。", "Jīntiān xīngqīwǔ.", "Hôm nay thứ sáu.", "วันนี้วันศุกร์"),
      line("小兰", "周末你想做什么？", "Zhōumò nǐ xiǎng zuò shénme?", "Cuối tuần bạn muốn làm gì?", "วันหยุดคุณอยากทำอะไร"),
      line("安", "我想去看电影。", "Wǒ xiǎng qù kàn diànyǐng.", "Tôi muốn đi xem phim.", "ฉันอยากไปดูหนัง"),
      line("小兰", "你想一起去吗？", "Nǐ xiǎng yìqǐ qù ma?", "Bạn muốn đi cùng không?", "คุณอยากไปด้วยกันไหม"),
      line("安", "我们一起去吧。", "Wǒmen yìqǐ qù ba.", "Chúng ta cùng đi nhé.", "เราไปด้วยกันเถอะ"),
      line("小兰", "星期六我们去吗？", "Xīngqīliù wǒmen qù ma?", "Thứ bảy chúng ta đi không?", "วันเสาร์เราไปไหม"),
      line("安", "我想去。", "Wǒ xiǎng qù.", "Tôi muốn đi.", "ฉันอยากไป"),
    ],
    chips: [chip("想", "muốn", 0), chip("去", "đi", 1), chip("一起", "cùng", 2), chip("周末", "cuối tuần", 3)],
    grammar: [
      { hanzi: "今天星期几？", vi: "Hôm nay thứ mấy?", th: "วันนี้วันอะไร", image: "1f4c5" },
      { hanzi: "我想去看电影。", vi: "Tôi muốn đi xem phim.", th: "ฉันอยากไปดูหนัง", image: "1f3ac" },
      { hanzi: "我们一起去吧。", vi: "Chúng ta cùng đi nhé.", th: "เราไปด้วยกันเถอะ", image: "1f46b" },
    ],
    arrangeMid: { tokens: ["几", "星期", "今天"], answer: "今天星期几", pinyin: "Jīntiān xīngqī jǐ?", vi: "Hôm nay thứ mấy?" },
    arrangeEnd: { tokens: ["电影", "看", "去", "想", "我"], answer: "我想去看电影", pinyin: "Wǒ xiǎng qù kàn diànyǐng.", vi: "Tôi muốn đi xem phim." },
  },
  "l1-09": {
    lines: [
      line("小兰", "现在几点？", "Xiànzài jǐ diǎn?", "Bây giờ mấy giờ?", "ตอนนี้กี่โมง"),
      line("安", "现在三点半。", "Xiànzài sān diǎn bàn.", "Bây giờ là ba giờ rưỡi.", "ตอนนี้สามโมงครึ่ง"),
      line("小兰", "电影七点半。", "Diànyǐng qī diǎn bàn.", "Phim lúc bảy giờ rưỡi.", "หนังเจ็ดโมงครึ่ง"),
      line("安", "我等你十分钟。", "Wǒ děng nǐ shí fēnzhōng.", "Tôi đợi bạn mười phút.", "ฉันรอคุณสิบนาที"),
      line("小兰", "现在六点四十五。", "Xiànzài liù diǎn sìshíwǔ.", "Bây giờ sáu giờ bốn mươi lăm.", "ตอนนี้หกโมงสี่สิบห้า"),
      line("安", "我等你五分钟。", "Wǒ děng nǐ wǔ fēnzhōng.", "Tôi đợi bạn năm phút.", "ฉันรอคุณห้านาที"),
      line("小兰", "电影两个小时。", "Diànyǐng liǎng ge xiǎoshí.", "Phim dài hai tiếng.", "หนังสองชั่วโมง"),
      line("安", "现在七点十分。", "Xiànzài qī diǎn shí fēn.", "Bây giờ là bảy giờ mười.", "ตอนนี้เจ็ดโมงสิบนาที"),
    ],
    chips: [chip("点", "giờ", 0), chip("半", "rưỡi", 1), chip("分", "phút", 2), chip("小时", "tiếng", 3)],
    grammar: [
      { hanzi: "现在三点半。", vi: "Bây giờ là ba giờ rưỡi.", th: "ตอนนี้สามโมงครึ่ง", image: "23f0" },
      { hanzi: "我等你十分钟。", vi: "Tôi đợi bạn mười phút.", th: "ฉันรอคุณสิบนาที", image: "23f1" },
      { hanzi: "电影两个小时。", vi: "Phim dài hai tiếng.", th: "หนังสองชั่วโมง", image: "1f3ac" },
    ],
    arrangeMid: { tokens: ["几", "点", "现在"], answer: "现在几点", pinyin: "Xiànzài jǐ diǎn?", vi: "Bây giờ mấy giờ?" },
    arrangeEnd: { tokens: ["半", "点", "三", "现在"], answer: "现在三点半", pinyin: "Xiànzài sān diǎn bàn.", vi: "Bây giờ là ba giờ rưỡi." },
  },
  "l1-10": {
    lines: [
      line("小兰", "你早上几点起床？", "Nǐ zǎoshang jǐ diǎn qǐchuáng?", "Sáng bạn mấy giờ dậy?", "เช้าคุณกี่โมงตื่น"),
      line("安", "我早上七点起床。", "Wǒ zǎoshang qī diǎn qǐchuáng.", "Sáng tôi bảy giờ dậy.", "เช้าฉันเจ็ดโมงตื่น"),
      line("小兰", "中午你吃饭吗？", "Zhōngwǔ nǐ chīfàn ma?", "Trưa bạn ăn cơm không?", "เที่ยงคุณกินข้าวไหม"),
      line("安", "中午我吃饭。", "Zhōngwǔ wǒ chīfàn.", "Trưa tôi ăn cơm.", "เที่ยงฉันกินข้าว"),
      line("小兰", "下午你去工作吗？", "Xiàwǔ nǐ qù gōngzuò ma?", "Chiều bạn đi làm không?", "บ่ายคุณไปทำงานไหม"),
      line("安", "下午我去工作。", "Xiàwǔ wǒ qù gōngzuò.", "Chiều tôi đi làm.", "บ่ายฉันไปทำงาน"),
      line("小兰", "你晚上几点睡觉？", "Nǐ wǎnshang jǐ diǎn shuìjiào?", "Tối bạn mấy giờ đi ngủ?", "เย็นคุณกี่โมงนอน"),
      line("安", "晚上十一点睡觉。", "Wǎnshang shíyī diǎn shuìjiào.", "Tối tôi mười một giờ đi ngủ.", "เย็นฉันห้าทุ่มนอน"),
    ],
    chips: [chip("早上", "sáng", 0), chip("中午", "trưa", 1), chip("下午", "chiều", 2), chip("晚上", "tối", 3)],
    grammar: [
      { hanzi: "我早上七点起床。", vi: "Sáng tôi bảy giờ dậy.", th: "เช้าฉันเจ็ดโมงตื่น", image: "1f305" },
      { hanzi: "下午我去工作。", vi: "Chiều tôi đi làm.", th: "บ่ายฉันไปทำงาน", image: "1f4bc" },
      { hanzi: "晚上十一点睡觉。", vi: "Tối tôi mười một giờ đi ngủ.", th: "เย็นฉันห้าทุ่มนอน", image: "1f6cf" },
    ],
    arrangeMid: { tokens: ["起床", "七点", "早上", "我"], answer: "我早上七点起床", pinyin: "Wǒ zǎoshang qī diǎn qǐchuáng.", vi: "Sáng tôi bảy giờ dậy." },
    arrangeEnd: { tokens: ["睡觉", "十一点", "晚上"], answer: "晚上十一点睡觉", pinyin: "Wǎnshang shíyī diǎn shuìjiào.", vi: "Tối tôi mười một giờ đi ngủ." },
  },
  "l1-11": {
    lines: [
      line("小兰", "你喝什么？", "Nǐ hē shénme?", "Bạn uống gì?", "คุณดื่มอะไร"),
      line("安", "我要一杯茶。", "Wǒ yào yì bēi chá.", "Tôi lấy một tách trà.", "ฉันเอาน้ำชาหนึ่งถ้วย"),
      line("小兰", "他要咖啡吗？", "Tā yào kāfēi ma?", "Anh ấy lấy cà phê không?", "เขาเอากาแฟไหม"),
      line("安", "他要咖啡，不要水。", "Tā yào kāfēi, bú yào shuǐ.", "Anh ấy lấy cà phê, không lấy nước.", "เขาเอากาแฟ ไม่เอาน้ำ"),
      line("小兰", "请给我一杯水。", "Qǐng gěi wǒ yì bēi shuǐ.", "Cho tôi một cốc nước.", "ขอน้ำหนึ่งแก้ว"),
      line("安", "你要茶还是咖啡？", "Nǐ yào chá háishi kāfēi?", "Bạn lấy trà hay cà phê?", "คุณเอาน้ำชาหรือกาแฟ"),
      line("小兰", "我要茶。", "Wǒ yào chá.", "Tôi lấy trà.", "ฉันเอาน้ำชา"),
      line("安", "请再给我一杯水。", "Qǐng zài gěi wǒ yì bēi shuǐ.", "Xin thêm cho tôi một cốc nước.", "ขอเพิ่มน้ำอีกหนึ่งแก้ว"),
    ],
    chips: [chip("要", "lấy", 0), chip("杯", "cốc", 1), chip("喝", "uống", 2), chip("不要", "không lấy", 3)],
    grammar: [
      { hanzi: "我要一杯茶。", vi: "Tôi lấy một tách trà.", th: "ฉันเอาน้ำชาหนึ่งถ้วย", image: "1f375" },
      { hanzi: "你要茶还是咖啡？", vi: "Bạn lấy trà hay cà phê?", th: "คุณเอาน้ำชาหรือกาแฟ", image: "2615" },
      { hanzi: "请给我一杯水。", vi: "Cho tôi một cốc nước.", th: "ขอน้ำหนึ่งแก้ว", image: "1f4a7" },
    ],
    arrangeMid: { tokens: ["什么", "喝", "你"], answer: "你喝什么", pinyin: "Nǐ hē shénme?", vi: "Bạn uống gì?" },
    arrangeEnd: { tokens: ["茶", "杯", "一", "要", "我"], answer: "我要一杯茶", pinyin: "Wǒ yào yì bēi chá.", vi: "Tôi lấy một tách trà." },
  },
};

export const STUDIO_PACKS: Record<string, StudioPack> = { ...STUDIO_EARLY, ...L1_REST_PACKS, ...L2_PACKS, ...L3_PACKS, ...L4_PACKS };

export function isStudioLesson(id: string | null | undefined) {
  if (!id) return false;
  if (id === "l1-00") return true;
  return Object.prototype.hasOwnProperty.call(STUDIO_PACKS, id) || id === "l1-01";
}

export function studioPack(id: string) {
  return STUDIO_PACKS[id] ?? null;
}
