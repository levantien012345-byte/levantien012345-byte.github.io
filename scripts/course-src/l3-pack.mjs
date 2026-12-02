/** Studio extras for l3-01..l3-24. Speakers alternate 小兰 / 安. */
const L = (scene, lines, chips, grammar, mid, end) => ({ scene, lines, chips, grammar, mid, end });
export const PACKS = {
  "l3-01": L("Trong phòng, hai người xem số trên cân và nói về chiều cao.", [
    ["你今天称体重了吗？身高是多少？", "Nǐ jīntiān chēng tǐzhòng le ma? Shēngāo shì duōshao?", "Hôm nay bạn cân chưa? Cao bao nhiêu?", "วันนี้คุณชั่งน้ำหนักหรือยัง สูงเท่าไหร่"],
    ["身高一米八十，体重七十公斤左右。", "Shēngāo yì mǐ bāshí, tǐzhòng qīshí gōngjīn zuǒyòu.", "Cao một mét tám, nặng khoảng bảy mươi ký.", "สูงหนึ่งเมตรแปด หนักประมาณเจ็ดสิบกิโล"],
    ["不轻也不重，这个数字很正常。", "Bù qīng yě bú zhòng, zhè ge shùzì hěn zhèngcháng.", "Không nhẹ không nặng, số này rất bình thường.", "ไม่เบาไม่หนัก ตัวเลขนี้ปกติมาก"],
    ["医生说我有点儿超重，要减少。", "Yīshēng shuō wǒ yǒudiǎnr chāozhòng, yào jiǎnshǎo.", "Bác sĩ nói tôi hơi thừa cân, phải giảm.", "หมอบอกว่าฉันน้ำหนักเกินนิด ต้องลด"],
    ["不胖也不瘦才是标准。", "Bú pàng yě bú shòu cái shì biāozhǔn.", "Không béo không gầy mới là mức chuẩn.", "ไม่อ้วนไม่ผอมถึงจะเป็นมาตรฐาน"],
    ["大约增加了两公斤，我要控制饮食。", "Dàyuē zēngjiā le liǎng gōngjīn, wǒ yào kòngzhì yǐnshí.", "Tăng khoảng hai ký, tôi phải kiểm soát ăn uống.", "ขึ้นประมาณสองกิโล ฉันต้องควบคุมอาหาร"],
    ["想健康，就要保持锻炼。", "Xiǎng jiànkāng, jiù yào bǎochí duànliàn.", "Muốn khỏe thì phải giữ việc tập.", "อยากสุขภาพดีต้องออกกำลังต่อเนื่อง"],
    ["好。要是数字偏低，我就多吃一点儿。", "Hǎo. Yàoshi shùzì piāndī, wǒ jiù duō chī yìdiǎnr.", "Được. Nếu số hơi thấp, tôi sẽ ăn thêm.", "ได้ ถ้าตัวเลขต่ำไป ฉันจะกินเพิ่ม"],
  ], [["大约", "khoảng"], ["左右", "xê xích"], ["增加", "tăng"], ["减少", "giảm"]], [
    ["他大约七十公斤左右。", "Anh ấy khoảng bảy mươi ký.", "เขาประมาณเจ็ดสิบกิโล", "公斤"],
    ["想健康就要保持锻炼。", "Muốn khỏe thì phải giữ việc tập.", "อยากสุขภาพดีต้องออกกำลังต่อเนื่อง", "锻炼"],
    ["这个数字很正常。", "Con số này rất bình thường.", "ตัวเลขนี้ปกติมาก", "数字"],
  ], ["他大约七十公斤", ["七十公斤", "大约", "他"], "Tā dàyuē qīshí gōngjīn.", "Anh ấy khoảng bảy mươi ký."], ["数字很正常", ["正常", "很", "数字"], "Shùzì hěn zhèngcháng.", "Số rất bình thường."]),
  "l3-02": L("Ở lối ra sân bay, một người giơ biển đón khách.", [
    ["您是从国际航班出来的吗？", "Nín shì cóng guójì hángbān chūlái de ma?", "Ngài đi ra từ chuyến bay quốc tế phải không?", "คุณออกจากเที่ยวบินระหว่างประเทศใช่ไหม"],
    ["是。飞机刚刚降落，我在出口等了一会儿。", "Shì. Fēijī gānggāng jiàngluò, wǒ zài chūkǒu děng le yíhuìr.", "Phải. Máy bay vừa hạ cánh, tôi đợi ở lối ra một lát.", "ใช่ เครื่องเพิ่งลง ฉันรอที่ทางออกสักครู่"],
    ["我来接机。牌子上写着您的航班号。", "Wǒ lái jiējī. Páizi shang xiě zhe nín de hángbān hào.", "Tôi đến đón. Trên biển có số hiệu chuyến bay của ngài.", "ฉันมารับ บนป้ายเขียนหมายเลขเที่ยวบินของคุณ"],
    ["谢谢。旅客很多，我差一点没认出你。", "Xièxie. Lǚkè hěn duō, wǒ chà yìdiǎn méi rènchū nǐ.", "Cảm ơn. Hành khách đông, tôi suýt không nhận ra bạn.", "ขอบคุณ ผู้โดยสารเยอะ ฉันเกือบจำคุณไม่ได้"],
    ["请跟我走这边，先去转盘取行李。", "Qǐng gēn wǒ zǒu zhèbiān, xiān qù zhuànpán qǔ xíngli.", "Mời đi với tôi bên này, lấy hành lý ở băng chuyền trước.", "เชิญมาทางนี้กับฉัน ไปรับกระเป๋าที่สายพานก่อน"],
    ["好。国内出口人更多，我们在这儿等候就行。", "Hǎo. Guónèi chūkǒu rén gèng duō, wǒmen zài zhèr děnghòu jiù xíng.", "Được. Lối ra nội địa đông hơn, chúng ta chờ ở đây là được.", "ได้ ทางออกในประเทศคนมากกว่า เรารอที่นี่ก็พอ"],
    ["一路辛苦了。平安到达就好，我把您送到酒店。", "Yí lù xīnkǔ le. Píng'ān dàodá jiù hǎo, wǒ bǎ nín sòngdào jiǔdiàn.", "Đi đường vất vả. Đến bình an là tốt, tôi đưa ngài đến khách sạn.", "เดินทางเหนื่อย มาถึงปลอดภัยก็ดี ฉันส่งคุณถึงโรงแรม"],
    ["谢谢。一路很顺利。我们握手，然后走吧。", "Xièxie. Yí lù hěn shùnlì. Wǒmen wòshǒu, ránhòu zǒu ba.", "Cảm ơn. Suốt đường rất suôn sẻ. Chúng ta bắt tay rồi đi.", "ขอบคุณ ตลอดทางราบรื่น เราจับมือแล้วไปกันเถอะ"],
  ], [["请跟", "mời đi theo"], ["出来", "đi ra"], ["到达", "đến nơi"], ["送到", "đưa đến"]], [
    ["请跟我走这边。", "Mời đi với tôi bên này.", "เชิญเดินตามฉันทางนี้", "这边"],
    ["飞机已经到达了。", "Máy bay đã đến nơi.", "เครื่องบินมาถึงแล้ว", "到达"],
    ["我把您送到酒店。", "Tôi đưa ngài đến khách sạn.", "ฉันส่งคุณถึงโรงแรม", "送到"],
  ], ["请跟我走这边", ["这边", "走", "我", "跟", "请"], "Qǐng gēn wǒ zǒu zhèbiān.", "Mời đi với tôi bên này."], ["飞机已经到达", ["到达", "已经", "飞机"], "Fēijī yǐjīng dàodá.", "Máy bay đã đến."]),
  "l3-03": L("Trong cửa hàng, một người mặc thử quần bò và hỏi cách trả tiền.", [
    ["我想试穿这条牛仔裤，腰围合适吗？", "Wǒ xiǎng shìchuān zhè tiáo niúzǎikù, yāowéi héshì ma?", "Tôi muốn mặc thử quần bò này, vòng eo có vừa không?", "ฉันอยากลองกางเกงยีนส์นี้ รอบเอวพอดีไหม"],
    ["版型有点儿修身。裤长刚好，面料是棉的。", "Bǎnxíng yǒudiǎnr xiūshēn. Kùcháng gānghǎo, miànliào shì mián de.", "Phom hơi ôm. Chiều dài quần vừa đúng, vải là cotton.", "ทรงเข้ารูปนิด ความยาวพอดี ผ้าเป็นผ้าฝ้าย"],
    ["宽松的短裤呢？夏天穿更舒服。", "Kuānsōng de duǎnkù ne? Xiàtiān chuān gèng shūfu.", "Còn quần ngắn rộng? Mùa hè mặc dễ chịu hơn.", "กางเกงขาสั้นหลวกล่ะ หน้าร้อนใส่สบายกว่า"],
    ["浅色的缺货了。深色长裤不但好看，而且有优惠。", "Qiǎnsè de quēhuò le. Shēnsè chángkù búdàn hǎokàn, érqiě yǒu yōuhuì.", "Màu nhạt hết hàng. Quần dài màu đậm không những đẹp mà còn được ưu đãi.", "สีอ่อนหมด กางเกงขายาวสีเข้มไม่เพียงสวยแต่ยังมีส่วนลด"],
    ["拉链和口袋都很好。我再看看皮带。", "Lāliàn hé kǒudài dōu hěn hǎo. Wǒ zài kànkan pídài.", "Khóa kéo và túi đều tốt. Tôi xem thêm thắt lưng.", "ซิปและกระเป๋าดีทั้งคู่ ฉันดูเข็มขัดเพิ่ม"],
    ["黑色白色都有。不合适可以拿收据退货。", "Hēisè báisè dōu yǒu. Bù héshì kěyǐ ná shōujù tuìhuò.", "Đen trắng đều có. Không vừa thì cầm biên lai trả hàng.", "สีดำสีขาวมีทั้งคู่ ไม่พอดีเอาใบเสร็จมาคืนได้"],
    ["我刷卡，请开发票。现金也行吗？", "Wǒ shuākǎ, qǐng kāi fāpiào. Xiànjīn yě xíng ma?", "Tôi quẹt thẻ, xin xuất hóa đơn. Tiền mặt cũng được không?", "ฉันรูดบัตร ออกใบกำกับให้หน่อย เงินสดก็ได้ไหม"],
    ["都可以。这条不但合适，而且今天有优惠。", "Dōu kěyǐ. Zhè tiáo búdàn héshì, érqiě jīntiān yǒu yōuhuì.", "Đều được. Cái này không những vừa mà hôm nay còn ưu đãi.", "ได้ทั้งคู่ ตัวนี้ไม่เพียงพอดี วันนี้ยังมีส่วนลด"],
  ], [["不但", "không những"], ["而且", "mà còn"], ["试穿", "mặc thử"], ["优惠", "ưu đãi"]], [
    ["不但好看，而且舒服。", "Không những đẹp mà còn dễ chịu.", "ไม่เพียงสวยแต่ยังใส่สบาย", "舒服"],
    ["可以试穿一下吗？", "Mặc thử một chút được không?", "ลองใส่หน่อยได้ไหม", "试穿"],
    ["今天有优惠。", "Hôm nay có ưu đãi.", "วันนี้มีส่วนลด", "优惠"],
  ], ["不但好看而且舒服", ["舒服", "而且", "好看", "不但"], "Búdàn hǎokàn érqiě shūfu.", "Không những đẹp mà còn dễ chịu."], ["可以试穿一下", ["一下", "试穿", "可以"], "Kěyǐ shìchuān yíxià.", "Có thể mặc thử một chút."]),
};
export const PACK_IDS = Object.keys(PACKS);
