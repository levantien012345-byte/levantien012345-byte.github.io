/** Scripted chat partners, topics, and word-guess cards. No live users. */

export type ChatLine = { hanzi: string; pinyin: string; vi: string; th: string };

export type ChatTopic = {
  id: string;
  hanzi: string;
  pinyin: string;
  vi: string;
  th: string;
  lines: ChatLine[];
  hints: ChatLine[];
};

export type FaceId = "dragon" | "fox" | "panda" | "rabbit" | "cat" | "owl" | "bear";

export type ChatPartner = { id: string; name: string; face: FaceId };

export type GuessWord = ChatLine & { clue: ChatLine; options: string[] };

export const PARTNERS: ChatPartner[] = [
  { id: "ho", name: "Hồ", face: "fox" },
  { id: "gau", name: "Gấu", face: "panda" },
  { id: "tho", name: "Thỏ", face: "rabbit" },
  { id: "meo", name: "Mèo", face: "cat" },
  { id: "cu", name: "Cú", face: "owl" },
  { id: "mat", name: "Mật", face: "bear" },
];

const line = (hanzi: string, pinyin: string, vi: string, th: string): ChatLine => ({ hanzi, pinyin, vi, th });

export const CHAT_TOPICS: ChatTopic[] = [
  {
    id: "du-lich",
    hanzi: "你最近有什么旅行计划吗？",
    pinyin: "Nǐ zuìjìn yǒu shénme lǚxíng jìhuà ma?",
    vi: "Bạn có kế hoạch du lịch nào gần đây không?",
    th: "ช่วงนี้คุณมีแผนเที่ยวอะไรไหม?",
    lines: [
      line("你好！你最近想去哪儿？", "Nǐ hǎo! Nǐ zuìjìn xiǎng qù nǎr?", "Xin chào! Gần đây bạn muốn đi đâu?", "สวัสดี! ช่วงนี้คุณอยากไปไหน?"),
      line("你想坐飞机，还是坐火车？", "Nǐ xiǎng zuò fēijī, háishi zuò huǒchē?", "Bạn muốn đi máy bay hay đi tàu?", "คุณอยากไปเครื่องบินหรือรถไฟ?"),
      line("你打算去几天？", "Nǐ dǎsuàn qù jǐ tiān?", "Bạn định đi mấy ngày?", "คุณตั้งใจไปกี่วัน?"),
      line("你想和谁一起去？", "Nǐ xiǎng hé shéi yìqǐ qù?", "Bạn muốn đi với ai?", "คุณอยากไปกับใคร?"),
      line("那边的天气怎么样？", "Nàbiān de tiānqì zěnmeyàng?", "Thời tiết bên đó thế nào?", "อากาศที่นั่นเป็นอย่างไร?"),
      line("听起来不错，我也想去。", "Tīng qǐlái búcuò, wǒ yě xiǎng qù.", "Nghe hay đấy, tôi cũng muốn đi.", "ฟังดูดี ฉันก็อยากไป"),
    ],
    hints: [
      line("我想去海边，坐飞机，大概三天。", "Wǒ xiǎng qù hǎibiān, zuò fēijī, dàgài sān tiān.", "Tôi muốn ra biển, đi máy bay, khoảng ba ngày.", "ฉันอยากไปทะเล นั่งเครื่องบิน ประมาณสามวัน"),
      line("我想和朋友一起去。", "Wǒ xiǎng hé péngyou yìqǐ qù.", "Tôi muốn đi cùng bạn.", "ฉันอยากไปกับเพื่อน"),
      line("我还没有计划，想先听听大家的。", "Wǒ hái méiyǒu jìhuà, xiǎng xiān tīngting dàjiā de.", "Tôi chưa có kế hoạch, muốn nghe mọi người trước.", "ฉันยังไม่มีแผน อยากฟังคนอื่นก่อน"),
    ],
  },
  {
    id: "tien",
    hanzi: "钱对我们有多重要？",
    pinyin: "Qián duì wǒmen yǒu duō zhòngyào?",
    vi: "Tiền quan trọng như thế nào đối với chúng ta?",
    th: "เงินสำคัญกับเรามากแค่ไหน?",
    lines: [
      line("你觉得钱重要吗？", "Nǐ juéde qián zhòngyào ma?", "Bạn thấy tiền có quan trọng không?", "คุณคิดว่าเงินสำคัญไหม?"),
      line("你每个月怎么用钱？", "Nǐ měi ge yuè zěnme yòng qián?", "Mỗi tháng bạn dùng tiền thế nào?", "ทุกเดือนคุณใช้เงินอย่างไร?"),
      line("你会存钱吗？", "Nǐ huì cún qián ma?", "Bạn có để dành tiền không?", "คุณเก็บเงินไหม?"),
      line("花钱的时候你想什么？", "Huā qián de shíhou nǐ xiǎng shénme?", "Khi tiêu tiền bạn nghĩ gì?", "ตอนใช้เงินคุณคิดอะไร?"),
      line("没有钱也可以开心吗？", "Méiyǒu qián yě kěyǐ kāixīn ma?", "Không có tiền vẫn vui được không?", "ไม่มีเงินก็มีความสุขได้ไหม?"),
    ],
    hints: [
      line("钱很重要，但是朋友更重要。", "Qián hěn zhòngyào, dànshì péngyou gèng zhòngyào.", "Tiền quan trọng, nhưng bạn bè quan trọng hơn.", "เงินสำคัญ แต่เพื่อนสำคัญกว่า"),
      line("我每个月先存一点，再花钱。", "Wǒ měi ge yuè xiān cún yìdiǎn, zài huā qián.", "Mỗi tháng tôi để dành một ít rồi mới tiêu.", "ทุกเดือนฉันเก็บก่อนแล้วค่อยใช้"),
      line("我不太会存钱。", "Wǒ bú tài huì cún qián.", "Tôi không giỏi để dành tiền.", "ฉันไม่ค่อยเก็บเงินเป็น"),
    ],
  },
  {
    id: "giao-thong",
    hanzi: "介绍一下你那儿的公共交通情况。",
    pinyin: "Jièshào yíxià nǐ nàr de gōnggòng jiāotōng qíngkuàng.",
    vi: "Hãy giới thiệu giao thông công cộng ở chỗ bạn.",
    th: "เล่าการขนส่งสาธารณะที่ของคุณหน่อย",
    lines: [
      line("你每天怎么去学校或者公司？", "Nǐ měitiān zěnme qù xuéxiào huòzhě gōngsī?", "Mỗi ngày bạn đi trường hay công ty bằng gì?", "ทุกวันคุณไปโรงเรียนหรือบริษัทอย่างไร?"),
      line("那儿有地铁吗？", "Nàr yǒu dìtiě ma?", "Ở đó có tàu điện ngầm không?", "ที่นั่นมีรถไฟใต้ดินไหม?"),
      line("公共汽车方便吗？", "Gōnggòng qìchē fāngbiàn ma?", "Xe buýt có tiện không?", "รถเมล์สะดวกไหม?"),
      line("路上常常堵车吗？", "Lùshang chángcháng dǔchē ma?", "Trên đường hay kẹt xe không?", "บนถนนรถติดบ่อยไหม?"),
      line("你觉得哪种最好？", "Nǐ juéde nǎ zhǒng zuì hǎo?", "Bạn thấy cách nào tốt nhất?", "คุณคิดว่าแบบไหนดีที่สุด?"),
    ],
    hints: [
      line("我坐地铁去公司，比较快。", "Wǒ zuò dìtiě qù gōngsī, bǐjiào kuài.", "Tôi đi tàu điện đến công ty, khá nhanh.", "ฉันนั่งรถไฟใต้ดินไปบริษัท ค่อนข้างเร็ว"),
      line("公共汽车很方便，但是有时候很慢。", "Gōnggòng qìchē hěn fāngbiàn, dànshì yǒu shíhou hěn màn.", "Xe buýt rất tiện, nhưng đôi khi rất chậm.", "รถเมล์สะดวก แต่บางทีช้ามาก"),
      line("我常常骑自行车。", "Wǒ chángcháng qí zìxíngchē.", "Tôi hay đi xe đạp.", "ฉันขี่จักรยานบ่อย"),
    ],
  },
  {
    id: "loc-dep",
    hanzi: "美颜滤镜用不用？",
    pinyin: "Měiyán lǜjìng yòng bu yòng?",
    vi: "Có dùng bộ lọc làm đẹp không?",
    th: "ใช้ฟิลเตอร์หน้าสวยไหม?",
    lines: [
      line("你拍照的时候用滤镜吗？", "Nǐ pāizhào de shíhou yòng lǜjìng ma?", "Khi chụp ảnh bạn có dùng bộ lọc không?", "ตอนถ่ายรูปคุณใช้ฟิลเตอร์ไหม?"),
      line("你喜欢自然一点，还是更好看一点？", "Nǐ xǐhuan zìrán yìdiǎn, háishi gèng hǎokàn yìdiǎn?", "Bạn thích tự nhiên hơn hay đẹp hơn một chút?", "คุณชอบธรรมชาติหรือให้ดูดีขึ้นนิด?"),
      line("朋友看得出滤镜吗？", "Péngyou kàn de chū lǜjìng ma?", "Bạn bè nhìn ra bộ lọc không?", "เพื่อนดูออกไหมว่าเป็นฟิลเตอร์?"),
      line("你觉得滤镜有必要吗？", "Nǐ juéde lǜjìng yǒu bìyào ma?", "Bạn thấy bộ lọc có cần không?", "คุณคิดว่าฟิลเตอร์จำเป็นไหม?"),
    ],
    hints: [
      line("我有时候用，有时候不用。", "Wǒ yǒu shíhou yòng, yǒu shíhou bú yòng.", "Tôi đôi khi dùng, đôi khi không.", "ฉันบางทีใช้ บางทีไม่ใช้"),
      line("我更喜欢看起来自然的照片。", "Wǒ gèng xǐhuan kàn qǐlái zìrán de zhàopiàn.", "Tôi thích ảnh trông tự nhiên hơn.", "ฉันชอบรูปที่ดูธรรมชาติมากกว่า"),
      line("我觉得不太必要。", "Wǒ juéde bú tài bìyào.", "Tôi thấy không cần lắm.", "ฉันว่าไม่ค่อยจำเป็น"),
    ],
  },
  {
    id: "cuoi-tuan",
    hanzi: "你周末通常做什么？",
    pinyin: "Nǐ zhōumò tōngcháng zuò shénme?",
    vi: "Cuối tuần bạn thường làm gì?",
    th: "วันหยุดคุณมักทำอะไร?",
    lines: [
      line("这个周末你有空吗？", "Zhège zhōumò nǐ yǒu kòng ma?", "Cuối tuần này bạn rảnh không?", "สุดสัปดาห์นี้คุณว่างไหม?"),
      line("你喜欢在家，还是出去？", "Nǐ xǐhuan zài jiā, háishi chūqù?", "Bạn thích ở nhà hay ra ngoài?", "คุณชอบอยู่บ้านหรือออกไปข้างนอก?"),
      line("你常常运动吗？", "Nǐ chángcháng yùndòng ma?", "Bạn hay tập thể thao không?", "คุณออกกำลังบ่อยไหม?"),
      line("晚上你一般几点睡觉？", "Wǎnshang nǐ yìbān jǐ diǎn shuìjiào?", "Tối bạn thường ngủ lúc mấy giờ?", "ตอนเย็นคุณมักนอนกี่โมง?"),
      line("我们周末可以一起喝咖啡。", "Wǒmen zhōumò kěyǐ yìqǐ hē kāfēi.", "Cuối tuần chúng ta có thể uống cà phê cùng nhau.", "วันหยุดเราดื่มกาแฟด้วยกันได้"),
    ],
    hints: [
      line("我周末喜欢在家看书。", "Wǒ zhōumò xǐhuan zài jiā kàn shū.", "Cuối tuần tôi thích ở nhà đọc sách.", "วันหยุดฉันชอบอยู่บ้านอ่านหนังสือ"),
      line("我常常出去见朋友。", "Wǒ chángcháng chūqù jiàn péngyou.", "Tôi hay ra ngoài gặp bạn.", "ฉันออกไปเจอเพื่อนบ่อย"),
      line("这个周末我有空。", "Zhège zhōumò wǒ yǒu kòng.", "Cuối tuần này tôi rảnh.", "สุดสัปดาห์นี้ฉันว่าง"),
    ],
  },
  {
    id: "cong-viec",
    hanzi: "你喜欢什么样的工作？",
    pinyin: "Nǐ xǐhuan shénme yàng de gōngzuò?",
    vi: "Bạn thích công việc như thế nào?",
    th: "คุณชอบงานแบบไหน?",
    lines: [
      line("你现在做什么工作？", "Nǐ xiànzài zuò shénme gōngzuò?", "Bây giờ bạn làm việc gì?", "ตอนนี้คุณทำงานอะไร?"),
      line("你的工作忙不忙？", "Nǐ de gōngzuò máng bu máng?", "Công việc của bạn có bận không?", "งานคุณยุ่งไหม?"),
      line("你喜欢和人说话吗？", "Nǐ xǐhuan hé rén shuōhuà ma?", "Bạn có thích nói chuyện với người khác không?", "คุณชอบคุยกับคนไหม?"),
      line("以后你想换工作吗？", "Yǐhòu nǐ xiǎng huàn gōngzuò ma?", "Sau này bạn muốn đổi việc không?", "ต่อไปคุณอยากเปลี่ยนงานไหม?"),
    ],
    hints: [
      line("我的工作有点儿忙，但是我喜欢。", "Wǒ de gōngzuò yǒudiǎnr máng, dànshì wǒ xǐhuan.", "Việc của tôi hơi bận, nhưng tôi thích.", "งานฉันยุ่งนิด แต่ฉันชอบ"),
      line("我喜欢安静的工作。", "Wǒ xǐhuan ānjìng de gōngzuò.", "Tôi thích công việc yên tĩnh.", "ฉันชอบงานที่เงียบ"),
      line("我现在还不想换。", "Wǒ xiànzài hái bù xiǎng huàn.", "Bây giờ tôi chưa muốn đổi.", "ตอนนี้ฉันยังไม่อยากเปลี่ยน"),
    ],
  },
  {
    id: "phim",
    hanzi: "最近看了什么电影？",
    pinyin: "Zuìjìn kàn le shénme diànyǐng?",
    vi: "Gần đây bạn xem phim gì?",
    th: "ช่วงนี้คุณดูหนังเรื่องอะไร?",
    lines: [
      line("你喜欢看电影吗？", "Nǐ xǐhuan kàn diànyǐng ma?", "Bạn có thích xem phim không?", "คุณชอบดูหนังไหม?"),
      line("你喜欢什么类型？", "Nǐ xǐhuan shénme lèixíng?", "Bạn thích thể loại gì?", "คุณชอบประเภทไหน?"),
      line("你在家看，还是去电影院？", "Nǐ zài jiā kàn, háishi qù diànyǐngyuàn?", "Bạn xem ở nhà hay ra rạp?", "คุณดูที่บ้านหรือไปโรงหนัง?"),
      line("最近有好看的电影吗？", "Zuìjìn yǒu hǎokàn de diànyǐng ma?", "Gần đây có phim hay không?", "ช่วงนี้มีหนังดีๆ ไหม?"),
      line("我们可以一起去看。", "Wǒmen kěyǐ yìqǐ qù kàn.", "Chúng ta có thể đi xem cùng nhau.", "เราไปดูด้วยกันได้"),
    ],
    hints: [
      line("我喜欢喜剧，在家看。", "Wǒ xǐhuan xǐjù, zài jiā kàn.", "Tôi thích phim hài, xem ở nhà.", "ฉันชอบหนังตลก ดูที่บ้าน"),
      line("最近我没看电影。", "Zuìjìn wǒ méi kàn diànyǐng.", "Gần đây tôi chưa xem phim.", "ช่วงนี้ฉันไม่ได้ดูหนัง"),
      line("我想去电影院。", "Wǒ xiǎng qù diànyǐngyuàn.", "Tôi muốn đi rạp.", "ฉันอยากไปโรงหนัง"),
    ],
  },
  {
    id: "hoc",
    hanzi: "你怎么学中文？",
    pinyin: "Nǐ zěnme xué Zhōngwén?",
    vi: "Bạn học tiếng Trung bằng cách nào?",
    th: "คุณเรียนภาษาจีนอย่างไร?",
    lines: [
      line("你学中文多久了？", "Nǐ xué Zhōngwén duō jiǔ le?", "Bạn học tiếng Trung bao lâu rồi?", "คุณเรียนภาษาจีนมานานแค่ไหน?"),
      line("你每天学多长时间？", "Nǐ měitiān xué duō cháng shíjiān?", "Mỗi ngày bạn học bao lâu?", "ทุกวันคุณเรียนนานแค่ไหน?"),
      line("你觉得什么最难？", "Nǐ juéde shénme zuì nán?", "Bạn thấy cái gì khó nhất?", "คุณคิดว่าอะไรยากที่สุด?"),
      line("你喜欢听还是说？", "Nǐ xǐhuan tīng háishi shuō?", "Bạn thích nghe hay nói?", "คุณชอบฟังหรือพูด?"),
      line("我们一起练习吧。", "Wǒmen yìqǐ liànxí ba.", "Chúng ta luyện cùng nhau nhé.", "เราฝึกด้วยกันเถอะ"),
    ],
    hints: [
      line("我学了几个月，每天半个小时。", "Wǒ xué le jǐ ge yuè, měitiān bàn ge xiǎoshí.", "Tôi học mấy tháng, mỗi ngày nửa tiếng.", "ฉันเรียนมาหลายเดือน ทุกวันครึ่งชั่วโมง"),
      line("我觉得声调最难。", "Wǒ juéde shēngdiào zuì nán.", "Tôi thấy thanh điệu khó nhất.", "ฉันว่าวรรณยุกต์ยากที่สุด"),
      line("我喜欢说，不太喜欢写。", "Wǒ xǐhuan shuō, bú tài xǐhuan xiě.", "Tôi thích nói, không thích viết lắm.", "ฉันชอบพูด ไม่ค่อยชอบเขียน"),
    ],
  },
  {
    id: "an-uong",
    hanzi: "你最喜欢吃什么？",
    pinyin: "Nǐ zuì xǐhuan chī shénme?",
    vi: "Bạn thích ăn gì nhất?",
    th: "คุณชอบกินอะไรที่สุด?",
    lines: [
      line("你喜欢中餐还是越南菜？", "Nǐ xǐhuan Zhōngcān háishi Yuènán cài?", "Bạn thích đồ Trung hay đồ Việt?", "คุณชอบอาหารจีนหรืออาหารเวียดนาม?"),
      line("你能吃辣吗？", "Nǐ néng chī là ma?", "Bạn ăn cay được không?", "คุณกินเผ็ดได้ไหม?"),
      line("你早餐吃什么？", "Nǐ zǎocān chī shénme?", "Bữa sáng bạn ăn gì?", "อาหารเช้าคุณกินอะไร?"),
      line("你想推荐一道菜吗？", "Nǐ xiǎng tuījiàn yí dào cài ma?", "Bạn muốn giới thiệu một món không?", "คุณอยากแนะนำอาหารหนึ่งจานไหม?"),
    ],
    hints: [
      line("我最喜欢吃米饭和菜。", "Wǒ zuì xǐhuan chī mǐfàn hé cài.", "Tôi thích ăn cơm và rau nhất.", "ฉันชอบกินข้าวกับผักที่สุด"),
      line("我能吃一点辣。", "Wǒ néng chī yìdiǎn là.", "Tôi ăn cay một chút được.", "ฉันกินเผ็ดได้นิดหน่อย"),
      line("早餐我喝牛奶。", "Zǎocān wǒ hē niúnǎi.", "Bữa sáng tôi uống sữa.", "อาหารเช้าฉันดื่มนม"),
    ],
  },
  {
    id: "thoi-tiet",
    hanzi: "你那儿的天气怎么样？",
    pinyin: "Nǐ nàr de tiānqì zěnmeyàng?",
    vi: "Thời tiết chỗ bạn thế nào?",
    th: "อากาศที่ของคุณเป็นอย่างไร?",
    lines: [
      line("今天热还是冷？", "Jīntiān rè háishi lěng?", "Hôm nay nóng hay lạnh?", "วันนี้ร้อนหรือหนาว?"),
      line("你喜欢下雨天吗？", "Nǐ xǐhuan xià yǔ tiān ma?", "Bạn thích ngày mưa không?", "คุณชอบวันที่ฝนตกไหม?"),
      line("你那儿有四个季节吗？", "Nǐ nàr yǒu sì ge jìjié ma?", "Chỗ bạn có bốn mùa không?", "ที่คุณมีสี่ฤดูไหม?"),
      line("明天你要出门吗？", "Míngtiān nǐ yào chūmén ma?", "Ngày mai bạn có ra ngoài không?", "พรุ่งนี้คุณจะออกจากบ้านไหม?"),
    ],
    hints: [
      line("今天有点儿热。", "Jīntiān yǒudiǎnr rè.", "Hôm nay hơi nóng.", "วันนี้ร้อนนิดหน่อย"),
      line("我不喜欢下雨，因为不好出门。", "Wǒ bù xǐhuan xià yǔ, yīnwèi bù hǎo chūmén.", "Tôi không thích mưa vì khó ra ngoài.", "ฉันไม่ชอบฝนตก เพราะออกจากบ้านไม่สะดวก"),
      line("这儿只有雨季和旱季。", "Zhèr zhǐ yǒu yǔjì hé hànjì.", "Ở đây chỉ có mùa mưa và mùa khô.", "ที่นี่มีแค่ฤดูฝนกับฤดูแล้ง"),
    ],
  },
  {
    id: "gia-dinh",
    hanzi: "你家里有几口人？",
    pinyin: "Nǐ jiā li yǒu jǐ kǒu rén?",
    vi: "Nhà bạn có mấy người?",
    th: "บ้านคุณมีกี่คน?",
    lines: [
      line("你和家人住在一起吗？", "Nǐ hé jiārén zhù zài yìqǐ ma?", "Bạn có ở cùng gia đình không?", "คุณอยู่กับครอบครัวไหม?"),
      line("你有兄弟或者姐妹吗？", "Nǐ yǒu xiōngdì huòzhě jiěmèi ma?", "Bạn có anh chị em không?", "คุณมีพี่น้องไหม?"),
      line("你爸爸妈妈做什么？", "Nǐ bàba māma zuò shénme?", "Bố mẹ bạn làm gì?", "พ่อแม่คุณทำอะไร?"),
      line("你常常给家里打电话吗？", "Nǐ chángcháng gěi jiā li dǎ diànhuà ma?", "Bạn hay gọi điện về nhà không?", "คุณโทรหาที่บ้านบ่อยไหม?"),
    ],
    hints: [
      line("我家有四口人。", "Wǒ jiā yǒu sì kǒu rén.", "Nhà tôi có bốn người.", "บ้านฉันมีสี่คน"),
      line("我和爸爸妈妈住在一起。", "Wǒ hé bàba māma zhù zài yìqǐ.", "Tôi ở cùng bố mẹ.", "ฉันอยู่กับพ่อแม่"),
      line("我每个星期打一次电话。", "Wǒ měi ge xīngqī dǎ yí cì diànhuà.", "Mỗi tuần tôi gọi một lần.", "ทุกสัปดาห์ฉันโทรหนึ่งครั้ง"),
    ],
  },
  {
    id: "suc-khoe",
    hanzi: "你怎么锻炼身体？",
    pinyin: "Nǐ zěnme duànliàn shēntǐ?",
    vi: "Bạn rèn luyện cơ thể thế nào?",
    th: "คุณออกกำลังกายอย่างไร?",
    lines: [
      line("你常常运动吗？", "Nǐ chángcháng yùndòng ma?", "Bạn hay vận động không?", "คุณออกกำลังบ่อยไหม?"),
      line("你喜欢跑步还是走路？", "Nǐ xǐhuan pǎobù háishi zǒulù?", "Bạn thích chạy hay đi bộ?", "คุณชอบวิ่งหรือเดิน?"),
      line("你睡觉好吗？", "Nǐ shuìjiào hǎo ma?", "Bạn ngủ có ngon không?", "คุณนอนหลับดีไหม?"),
      line("生病的时候你怎么办？", "Shēngbìng de shíhou nǐ zěnme bàn?", "Lúc ốm bạn làm thế nào?", "ตอนป่วยคุณทำอย่างไร?"),
      line("多运动对身体好。", "Duō yùndòng duì shēntǐ hǎo.", "Vận động nhiều tốt cho cơ thể.", "ออกกำลังมากดีต่อร่างกาย"),
    ],
    hints: [
      line("我每个星期跑两次步。", "Wǒ měi ge xīngqī pǎo liǎng cì bù.", "Mỗi tuần tôi chạy hai lần.", "ทุกสัปดาห์ฉันวิ่งสองครั้ง"),
      line("我睡得还可以。", "Wǒ shuì de hái kěyǐ.", "Tôi ngủ cũng tạm được.", "ฉันนอนได้พอใช้"),
      line("生病了我就去医院。", "Shēngbìng le wǒ jiù qù yīyuàn.", "Ốm thì tôi đi bệnh viện.", "ป่วยแล้วฉันไปโรงพยาบาล"),
    ],
  },
  {
    id: "mua-sam",
    hanzi: "你喜欢逛商店吗？",
    pinyin: "Nǐ xǐhuan guàng shāngdiàn ma?",
    vi: "Bạn có thích đi dạo cửa hàng không?",
    th: "คุณชอบเดินร้านไหม?",
    lines: [
      line("你常常买衣服吗？", "Nǐ chángcháng mǎi yīfu ma?", "Bạn hay mua quần áo không?", "คุณซื้อเสื้อผ้าบ่อยไหม?"),
      line("你喜欢在网上买，还是去商店？", "Nǐ xǐhuan zài wǎngshang mǎi, háishi qù shāngdiàn?", "Bạn thích mua trên mạng hay đến cửa hàng?", "คุณชอบซื้อออนไลน์หรือไปร้าน?"),
      line("你看价格吗？", "Nǐ kàn jiàgé ma?", "Bạn có xem giá không?", "คุณดูราคาไหม?"),
      line("最近你买了什么？", "Zuìjìn nǐ mǎi le shénme?", "Gần đây bạn mua gì?", "ช่วงนี้คุณซื้ออะไร?"),
    ],
    hints: [
      line("我喜欢去商店看看。", "Wǒ xǐhuan qù shāngdiàn kànkan.", "Tôi thích đến cửa hàng xem.", "ฉันชอบไปเดินดูร้าน"),
      line("太贵的我不买。", "Tài guì de wǒ bù mǎi.", "Đồ quá đắt tôi không mua.", "ของแพงไปฉันไม่ซื้อ"),
      line("最近我买了一本书。", "Zuìjìn wǒ mǎi le yì běn shū.", "Gần đây tôi mua một cuốn sách.", "ช่วงนี้ฉันซื้อหนังสือหนึ่งเล่ม"),
    ],
  },
];

