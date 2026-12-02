import type { StudioArrange, StudioChip, StudioExample, StudioLine, StudioPack } from "./studio-pack";

const C = ["#E23D2B", "#C98412", "#0F8F72", "#7C5CBF"];

function chip(label: string, hint: string, index: number): StudioChip {
  return { label, hint, color: C[index % C.length] };
}

function line(speaker: string, hanzi: string, pinyin: string, vi: string, th: string): StudioLine {
  return { speaker, hanzi, pinyin, vi, th };
}

function example(hanzi: string, vi: string, th: string, image: string): StudioExample {
  return { hanzi, vi, th, image };
}

function arrange(tokens: string[], answer: string, pinyin: string, vi: string): StudioArrange {
  return { tokens, answer, pinyin, vi };
}

/** l1-12 through l1-24. Same studio shape as l1-02..l1-11.
 * Animated clips are not in the bundle: public/bai-khoa/<id>/line-01.webp … line-08.webp
 * and the matching line-NN-still.webp files. */
export const L1_REST_PACKS: Record<string, StudioPack> = {
  "l1-12": {
    lines: [
      line("小兰", "你买什么水果？", "Nǐ mǎi shénme shuǐguǒ?", "Bạn mua hoa quả gì?", "คุณซื้อผลไม้อะไร?"),
      line("安", "我买两斤苹果。", "Wǒ mǎi liǎng jīn píngguǒ.", "Tôi mua hai cân táo.", "ฉันซื้อแอปเปิลสองชั่ง"),
      line("小兰", "香蕉多少钱一斤？", "Xiāngjiāo duōshao qián yì jīn?", "Chuối bao nhiêu tiền một cân?", "กล้วยชั่งละเท่าไหร่?"),
      line("安", "香蕉不贵。", "Xiāngjiāo bú guì.", "Chuối không đắt.", "กล้วยไม่แพง"),
      line("小兰", "你要西瓜吗？", "Nǐ yào xīguā ma?", "Bạn lấy dưa hấu không?", "คุณเอาแตงโมไหม?"),
      line("安", "今天西瓜不贵。", "Jīntiān xīguā bú guì.", "Hôm nay dưa hấu không đắt.", "วันนี้แตงโมไม่แพง"),
      line("小兰", "那我要一个西瓜。", "Nà wǒ yào yí ge xīguā.", "Vậy tôi lấy một quả dưa hấu.", "งั้นฉันเอาแตงโมหนึ่งลูก"),
      line("安", "苹果也是水果。", "Píngguǒ yě shì shuǐguǒ.", "Táo cũng là hoa quả.", "แอปเปิลก็เป็นผลไม้"),
    ],
    chips: [chip("买", "mua", 0), chip("斤", "cân", 1), chip("水果", "hoa quả", 2), chip("要", "lấy", 3)],
    grammar: [
      example("你买什么水果？", "Bạn mua hoa quả gì?", "คุณซื้อผลไม้อะไร?", "1f34f"),
      example("我买两斤苹果。", "Tôi mua hai cân táo.", "ฉันซื้อแอปเปิลสองชั่ง", "1f34e"),
      example("今天西瓜不贵。", "Hôm nay dưa hấu không đắt.", "วันนี้แตงโมไม่แพง", "1f349"),
    ],
    arrangeMid: arrange(["水果", "什么", "买", "你"], "你买什么水果", "Nǐ mǎi shénme shuǐguǒ?", "Bạn mua hoa quả gì?"),
    arrangeEnd: arrange(["苹果", "斤", "两", "买", "我"], "我买两斤苹果", "Wǒ mǎi liǎng jīn píngguǒ.", "Tôi mua hai cân táo."),
  },
  "l1-13": {
    lines: [
      line("小兰", "书在哪儿？", "Shū zài nǎr?", "Sách ở đâu?", "หนังสืออยู่ไหน?"),
      line("安", "书在桌子上。", "Shū zài zhuōzi shàng.", "Sách ở trên bàn.", "หนังสืออยู่บนโต๊ะ"),
      line("小兰", "猫在哪儿？", "Māo zài nǎr?", "Mèo ở đâu?", "แมวอยู่ไหน?"),
      line("安", "猫在椅子下面。", "Māo zài yǐzi xiàmiàn.", "Mèo ở dưới ghế.", "แมวอยู่ใต้เก้าอี้"),
      line("小兰", "手机在包里吗？", "Shǒujī zài bāo lǐ ma?", "Điện thoại ở trong túi không?", "โทรศัพท์อยู่ในกระเป๋าไหม?"),
      line("安", "手机在包里。", "Shǒujī zài bāo lǐ.", "Điện thoại ở trong túi.", "โทรศัพท์อยู่ในกระเป๋า"),
      line("小兰", "银行在哪儿？", "Yínháng zài nǎr?", "Ngân hàng ở đâu?", "ธนาคารอยู่ไหน?"),
      line("安", "银行在学校旁边。", "Yínháng zài xuéxiào pángbiān.", "Ngân hàng ở cạnh trường.", "ธนาคารอยู่ข้างๆ โรงเรียน"),
    ],
    chips: [chip("在", "ở", 0), chip("上", "trên", 1), chip("下", "dưới", 2), chip("里", "trong", 3)],
    grammar: [
      example("书在桌子上。", "Sách ở trên bàn.", "หนังสืออยู่บนโต๊ะ", "1f4d6"),
      example("猫在椅子下面。", "Mèo ở dưới ghế.", "แมวอยู่ใต้เก้าอี้", "1f431"),
      example("银行在学校旁边。", "Ngân hàng ở cạnh trường.", "ธนาคารอยู่ข้างๆ โรงเรียน", "1f3eb"),
    ],
    arrangeMid: arrange(["上", "桌子", "在", "书"], "书在桌子上", "Shū zài zhuōzi shàng.", "Sách ở trên bàn."),
    arrangeEnd: arrange(["旁边", "学校", "在", "银行"], "银行在学校旁边", "Yínháng zài xuéxiào pángbiān.", "Ngân hàng ở cạnh trường."),
  },
  "l1-14": {
    lines: [
      line("小兰", "你喜欢猫还是狗？", "Nǐ xǐhuan māo háishi gǒu?", "Bạn thích mèo hay chó?", "คุณชอบแมวหรือสุนัข?"),
      line("安", "我喜欢狗。", "Wǒ xǐhuan gǒu.", "Tôi thích chó.", "ฉันชอบสุนัข"),
      line("小兰", "你家有狗吗？", "Nǐ jiā yǒu gǒu ma?", "Nhà bạn có chó không?", "ที่บ้านคุณมีสุนัขไหม?"),
      line("安", "我家有一只小狗。", "Wǒ jiā yǒu yì zhī xiǎo gǒu.", "Nhà tôi có một con chó nhỏ.", "ที่บ้านฉันมีสุนัขตัวเล็กหนึ่งตัว"),
      line("小兰", "这只猫很可爱。", "Zhè zhī māo hěn kě'ài.", "Con mèo này rất đáng yêu.", "แมวตัวนี้น่ารักมาก"),
      line("安", "猫在哪儿？", "Māo zài nǎr?", "Mèo ở đâu?", "แมวอยู่ไหน?"),
      line("小兰", "猫在狗的旁边。", "Māo zài gǒu de pángbiān.", "Mèo ở bên cạnh chó.", "แมวอยู่ข้างสุนัข"),
      line("安", "我不喜欢大狗。", "Wǒ bù xǐhuan dà gǒu.", "Tôi không thích chó to.", "ฉันไม่ชอบสุนัขตัวใหญ่"),
    ],
    chips: [chip("只", "con", 0), chip("小", "nhỏ", 1), chip("可爱", "đáng yêu", 2), chip("喜欢", "thích", 3)],
    grammar: [
      example("你喜欢猫还是狗？", "Bạn thích mèo hay chó?", "คุณชอบแมวหรือสุนัข?", "1f431"),
      example("我家有一只小狗。", "Nhà tôi có một con chó nhỏ.", "ที่บ้านฉันมีสุนัขตัวเล็กหนึ่งตัว", "1f436"),
      example("这只猫很可爱。", "Con mèo này rất đáng yêu.", "แมวตัวนี้น่ารักมาก", "2764"),
    ],
    arrangeMid: arrange(["狗", "还是", "猫", "喜欢", "你"], "你喜欢猫还是狗", "Nǐ xǐhuan māo háishi gǒu?", "Bạn thích mèo hay chó?"),
    arrangeEnd: arrange(["狗", "小", "只", "一", "有", "家", "我"], "我家有一只小狗", "Wǒ jiā yǒu yì zhī xiǎo gǒu.", "Nhà tôi có một con chó nhỏ."),
  },
  "l1-15": {
    lines: [
      line("小兰", "你和谁住？", "Nǐ hé shéi zhù?", "Bạn ở với ai?", "คุณอยู่กับใคร?"),
      line("安", "我和爸爸妈妈一起住。", "Wǒ hé bàba māma yìqǐ zhù.", "Tôi ở cùng bố mẹ.", "ฉันอยู่กับพ่อแม่"),
      line("小兰", "你们在哪儿吃饭？", "Nǐmen zài nǎr chīfàn?", "Các bạn ăn cơm ở đâu?", "พวกคุณกินข้าวที่ไหน?"),
      line("安", "我们晚上一起吃饭。", "Wǒmen wǎnshang yìqǐ chīfàn.", "Tối chúng tôi ăn cơm cùng nhau.", "ตอนเย็นพวกเรากินข้าวด้วยกัน"),
      line("小兰", "厨房在哪儿？", "Chúfáng zài nǎr?", "Bếp ở đâu?", "ครัวอยู่ไหน?"),
      line("安", "厨房在房间后面。", "Chúfáng zài fángjiān hòumiàn.", "Bếp ở phía sau phòng.", "ครัวอยู่ข้างหลังห้อง"),
      line("小兰", "这个房子大吗？", "Zhège fángzi dà ma?", "Ngôi nhà này lớn không?", "บ้านนี้ใหญ่ไหม?"),
      line("安", "这个房子不大。", "Zhège fángzi bú dà.", "Ngôi nhà này không lớn.", "บ้านนี้ไม่ใหญ่"),
    ],
    chips: [chip("和", "với", 0), chip("一起", "cùng", 1), chip("住", "ở", 2), chip("吃饭", "ăn cơm", 3)],
    grammar: [
      example("我和爸爸妈妈一起住。", "Tôi ở cùng bố mẹ.", "ฉันอยู่กับพ่อแม่", "1f3e0"),
      example("我们晚上一起吃饭。", "Tối chúng tôi ăn cơm cùng nhau.", "ตอนเย็นพวกเรากินข้าวด้วยกัน", "1f35a"),
      example("厨房在房间后面。", "Bếp ở phía sau phòng.", "ครัวอยู่ข้างหลังห้อง", "1f373"),
    ],
    arrangeMid: arrange(["住", "一起", "妈妈", "爸爸", "和", "我"], "我和爸爸妈妈一起住", "Wǒ hé bàba māma yìqǐ zhù.", "Tôi ở cùng bố mẹ."),
    arrangeEnd: arrange(["吃饭", "一起", "晚上", "我们"], "我们晚上一起吃饭", "Wǒmen wǎnshang yìqǐ chīfàn.", "Tối chúng tôi ăn cơm cùng nhau."),
  },
  "l1-16": {
    lines: [
      line("小兰", "这个多少钱？", "Zhège duōshao qián?", "Cái này bao nhiêu tiền?", "อันนี้ราคาเท่าไหร่?"),
      line("安", "十块钱。", "Shí kuài qián.", "Mười đồng.", "สิบหยวน"),
      line("小兰", "那个呢？", "Nàge ne?", "Cái kia thì sao?", "แล้วอันนั้นล่ะ?"),
      line("安", "那个很贵。", "Nàge hěn guì.", "Cái kia đắt lắm.", "อันนั่นแพงมาก"),
      line("小兰", "这个呢？", "Zhège ne?", "Cái này thì sao?", "แล้วอันนี้ล่ะ?"),
      line("安", "这个不贵，很便宜。", "Zhège bú guì, hěn piányi.", "Cái này không đắt, rất rẻ.", "อันนี้ไม่แพง ถูกมาก"),
      line("小兰", "那我买这个。", "Nà wǒ mǎi zhège.", "Vậy tôi mua cái này.", "งั้นฉันซื้ออันนี้"),
      line("安", "这个十块钱。", "Zhège shí kuài qián.", "Cái này mười đồng.", "อันนี้สิบหยวน"),
    ],
    chips: [chip("多少", "bao nhiêu", 0), chip("钱", "tiền", 1), chip("块", "đồng", 2), chip("便宜", "rẻ", 3)],
    grammar: [
      example("这个多少钱？", "Cái này bao nhiêu tiền?", "อันนี้ราคาเท่าไหร่?", "1f4b0"),
      example("那个很贵。", "Cái kia đắt lắm.", "อันนั่นแพงมาก", "1f4b0"),
      example("这个不贵，很便宜。", "Cái này không đắt, rất rẻ.", "อันนี้ไม่แพง ถูกมาก", "1f4b0"),
    ],
    arrangeMid: arrange(["钱", "多少", "这个"], "这个多少钱", "Zhège duōshao qián?", "Cái này bao nhiêu tiền?"),
    arrangeEnd: arrange(["贵", "很", "那个"], "那个很贵", "Nàge hěn guì.", "Cái kia đắt lắm."),
  },
  "l1-17": {
    lines: [
      line("小兰", "你身体怎么样？", "Nǐ shēntǐ zěnmeyàng?", "Sức khỏe bạn thế nào?", "สุขภาพของคุณเป็นอย่างไร?"),
      line("安", "我头疼。", "Wǒ tóu téng.", "Tôi đau đầu.", "ฉันปวดหัว"),
      line("小兰", "你病了吗？", "Nǐ bìng le ma?", "Bạn ốm không?", "คุณป่วยไหม?"),
      line("安", "我病了。", "Wǒ bìng le.", "Tôi ốm.", "ฉันป่วย"),
      line("小兰", "你要去医院吗？", "Nǐ yào qù yīyuàn ma?", "Bạn có cần đi bệnh viện không?", "คุณต้องไปโรงพยาบาลไหม?"),
      line("安", "我去医院。", "Wǒ qù yīyuàn.", "Tôi đi bệnh viện.", "ฉันไปโรงพยาบาล"),
      line("小兰", "这个药一天吃两次。", "Zhège yào yì tiān chī liǎng cì.", "Thuốc này một ngày uống hai lần.", "ยานี้กินวันละสองครั้ง"),
      line("安", "好，我晚上吃。", "Hǎo, wǒ wǎnshang chī.", "Được, tôi uống buổi tối.", "ได้ ฉันกินตอนเย็น"),
    ],
    chips: [chip("怎么样", "thế nào", 0), chip("病", "ốm", 1), chip("医院", "bệnh viện", 2), chip("疼", "đau", 3)],
    grammar: [
      example("你身体怎么样？", "Sức khỏe bạn thế nào?", "สุขภาพของคุณเป็นอย่างไร?", "1f4ac"),
      example("我头疼。", "Tôi đau đầu.", "ฉันปวดหัว", "1f915"),
      example("你要去医院吗？", "Bạn có cần đi bệnh viện không?", "คุณต้องไปโรงพยาบาลไหม?", "1f3e5"),
    ],
    arrangeMid: arrange(["怎么样", "身体", "你"], "你身体怎么样", "Nǐ shēntǐ zěnmeyàng?", "Sức khỏe bạn thế nào?"),
    arrangeEnd: arrange(["吗", "医院", "去", "要", "你"], "你要去医院吗", "Nǐ yào qù yīyuàn ma?", "Bạn có cần đi bệnh viện không?"),
  },
  "l1-18": {
    lines: [
      line("小兰", "你好！", "Nǐ hǎo!", "Xin chào!", "สวัสดี!"),
      line("安", "认识你很高兴。", "Rènshi nǐ hěn gāoxìng.", "Rất vui được quen bạn.", "ยินดีที่ได้รู้จักคุณ"),
      line("小兰", "我也很高兴。", "Wǒ yě hěn gāoxìng.", "Tôi cũng rất vui.", "ฉันก็ดีใจมาก"),
      line("安", "我介绍一下我的朋友。", "Wǒ jièshào yíxià wǒ de péngyou.", "Tôi giới thiệu bạn của tôi.", "ฉันขอแนะนำเพื่อนของฉัน"),
      line("小兰", "欢迎你来我家。", "Huānyíng nǐ lái wǒ jiā.", "Hoan nghênh bạn đến nhà tôi.", "ยินดีต้อนรับคุณมาบ้านฉัน"),
      line("安", "谢谢。", "Xièxie.", "Cảm ơn.", "ขอบคุณ"),
      line("小兰", "我们明天见。", "Wǒmen míngtiān jiàn.", "Ngày mai gặp nhau.", "พรุ่งนี้เจอกัน"),
      line("安", "再见，明天见。", "Zàijiàn, míngtiān jiàn.", "Tạm biệt, ngày mai gặp.", "ลาก่อน พรุ่งนี้เจอกัน"),
    ],
    chips: [chip("认识", "quen", 0), chip("高兴", "vui", 1), chip("欢迎", "hoan nghênh", 2), chip("再见", "tạm biệt", 3)],
    grammar: [
      example("认识你很高兴。", "Rất vui được quen bạn.", "ยินดีที่ได้รู้จักคุณ", "1f60a"),
      example("我介绍一下我的朋友。", "Tôi giới thiệu bạn của tôi.", "ฉันขอแนะนำเพื่อนของฉัน", "1f91d"),
      example("欢迎你来我家。", "Hoan nghênh bạn đến nhà tôi.", "ยินดีต้อนรับคุณมาบ้านฉัน", "1f3e0"),
    ],
    arrangeMid: arrange(["高兴", "很", "你", "认识"], "认识你很高兴", "Rènshi nǐ hěn gāoxìng.", "Rất vui được quen bạn."),
    arrangeEnd: arrange(["家", "我", "来", "你", "欢迎"], "欢迎你来我家", "Huānyíng nǐ lái wǒ jiā.", "Hoan nghênh bạn đến nhà tôi."),
  },
  "l1-19": {
    lines: [
      line("小兰", "你明天忙吗？", "Nǐ míngtiān máng ma?", "Ngày mai bạn bận không?", "พรุ่งนี้คุณยุ่งไหม?"),
      line("安", "这几天公司很忙。", "Zhè jǐ tiān gōngsī hěn máng.", "Mấy ngày nay công ty rất bận.", "หลายวันนี้บริษัทยุ่งมาก"),
      line("小兰", "你去哪儿？", "Nǐ qù nǎr?", "Bạn đi đâu?", "คุณไปไหน?"),
      line("安", "我明天去北京出差。", "Wǒ míngtiān qù Běijīng chūchāi.", "Ngày mai tôi đi Bắc Kinh công tác.", "พรุ่งนี้ฉันไปติดต่องานที่ปักกิ่ง"),
      line("小兰", "你坐飞机去吗？", "Nǐ zuò fēijī qù ma?", "Bạn đi máy bay phải không?", "คุณนั่งเครื่องบินไปใช่ไหม?"),
      line("安", "我坐飞机。", "Wǒ zuò fēijī.", "Tôi đi máy bay.", "ฉันนั่งเครื่องบิน"),
      line("小兰", "机票在哪儿？", "Jīpiào zài nǎr?", "Vé máy bay ở đâu?", "ตั๋วเครื่องบินอยู่ไหน?"),
      line("安", "机票在包里。", "Jīpiào zài bāo lǐ.", "Vé máy bay ở trong túi.", "ตั๋วเครื่องบินอยู่ในกระเป๋า"),
    ],
    chips: [chip("还是", "hay là", 0), chip("飞机", "máy bay", 1), chip("出差", "đi công tác", 2), chip("票", "vé", 3)],
    grammar: [
      example("你坐飞机还是坐火车？", "Bạn đi máy bay hay tàu?", "คุณนั่งเครื่องบินหรือรถไฟ?", "2708"),
      example("我明天去北京出差。", "Ngày mai tôi đi Bắc Kinh công tác.", "พรุ่งนี้ฉันไปติดต่องานที่ปักกิ่ง", "1f3e2"),
      example("机票在包里。", "Vé máy bay ở trong túi.", "ตั๋วเครื่องบินอยู่ในกระเป๋า", "1f3ab"),
    ],
    arrangeMid: arrange(["吗", "去", "飞机", "坐", "你"], "你坐飞机去吗", "Nǐ zuò fēijī qù ma?", "Bạn đi máy bay phải không?"),
    arrangeEnd: arrange(["里", "包", "在", "机票"], "机票在包里", "Jīpiào zài bāo lǐ.", "Vé máy bay ở trong túi."),
  },
  "l1-20": {
    lines: [
      line("小兰", "今天天气怎么样？", "Jīntiān tiānqì zěnmeyàng?", "Thời tiết hôm nay thế nào?", "วันนี้อากาศเป็นอย่างไร?"),
      line("安", "今天很热。", "Jīntiān hěn rè.", "Hôm nay rất nóng.", "วันนี้ร้อนมาก"),
      line("小兰", "你热吗？", "Nǐ rè ma?", "Bạn nóng không?", "คุณร้อนไหม?"),
      line("安", "我不热。", "Wǒ bú rè.", "Tôi không nóng.", "ฉันไม่ร้อน"),
      line("小兰", "昨天下雨了。", "Zuótiān xià yǔ le.", "Hôm qua mưa.", "เมื่อวานฝนตก"),
      line("安", "今天也下雨吗？", "Jīntiān yě xià yǔ ma?", "Hôm nay cũng mưa không?", "วันนี้ฝนก็ตกไหม?"),
      line("小兰", "不下雨。", "Bú xià yǔ.", "Không mưa.", "ฝนไม่ตก"),
      line("安", "风很大，有点儿冷。", "Fēng hěn dà, yǒudiǎnr lěng.", "Gió rất to, hơi lạnh.", "ลมแรงมาก หนาวหน่อย"),
    ],
    chips: [chip("很", "rất", 0), chip("热", "nóng", 1), chip("冷", "lạnh", 2), chip("天气", "thời tiết", 3)],
    grammar: [
      example("今天天气怎么样？", "Thời tiết hôm nay thế nào?", "วันนี้อากาศเป็นอย่างไร?", "1f327"),
      example("今天很热。", "Hôm nay rất nóng.", "วันนี้ร้อนมาก", "1f525"),
      example("风很大，有点儿冷。", "Gió rất to, hơi lạnh.", "ลมแรงมาก หนาวหน่อย", "1f32c"),
    ],
    arrangeMid: arrange(["怎么样", "天气", "今天"], "今天天气怎么样", "Jīntiān tiānqì zěnmeyàng?", "Thời tiết hôm nay thế nào?"),
    arrangeEnd: arrange(["热", "很", "今天"], "今天很热", "Jīntiān hěn rè.", "Hôm nay rất nóng."),
  },
  "l1-21": {
    lines: [
      line("小兰", "你去哪里？", "Nǐ qù nǎlǐ?", "Bạn đi đâu?", "คุณไปไหน?"),
      line("安", "我去车站。", "Wǒ qù chēzhàn.", "Tôi đến trạm xe.", "ฉันไปสถานี"),
      line("小兰", "坐出租车吗？", "Zuò chūzūchē ma?", "Đi taxi không?", "นั่งแท็กซี่ไหม?"),
      line("安", "师傅，去火车站。", "Shīfu, qù huǒchē zhàn.", "Bác tài, đến ga tàu.", "คนขับ ไปสถานีรถไฟ"),
      line("小兰", "车站在哪里？", "Chēzhàn zài nǎlǐ?", "Trạm xe ở đâu?", "สถานีอยู่ที่ไหน?"),
      line("安", "车站在前面。", "Chēzhàn zài qiánmiàn.", "Trạm ở phía trước.", "สถานีอยู่ข้างหน้า"),
      line("小兰", "这条路可以走吗？", "Zhè tiáo lù kěyǐ zǒu ma?", "Đường này đi được không?", "ถนนนี้เดินได้ไหม?"),
      line("安", "我们走去车站吧。", "Wǒmen zǒu qù chēzhàn ba.", "Chúng ta đi bộ đến trạm nhé.", "เราเดินไปสถานีกันเถอะ"),
    ],
    chips: [chip("去", "đi", 0), chip("哪里", "ở đâu", 1), chip("出租车", "taxi", 2), chip("走", "đi bộ", 3)],
    grammar: [
      example("你去哪里？", "Bạn đi đâu?", "คุณไปไหน?", "1f4ac"),
      example("师傅，去火车站。", "Bác tài, đến ga tàu.", "คนขับ ไปสถานีรถไฟ", "1f695"),
      example("我们走去车站吧。", "Chúng ta đi bộ đến trạm nhé.", "เราเดินไปสถานีกันเถอะ", "1f697"),
    ],
    arrangeMid: arrange(["哪里", "在", "车站"], "车站在哪里", "Chēzhàn zài nǎlǐ?", "Trạm xe ở đâu?"),
    arrangeEnd: arrange(["吧", "车站", "去", "走", "我们"], "我们走去车站吧", "Wǒmen zǒu qù chēzhàn ba.", "Chúng ta đi bộ đến trạm nhé."),
  },
  "l1-22": {
    lines: [
      line("小兰", "请给我菜单。", "Qǐng gěi wǒ càidān.", "Cho tôi thực đơn.", "ขอเมนูหน่อย"),
      line("安", "你要什么？", "Nǐ yào shénme?", "Bạn lấy gì?", "คุณเอาอะไร?"),
      line("小兰", "我要一碗米饭和一个菜。", "Wǒ yào yì wǎn mǐfàn hé yí ge cài.", "Tôi lấy một bát cơm và một món.", "ฉันเอาข้าวหนึ่งชามและกับข้าวหนึ่งอย่าง"),
      line("安", "他要什么？", "Tā yào shénme?", "Anh ấy lấy gì?", "เขาเอาอะไร?"),
      line("小兰", "他要面条，不要鱼。", "Tā yào miàntiáo, bú yào yú.", "Anh ấy lấy mì, không lấy cá.", "เขาเอาบะหมี่ ไม่เอาปลา"),
      line("安", "这个菜好吃吗？", "Zhège cài hǎochī ma?", "Món này ngon không?", "กับข้าวจานนี้อร่อยไหม?"),
      line("小兰", "这个菜很好吃。", "Zhège cài hěn hǎochī.", "Món này rất ngon.", "กับข้าวจานนี้อร่อยมาก"),
      line("安", "我要一个鸡蛋。", "Wǒ yào yí ge jīdàn.", "Tôi lấy một quả trứng.", "ฉันเอาไข่หนึ่งฟอง"),
    ],
    chips: [chip("要", "lấy", 0), chip("好吃", "ngon", 1), chip("菜单", "thực đơn", 2), chip("菜", "món", 3)],
    grammar: [
      example("我要一碗米饭和一个菜。", "Tôi lấy một bát cơm và một món.", "ฉันเอาข้าวหนึ่งชามและกับข้าวหนึ่งอย่าง", "1f35a"),
      example("他要面条，不要鱼。", "Anh ấy lấy mì, không lấy cá.", "เขาเอาบะหมี่ ไม่เอาปลา", "1f35c"),
      example("这个菜很好吃。", "Món này rất ngon.", "กับข้าวจานนี้อร่อยมาก", "1f966"),
    ],
    arrangeMid: arrange(["菜单", "我", "给", "请"], "请给我菜单", "Qǐng gěi wǒ càidān.", "Cho tôi thực đơn."),
    arrangeEnd: arrange(["好吃", "很", "菜", "这个"], "这个菜很好吃", "Zhège cài hěn hǎochī.", "Món này rất ngon."),
  },
  "l1-23": {
    lines: [
      line("小兰", "明天你有空吗？", "Míngtiān nǐ yǒu kòng ma?", "Ngày mai bạn rảnh không?", "พรุ่งนี้คุณว่างไหม?"),
      line("安", "我有空。", "Wǒ yǒu kòng.", "Tôi rảnh.", "ฉันว่าง"),
      line("小兰", "请你来我家吃饭。", "Qǐng nǐ lái wǒ jiā chīfàn.", "Mời bạn đến nhà tôi ăn cơm.", "เชิญคุณมากินข้าวที่บ้านฉัน"),
      line("安", "可以晚一点儿吗？", "Kěyǐ wǎn yìdiǎnr ma?", "Có thể muộn một chút không?", "มาสายหน่อยได้ไหม?"),
      line("小兰", "可以。", "Kěyǐ.", "Được.", "ได้"),
      line("安", "你几点来？", "Nǐ jǐ diǎn lái?", "Bạn mấy giờ đến?", "คุณมากี่โมง?"),
      line("小兰", "我三点来。", "Wǒ sān diǎn lái.", "Tôi ba giờ đến.", "ฉันมาสามโมง"),
      line("安", "我在车站等你。", "Wǒ zài chēzhàn děng nǐ.", "Tôi đợi bạn ở trạm xe.", "ฉันรอคุณที่สถานี"),
    ],
    chips: [chip("请", "mời", 0), chip("有空", "rảnh", 1), chip("可以", "được", 2), chip("等", "đợi", 3)],
    grammar: [
      example("明天你有空吗？", "Ngày mai bạn rảnh không?", "พรุ่งนี้คุณว่างไหม?", "23f0"),
      example("请你来我家吃饭。", "Mời bạn đến nhà tôi ăn cơm.", "เชิญคุณมากินข้าวที่บ้านฉัน", "1f35a"),
      example("我在车站等你。", "Tôi đợi bạn ở trạm xe.", "ฉันรอคุณที่สถานี", "1f697"),
    ],
    arrangeMid: arrange(["吗", "空", "有", "你", "明天"], "明天你有空吗", "Míngtiān nǐ yǒu kòng ma?", "Ngày mai bạn rảnh không?"),
    arrangeEnd: arrange(["吃饭", "家", "我", "来", "你", "请"], "请你来我家吃饭", "Qǐng nǐ lái wǒ jiā chīfàn.", "Mời bạn đến nhà tôi ăn cơm."),
  },
  "l1-24": {
    lines: [
      line("小兰", "你在哪儿学汉语？", "Nǐ zài nǎr xué Hànyǔ?", "Bạn học tiếng Trung ở đâu?", "คุณเรียนภาษาจีนที่ไหน?"),
      line("安", "我在学校学汉语。", "Wǒ zài xuéxiào xué Hànyǔ.", "Tôi học tiếng Trung ở trường.", "ฉันเรียนภาษาจีนที่โรงเรียน"),
      line("小兰", "这个汉字怎么读？", "Zhège hànzì zěnme dú?", "Chữ này đọc thế nào?", "อักษรจีนตัวนี้อ่านว่าอย่างไร?"),
      line("安", "这个字我认识。", "Zhège zì wǒ rènshi.", "Chữ này tôi biết.", "อักษรตัวนี้ฉันรู้จัก"),
      line("小兰", "请你写拼音。", "Qǐng nǐ xiě pīnyīn.", "Xin bạn viết phiên âm.", "ช่วยเขียนพินอินให้หน่อย"),
      line("安", "拼音写在下面。", "Pīnyīn xiě zài xiàmiàn.", "Phiên âm viết ở dưới.", "พินอินเขียนไว้ข้างล่าง"),
      line("小兰", "你每天读书吗？", "Nǐ měitiān dú shū ma?", "Mỗi ngày bạn đọc sách không?", "ทุกวันคุณอ่านหนังสือไหม?"),
      line("安", "我每天读一会儿书。", "Wǒ měitiān dú yíhuìr shū.", "Mỗi ngày tôi đọc sách một lát.", "ทุกวันฉันอ่านหนังสือสักครู่"),
    ],
    chips: [chip("怎么", "thế nào", 0), chip("写", "viết", 1), chip("读", "đọc", 2), chip("汉字", "chữ Hán", 3)],
    grammar: [
      example("这个汉字怎么读？", "Chữ này đọc thế nào?", "อักษรจีนตัวนี้อ่านว่าอย่างไร?", "1f4dd"),
      example("请你写拼音。", "Xin bạn viết phiên âm.", "ช่วยเขียนพินอินให้หน่อย", "270f"),
      example("我在学校学汉语。", "Tôi học tiếng Trung ở trường.", "ฉันเรียนภาษาจีนที่โรงเรียน", "1f3eb"),
    ],
    arrangeMid: arrange(["读", "怎么", "汉字", "这个"], "这个汉字怎么读", "Zhège hànzì zěnme dú?", "Chữ này đọc thế nào?"),
    arrangeEnd: arrange(["拼音", "写", "你", "请"], "请你写拼音", "Qǐng nǐ xiě pīnyīn.", "Xin bạn viết phiên âm."),
  },
};
