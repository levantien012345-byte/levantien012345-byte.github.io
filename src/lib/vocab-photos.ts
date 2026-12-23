/**
 * v39: 1-to-1 concrete photo-style square illustrations for vocabulary words.
 * v42: covers all 172 words of L1 (l1-00 .. l1-24), each mapped 1-to-1 to
 * /images/vocab/<lessonId>/<wordId>.webp.
 * v45: adds all 208 words of L2 (l2-01 .. l2-24) — 380 words total.
 */
export const VOCAB_PHOTOS: Record<string, string> = {
  "l1-00-w1": "/images/vocab/l1-00/l1-00-w1.webp", // 妈 (mā) — mẹ (thanh 1)
  "l1-00-w2": "/images/vocab/l1-00/l1-00-w2.webp", // 忙 (máng) — bận (thanh 2)
  "l1-00-w3": "/images/vocab/l1-00/l1-00-w3.webp", // 马 (mǎ) — ngựa (thanh 3)
  "l1-00-w4": "/images/vocab/l1-00/l1-00-w4.webp", // 骂 (mà) — mắng (thanh 4)
  // l1-01 — Giới thiệu bản thân
  "l1-01-w1": "/images/vocab/l1-01/l1-01-w1.webp", // 你好 (nǐ hǎo) — xin chào
  "l1-01-w2": "/images/vocab/l1-01/l1-01-w2.webp", // 我 (wǒ) — tôi
  "l1-01-w3": "/images/vocab/l1-01/l1-01-w3.webp", // 你 (nǐ) — bạn
  "l1-01-w4": "/images/vocab/l1-01/l1-01-w4.webp", // 她 (tā) — cô ấy
  "l1-01-w5": "/images/vocab/l1-01/l1-01-w5.webp", // 叫 (jiào) — tên là, gọi là
  "l1-01-w6": "/images/vocab/l1-01/l1-01-w6.webp", // 是 (shì) — là
  "l1-01-w7": "/images/vocab/l1-01/l1-01-w7.webp", // 贵姓 (guìxìng) — họ (hỏi lịch sự)
  // l1-02 — Hỏi về nghề nghiệp
  "l1-02-w1": "/images/vocab/l1-02/l1-02-w1.webp", // 工作 (gōngzuò) — công việc; làm việc
  "l1-02-w2": "/images/vocab/l1-02/l1-02-w2.webp", // 做 (zuò) — làm
  "l1-02-w3": "/images/vocab/l1-02/l1-02-w3.webp", // 什么 (shénme) — cái gì
  "l1-02-w4": "/images/vocab/l1-02/l1-02-w4.webp", // 快递员 (kuàidìyuán) — nhân viên giao hàng
  "l1-02-w5": "/images/vocab/l1-02/l1-02-w5.webp", // 医生 (yīshēng) — bác sĩ
  "l1-02-w6": "/images/vocab/l1-02/l1-02-w6.webp", // 老师 (lǎoshī) — giáo viên, thầy cô
  "l1-02-w7": "/images/vocab/l1-02/l1-02-w7.webp", // 学生 (xuésheng) — học sinh, sinh viên
  // l1-03 — Quốc tịch
  "l1-03-w1": "/images/vocab/l1-03/l1-03-w1.webp", // 哪 (nǎ) — nào
  "l1-03-w2": "/images/vocab/l1-03/l1-03-w2.webp", // 国 (guó) — nước
  "l1-03-w3": "/images/vocab/l1-03/l1-03-w3.webp", // 人 (rén) — người
  "l1-03-w4": "/images/vocab/l1-03/l1-03-w4.webp", // 越南 (Yuènán) — Việt Nam
  "l1-03-w5": "/images/vocab/l1-03/l1-03-w5.webp", // 中国 (Zhōngguó) — Trung Quốc
  "l1-03-w6": "/images/vocab/l1-03/l1-03-w6.webp", // 美国 (Měiguó) — nước Mỹ
  "l1-03-w7": "/images/vocab/l1-03/l1-03-w7.webp", // 好朋友 (hǎo péngyou) — bạn tốt, bạn thân
  // l1-04 — Thành viên trong gia đình
  "l1-04-w1": "/images/vocab/l1-04/l1-04-w1.webp", // 家 (jiā) — nhà, gia đình
  "l1-04-w2": "/images/vocab/l1-04/l1-04-w2.webp", // 爸爸 (bàba) — bố
  "l1-04-w3": "/images/vocab/l1-04/l1-04-w3.webp", // 妈妈 (māma) — mẹ
  "l1-04-w4": "/images/vocab/l1-04/l1-04-w4.webp", // 哥哥 (gēge) — anh trai
  "l1-04-w5": "/images/vocab/l1-04/l1-04-w5.webp", // 姐姐 (jiějie) — chị gái
  "l1-04-w6": "/images/vocab/l1-04/l1-04-w6.webp", // 弟弟 (dìdi) — em trai
  "l1-04-w7": "/images/vocab/l1-04/l1-04-w7.webp", // 妹妹 (mèimei) — em gái
  // l1-05 — Khả năng ngôn ngữ
  "l1-05-w1": "/images/vocab/l1-05/l1-05-w1.webp", // 会 (huì) — biết (làm gì)
  "l1-05-w2": "/images/vocab/l1-05/l1-05-w2.webp", // 说 (shuō) — nói
  "l1-05-w3": "/images/vocab/l1-05/l1-05-w3.webp", // 汉语 (Hànyǔ) — tiếng Trung
  "l1-05-w4": "/images/vocab/l1-05/l1-05-w4.webp", // 英语 (Yīngyǔ) — tiếng Anh
  "l1-05-w5": "/images/vocab/l1-05/l1-05-w5.webp", // 一点儿 (yìdiǎnr) — một chút
  "l1-05-w6": "/images/vocab/l1-05/l1-05-w6.webp", // 不 (bù) — không
  "l1-05-w7": "/images/vocab/l1-05/l1-05-w7.webp", // 越南语 (Yuènányǔ) — tiếng Việt
  // l1-06 — Hôm nay là ngày mùng 1
  "l1-06-w1": "/images/vocab/l1-06/l1-06-w1.webp", // 今天 (jīntiān) — hôm nay
  "l1-06-w2": "/images/vocab/l1-06/l1-06-w2.webp", // 月 (yuè) — tháng
  "l1-06-w3": "/images/vocab/l1-06/l1-06-w3.webp", // 号 (hào) — ngày (khi nói)
  "l1-06-w4": "/images/vocab/l1-06/l1-06-w4.webp", // 日 (rì) — ngày (khi viết)
  "l1-06-w5": "/images/vocab/l1-06/l1-06-w5.webp", // 年 (nián) — năm
  "l1-06-w6": "/images/vocab/l1-06/l1-06-w6.webp", // 昨天 (zuótiān) — hôm qua
  "l1-06-w7": "/images/vocab/l1-06/l1-06-w7.webp", // 明天 (míngtiān) — ngày mai
  // l1-07 — Sinh nhật
  "l1-07-w1": "/images/vocab/l1-07/l1-07-w1.webp", // 生日 (shēngrì) — sinh nhật
  "l1-07-w2": "/images/vocab/l1-07/l1-07-w2.webp", // 快乐 (kuàilè) — vui vẻ
  "l1-07-w3": "/images/vocab/l1-07/l1-07-w3.webp", // 岁 (suì) — tuổi
  "l1-07-w4": "/images/vocab/l1-07/l1-07-w4.webp", // 今年 (jīnnián) — năm nay
  "l1-07-w5": "/images/vocab/l1-07/l1-07-w5.webp", // 多大 (duō dà) — bao nhiêu tuổi
  "l1-07-w6": "/images/vocab/l1-07/l1-07-w6.webp", // 祝 (zhù) — chúc
  "l1-07-w7": "/images/vocab/l1-07/l1-07-w7.webp", // 生日蛋糕 (shēngrì dàngāo) — bánh sinh nhật
  // l1-08 — Kế hoạch cuối tuần
  "l1-08-w1": "/images/vocab/l1-08/l1-08-w1.webp", // 星期 (xīngqī) — thứ, tuần
  "l1-08-w2": "/images/vocab/l1-08/l1-08-w2.webp", // 周末 (zhōumò) — cuối tuần
  "l1-08-w3": "/images/vocab/l1-08/l1-08-w3.webp", // 想 (xiǎng) — muốn
  "l1-08-w4": "/images/vocab/l1-08/l1-08-w4.webp", // 去 (qù) — đi
  "l1-08-w5": "/images/vocab/l1-08/l1-08-w5.webp", // 电影 (diànyǐng) — phim
  "l1-08-w6": "/images/vocab/l1-08/l1-08-w6.webp", // 一起 (yìqǐ) — cùng nhau
  "l1-08-w7": "/images/vocab/l1-08/l1-08-w7.webp", // 星期六 (xīngqīliù) — thứ bảy
  // l1-09 — Bây giờ là mấy giờ
  "l1-09-w1": "/images/vocab/l1-09/l1-09-w1.webp", // 现在 (xiànzài) — bây giờ
  "l1-09-w2": "/images/vocab/l1-09/l1-09-w2.webp", // 点 (diǎn) — giờ
  "l1-09-w3": "/images/vocab/l1-09/l1-09-w3.webp", // 分 (fēn) — phút
  "l1-09-w4": "/images/vocab/l1-09/l1-09-w4.webp", // 半 (bàn) — rưỡi, một nửa
  "l1-09-w5": "/images/vocab/l1-09/l1-09-w5.webp", // 分钟 (fēnzhōng) — phút (khoảng thời gian)
  "l1-09-w6": "/images/vocab/l1-09/l1-09-w6.webp", // 小时 (xiǎoshí) — tiếng đồng hồ
  "l1-09-w7": "/images/vocab/l1-09/l1-09-w7.webp", // 几点 (jǐ diǎn) — mấy giờ
  // l1-10 — Cuộc sống hàng ngày
  "l1-10-w1": "/images/vocab/l1-10/l1-10-w1.webp", // 早上 (zǎoshang) — buổi sáng
  "l1-10-w2": "/images/vocab/l1-10/l1-10-w2.webp", // 中午 (zhōngwǔ) — buổi trưa
  "l1-10-w3": "/images/vocab/l1-10/l1-10-w3.webp", // 下午 (xiàwǔ) — buổi chiều
  "l1-10-w4": "/images/vocab/l1-10/l1-10-w4.webp", // 晚上 (wǎnshang) — buổi tối
  "l1-10-w5": "/images/vocab/l1-10/l1-10-w5.webp", // 起床 (qǐchuáng) — thức dậy
  "l1-10-w6": "/images/vocab/l1-10/l1-10-w6.webp", // 睡觉 (shuìjiào) — đi ngủ
  "l1-10-w7": "/images/vocab/l1-10/l1-10-w7.webp", // 一天 (yì tiān) — một ngày, cả ngày
  // l1-11 — Gọi đồ uống
  "l1-11-w1": "/images/vocab/l1-11/l1-11-w1.webp", // 水 (shuǐ) — nước
  "l1-11-w2": "/images/vocab/l1-11/l1-11-w2.webp", // 茶 (chá) — trà
  "l1-11-w3": "/images/vocab/l1-11/l1-11-w3.webp", // 咖啡 (kāfēi) — cà phê
  "l1-11-w4": "/images/vocab/l1-11/l1-11-w4.webp", // 喝 (hē) — uống
  "l1-11-w5": "/images/vocab/l1-11/l1-11-w5.webp", // 杯 (bēi) — cốc, tách
  "l1-11-w6": "/images/vocab/l1-11/l1-11-w6.webp", // 要 (yào) — cần, lấy
  "l1-11-w7": "/images/vocab/l1-11/l1-11-w7.webp", // 好喝 (hǎohē) — ngon (đồ uống)
  // l1-12 — Mua hoa quả
  "l1-12-w1": "/images/vocab/l1-12/l1-12-w1.webp", // 苹果 (píngguǒ) — táo
  "l1-12-w2": "/images/vocab/l1-12/l1-12-w2.webp", // 水果 (shuǐguǒ) — hoa quả
  "l1-12-w3": "/images/vocab/l1-12/l1-12-w3.webp", // 香蕉 (xiāngjiāo) — chuối
  "l1-12-w4": "/images/vocab/l1-12/l1-12-w4.webp", // 西瓜 (xīguā) — dưa hấu
  "l1-12-w5": "/images/vocab/l1-12/l1-12-w5.webp", // 买 (mǎi) — mua
  "l1-12-w6": "/images/vocab/l1-12/l1-12-w6.webp", // 斤 (jīn) — cân (nửa ký)
  "l1-12-w7": "/images/vocab/l1-12/l1-12-w7.webp", // 多少钱 (duōshao qián) — bao nhiêu tiền
  // l1-13 — Vị trí đồ vật
  "l1-13-w1": "/images/vocab/l1-13/l1-13-w1.webp", // 在 (zài) — ở, tại
  "l1-13-w2": "/images/vocab/l1-13/l1-13-w2.webp", // 上 (shàng) — trên
  "l1-13-w3": "/images/vocab/l1-13/l1-13-w3.webp", // 下 (xià) — dưới
  "l1-13-w4": "/images/vocab/l1-13/l1-13-w4.webp", // 里 (lǐ) — trong
  "l1-13-w5": "/images/vocab/l1-13/l1-13-w5.webp", // 前面 (qiánmiàn) — phía trước
  "l1-13-w6": "/images/vocab/l1-13/l1-13-w6.webp", // 后面 (hòumiàn) — phía sau
  "l1-13-w7": "/images/vocab/l1-13/l1-13-w7.webp", // 旁边 (pángbiān) — bên cạnh
  // l1-14 — Thú cưng
  "l1-14-w1": "/images/vocab/l1-14/l1-14-w1.webp", // 狗 (gǒu) — chó
  "l1-14-w2": "/images/vocab/l1-14/l1-14-w2.webp", // 猫 (māo) — mèo
  "l1-14-w3": "/images/vocab/l1-14/l1-14-w3.webp", // 只 (zhī) — con (đếm động vật)
  "l1-14-w4": "/images/vocab/l1-14/l1-14-w4.webp", // 可爱 (kě'ài) — đáng yêu
  "l1-14-w5": "/images/vocab/l1-14/l1-14-w5.webp", // 小 (xiǎo) — nhỏ
  "l1-14-w6": "/images/vocab/l1-14/l1-14-w6.webp", // 喜欢 (xǐhuan) — thích
  "l1-14-w7": "/images/vocab/l1-14/l1-14-w7.webp", // 小猫 (xiǎo māo) — mèo con
  // l1-15 — Cuộc sống gia đình
  "l1-15-w1": "/images/vocab/l1-15/l1-15-w1.webp", // 和 (hé) — và, với
  "l1-15-w2": "/images/vocab/l1-15/l1-15-w2.webp", // 吃饭 (chīfàn) — ăn cơm
  "l1-15-w3": "/images/vocab/l1-15/l1-15-w3.webp", // 房子 (fángzi) — ngôi nhà
  "l1-15-w4": "/images/vocab/l1-15/l1-15-w4.webp", // 房间 (fángjiān) — căn phòng
  "l1-15-w5": "/images/vocab/l1-15/l1-15-w5.webp", // 住 (zhù) — ở
  "l1-15-w6": "/images/vocab/l1-15/l1-15-w6.webp", // 厨房 (chúfáng) — nhà bếp
  "l1-15-w7": "/images/vocab/l1-15/l1-15-w7.webp", // 三楼 (sān lóu) — tầng ba
  // l1-16 — Mua đồ
  "l1-16-w1": "/images/vocab/l1-16/l1-16-w1.webp", // 这 (zhè) — này, đây
  "l1-16-w2": "/images/vocab/l1-16/l1-16-w2.webp", // 那 (nà) — kia, đó
  "l1-16-w3": "/images/vocab/l1-16/l1-16-w3.webp", // 多少 (duōshao) — bao nhiêu
  "l1-16-w4": "/images/vocab/l1-16/l1-16-w4.webp", // 钱 (qián) — tiền
  "l1-16-w5": "/images/vocab/l1-16/l1-16-w5.webp", // 块 (kuài) — đồng (đơn vị tiền)
  "l1-16-w6": "/images/vocab/l1-16/l1-16-w6.webp", // 贵 (guì) — đắt
  "l1-16-w7": "/images/vocab/l1-16/l1-16-w7.webp", // 便宜 (piányi) — rẻ
  // l1-17 — Sức khỏe
  "l1-17-w1": "/images/vocab/l1-17/l1-17-w1.webp", // 身体 (shēntǐ) — cơ thể, sức khỏe
  "l1-17-w2": "/images/vocab/l1-17/l1-17-w2.webp", // 怎么样 (zěnmeyàng) — thế nào
  "l1-17-w3": "/images/vocab/l1-17/l1-17-w3.webp", // 病 (bìng) — bệnh, ốm
  "l1-17-w4": "/images/vocab/l1-17/l1-17-w4.webp", // 医院 (yīyuàn) — bệnh viện
  "l1-17-w5": "/images/vocab/l1-17/l1-17-w5.webp", // 药 (yào) — thuốc
  "l1-17-w6": "/images/vocab/l1-17/l1-17-w6.webp", // 疼 (téng) — đau
  "l1-17-w7": "/images/vocab/l1-17/l1-17-w7.webp", // 不舒服 (bù shūfu) — khó chịu, không khỏe
  // l1-18 — Giao tiếp xã hội
  "l1-18-w1": "/images/vocab/l1-18/l1-18-w1.webp", // 朋友 (péngyou) — bạn, bạn bè
  "l1-18-w2": "/images/vocab/l1-18/l1-18-w2.webp", // 认识 (rènshi) — quen, quen biết
  "l1-18-w3": "/images/vocab/l1-18/l1-18-w3.webp", // 高兴 (gāoxìng) — vui mừng
  "l1-18-w4": "/images/vocab/l1-18/l1-18-w4.webp", // 再见 (zàijiàn) — tạm biệt
  "l1-18-w5": "/images/vocab/l1-18/l1-18-w5.webp", // 欢迎 (huānyíng) — hoan nghênh, chào mừng
  "l1-18-w6": "/images/vocab/l1-18/l1-18-w6.webp", // 介绍 (jièshào) — giới thiệu
  "l1-18-w7": "/images/vocab/l1-18/l1-18-w7.webp", // 名字 (míngzi) — tên
  // l1-19 — Đi công tác
  "l1-19-w1": "/images/vocab/l1-19/l1-19-w1.webp", // 公司 (gōngsī) — công ty
  "l1-19-w2": "/images/vocab/l1-19/l1-19-w2.webp", // 飞机 (fēijī) — máy bay
  "l1-19-w3": "/images/vocab/l1-19/l1-19-w3.webp", // 酒店 (jiǔdiàn) — khách sạn
  "l1-19-w4": "/images/vocab/l1-19/l1-19-w4.webp", // 三天 (sān tiān) — ba ngày
  "l1-19-w5": "/images/vocab/l1-19/l1-19-w5.webp", // 出差 (chūchāi) — đi công tác
  "l1-19-w6": "/images/vocab/l1-19/l1-19-w6.webp", // 票 (piào) — vé
  "l1-19-w7": "/images/vocab/l1-19/l1-19-w7.webp", // 上海 (Shànghǎi) — Thượng Hải
  // l1-20 — Thời tiết
  "l1-20-w1": "/images/vocab/l1-20/l1-20-w1.webp", // 天气 (tiānqì) — thời tiết
  "l1-20-w2": "/images/vocab/l1-20/l1-20-w2.webp", // 热 (rè) — nóng
  "l1-20-w3": "/images/vocab/l1-20/l1-20-w3.webp", // 冷 (lěng) — lạnh
  "l1-20-w4": "/images/vocab/l1-20/l1-20-w4.webp", // 雨 (yǔ) — mưa
  "l1-20-w5": "/images/vocab/l1-20/l1-20-w5.webp", // 风 (fēng) — gió
  "l1-20-w6": "/images/vocab/l1-20/l1-20-w6.webp", // 很 (hěn) — rất
  "l1-20-w7": "/images/vocab/l1-20/l1-20-w7.webp", // 雨天 (yǔtiān) — ngày mưa
  // l1-21 — Gọi xe
  "l1-21-w1": "/images/vocab/l1-21/l1-21-w1.webp", // 出租车 (chūzūchē) — taxi
  "l1-21-w2": "/images/vocab/l1-21/l1-21-w2.webp", // 哪里 (nǎlǐ) — ở đâu
  "l1-21-w3": "/images/vocab/l1-21/l1-21-w3.webp", // 司机 (sījī) — tài xế
  "l1-21-w4": "/images/vocab/l1-21/l1-21-w4.webp", // 路 (lù) — đường
  "l1-21-w5": "/images/vocab/l1-21/l1-21-w5.webp", // 车站 (chēzhàn) — trạm xe, nhà ga
  "l1-21-w6": "/images/vocab/l1-21/l1-21-w6.webp", // 走 (zǒu) — đi
  "l1-21-w7": "/images/vocab/l1-21/l1-21-w7.webp", // 等一下 (děng yíxià) — đợi một chút
  // l1-22 — Gọi món
  "l1-22-w1": "/images/vocab/l1-22/l1-22-w1.webp", // 米饭 (mǐfàn) — cơm
  "l1-22-w2": "/images/vocab/l1-22/l1-22-w2.webp", // 面条 (miàntiáo) — mì
  "l1-22-w3": "/images/vocab/l1-22/l1-22-w3.webp", // 菜 (cài) — món ăn, rau
  "l1-22-w4": "/images/vocab/l1-22/l1-22-w4.webp", // 鱼 (yú) — cá
  "l1-22-w5": "/images/vocab/l1-22/l1-22-w5.webp", // 鸡蛋 (jīdàn) — trứng gà
  "l1-22-w6": "/images/vocab/l1-22/l1-22-w6.webp", // 好吃 (hǎochī) — ngon
  "l1-22-w7": "/images/vocab/l1-22/l1-22-w7.webp", // 菜单 (càidān) — thực đơn
  // l1-23 — Lời mời
  "l1-23-w1": "/images/vocab/l1-23/l1-23-w1.webp", // 请 (qǐng) — mời, xin
  "l1-23-w2": "/images/vocab/l1-23/l1-23-w2.webp", // 来 (lái) — đến
  "l1-23-w3": "/images/vocab/l1-23/l1-23-w3.webp", // 有空 (yǒu kòng) — rảnh
  "l1-23-w4": "/images/vocab/l1-23/l1-23-w4.webp", // 时间 (shíjiān) — thời gian
  "l1-23-w5": "/images/vocab/l1-23/l1-23-w5.webp", // 可以 (kěyǐ) — có thể, được
  "l1-23-w6": "/images/vocab/l1-23/l1-23-w6.webp", // 等 (děng) — đợi
  "l1-23-w7": "/images/vocab/l1-23/l1-23-w7.webp", // 今晚 (jīnwǎn) — tối nay
  // l1-24 — Nói về học tập
  "l1-24-w1": "/images/vocab/l1-24/l1-24-w1.webp", // 学校 (xuéxiào) — trường học
  "l1-24-w2": "/images/vocab/l1-24/l1-24-w2.webp", // 书 (shū) — sách
  "l1-24-w3": "/images/vocab/l1-24/l1-24-w3.webp", // 汉字 (hànzì) — chữ Hán
  "l1-24-w4": "/images/vocab/l1-24/l1-24-w4.webp", // 拼音 (pīnyīn) — phiên âm
  "l1-24-w5": "/images/vocab/l1-24/l1-24-w5.webp", // 写 (xiě) — viết
  "l1-24-w6": "/images/vocab/l1-24/l1-24-w6.webp", // 读 (dú) — đọc
  "l1-24-w7": "/images/vocab/l1-24/l1-24-w7.webp", // 生词 (shēngcí) — từ mới
  // l2-01 — Bạn mới
  "l2-01-w1": "/images/vocab/l2-01/l2-01-w1.webp", // 新 (xīn) — mới
  "l2-01-w2": "/images/vocab/l2-01/l2-01-w2.webp", // 同学 (tóngxué) — bạn học
  "l2-01-w3": "/images/vocab/l2-01/l2-01-w3.webp", // 班 (bān) — lớp
  "l2-01-w4": "/images/vocab/l2-01/l2-01-w4.webp", // 从 (cóng) — từ
  "l2-01-w5": "/images/vocab/l2-01/l2-01-w5.webp", // 城市 (chéngshì) — thành phố
  "l2-01-w6": "/images/vocab/l2-01/l2-01-w6.webp", // 电话 (diànhuà) — điện thoại
  "l2-01-w7": "/images/vocab/l2-01/l2-01-w7.webp", // 微信 (Wēixìn) — WeChat
  "l2-01-w8": "/images/vocab/l2-01/l2-01-w8.webp", // 以后 (yǐhòu) — sau này
  // l2-02 — Ăn trưa
  "l2-02-w1": "/images/vocab/l2-02/l2-02-w1.webp", // 午饭 (wǔfàn) — bữa trưa
  "l2-02-w2": "/images/vocab/l2-02/l2-02-w2.webp", // 食堂 (shítáng) — căn tin
  "l2-02-w3": "/images/vocab/l2-02/l2-02-w3.webp", // 碗 (wǎn) — bát
  "l2-02-w4": "/images/vocab/l2-02/l2-02-w4.webp", // 筷子 (kuàizi) — đũa
  "l2-02-w5": "/images/vocab/l2-02/l2-02-w5.webp", // 汤 (tāng) — canh
  "l2-02-w6": "/images/vocab/l2-02/l2-02-w6.webp", // 味道 (wèidào) — vị
  "l2-02-w7": "/images/vocab/l2-02/l2-02-w7.webp", // 辣 (là) — cay
  "l2-02-w8": "/images/vocab/l2-02/l2-02-w8.webp", // 甜 (tián) — ngọt
  // l2-03 — So sánh
  "l2-03-w1": "/images/vocab/l2-03/l2-03-w1.webp", // 比 (bǐ) — so với, hơn
  "l2-03-w2": "/images/vocab/l2-03/l2-03-w2.webp", // 更 (gèng) — càng, hơn nữa
  "l2-03-w3": "/images/vocab/l2-03/l2-03-w3.webp", // 最 (zuì) — nhất
  "l2-03-w4": "/images/vocab/l2-03/l2-03-w4.webp", // 高 (gāo) — cao
  "l2-03-w5": "/images/vocab/l2-03/l2-03-w5.webp", // 矮 (ǎi) — thấp
  "l2-03-w6": "/images/vocab/l2-03/l2-03-w6.webp", // 短 (duǎn) — ngắn
  "l2-03-w7": "/images/vocab/l2-03/l2-03-w7.webp", // 一样 (yíyàng) — giống nhau
  "l2-03-w8": "/images/vocab/l2-03/l2-03-w8.webp", // 差不多 (chàbuduō) — gần như, xấp xỉ
  // l2-04 — Bắt kịp chuyến bay
  "l2-04-w1": "/images/vocab/l2-04/l2-04-w1.webp", // 赶 (gǎn) — đi cho kịp
  "l2-04-w2": "/images/vocab/l2-04/l2-04-w2.webp", // 航班 (hángbān) — chuyến bay
  "l2-04-w3": "/images/vocab/l2-04/l2-04-w3.webp", // 登机牌 (dēngjīpái) — thẻ lên máy bay
  "l2-04-w4": "/images/vocab/l2-04/l2-04-w4.webp", // 行李 (xíngli) — hành lý
  "l2-04-w5": "/images/vocab/l2-04/l2-04-w5.webp", // 护照 (hùzhào) — hộ chiếu
  "l2-04-w6": "/images/vocab/l2-04/l2-04-w6.webp", // 安检 (ānjiǎn) — kiểm tra an ninh
  "l2-04-w7": "/images/vocab/l2-04/l2-04-w7.webp", // 起飞 (qǐfēi) — cất cánh
  "l2-04-w8": "/images/vocab/l2-04/l2-04-w8.webp", // 着急 (zháojí) — sốt ruột, lo lắng
  // l2-05 — Phương thức đi lại
  "l2-05-w1": "/images/vocab/l2-05/l2-05-w1.webp", // 地铁 (dìtiě) — tàu điện ngầm
  "l2-05-w2": "/images/vocab/l2-05/l2-05-w2.webp", // 公共汽车 (gōnggòng qìchē) — xe buýt
  "l2-05-w3": "/images/vocab/l2-05/l2-05-w3.webp", // 自行车 (zìxíngchē) — xe đạp
  "l2-05-w4": "/images/vocab/l2-05/l2-05-w4.webp", // 开车 (kāichē) — lái xe
  "l2-05-w5": "/images/vocab/l2-05/l2-05-w5.webp", // 坐 (zuò) — ngồi; đi (xe, tàu)
  "l2-05-w6": "/images/vocab/l2-05/l2-05-w6.webp", // 方便 (fāngbiàn) — tiện
  "l2-05-w7": "/images/vocab/l2-05/l2-05-w7.webp", // 快 (kuài) — nhanh
  "l2-05-w8": "/images/vocab/l2-05/l2-05-w8.webp", // 慢 (màn) — chậm
  // l2-06 — Hỏi đường
  "l2-06-w1": "/images/vocab/l2-06/l2-06-w1.webp", // 往 (wǎng) — về phía
  "l2-06-w2": "/images/vocab/l2-06/l2-06-w2.webp", // 左 (zuǒ) — trái
  "l2-06-w3": "/images/vocab/l2-06/l2-06-w3.webp", // 右 (yòu) — phải
  "l2-06-w4": "/images/vocab/l2-06/l2-06-w4.webp", // 拐 (guǎi) — rẽ
  "l2-06-w5": "/images/vocab/l2-06/l2-06-w5.webp", // 一直 (yìzhí) — thẳng; luôn luôn
  "l2-06-w6": "/images/vocab/l2-06/l2-06-w6.webp", // 路口 (lùkǒu) — ngã tư, giao lộ
  "l2-06-w7": "/images/vocab/l2-06/l2-06-w7.webp", // 远 (yuǎn) — xa
  "l2-06-w8": "/images/vocab/l2-06/l2-06-w8.webp", // 对面 (duìmiàn) — đối diện
  // l2-07 — Tại siêu thị
  "l2-07-w1": "/images/vocab/l2-07/l2-07-w1.webp", // 超市 (chāoshì) — siêu thị
  "l2-07-w2": "/images/vocab/l2-07/l2-07-w2.webp", // 牛奶 (niúnǎi) — sữa
  "l2-07-w3": "/images/vocab/l2-07/l2-07-w3.webp", // 面包 (miànbāo) — bánh mì
  "l2-07-w4": "/images/vocab/l2-07/l2-07-w4.webp", // 袋子 (dàizi) — túi
  "l2-07-w5": "/images/vocab/l2-07/l2-07-w5.webp", // 打折 (dǎzhé) — giảm giá
  "l2-07-w6": "/images/vocab/l2-07/l2-07-w6.webp", // 一共 (yígòng) — tổng cộng
  "l2-07-w7": "/images/vocab/l2-07/l2-07-w7.webp", // 付款 (fùkuǎn) — thanh toán
  "l2-07-w8": "/images/vocab/l2-07/l2-07-w8.webp", // 需要 (xūyào) — cần
  // l2-08 — Làm bài tập
  "l2-08-w1": "/images/vocab/l2-08/l2-08-w1.webp", // 作业 (zuòyè) — bài tập (về nhà)
  "l2-08-w2": "/images/vocab/l2-08/l2-08-w2.webp", // 题 (tí) — câu, đề bài
  "l2-08-w3": "/images/vocab/l2-08/l2-08-w3.webp", // 对 (duì) — đúng
  "l2-08-w4": "/images/vocab/l2-08/l2-08-w4.webp", // 错 (cuò) — sai
  "l2-08-w5": "/images/vocab/l2-08/l2-08-w5.webp", // 懂 (dǒng) — hiểu
  "l2-08-w6": "/images/vocab/l2-08/l2-08-w6.webp", // 答案 (dá'àn) — đáp án
  "l2-08-w7": "/images/vocab/l2-08/l2-08-w7.webp", // 考试 (kǎoshì) — kỳ thi, bài thi
  "l2-08-w8": "/images/vocab/l2-08/l2-08-w8.webp", // 复习 (fùxí) — ôn tập
  // l2-09 — Mua quần áo
  "l2-09-w1": "/images/vocab/l2-09/l2-09-w1.webp", // 衣服 (yīfu) — quần áo
  "l2-09-w2": "/images/vocab/l2-09/l2-09-w2.webp", // 裤子 (kùzi) — quần
  "l2-09-w3": "/images/vocab/l2-09/l2-09-w3.webp", // 衬衫 (chènshān) — áo sơ mi
  "l2-09-w4": "/images/vocab/l2-09/l2-09-w4.webp", // 鞋子 (xiézi) — giày
  "l2-09-w5": "/images/vocab/l2-09/l2-09-w5.webp", // 件 (jiàn) — chiếc
  "l2-09-w6": "/images/vocab/l2-09/l2-09-w6.webp", // 双 (shuāng) — đôi
  "l2-09-w7": "/images/vocab/l2-09/l2-09-w7.webp", // 试 (shì) — thử
  "l2-09-w8": "/images/vocab/l2-09/l2-09-w8.webp", // 颜色 (yánsè) — màu
  // l2-10 — Bạn đang làm gì
  "l2-10-w1": "/images/vocab/l2-10/l2-10-w1.webp", // 正在 (zhèngzài) — đang
  "l2-10-w2": "/images/vocab/l2-10/l2-10-w2.webp", // 看 (kàn) — xem
  "l2-10-w3": "/images/vocab/l2-10/l2-10-w3.webp", // 电视 (diànshì) — tivi
  "l2-10-w4": "/images/vocab/l2-10/l2-10-w4.webp", // 听 (tīng) — nghe
  "l2-10-w5": "/images/vocab/l2-10/l2-10-w5.webp", // 音乐 (yīnyuè) — nhạc
  "l2-10-w6": "/images/vocab/l2-10/l2-10-w6.webp", // 打电话 (dǎ diànhuà) — gọi điện
  "l2-10-w7": "/images/vocab/l2-10/l2-10-w7.webp", // 洗澡 (xǐzǎo) — tắm
  "l2-10-w8": "/images/vocab/l2-10/l2-10-w8.webp", // 做饭 (zuòfàn) — nấu cơm
  // l2-11 — Cuộc sống cuối tuần
  "l2-11-w1": "/images/vocab/l2-11/l2-11-w1.webp", // 逛街 (guàngjiē) — đi dạo phố
  "l2-11-w2": "/images/vocab/l2-11/l2-11-w2.webp", // 爬山 (páshān) — leo núi
  "l2-11-w3": "/images/vocab/l2-11/l2-11-w3.webp", // 游泳 (yóuyǒng) — bơi
  "l2-11-w4": "/images/vocab/l2-11/l2-11-w4.webp", // 公园 (gōngyuán) — công viên
  "l2-11-w5": "/images/vocab/l2-11/l2-11-w5.webp", // 见面 (jiànmiàn) — gặp mặt
  "l2-11-w6": "/images/vocab/l2-11/l2-11-w6.webp", // 打算 (dǎsuàn) — định
  "l2-11-w7": "/images/vocab/l2-11/l2-11-w7.webp", // 运动 (yùndòng) — tập thể dục
  "l2-11-w8": "/images/vocab/l2-11/l2-11-w8.webp", // 拍照 (pāizhào) — chụp ảnh
  // l2-12 — Mặc gì
  "l2-12-w1": "/images/vocab/l2-12/l2-12-w1.webp", // 穿 (chuān) — mặc
  "l2-12-w2": "/images/vocab/l2-12/l2-12-w2.webp", // 戴 (dài) — đeo, đội
  "l2-12-w3": "/images/vocab/l2-12/l2-12-w3.webp", // 裙子 (qúnzi) — váy
  "l2-12-w4": "/images/vocab/l2-12/l2-12-w4.webp", // 外套 (wàitào) — áo khoác
  "l2-12-w5": "/images/vocab/l2-12/l2-12-w5.webp", // 帽子 (màozi) — mũ
  "l2-12-w6": "/images/vocab/l2-12/l2-12-w6.webp", // 眼镜 (yǎnjìng) — kính
  "l2-12-w7": "/images/vocab/l2-12/l2-12-w7.webp", // 围巾 (wéijīn) — khăn quàng
  "l2-12-w8": "/images/vocab/l2-12/l2-12-w8.webp", // 漂亮 (piàoliang) — đẹp
  // l2-13 — Check-in khách sạn
  "l2-13-w1": "/images/vocab/l2-13/l2-13-w1.webp", // 预订 (yùdìng) — đặt trước
  "l2-13-w2": "/images/vocab/l2-13/l2-13-w2.webp", // 入住 (rùzhù) — nhận phòng
  "l2-13-w3": "/images/vocab/l2-13/l2-13-w3.webp", // 退房 (tuìfáng) — trả phòng
  "l2-13-w4": "/images/vocab/l2-13/l2-13-w4.webp", // 身份证 (shēnfènzhèng) — thẻ căn cước
  "l2-13-w5": "/images/vocab/l2-13/l2-13-w5.webp", // 钥匙 (yàoshi) — chìa khóa
  "l2-13-w6": "/images/vocab/l2-13/l2-13-w6.webp", // 电梯 (diàntī) — thang máy
  "l2-13-w7": "/images/vocab/l2-13/l2-13-w7.webp", // 早餐 (zǎocān) — bữa sáng
  "l2-13-w8": "/images/vocab/l2-13/l2-13-w8.webp", // 前台 (qiántái) — lễ tân
  // l2-14 — Lên kế hoạch của 1 ngày
  "l2-14-w1": "/images/vocab/l2-14/l2-14-w1.webp", // 计划 (jìhuà) — kế hoạch
  "l2-14-w2": "/images/vocab/l2-14/l2-14-w2.webp", // 先 (xiān) — trước
  "l2-14-w3": "/images/vocab/l2-14/l2-14-w3.webp", // 然后 (ránhòu) — sau đó
  "l2-14-w4": "/images/vocab/l2-14/l2-14-w4.webp", // 最后 (zuìhòu) — cuối cùng
  "l2-14-w5": "/images/vocab/l2-14/l2-14-w5.webp", // 会议 (huìyì) — cuộc họp
  "l2-14-w6": "/images/vocab/l2-14/l2-14-w6.webp", // 开始 (kāishǐ) — bắt đầu
  "l2-14-w7": "/images/vocab/l2-14/l2-14-w7.webp", // 结束 (jiéshù) — kết thúc
  "l2-14-w8": "/images/vocab/l2-14/l2-14-w8.webp", // 下班 (xiàbān) — tan làm
  // l2-15 — Sức khỏe
  "l2-15-w1": "/images/vocab/l2-15/l2-15-w1.webp", // 感冒 (gǎnmào) — bị cảm
  "l2-15-w2": "/images/vocab/l2-15/l2-15-w2.webp", // 发烧 (fāshāo) — sốt
  "l2-15-w3": "/images/vocab/l2-15/l2-15-w3.webp", // 咳嗽 (késou) — ho
  "l2-15-w4": "/images/vocab/l2-15/l2-15-w4.webp", // 头疼 (tóuténg) — đau đầu
  "l2-15-w5": "/images/vocab/l2-15/l2-15-w5.webp", // 请假 (qǐngjià) — xin nghỉ
  "l2-15-w6": "/images/vocab/l2-15/l2-15-w6.webp", // 严重 (yánzhòng) — nặng, nghiêm trọng
  "l2-15-w7": "/images/vocab/l2-15/l2-15-w7.webp", // 注意 (zhùyì) — chú ý
  "l2-15-w8": "/images/vocab/l2-15/l2-15-w8.webp", // 保重 (bǎozhòng) — giữ gìn sức khỏe
  // l2-16 — Đưa ra yêu cầu
  "l2-16-w1": "/images/vocab/l2-16/l2-16-w1.webp", // 帮忙 (bāngmáng) — giúp một tay
  "l2-16-w2": "/images/vocab/l2-16/l2-16-w2.webp", // 借 (jiè) — mượn, cho mượn
  "l2-16-w3": "/images/vocab/l2-16/l2-16-w3.webp", // 用 (yòng) — dùng
  "l2-16-w4": "/images/vocab/l2-16/l2-16-w4.webp", // 麻烦 (máfan) — làm phiền
  "l2-16-w5": "/images/vocab/l2-16/l2-16-w5.webp", // 不客气 (bú kèqi) — không có gì
  "l2-16-w6": "/images/vocab/l2-16/l2-16-w6.webp", // 请问 (qǐngwèn) — xin hỏi
  "l2-16-w7": "/images/vocab/l2-16/l2-16-w7.webp", // 能不能 (néng bu néng) — có thể … không
  "l2-16-w8": "/images/vocab/l2-16/l2-16-w8.webp", // 当然 (dāngrán) — đương nhiên
  // l2-17 — Ở khách sạn
  "l2-17-w1": "/images/vocab/l2-17/l2-17-w1.webp", // 空调 (kōngtiáo) — điều hòa
  "l2-17-w2": "/images/vocab/l2-17/l2-17-w2.webp", // 毛巾 (máojīn) — khăn
  "l2-17-w3": "/images/vocab/l2-17/l2-17-w3.webp", // 热水 (rè shuǐ) — nước nóng
  "l2-17-w4": "/images/vocab/l2-17/l2-17-w4.webp", // 坏 (huài) — hỏng
  "l2-17-w5": "/images/vocab/l2-17/l2-17-w5.webp", // 修理 (xiūlǐ) — sửa
  "l2-17-w6": "/images/vocab/l2-17/l2-17-w6.webp", // 问题 (wèntí) — vấn đề, câu hỏi
  "l2-17-w7": "/images/vocab/l2-17/l2-17-w7.webp", // 枕头 (zhěntou) — gối
  "l2-17-w8": "/images/vocab/l2-17/l2-17-w8.webp", // 服务 (fúwù) — dịch vụ
  // l2-18 — Lên kế hoạch cho sinh nhật
  "l2-18-w1": "/images/vocab/l2-18/l2-18-w1.webp", // 蛋糕 (dàngāo) — bánh kem
  "l2-18-w2": "/images/vocab/l2-18/l2-18-w2.webp", // 礼物 (lǐwù) — quà
  "l2-18-w3": "/images/vocab/l2-18/l2-18-w3.webp", // 派对 (pàiduì) — bữa tiệc
  "l2-18-w4": "/images/vocab/l2-18/l2-18-w4.webp", // 唱歌 (chànggē) — hát
  "l2-18-w5": "/images/vocab/l2-18/l2-18-w5.webp", // 蜡烛 (làzhú) — nến
  "l2-18-w6": "/images/vocab/l2-18/l2-18-w6.webp", // 愿望 (yuànwàng) — điều ước
  "l2-18-w7": "/images/vocab/l2-18/l2-18-w7.webp", // 惊喜 (jīngxǐ) — bất ngờ vui
  "l2-18-w8": "/images/vocab/l2-18/l2-18-w8.webp", // 邀请 (yāoqǐng) — mời
  // l2-19 — Thay đổi kế hoạch
  "l2-19-w1": "/images/vocab/l2-19/l2-19-w1.webp", // 取消 (qǔxiāo) — hủy
  "l2-19-w2": "/images/vocab/l2-19/l2-19-w2.webp", // 推迟 (tuīchí) — hoãn
  "l2-19-w3": "/images/vocab/l2-19/l2-19-w3.webp", // 因为 (yīnwèi) — vì
  "l2-19-w4": "/images/vocab/l2-19/l2-19-w4.webp", // 所以 (suǒyǐ) — cho nên
  "l2-19-w5": "/images/vocab/l2-19/l2-19-w5.webp", // 不好意思 (bù hǎoyìsi) — ngại quá, xin lỗi
  "l2-19-w6": "/images/vocab/l2-19/l2-19-w6.webp", // 下次 (xià cì) — lần sau
  "l2-19-w7": "/images/vocab/l2-19/l2-19-w7.webp", // 有事 (yǒu shì) — có việc
  "l2-19-w8": "/images/vocab/l2-19/l2-19-w8.webp", // 改天 (gǎitiān) — hôm khác
  // l2-20 — Kế hoạch du lịch
  "l2-20-w1": "/images/vocab/l2-20/l2-20-w1.webp", // 旅游 (lǚyóu) — du lịch
  "l2-20-w2": "/images/vocab/l2-20/l2-20-w2.webp", // 景点 (jǐngdiǎn) — điểm tham quan
  "l2-20-w3": "/images/vocab/l2-20/l2-20-w3.webp", // 门票 (ménpiào) — vé vào cửa
  "l2-20-w4": "/images/vocab/l2-20/l2-20-w4.webp", // 导游 (dǎoyóu) — hướng dẫn viên
  "l2-20-w5": "/images/vocab/l2-20/l2-20-w5.webp", // 出发 (chūfā) — khởi hành
  "l2-20-w6": "/images/vocab/l2-20/l2-20-w6.webp", // 好玩 (hǎowán) — vui, hay
  "l2-20-w7": "/images/vocab/l2-20/l2-20-w7.webp", // 行程 (xíngchéng) — lịch trình
  "l2-20-w8": "/images/vocab/l2-20/l2-20-w8.webp", // 推荐 (tuījiàn) — giới thiệu, gợi ý
  // l2-21 — Trạng thái của sự vật
  "l2-21-w1": "/images/vocab/l2-21/l2-21-w1.webp", // 开 (kāi) — mở
  "l2-21-w2": "/images/vocab/l2-21/l2-21-w2.webp", // 关 (guān) — đóng, tắt
  "l2-21-w3": "/images/vocab/l2-21/l2-21-w3.webp", // 亮 (liàng) — sáng
  "l2-21-w4": "/images/vocab/l2-21/l2-21-w4.webp", // 暗 (àn) — tối
  "l2-21-w5": "/images/vocab/l2-21/l2-21-w5.webp", // 干净 (gānjìng) — sạch
  "l2-21-w6": "/images/vocab/l2-21/l2-21-w6.webp", // 脏 (zāng) — bẩn
  "l2-21-w7": "/images/vocab/l2-21/l2-21-w7.webp", // 旧 (jiù) — cũ
  "l2-21-w8": "/images/vocab/l2-21/l2-21-w8.webp", // 满 (mǎn) — đầy
  "l2-21-w9": "/images/vocab/l2-21/l2-21-w9.webp", // 空 (kōng) — trống
  "l2-21-w10": "/images/vocab/l2-21/l2-21-w10.webp", // 完 (wán) — xong
  "l2-21-w11": "/images/vocab/l2-21/l2-21-w11.webp", // 丢 (diū) — làm mất
  "l2-21-w12": "/images/vocab/l2-21/l2-21-w12.webp", // 找到 (zhǎodào) — tìm thấy
  // l2-22 — Đi muộn
  "l2-22-w1": "/images/vocab/l2-22/l2-22-w1.webp", // 迟到 (chídào) — đến muộn
  "l2-22-w2": "/images/vocab/l2-22/l2-22-w2.webp", // 对不起 (duìbuqǐ) — xin lỗi
  "l2-22-w3": "/images/vocab/l2-22/l2-22-w3.webp", // 堵车 (dǔchē) — kẹt xe
  "l2-22-w4": "/images/vocab/l2-22/l2-22-w4.webp", // 闹钟 (nàozhōng) — chuông báo thức
  "l2-22-w5": "/images/vocab/l2-22/l2-22-w5.webp", // 起晚 (qǐ wǎn) — dậy muộn
  "l2-22-w6": "/images/vocab/l2-22/l2-22-w6.webp", // 抱歉 (bàoqiàn) — xin lỗi
  "l2-22-w7": "/images/vocab/l2-22/l2-22-w7.webp", // 马上 (mǎshàng) — ngay
  "l2-22-w8": "/images/vocab/l2-22/l2-22-w8.webp", // 一会儿 (yíhuìr) — một lát
  "l2-22-w9": "/images/vocab/l2-22/l2-22-w9.webp", // 路上 (lùshang) — trên đường
  "l2-22-w10": "/images/vocab/l2-22/l2-22-w10.webp", // 耽误 (dānwu) — làm lỡ
  "l2-22-w11": "/images/vocab/l2-22/l2-22-w11.webp", // 理解 (lǐjiě) — thông cảm
  "l2-22-w12": "/images/vocab/l2-22/l2-22-w12.webp", // 原谅 (yuánliàng) — tha thứ
  // l2-23 — Trải nghiệm du lịch
  "l2-23-w1": "/images/vocab/l2-23/l2-23-w1.webp", // 风景 (fēngjǐng) — phong cảnh
  "l2-23-w2": "/images/vocab/l2-23/l2-23-w2.webp", // 累 (lèi) — mệt
  "l2-23-w3": "/images/vocab/l2-23/l2-23-w3.webp", // 开心 (kāixīn) — vui
  "l2-23-w4": "/images/vocab/l2-23/l2-23-w4.webp", // 照片 (zhàopiàn) — ảnh
  "l2-23-w5": "/images/vocab/l2-23/l2-23-w5.webp", // 记得 (jìde) — nhớ
  "l2-23-w6": "/images/vocab/l2-23/l2-23-w6.webp", // 值得 (zhídé) — đáng
  "l2-23-w7": "/images/vocab/l2-23/l2-23-w7.webp", // 体验 (tǐyàn) — trải nghiệm
  "l2-23-w8": "/images/vocab/l2-23/l2-23-w8.webp", // 当地 (dāngdì) — địa phương
  "l2-23-w9": "/images/vocab/l2-23/l2-23-w9.webp", // 特色 (tèsè) — nét riêng
  "l2-23-w10": "/images/vocab/l2-23/l2-23-w10.webp", // 再来 (zài lái) — đến nữa
  "l2-23-w11": "/images/vocab/l2-23/l2-23-w11.webp", // 分享 (fēnxiǎng) — chia sẻ
  "l2-23-w12": "/images/vocab/l2-23/l2-23-w12.webp", // 印象 (yìnxiàng) — ấn tượng
  // l2-24 — Nói chuyện
  "l2-24-w1": "/images/vocab/l2-24/l2-24-w1.webp", // 觉得 (juéde) — thấy, cảm thấy
  "l2-24-w2": "/images/vocab/l2-24/l2-24-w2.webp", // 同意 (tóngyì) — đồng ý
  "l2-24-w3": "/images/vocab/l2-24/l2-24-w3.webp", // 反对 (fǎnduì) — phản đối
  "l2-24-w4": "/images/vocab/l2-24/l2-24-w4.webp", // 其实 (qíshí) — thực ra
  "l2-24-w5": "/images/vocab/l2-24/l2-24-w5.webp", // 可能 (kěnéng) — có thể
  "l2-24-w6": "/images/vocab/l2-24/l2-24-w6.webp", // 应该 (yīnggāi) — nên
  "l2-24-w7": "/images/vocab/l2-24/l2-24-w7.webp", // 听说 (tīngshuō) — nghe nói
  "l2-24-w8": "/images/vocab/l2-24/l2-24-w8.webp", // 告诉 (gàosu) — nói cho biết
  "l2-24-w9": "/images/vocab/l2-24/l2-24-w9.webp", // 聊天 (liáotiān) — trò chuyện
  "l2-24-w10": "/images/vocab/l2-24/l2-24-w10.webp", // 话题 (huàtí) — chủ đề
  "l2-24-w11": "/images/vocab/l2-24/l2-24-w11.webp", // 看法 (kànfǎ) — cách nhìn
  "l2-24-w12": "/images/vocab/l2-24/l2-24-w12.webp", // 交流 (jiāoliú) — trao đổi
};

export function vocabPhoto(word: { id: string } | string | null | undefined): string | null {
  if (!word) return null;
  const id = typeof word === "string" ? word : word.id;
  return VOCAB_PHOTOS[id] ?? null;
}