export const GUESS_WORDS: GuessWord[] = [
  { hanzi: "咖啡", pinyin: "kāfēi", vi: "cà phê", th: "กาแฟ", clue: line("这是一种热的饮料，早上很多人喝。", "Zhè shì yì zhǒng rè de yǐnliào, zǎoshang hěn duō rén hē.", "Đây là một đồ uống nóng, nhiều người uống buổi sáng.", "นี่คือเครื่องดื่มร้อน หลายคนดื่มตอนเช้า"), options: ["咖啡", "茶", "水", "牛奶"] },
  { hanzi: "苹果", pinyin: "píngguǒ", vi: "táo", th: "แอปเปิล", clue: line("这是一种水果，红色或者绿色，很甜。", "Zhè shì yì zhǒng shuǐguǒ, hóngsè huòzhě lǜsè, hěn tián.", "Đây là một loại quả, đỏ hoặc xanh, rất ngọt.", "นี่คือผลไม้ สีแดงหรือเขียว หวานมาก"), options: ["书", "苹果", "茶", "手机"] },
  { hanzi: "地铁", pinyin: "dìtiě", vi: "tàu điện ngầm", th: "รถไฟใต้ดิน", clue: line("人在地下坐这个去公司，又快又方便。", "Rén zài dìxià zuò zhège qù gōngsī, yòu kuài yòu fāngbiàn.", "Người ta ngồi cái này dưới đất để đi làm, vừa nhanh vừa tiện.", "คนนั่งอันนี้ใต้ดินไปทำงาน ทั้งเร็วและสะดวก"), options: ["机场", "医院", "地铁", "学校"] },
  { hanzi: "护照", pinyin: "hùzhào", vi: "hộ chiếu", th: "หนังสือเดินทาง", clue: line("出国的时候必须带这个。", "Chū guó de shíhou bìxū dài zhège.", "Khi ra nước ngoài phải mang cái này.", "เวลาออกนอกประเทศต้องพกอันนี้"), options: ["护照", "书", "手机", "牛奶"] },
  { hanzi: "老师", pinyin: "lǎoshī", vi: "giáo viên", th: "ครู", clue: line("在学校教我们中文的人。", "Zài xuéxiào jiāo wǒmen Zhōngwén de rén.", "Người dạy tiếng Trung cho chúng ta ở trường.", "คนที่สอนภาษาจีนให้เราที่โรงเรียน"), options: ["朋友", "老师", "家", "医院"] },
  { hanzi: "天气", pinyin: "tiānqì", vi: "thời tiết", th: "อากาศ", clue: line("今天热不热，下雨不下雨，说的是这个。", "Jīntiān rè bu rè, xià yǔ bu xià yǔ, shuō de shì zhège.", "Hôm nay nóng không, mưa không, nói về cái này.", "วันนี้ร้อนไหม ฝนตกไหม พูดถึงสิ่งนี้"), options: ["电影", "天气", "周末", "谢谢"] },
  { hanzi: "医院", pinyin: "yīyuàn", vi: "bệnh viện", th: "โรงพยาบาล", clue: line("生病了就去这个地方看医生。", "Shēngbìng le jiù qù zhège dìfang kàn yīshēng.", "Ốm thì đến chỗ này gặp bác sĩ.", "ป่วยแล้วไปที่นี่หาหมอ"), options: ["学校", "机场", "医院", "家"] },
  { hanzi: "手机", pinyin: "shǒujī", vi: "điện thoại", th: "โทรศัพท์", clue: line("可以打电话，也可以拍照的小东西。", "Kěyǐ dǎ diànhuà, yě kěyǐ pāizhào de xiǎo dōngxi.", "Đồ nhỏ dùng để gọi điện và cũng chụp ảnh được.", "ของเล็กที่ใช้โทรและถ่ายรูปได้"), options: ["书", "茶", "手机", "水"] },
  { hanzi: "周末", pinyin: "zhōumò", vi: "cuối tuần", th: "สุดสัปดาห์", clue: line("星期六和星期天，很多人不上班。", "Xīngqīliù hé xīngqītiān, hěn duō rén bú shàngbān.", "Thứ bảy và chủ nhật, nhiều người không đi làm.", "วันเสาร์และอาทิตย์ หลายคนไม่ไปทำงาน"), options: ["周末", "电影", "朋友", "谢谢"] },
  { hanzi: "谢谢", pinyin: "xièxie", vi: "cảm ơn", th: "ขอบคุณ", clue: line("别人帮了你，你说这两个字。", "Biéren bāng le nǐ, nǐ shuō zhè liǎng ge zì.", "Người khác giúp bạn, bạn nói hai chữ này.", "คนอื่นช่วยคุณ คุณพูดสองคำนี้"), options: ["你好", "谢谢", "再见", "老师"] },
];

