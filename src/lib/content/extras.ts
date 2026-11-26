export type LessonExtra = {
  grammar: {
    title: string;
    pattern: string;
    explain: string;
    examples: { hanzi: string; pinyin: string; meaning: string }[];
  };
  reading: {
    title: string;
    hanzi: string;
    pinyin: string;
    meaning: string;
  };
};

const extra = (
  title: string,
  pattern: string,
  explain: string,
  examples: LessonExtra["grammar"]["examples"],
  readingTitle: string,
  hanzi: string,
  pinyin: string,
  meaning: string,
): LessonExtra => ({
  grammar: { title, pattern, explain, examples },
  reading: { title: readingTitle, hanzi, pinyin, meaning },
});

export const LESSON_EXTRAS: Record<string, LessonExtra> = {
  "chao-hoi": extra(
    "Chào rồi hỏi một câu",
    "你好。你……吗？",
    "Chào trước, rồi hỏi chuyện nhỏ bằng 吗 ở cuối câu. Người nghe chỉ cần trả lời có hoặc không.",
    [
      { hanzi: "你好。你忙吗？", pinyin: "Nǐ hǎo. Nǐ máng ma?", meaning: "Xin chào. Bạn bận không?" },
      { hanzi: "早上好。你吃了吗？", pinyin: "Zǎoshang hǎo. Nǐ chī le ma?", meaning: "Chào buổi sáng. Bạn ăn chưa?" },
    ],
    "Gặp ở cổng",
    "早上好。我是新来的。你好，欢迎你。今天忙吗？不忙，谢谢你。",
    "Zǎoshang hǎo. Wǒ shì xīn lái de. Nǐ hǎo, huānyíng nǐ. Jīntiān máng ma? Bù máng, xièxie nǐ.",
    "Chào buổi sáng. Tôi mới đến. Xin chào, chào mừng bạn. Hôm nay bận không? Không bận, cảm ơn bạn.",
  ),
  "so-dem": extra(
    "Đếm đồ vật",
    "数 + 量词 + 名词",
    "Tiếng Trung không nói “hai nước”. Phải có từ đếm ở giữa: 两瓶水. Khi đếm đồ, dùng 两 chứ không dùng 二.",
    [
      { hanzi: "我要两瓶水。", pinyin: "Wǒ yào liǎng píng shuǐ.", meaning: "Tôi muốn hai chai nước." },
      { hanzi: "一共十块。", pinyin: "Yígòng shí kuài.", meaning: "Tất cả mười đồng." },
    ],
    "Ở quầy nước",
    "你要几个？我要两个。一共十块。好的，我付钱。",
    "Nǐ yào jǐ gè? Wǒ yào liǎng gè. Yígòng shí kuài. Hǎo de, wǒ fù qián.",
    "Bạn cần mấy cái? Tôi cần hai cái. Tất cả mười đồng. Được, tôi trả tiền.",
  ),
  "gia-dinh": extra(
    "Giới thiệu người nhà",
    "我有 + số + người",
    "Dùng 有 để nói mình có ai trong nhà. 个 đứng trước người: 一个妹妹.",
    [
      { hanzi: "我有一个妹妹。", pinyin: "Wǒ yǒu yí gè mèimei.", meaning: "Tôi có một em gái." },
      { hanzi: "我爸爸在工厂上班。", pinyin: "Wǒ bàba zài gōngchǎng shàngbān.", meaning: "Bố tôi làm ở nhà máy." },
    ],
    "Giờ nghỉ",
    "你家人都在家吗？我爸爸妈妈在家。我有一个妹妹。周末我想念家人。",
    "Nǐ jiārén dōu zài jiā ma? Wǒ bàba māma zài jiā. Wǒ yǒu yí gè mèimei. Zhōumò wǒ xiǎngniàn jiārén.",
    "Người nhà bạn đều ở nhà à? Bố mẹ tôi ở nhà. Tôi có một em gái. Cuối tuần tôi nhớ người nhà.",
  ),
  "an-uong": extra(
    "Hỏi muốn ăn gì",
    "想吃 / 想喝 + món",
    "想 đứng trước động từ để nói điều mình muốn. 还是 dùng khi chọn một trong hai.",
    [
      { hanzi: "你想吃米饭还是面条？", pinyin: "Nǐ xiǎng chī mǐfàn háishì miàntiáo?", meaning: "Bạn muốn ăn cơm hay mì?" },
      { hanzi: "我饿了，去吃饭吧。", pinyin: "Wǒ è le, qù chīfàn ba.", meaning: "Tôi đói rồi, đi ăn thôi." },
    ],
    "Căng tin trưa",
    "你饿了吗？饿了。你想喝什么？一杯茶。这个菜很好吃。我吃饱了。",
    "Nǐ è le ma? È le. Nǐ xiǎng hē shénme? Yì bēi chá. Zhège cài hěn hǎochī. Wǒ chī bǎo le.",
    "Bạn đói chưa? Đói rồi. Bạn muốn uống gì? Một tách trà. Món này ngon. Tôi no rồi.",
  ),
  "mua-sam": extra(
    "Hỏi giá và trả giá",
    "多少钱？太贵了。",
    "Hỏi giá bằng 多少钱. Chê đắt thì nói 太贵了, rồi mời bớt bằng 便宜一点吧.",
    [
      { hanzi: "这个包多少钱？", pinyin: "Zhège bāo duōshao qián?", meaning: "Cái túi này bao nhiêu tiền?" },
      { hanzi: "太贵了，便宜一点吧。", pinyin: "Tài guì le, piányi yìdiǎn ba.", meaning: "Đắt quá, bớt một chút đi." },
    ],
    "Trong cửa hàng",
    "这件衣服多少钱？八十块，有点贵。那双鞋子便宜。好，我买鞋子。",
    "Zhè jiàn yīfu duōshao qián? Bāshí kuài, yǒudiǎn guì. Nà shuāng xiézi piányi. Hǎo, wǒ mǎi xiézi.",
    "Áo này bao nhiêu? Tám mươi đồng, hơi đắt. Đôi giày kia rẻ. Được, tôi mua giày.",
  ),
  "di-lai": extra(
    "Chỉ đường",
    "往左 / 往右 + 走 / 拐",
    "往 nói về phía. 走 là đi thẳng, 拐 là rẽ. Hỏi chỗ bằng 在哪里.",
    [
      { hanzi: "往左走，再往右拐。", pinyin: "Wǎng zuǒ zǒu, zài wǎng yòu guǎi.", meaning: "Đi bên trái, rồi rẽ phải." },
      { hanzi: "车站在哪里？", pinyin: "Chēzhàn zài nǎlǐ?", meaning: "Ga ở đâu?" },
    ],
    "Hỏi đường ra ga",
    "请问，车站在哪里？往左走。可以坐公共汽车吗？可以，走路也只要十分钟。",
    "Qǐngwèn, chēzhàn zài nǎlǐ? Wǎng zuǒ zǒu. Kěyǐ zuò gōnggòng qìchē ma? Kěyǐ, zǒu lù yě zhǐ yào shí fēnzhōng.",
    "Xin hỏi, ga ở đâu? Đi bên trái. Đi xe buýt được không? Được, đi bộ cũng chỉ mười phút.",
  ),
  "thoi-gian": extra(
    "Nói giờ và ngày",
    "现在 + 上午/下午 + số + 点",
    "Nói buổi trước, rồi số giờ. 点 là tiếng giờ. Hỏi bằng 几点.",
    [
      { hanzi: "现在上午九点。", pinyin: "Xiànzài shàngwǔ jiǔ diǎn.", meaning: "Bây giờ là chín giờ sáng." },
      { hanzi: "我们下午开会吗？", pinyin: "Wǒmen xiàwǔ kāihuì ma?", meaning: "Chiều chúng ta họp không?" },
    ],
    "Trước giờ vào ca",
    "现在几点？上午九点。明天我休息。这个星期很忙。",
    "Xiànzài jǐ diǎn? Shàngwǔ jiǔ diǎn. Míngtiān wǒ xiūxi. Zhège xīngqī hěn máng.",
    "Mấy giờ rồi? Chín giờ sáng. Ngày mai tôi nghỉ. Tuần này rất bận.",
  ),
  "mau-sac": extra(
    "Màu đứng trước đồ vật",
    "颜色 + 的 + đồ",
    "的 nối tính chất với đồ vật: 红色的按钮. Trong xưởng, màu nút là mệnh lệnh.",
    [
      { hanzi: "红色的按钮是停止。", pinyin: "Hóngsè de ànniǔ shì tíngzhǐ.", meaning: "Nút đỏ là dừng." },
      { hanzi: "你喜欢什么颜色？", pinyin: "Nǐ xǐhuan shénme yánsè?", meaning: "Bạn thích màu gì?" },
    ],
    "Chọn áo",
    "你喜欢什么颜色？我喜欢蓝色。这件红色的也好看。",
    "Nǐ xǐhuan shénme yánsè? Wǒ xǐhuan lánsè. Zhè jiàn hóngsè de yě hǎokàn.",
    "Bạn thích màu gì? Tôi thích xanh dương. Cái đỏ này cũng đẹp.",
  ),
  "thoi-tiet": extra(
    "Hỏi thời tiết",
    "天气怎么样？",
    "怎么样 hỏi tình hình. Trả lời bằng nóng, lạnh, mưa. Nhắc mang ô bằng 带伞.",
    [
      { hanzi: "今天天气怎么样？", pinyin: "Jīntiān tiānqì zěnmeyàng?", meaning: "Thời tiết hôm nay thế nào?" },
      { hanzi: "中午会下雨，带伞。", pinyin: "Zhōngwǔ huì xià yǔ, dài sǎn.", meaning: "Trưa sẽ mưa, mang ô." },
    ],
    "Sáng ra khỏi nhà",
    "今天有点热。中午会下雨。你带伞了吗？带了，伞在包里。",
    "Jīntiān yǒudiǎn rè. Zhōngwǔ huì xià yǔ. Nǐ dài sǎn le ma? Dài le, sǎn zài bāo lǐ.",
    "Hôm nay hơi nóng. Trưa sẽ mưa. Bạn mang ô chưa? Mang rồi, ô ở trong túi.",
  ),
  "phong-van": extra(
    "Nói kinh nghiệm",
    "我有 + thời gian + 经验",
    "有经验 là có kinh nghiệm. Thêm chỗ và thời gian phía trước: 两年工厂经验.",
    [
      { hanzi: "我有两年工厂经验。", pinyin: "Wǒ yǒu liǎng nián gōngchǎng jīngyàn.", meaning: "Tôi có hai năm kinh nghiệm nhà máy." },
      { hanzi: "这个职位有时要加班。", pinyin: "Zhège zhíwèi yǒushí yào jiābān.", meaning: "Vị trí này đôi khi phải tăng ca." },
    ],
    "Phòng nhân sự",
    "您好，请坐。这是我的简历。你有工厂经验吗？有。我能适应倒班。",
    "Nín hǎo, qǐng zuò. Zhè shì wǒ de jiǎnlì. Nǐ yǒu gōngchǎng jīngyàn ma? Yǒu. Wǒ néng shìyìng dǎobān.",
    "Xin chào, mời ngồi. Đây là sơ yếu của tôi. Bạn có kinh nghiệm nhà máy không? Có. Tôi quen đổi ca.",
  ),
  "chao-dong-nghiep": extra(
    "Nhờ và cảm ơn đồng nghiệp",
    "请多关照。 / 谢谢师傅。",
    "Ngày đầu, 请多关照 là câu khiêm tốn: mong được chỉ bảo. Gọi thợ cả là 师傅.",
    [
      { hanzi: "请多关照。", pinyin: "Qǐng duō guānzhào.", meaning: "Mong được mọi người giúp đỡ." },
      { hanzi: "别忘了打卡。", pinyin: "Bié wàng le dǎkǎ.", meaning: "Đừng quên chấm công." },
    ],
    "Sáng đầu tiên",
    "早！你是新同事吧？是的，请多关照。你的工位在我旁边。中午一起去食堂吗？",
    "Zǎo! Nǐ shì xīn tóngshì ba? Shì de, qǐng duō guānzhào. Nǐ de gōngwèi zài wǒ pángbiān. Zhōngwǔ yìqǐ qù shítáng ma?",
    "Chào! Bạn là đồng nghiệp mới phải không? Vâng, mong được giúp đỡ. Chỗ của bạn cạnh tôi. Trưa cùng đi căng tin không?",
  ),
  hop: extra(
    "Đồng ý và xin hoãn",
    "我同意，但想推迟……",
    "同意 là đồng ý. 但 mở phần muốn đổi. 推迟 là hoãn sang lúc khác.",
    [
      { hanzi: "我同意这个办法。", pinyin: "Wǒ tóngyì zhège bànfǎ.", meaning: "Tôi đồng ý cách này." },
      { hanzi: "会议推迟到下午。", pinyin: "Huìyì tuīchí dào xiàwǔ.", meaning: "Cuộc họp hoãn sang chiều." },
    ],
    "Họp giao ban",
    "请按议程发言。昨天的订单完成了。我同意，但想把检查推迟到下午。我来做记录。",
    "Qǐng àn yìchéng fāyán. Zuótiān de dìngdān wánchéng le. Wǒ tóngyì, dàn xiǎng bǎ jiǎnchá tuīchí dào xiàwǔ. Wǒ lái zuò jìlù.",
    "Mời phát biểu theo chương trình. Đơn hôm qua đã xong. Tôi đồng ý, nhưng muốn hoãn kiểm tra sang chiều. Tôi sẽ ghi biên bản.",
  ),
  "email-bao-cao": extra(
    "Nhờ xem thư",
    "请看附件，并回复确认。",
    "附件 là file gửi kèm. 并 nối hai việc cần làm. 确认 là xác nhận đã nhận.",
    [
      { hanzi: "数据在附件里。", pinyin: "Shùjù zài fùjiàn lǐ.", meaning: "Số liệu nằm trong file đính kèm." },
      { hanzi: "收到请回复确认。", pinyin: "Shōudào qǐng huífù quèrèn.", meaning: "Nhận được thì trả lời xác nhận." },
    ],
    "Báo cáo tuần",
    "周报写好了。我把数据放在附件里。主题是本周产量。请抄送经理。",
    "Zhōubào xiě hǎo le. Wǒ bǎ shùjù fàng zài fùjiàn lǐ. Zhǔtí shì běn zhōu chǎnliàng. Qǐng chāosòng jīnglǐ.",
    "Báo cáo tuần viết xong. Tôi để số liệu trong file đính kèm. Tiêu đề là sản lượng tuần này. Xin gửi kèm quản lý.",
  ),
  "an-toan": extra(
    "Nhắc quy định",
    "进车间要 + động từ",
    "要 là phải làm. Câu nhắc an toàn thường bắt đầu bằng chỗ: 进车间要戴头盔.",
    [
      { hanzi: "进车间要戴头盔。", pinyin: "Jìn chējiān yào dài tóukuī.", meaning: "Vào xưởng phải đội mũ bảo hộ." },
      { hanzi: "那里危险，别靠近。", pinyin: "Nàlǐ wēixiǎn, bié kàojìn.", meaning: "Chỗ đó nguy hiểm, đừng lại gần." },
    ],
    "Trước cửa xưởng",
    "头盔和手套都戴好了吗？戴好了。地面有油，小心。紧急出口在大门旁边。",
    "Tóukuī hé shǒutào dōu dài hǎo le ma? Dài hǎo le. Dìmiàn yǒu yóu, xiǎoxīn. Jǐnjí chūkǒu zài dàmén pángbiān.",
    "Mũ và găng đeo đủ chưa? Đeo rồi. Sàn có dầu, cẩn thận. Lối thoát hiểm ở cạnh cửa lớn.",
  ),
  "may-moc": extra(
    "Nói việc trước khi chạy máy",
    "先……，再……",
    "先 là làm trước, 再 là làm tiếp. Dùng khi quy trình có thứ tự: kiểm tra rồi mới khởi động.",
    [
      { hanzi: "先检查，再启动。", pinyin: "Xiān jiǎnchá, zài qǐdòng.", meaning: "Kiểm tra trước, rồi mới khởi động." },
      { hanzi: "有异常就按停止。", pinyin: "Yǒu yìcháng jiù àn tíngzhǐ.", meaning: "Có bất thường thì bấm dừng." },
    ],
    "Đầu dây chuyền",
    "原料够了。先检查按钮和零件。速度别太快。机器有异响，我按停止了。请维修来看。",
    "Yuánliào gòu le. Xiān jiǎnchá ànniǔ hé língjiàn. Sùdù bié tài kuài. Jīqì yǒu yìxiǎng, wǒ àn tíngzhǐ le. Qǐng wéixiū lái kàn.",
    "Nguyên liệu đủ rồi. Kiểm tra nút và linh kiện trước. Đừng để tốc độ quá nhanh. Máy có tiếng lạ, tôi đã bấm dừng. Mời bên sửa đến xem.",
  ),
  "ca-lam": extra(
    "Xin nghỉ",
    "我想请假 + thời gian",
    "想 nói ý muốn. 请假 là xin nghỉ. Lý do và người duyệt đứng câu sau: 等班长批准.",
    [
      { hanzi: "我想周五请假半天。", pinyin: "Wǒ xiǎng zhōuwǔ qǐngjià bàn tiān.", meaning: "Tôi muốn thứ sáu xin nghỉ nửa ngày." },
      { hanzi: "换班要先告诉班长。", pinyin: "Huànbān yào xiān gàosu bānzhǎng.", meaning: "Đổi ca phải nói với tổ trưởng trước." },
    ],
    "Bàn chấm công",
    "你明天上早班还是夜班？早班。我想请假半天。理由写清楚，等班长批准。下班记得打卡。",
    "Nǐ míngtiān shàng zǎobān háishì yèbān? Zǎobān. Wǒ xiǎng qǐngjià bàn tiān. Lǐyóu xiě qīngchu, děng bānzhǎng pīzhǔn. Xiàbān jìde dǎkǎ.",
    "Ngày mai bạn ca sáng hay ca đêm? Ca sáng. Tôi muốn xin nghỉ nửa ngày. Viết rõ lý do, đợi tổ trưởng duyệt. Tan ca nhớ chấm công.",
  ),
  "luong-thuong": extra(
    "Hỏi một khoản trên phiếu lương",
    "……是什么？",
    "Khi không hiểu một dòng trên phiếu, chỉ vào tên khoản rồi hỏi 是什么.",
    [
      { hanzi: "这一项扣款是什么？", pinyin: "Zhè yí xiàng kòukuǎn shì shénme?", meaning: "Khoản trừ này là gì?" },
      { hanzi: "那是个税。", pinyin: "Nà shì gèshuì.", meaning: "Đó là thuế thu nhập." },
    ],
    "Ngày phát lương",
    "工资条你看了吗？月薪对，但有一项扣款。那是个税。加班费和津贴在下面。十号发到银行卡。",
    "Gōngzītiáo nǐ kàn le ma? Yuèxīn duì, dàn yǒu yí xiàng kòukuǎn. Nà shì gèshuì. Jiābānfèi hé jīntiē zài xiàmiàn. Shí hào fā dào yínhángkǎ.",
    "Bạn xem phiếu lương chưa? Lương tháng đúng, nhưng có một khoản trừ. Đó là thuế. Tiền tăng ca và phụ cấp ở dưới. Ngày mười chuyển vào thẻ.",
  ),
  "bao-loi": extra(
    "Báo sự cố ngắn",
    "有……，我先……了。",
    "Nói hiện tượng trước, rồi nói việc mình đã làm. 先 cho thấy bạn xử lý tạm, chưa tự sửa.",
    [
      { hanzi: "有异响，还在漏油。我先按了停止。", pinyin: "Yǒu yìxiǎng, hái zài lòuyóu. Wǒ xiān àn le tíngzhǐ.", meaning: "Có tiếng lạ, lại đang rò dầu. Tôi bấm dừng trước." },
      { hanzi: "请不要离开现场。", pinyin: "Qǐng búyào líkāi xiànchǎng.", meaning: "Xin đừng rời hiện trường." },
    ],
    "Máy vừa dừng",
    "三号线停机了。有异响，还在漏油。我已经通知维修，也上报班长了。守住现场，等人来再恢复。",
    "Sān hào xiàn tíngjī le. Yǒu yìxiǎng, hái zài lòuyóu. Wǒ yǐjīng tōngzhī wéixiū, yě shàngbào bānzhǎng le. Shǒuzhù xiànchǎng, děng rén lái zài huīfù.",
    "Chuyền số ba dừng máy. Có tiếng lạ và rò dầu. Tôi đã gọi sửa và báo tổ trưởng. Giữ hiện trường, đợi người tới rồi hãy chạy lại.",
  ),
};

export function lessonExtra(slug: string) {
  return LESSON_EXTRAS[slug] ?? null;
}
