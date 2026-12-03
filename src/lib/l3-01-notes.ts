/** Prewritten word notes for l3-01. No network lookup. */

export type WordNote = {
  usage: string;
  usageTh: string;
  examples: { hanzi: string; pinyin: string; vi: string; th: string }[];
};

export const L3_01_NOTES: Record<string, WordNote> = {
  身高: {
    usage: "Danh từ chỉ chiều cao của người. Thường đứng sau 的 hoặc trước 是, rồi đến số mét.",
    usageTh: "คำนามบอกส่วนสูง มักอยู่หลัง 的 หรือก่อน 是 แล้วตามด้วยจำนวนเมตร",
    examples: [
      { hanzi: "他的身高是一米八。", pinyin: "Tā de shēngāo shì yì mǐ bā.", vi: "Chiều cao của anh ấy là một mét tám.", th: "ส่วนสูงของเขาหนึ่งเมตรแปด" },
      { hanzi: "我的身高大约一米六五。", pinyin: "Wǒ de shēngāo dàyuē yì mǐ liù wǔ.", vi: "Chiều cao của tôi khoảng một mét sáu lăm.", th: "ส่วนสูงฉันประมาณหนึ่งเมตรหกสิบห้า" },
    ],
  },
  体重: {
    usage: "Danh từ chỉ cân nặng. Đi với số ký 公斤, hoặc với 增加 / 减少 khi nói tăng giảm.",
    usageTh: "คำนามบอกน้ำหนัก ใช้กับจำนวนกิโล หรือกับ 增加 / 减少",
    examples: [
      { hanzi: "她的体重是五十二公斤。", pinyin: "Tā de tǐzhòng shì wǔshí'èr gōngjīn.", vi: "Cân nặng của cô ấy là năm mươi hai ký.", th: "น้ำหนักเธอห้าสิบสองกิโล" },
      { hanzi: "今天体重增加了两公斤。", pinyin: "Jīntiān tǐzhòng zēngjiā le liǎng gōngjīn.", vi: "Hôm nay cân nặng tăng hai ký.", th: "วันนี้น้ำหนักขึ้นสองกิโล" },
    ],
  },
  米: {
    usage: "Từ đếm cho mét. Đứng sau số: 一米, 一米八. Không dùng 米 để nói cân nặng.",
    usageTh: "ลักษณนามเมตร วางหลังตัวเลข เช่น 一米 ไม่ใช้บอกน้ำหนัก",
    examples: [
      { hanzi: "他身高一米八十左右。", pinyin: "Tā shēngāo yì mǐ bāshí zuǒyòu.", vi: "Anh ấy cao khoảng một mét tám mươi.", th: "เขาสูงประมาณหนึ่งเมตรแปดสิบ" },
      { hanzi: "一米大约有一百厘米。", pinyin: "Yì mǐ dàyuē yǒu yìbǎi límǐ.", vi: "Một mét khoảng một trăm xăng-ti-mét.", th: "หนึ่งเมตรประมาณหนึ่งร้อยเซนติเมตร" },
    ],
  },
  厘米: {
    usage: "Từ đếm nhỏ hơn mét. Đứng sau số đo chiều cao chi tiết, như 一百七十五厘米.",
    usageTh: "ลักษณนามเล็กกว่าเมตร วางหลังตัวเลขส่วนสูง เช่น 一百七十五厘米",
    examples: [
      { hanzi: "他高一百七十五厘米。", pinyin: "Tā gāo yìbǎi qīshíwǔ límǐ.", vi: "Anh ấy cao một trăm bảy mươi lăm xăng-ti-mét.", th: "เขาสูงหนึ่งร้อยเจ็ดสิบห้าเซนติเมตร" },
      { hanzi: "只差了三厘米，不多。", pinyin: "Zhǐ chà le sān límǐ, bù duō.", vi: "Chỉ kém ba xăng-ti-mét, không nhiều.", th: "ต่างแค่สามเซนติเมตร ไม่มาก" },
    ],
  },
  公斤: {
    usage: "Từ đếm kilôgam. Đứng sau số khi nói 体重. Có thể thêm 左右 phía sau.",
    usageTh: "ลักษณนามกิโลกรัม วางหลังตัวเลขน้ำหนัก ตามด้วย 左右 ได้",
    examples: [
      { hanzi: "体重七十公斤左右。", pinyin: "Tǐzhòng qīshí gōngjīn zuǒyòu.", vi: "Cân nặng khoảng bảy mươi ký.", th: "น้ำหนักประมาณเจ็ดสิบกิโล" },
      { hanzi: "这个月减少了两公斤。", pinyin: "Zhè ge yuè jiǎnshǎo le liǎng gōngjīn.", vi: "Tháng này giảm hai ký.", th: "เดือนนี้ลดไปสองกิโล" },
    ],
  },
  重: {
    usage: "Tính từ: nặng. Đứng sau 有点儿 hoặc trước 了 khi so sánh tăng cân. Khác với danh từ 体重.",
    usageTh: "คำคุณศัพท์ หนัก อยู่หลัง 有点儿 หรือก่อน 了 คนละคำกับ 体重",
    examples: [
      { hanzi: "这个箱子有点儿重。", pinyin: "Zhè ge xiāngzi yǒudiǎnr zhòng.", vi: "Cái vali này hơi nặng.", th: "กระเป๋าใบนี้ค่อนข้างหนัก" },
      { hanzi: "比上个月重了两公斤。", pinyin: "Bǐ shàng ge yuè zhòng le liǎng gōngjīn.", vi: "Nặng hơn tháng trước hai ký.", th: "หนักกว่าเดือนที่แล้วสองกิโล" },
    ],
  },
  轻: {
    usage: "Tính từ: nhẹ. Đối nghĩa của 重. Dùng cho đồ vật hoặc khi cân giảm.",
    usageTh: "คำคุณศัพท์ เบา ตรงข้ามกับ 重 ใช้กับของหรือน้ำหนักที่ลด",
    examples: [
      { hanzi: "这个包很轻，很好拿。", pinyin: "Zhè ge bāo hěn qīng, hěn hǎo ná.", vi: "Cái túi này rất nhẹ, dễ cầm.", th: "กระเป๋านี้เบามาก ถือง่าย" },
      { hanzi: "比以前轻了三公斤。", pinyin: "Bǐ yǐqián qīng le sān gōngjīn.", vi: "Nhẹ hơn trước ba ký.", th: "เบากว่าเดิมสามกิโล" },
    ],
  },
  超重: {
    usage: "Động từ hoặc trạng thái: vượt quá cân chuẩn. Thường làm lý do để 控制饮食.",
    usageTh: "บอกว่าน้ำหนักเกินมาตรฐาน มักเป็นเหตุให้ต้อง 控制饮食",
    examples: [
      { hanzi: "医生说他有点儿超重。", pinyin: "Yīshēng shuō tā yǒudiǎnr chāozhòng.", vi: "Bác sĩ nói anh ấy hơi thừa cân.", th: "หมอบอกว่าเขาน้ำหนักเกินนิดหน่อย" },
      { hanzi: "超重就要控制饮食。", pinyin: "Chāozhòng jiù yào kòngzhì yǐnshí.", vi: "Thừa cân thì phải kiểm soát ăn uống.", th: "น้ำหนักเกินก็ต้องควบคุมอาหาร" },
    ],
  },
  胖: {
    usage: "Tính từ: béo. Hay đi với 不胖也不瘦. 胖一点儿 là béo hơn một chút, không phải số ký.",
    usageTh: "คำคุณศัพท์ อ้วน มักใช้ใน 不胖也不瘦 胖一点儿 คืออ้วนขึ้นนิด ไม่ใช่ตัวเลขกิโล",
    examples: [
      { hanzi: "他不胖也不瘦，很好。", pinyin: "Tā bú pàng yě bú shòu, hěn hǎo.", vi: "Anh ấy không béo không gầy, rất tốt.", th: "เขาไม่อ้วนไม่ผอม ดีมาก" },
      { hanzi: "夏天胖一点儿很正常。", pinyin: "Xiàtiān pàng yìdiǎnr hěn zhèngcháng.", vi: "Mùa hè béo hơn một chút là bình thường.", th: "หน้าร้อนอ้วนขึ้นนิดเป็นเรื่องปกติ" },
    ],
  },
  瘦: {
    usage: "Tính từ: gầy. Đối nghĩa của 胖. 瘦了 nói việc đã gầy đi, rồi khuyên 多吃.",
    usageTh: "คำคุณศัพท์ ผอม ตรงข้ามกับ 胖 瘦了 คือผอมลงแล้ว",
    examples: [
      { hanzi: "她很瘦，体重有点儿低。", pinyin: "Tā hěn shòu, tǐzhòng yǒudiǎnr dī.", vi: "Cô ấy rất gầy, cân nặng hơi thấp.", th: "เธอผอมมาก น้ำหนักค่อนข้างต่ำ" },
      { hanzi: "瘦了就要多吃一点儿。", pinyin: "Shòu le jiù yào duō chī yìdiǎnr.", vi: "Gầy rồi thì phải ăn thêm một chút.", th: "ผอมลงแล้วก็ต้องกินเพิ่มนิด" },
    ],
  },
  标准: {
    usage: "Danh từ: mức chuẩn để so. Câu 不胖不瘦就是标准 lấy vóc dáng làm chuẩn, không phải một con số.",
    usageTh: "คำนาม เกณฑ์มาตรฐาน 不胖不瘦就是标准 ใช้รูปร่างเป็นเกณฑ์",
    examples: [
      { hanzi: "不胖不瘦就是标准。", pinyin: "Bú pàng bú shòu jiù shì biāozhǔn.", vi: "Không béo không gầy là mức chuẩn.", th: "ไม่อ้วนไม่ผอมคือมาตรฐาน" },
      { hanzi: "这个数字很接近标准。", pinyin: "Zhè ge shùzì hěn jiējìn biāozhǔn.", vi: "Con số này rất gần mức chuẩn.", th: "ตัวเลขนี้ใกล้มาตรฐานมาก" },
    ],
  },
  大约: {
    usage: "Phó từ: khoảng, ước lượng. Đứng trước con số. Thường đi cùng 左右 nhưng chỉ cần một trong hai cũng đủ.",
    usageTh: "คำวิเศษณ์ ประมาณ วางก่อนตัวเลข มักคู่กับ 左右",
    examples: [
      { hanzi: "他大约七十公斤左右。", pinyin: "Tā dàyuē qīshí gōngjīn zuǒyòu.", vi: "Anh ấy khoảng bảy mươi ký.", th: "เขาประมาณเจ็ดสิบกิโล" },
      { hanzi: "大约增加了两公斤。", pinyin: "Dàyuē zēngjiā le liǎng gōngjīn.", vi: "Tăng khoảng hai ký.", th: "เพิ่มขึ้นประมาณสองกิโล" },
    ],
  },
  左右: {
    usage: "Đứng sau con số để nói xấp xỉ: 一米七左右, 五十公斤左右. Không đứng trước số như 大约.",
    usageTh: "วางหลังตัวเลขเพื่อบอกว่าประมาณ ไม่ได้วางหน้าตัวเลขแบบ 大约",
    examples: [
      { hanzi: "他的身高一米七左右。", pinyin: "Tā de shēngāo yì mǐ qī zuǒyòu.", vi: "Chiều cao của anh ấy khoảng một mét bảy.", th: "ส่วนสูงเขาประมาณหนึ่งเมตรเจ็ด" },
      { hanzi: "体重五十公斤左右。", pinyin: "Tǐzhòng wǔshí gōngjīn zuǒyòu.", vi: "Cân nặng khoảng năm mươi ký.", th: "น้ำหนักประมาณห้าสิบกิโล" },
    ],
  },
  称: {
    usage: "Động từ: cân lên. 称体重 là hành động bước lên cân, khác với danh từ 体重 là kết quả.",
    usageTh: "คำกริยา ชั่ง 称体重 คือการขึ้นตาชั่ง คนละคำกับ 体重 ที่เป็นผล",
    examples: [
      { hanzi: "今天早上我去称体重。", pinyin: "Jīntiān zǎoshang wǒ qù chēng tǐzhòng.", vi: "Sáng nay tôi đi cân.", th: "เมื่อเช้าฉันไปชั่งน้ำหนัก" },
      { hanzi: "称完以后数字很正常。", pinyin: "Chēng wán yǐhòu shùzì hěn zhèngcháng.", vi: "Cân xong thì số rất bình thường.", th: "ชั่งเสร็จตัวเลขปกติมาก" },
    ],
  },
  增加: {
    usage: "Động từ: tăng thêm. Chủ ngữ có thể là 体重. 了 báo việc đã xảy ra.",
    usageTh: "คำกริยา เพิ่มขึ้น ประธานอาจเป็น 体重 了 บอกว่าเกิดขึ้นแล้ว",
    examples: [
      { hanzi: "体重增加了两公斤。", pinyin: "Tǐzhòng zēngjiā le liǎng gōngjīn.", vi: "Cân nặng tăng hai ký.", th: "น้ำหนักเพิ่มสองกิโล" },
      { hanzi: "这个月增加得有点儿多。", pinyin: "Zhè ge yuè zēngjiā de yǒudiǎnr duō.", vi: "Tháng này tăng hơi nhiều.", th: "เดือนนี้เพิ่มขึ้นค่อนข้างเยอะ" },
    ],
  },
  减少: {
    usage: "Động từ: giảm bớt. Đối nghĩa của 增加. Dùng với 把 khi muốn giảm một cái gì: 把体重减少.",
    usageTh: "คำกริยา ลดลง ตรงข้ามกับ 增加 ใช้กับ 把 เมื่ออยากลดบางอย่าง",
    examples: [
      { hanzi: "我想把体重减少一点。", pinyin: "Wǒ xiǎng bǎ tǐzhòng jiǎnshǎo yìdiǎn.", vi: "Tôi muốn giảm cân nặng một chút.", th: "ฉันอยากลดน้ำหนักลงนิด" },
      { hanzi: "饮食好了就能减少。", pinyin: "Yǐnshí hǎo le jiù néng jiǎnshǎo.", vi: "Ăn uống tốt thì có thể giảm.", th: "กินดีแล้วก็ลดได้" },
    ],
  },
  健康: {
    usage: "Tính từ: khỏe mạnh. Làm vị ngữ (想健康) hoặc đứng trước 的 để bổ nghĩa cho 身体.",
    usageTh: "คำคุณศัพท์ สุขภาพดี เป็นภาคแสดง หรืออยู่ก่อน 的 เพื่อขยาย 身体",
    examples: [
      { hanzi: "想健康就要多锻炼。", pinyin: "Xiǎng jiànkāng jiù yào duō duànliàn.", vi: "Muốn khỏe thì phải tập nhiều.", th: "อยากสุขภาพดีก็ต้องออกกำลังเยอะ" },
      { hanzi: "健康的身体最重要。", pinyin: "Jiànkāng de shēntǐ zuì zhòngyào.", vi: "Cơ thể khỏe mạnh là quan trọng nhất.", th: "ร่างกายที่แข็งแรงสำคัญที่สุด" },
    ],
  },
  保持: {
    usage: "Động từ: giữ nguyên một việc đang tốt. Tân ngữ là 锻炼, 饮食 hoặc 体重.",
    usageTh: "คำกริยา รักษาระดับ กรรมคือ 锻炼 饮食 หรือ 体重",
    examples: [
      { hanzi: "要保持锻炼和饮食。", pinyin: "Yào bǎochí duànliàn hé yǐnshí.", vi: "Phải giữ việc tập và ăn uống.", th: "ต้องรักษาการออกกำลังและอาหาร" },
      { hanzi: "保持正常的体重就好。", pinyin: "Bǎochí zhèngcháng de tǐzhòng jiù hǎo.", vi: "Giữ cân nặng bình thường là được.", th: "รักษาน้ำหนักให้ปกติก็พอ" },
    ],
  },
  锻炼: {
    usage: "Động từ: tập luyện. Có thể làm tân ngữ của 保持 hoặc đứng sau 每天.",
    usageTh: "คำกริยา ออกกำลัง เป็นกรรมของ 保持 หรืออยู่หลัง 每天 ได้",
    examples: [
      { hanzi: "每天锻炼对身体好。", pinyin: "Měitiān duànliàn duì shēntǐ hǎo.", vi: "Tập mỗi ngày tốt cho cơ thể.", th: "ออกกำลังทุกวันดีต่อร่างกาย" },
      { hanzi: "他坚持锻炼，很健康。", pinyin: "Tā jiānchí duànliàn, hěn jiànkāng.", vi: "Anh ấy kiên trì tập, rất khỏe.", th: "เขาออกกำลังสม่ำเสมอ สุขภาพดี" },
    ],
  },
  饮食: {
    usage: "Danh từ: việc ăn uống. Là thứ bị 控制, không phải một món ăn cụ thể.",
    usageTh: "คำนาม การกิน เป็นสิ่งที่ถูก 控制 ไม่ใช่ชื่ออาหารจานหนึ่ง",
    examples: [
      { hanzi: "要控制饮食，别吃太多。", pinyin: "Yào kòngzhì yǐnshí, bié chī tài duō.", vi: "Phải kiểm soát ăn uống, đừng ăn quá nhiều.", th: "ต้องควบคุมอาหาร อย่ากินมากไป" },
      { hanzi: "清淡的饮食更健康。", pinyin: "Qīngdàn de yǐnshí gèng jiànkāng.", vi: "Ăn thanh đạm thì khỏe hơn.", th: "อาหารจืดสุขภาพดีกว่า" },
    ],
  },
  控制: {
    usage: "Động từ: kìm lại, không để tăng. 控制饮食 hoặc 控制体重. 在控制 nói việc đang làm.",
    usageTh: "คำกริยา ควบคุม 控制饮食 หรือ 控制体重 在控制 คือกำลังทำอยู่",
    examples: [
      { hanzi: "超重就要控制饮食。", pinyin: "Chāozhòng jiù yào kòngzhì yǐnshí.", vi: "Thừa cân thì phải kiểm soát ăn uống.", th: "น้ำหนักเกินก็ต้องควบคุมอาหาร" },
      { hanzi: "他在控制自己的体重。", pinyin: "Tā zài kòngzhì zìjǐ de tǐzhòng.", vi: "Anh ấy đang kiểm soát cân nặng của mình.", th: "เขากำลังควบคุมน้ำหนักตัวเอง" },
    ],
  },
  正常: {
    usage: "Tính từ: nằm trong mức thường. Bổ nghĩa cho 数字 hoặc 体重. 很正常 là kết luận yên tâm.",
    usageTh: "คำคุณศัพท์ อยู่ในเกณฑ์ปกติ ขยาย 数字 หรือ 体重",
    examples: [
      { hanzi: "医生说这个数字正常。", pinyin: "Yīshēng shuō zhè ge shùzì zhèngcháng.", vi: "Bác sĩ nói con số này bình thường.", th: "หมอบอกว่าตัวเลขนี้ปกติ" },
      { hanzi: "体重正常就不用担心。", pinyin: "Tǐzhòng zhèngcháng jiù bú yòng dānxīn.", vi: "Cân nặng bình thường thì không phải lo.", th: "น้ำหนักปกติก็ไม่ต้องกังวล" },
    ],
  },
  理想: {
    usage: "Tính từ: mức mong muốn. 理想的体重 đứng trước danh từ. Không có nghĩa là 'lý tưởng' theo kiểu mơ ước chung chung trong bài này.",
    usageTh: "คำคุณศัพท์ ระดับที่ต้องการ 理想的体重 วางก่อนคำนาม",
    examples: [
      { hanzi: "理想的体重是五十五公斤。", pinyin: "Lǐxiǎng de tǐzhòng shì wǔshíwǔ gōngjīn.", vi: "Cân nặng lý tưởng là năm mươi lăm ký.", th: "น้ำหนักในอุดมคติคือห้าสิบห้ากิโล" },
      { hanzi: "慢慢来，理想不着急。", pinyin: "Mànman lái, lǐxiǎng bù zháojí.", vi: "Từ từ, mức lý tưởng không phải sốt ruột.", th: "ค่อยๆ ไป เป้าหมายไม่ต้องรีบ" },
    ],
  },
  数字: {
    usage: "Danh từ: con số trên cân hoặc phiếu khám. Là thứ được 记下来 hoặc được bác sĩ nhận xét.",
    usageTh: "คำนาม ตัวเลขบนตาชั่งหรือใบตรวจ เป็นสิ่งที่ถูกจดหรือหมอวิจารณ์",
    examples: [
      { hanzi: "数字正常就不错了。", pinyin: "Shùzì zhèngcháng jiù búcuò le.", vi: "Số mà bình thường là tốt rồi.", th: "ตัวเลขปกติก็ถือว่าดีแล้ว" },
      { hanzi: "把今天的数字记下来。", pinyin: "Bǎ jīntiān de shùzì jì xiàlái.", vi: "Ghi lại con số hôm nay.", th: "จดตัวเลขวันนี้ไว้" },
    ],
  },
  偏低: {
    usage: "Tính từ: lệch về phía thấp. Nói 体重 hoặc 数字 chưa tới mức thường, chưa phải là 瘦.",
    usageTh: "คำคุณศัพท์ ค่อนไปทางต่ำ ใช้กับ 体重 หรือ 数字 ยังไม่ถึงขั้น 瘦",
    examples: [
      { hanzi: "体重偏低就要多吃。", pinyin: "Tǐzhòng piāndī jiù yào duō chī.", vi: "Cân nặng hơi thấp thì phải ăn nhiều.", th: "น้ำหนักต่ำไปก็ต้องกินเยอะ" },
      { hanzi: "这个数字有点儿偏低。", pinyin: "Zhè ge shùzì yǒudiǎnr piāndī.", vi: "Con số này hơi thấp.", th: "ตัวเลขนี้ค่อนข้างต่ำ" },
    ],
  },
};