export const MOMENT_POSTS: { id: string; partner: string; hanzi: string; pinyin: string; vi: string; th: string; likes: number }[] = [
  { id: "kafei", partner: "ho", hanzi: "今天的咖啡有点儿苦，我还是喝完了。", pinyin: "Jīntiān de kāfēi yǒudiǎnr kǔ, wǒ háishi hē wán le.", vi: "Cà phê hôm nay hơi đắng, tôi vẫn uống hết.", th: "กาแฟวันนี้ขมหน่อย ฉันก็ดื่มจนหมด", likes: 12 },
  { id: "gongyuan", partner: "tho", hanzi: "下班以后我想去公园走走。", pinyin: "Xiàbān yǐhòu wǒ xiǎng qù gōngyuán zǒuzou.", vi: "Tan làm tôi muốn ra công viên đi dạo.", th: "เลิกงานแล้วฉันอยากไปเดินสวน", likes: 8 },
  { id: "xiexie", partner: "gau", hanzi: "学中文的第一句，我想说谢谢。", pinyin: "Xué Zhōngwén de dì yī jù, wǒ xiǎng shuō xièxie.", vi: "Câu tiếng Trung đầu tiên tôi muốn nói là cảm ơn.", th: "ประโยคภาษาจีนแรกที่อยากพูดคือขอบคุณ", likes: 21 },
  { id: "tianqi", partner: "meo", hanzi: "今天下雨，我带了伞。", pinyin: "Jīntiān xià yǔ, wǒ dài le sǎn.", vi: "Hôm nay mưa, tôi mang ô.", th: "วันนี้ฝนตก ฉันเอาร่มมา", likes: 5 },
];

export const DM_OPENERS: Record<string, ChatLine[]> = Object.fromEntries(
  PARTNERS.map((partner) => [partner.id, [
    line("你好，我是来练习中文的。", "Nǐ hǎo, wǒ shì lái liànxí Zhōngwén de.", "Xin chào, tôi đến để luyện tiếng Trung.", "สวัสดี ฉันมาฝึกภาษาจีน"),
    line("你今天有空聊天吗？", "Nǐ jīntiān yǒu kòng liáotiān ma?", "Hôm nay bạn rảnh nói chuyện không?", "วันนี้คุณว่างคุยไหม?"),
  ]]),
);

export const DM_REPLIES: ChatLine[] = [
  line("好啊，我们慢慢说。", "Hǎo a, wǒmen mànman shuō.", "Được, chúng ta nói từ từ.", "ได้ เราค่อยๆ คุย"),
  line("这个说法很好，我记下了。", "Zhège shuōfǎ hěn hǎo, wǒ jì xià le.", "Cách nói này hay, tôi ghi lại rồi.", "ประโยคนี้ดี ฉันจดไว้แล้ว"),
  line("你可以再说一遍吗？", "Nǐ kěyǐ zài shuō yí biàn ma?", "Bạn nói lại một lần được không?", "คุณพูดอีกครั้งได้ไหม?"),
  line("我也是这么想的。", "Wǒ yě shì zhème xiǎng de.", "Tôi cũng nghĩ vậy.", "ฉันก็คิดแบบนี้"),
];

export function topicById(id: string) {
  return CHAT_TOPICS.find((topic) => topic.id === id) ?? null;
}

export function partnersFor(index: number) {
  const start = index % PARTNERS.length;
  return [0, 1, 2].map((offset) => PARTNERS[(start + offset) % PARTNERS.length]);
}

export function partnerById(id: string) {
  return PARTNERS.find((partner) => partner.id === id) ?? PARTNERS[0];
}

/** Simulated crowd size. It drifts inside 400–500 and only changes every few seconds. */
export function simulatedOnline(now = Date.now()) {
  const step = Math.floor(now / 6000);
  return 400 + ((step * 17) % 101);
}

export function customScript(topic: string): { lines: ChatLine[]; hints: ChatLine[] } {
  const subject = topic.trim() || "这个话题";
  return {
    lines: [
      line("你好，我们来聊聊你的话题。", "Nǐ hǎo, wǒmen lái liáoliao nǐ de huàtí.", `Xin chào, chúng ta nói về: ${subject}`, `สวัสดี มาคุยเรื่อง: ${subject}`),
      line("你为什么想聊这个？", "Nǐ wèi shénme xiǎng liáo zhège?", "Vì sao bạn muốn nói về chuyện này?", "ทำไมคุณอยากคุยเรื่องนี้?"),
      line("你能举一个例子吗？", "Nǐ néng jǔ yí ge lìzi ma?", "Bạn cho một ví dụ được không?", "คุณยกตัวอย่างได้ไหม?"),
      line("我明白了。你还想说什么？", "Wǒ míngbai le. Nǐ hái xiǎng shuō shénme?", "Tôi hiểu rồi. Bạn còn muốn nói gì?", "ฉันเข้าใจแล้ว คุณยังอยากพูดอะไร?"),
    ],
    hints: [
      line("我想聊聊这个，因为我很感兴趣。", "Wǒ xiǎng liáoliao zhège, yīnwèi wǒ hěn gǎn xìngqù.", "Tôi muốn nói chuyện này vì tôi rất có hứng.", "ฉันอยากคุยเรื่องนี้เพราะสนใจมาก"),
      line("比如说，我昨天就遇到了。", "Bǐrú shuō, wǒ zuótiān jiù yù dào le.", "Ví dụ, hôm qua tôi vừa gặp chuyện này.", "เช่น เมื่อวานฉันเพิ่งเจอ"),
      line("我还想听听你的看法。", "Wǒ hái xiǎng tīngting nǐ de kànfǎ.", "Tôi còn muốn nghe cách nhìn của bạn.", "ฉันยังอยากฟังความเห็นคุณ"),
    ],
  };
}

export function guessHit(transcript: string, word: GuessWord) {
  const heard = transcript.replace(/\s/g, "");
  if (!heard) return false;
  if (heard.includes(word.hanzi)) return true;
  const folded = heard.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const plain = word.pinyin.normalize("NFD").replace(/\p{M}/gu, "").replace(/\s/g, "").toLowerCase();
  return folded.includes(plain);
}
