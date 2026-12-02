/** Twemoji filename for a word. Concrete words get the thing; abstract words get the nearest picture. */
const EXACT = {
  电话: "1f4de", 手机: "1f4f1", 水: "1f4a7", 茶: "1f375", 咖啡: "2615",
  合住: "1f3e0", 乒乓球: "1f3d3", 明星: "1f31f", 球拍: "1f3d3",
  苹果: "1f34e", 香蕉: "1f34c", 西瓜: "1f349", 葡萄: "1f347", 草莓: "1f353",
  橙子: "1f34a", 芒果: "1f96d", 桃子: "1f351", 梨: "1f350", 水果: "1f34f",
  狗: "1f436", 猫: "1f431", 大熊猫: "1f43c", 鱼: "1f41f", 宠物: "1f43e",
  飞机: "2708", 出租车: "1f695", 地铁: "1f687", 公共汽车: "1f68c", 自行车: "1f6b2",
  汽车: "1f697", 电动车: "1f6f5", 货车: "1f69a", 书: "1f4d6", 学校: "1f3eb",
  医院: "1f3e5", 家: "1f3e0", 老师: "1f3eb", 学生: "1f393", 医生: "1f3e5", 护士: "1f489",
  爸爸: "1f468", 妈妈: "1f469", 孩子: "1f9d2", 儿子: "1f466", 女儿: "1f467",
  爷爷: "1f474", 奶奶: "1f475", 哥哥: "1f468", 姐姐: "1f469", 弟弟: "1f466", 妹妹: "1f467",
  我: "1f9d1", 你: "1f64b", 他: "1f468", 她: "1f469", 妈: "1f469", 马: "1f40e",
  米饭: "1f35a", 面条: "1f35c", 鸡蛋: "1f373", 面包: "1f35e", 牛奶: "1f95b",
  蛋糕: "1f382", 巧克力: "1f36b", 啤酒: "1f37a", 果汁: "1f9c3",
  钱: "1f4b0", 钱包: "1f45b", 地图: "1f5fa", 钥匙: "1f511", 票: "1f3ab",
  雨: "1f327", 风: "1f32c", 时间: "23f0", 闹钟: "23f0", 今天: "1f4c5", 生日: "1f382",
  电影: "1f3ac", 音乐: "1f3b5", 电视: "1f4fa", 电脑: "1f4bb", 照片: "1f4f7",
  花: "1f338", 鲜花: "1f490", 中国: "1f1e8-1f1f3", 越南: "1f1fb-1f1f3", 美国: "1f1fa-1f1f8",
  衣服: "1f455", 裤子: "1f456", 裙子: "1f457", 鞋子: "1f45f", 帽子: "1f9e2",
  眼镜: "1f453", 围巾: "1f9e3", 药: "1f48a", 口罩: "1f637", 床: "1f6cf",
  沙发: "1f6cb", 笔: "270f", 火: "1f525", 灯: "1f4a1", 门: "1f6aa",
  身高: "1f4cf", 体重: "2696", 米: "1f4cf", 厘米: "1f4cf", 公斤: "2696",
  麻: "1f33f", 骂: "1f624",
  叫: "1f4e3", 名字: "1f4db", 是: "2705", 什么: "2753", 做: "1f6e0",
  哪: "1f9ed", 会: "1f44d", 说: "1f5e3", 汉语: "1f1e8-1f1f3", 英语: "1f1ec-1f1e7",
  一点儿: "1f90f", 不: "274c", 昨天: "1f4c6", 岁: "1f382", 多大: "1f522", 祝: "1f389",
  星期: "1f5d3", 想: "1f4ad", 去: "1f6b6", 一起: "1f46b", 分: "23f1", 半: "1f55b",
  分钟: "23f1", 小时: "1f552", 早上: "1f305", 中午: "2600", 下午: "1f307", 晚上: "1f319",
  起床: "23f0", 睡觉: "1f634", 喝: "1f964", 杯: "1f964", 要: "1f64c", 斤: "2696",
  在: "1f4cd", 上: "2b06", 下: "2b07", 里: "1f4e6", 前面: "27a1", 后面: "2b05", 旁边: "1f91d",
  小: "1f476", 喜欢: "2764", 和: "2795", 住: "1f3e0", 这: "1f449", 那: "1f448",
  多少: "2753", 块: "1f4b5", 贵: "1f4b8", 便宜: "1f4b0", 身体: "1f9cd", 怎么样: "1f914",
  认识: "1f91d", 再见: "1f44b", 欢迎: "1f64f", 介绍: "1f465", 忙: "1f4a5", 出差: "1f9f3",
  哪里: "1f4cd", 司机: "1f698", 路: "1f6e3", 请: "1f64f", 来: "1f6b6", 有空: "1f4c5",
};

const TOKENS = [
  ["điện thoại", "1f4de"], ["số điện", "1f4de"], ["wechat", "1f4ac"],
  ["nước", "1f4a7"], ["sông", "1f30a"], ["mưa", "1f327"], ["trà", "1f375"],
  ["cà phê", "2615"], ["bia", "1f37a"], ["rượu", "1f377"], ["sữa", "1f95b"],
  ["cơm", "1f35a"], ["mì", "1f35c"], ["bánh", "1f370"], ["quả", "1f34e"],
  ["thịt", "1f356"], ["rau", "1f966"], ["cá", "1f41f"], ["trứng", "1f373"],
  ["nhà hàng", "1f37d"], ["ăn", "1f37d"], ["bếp", "1f373"],
  ["chó", "1f436"], ["mèo", "1f431"], ["gấu", "1f43c"], ["thú", "1f43e"],
  ["máy bay", "2708"], ["tàu", "1f682"], ["xe", "1f697"], ["taxi", "1f695"],
  ["buýt", "1f68c"], ["đạp", "1f6b2"], ["sân bay", "1f6eb"], ["bản đồ", "1f5fa"],
  ["sách", "1f4d6"], ["trường", "1f3eb"], ["học", "1f4da"], ["chữ", "1f4dd"],
  ["viết", "270f"], ["đọc", "1f4d6"], ["thi", "1f4dd"], ["giáo", "1f3eb"],
  ["bệnh", "1f912"], ["bác sĩ", "1f3e5"], ["thuốc", "1f48a"], ["đau", "1f915"],
  ["nhà", "1f3e0"], ["phòng", "1f6cf"], ["cửa", "1f6aa"], ["giường", "1f6cf"],
  ["tiền", "1f4b0"], ["giá", "1f4b0"], ["mua", "1f6d2"], ["bán", "1f6d2"],
  ["lương", "1f4b0"], ["ngân", "1f3e6"], ["ví", "1f45b"],
  ["giờ", "1f550"], ["ngày", "1f4c5"], ["tháng", "1f4c6"], ["năm", "1f4c5"],
  ["tuần", "1f4c5"], ["lịch", "1f4c5"], ["sinh nhật", "1f382"],
  ["nắng", "2600"], ["gió", "1f32c"], ["lạnh", "1f976"], ["nóng", "1f525"],
  ["tuyết", "2744"], ["mùa", "1f324"],
  ["phim", "1f3ac"], ["nhạc", "1f3b5"], ["ảnh", "1f4f7"], ["tivi", "1f4fa"],
  ["máy tính", "1f4bb"], ["mạng", "1f310"],
  ["gia đình", "1f46a"], ["bố", "1f468"], ["mẹ", "1f469"], ["ông", "1f474"],
  ["bà", "1f475"], ["vợ", "1f469"], ["chồng", "1f468"], ["con", "1f9d2"],
  ["bạn", "1f91d"], ["người", "1f9d1"], ["khách", "1f9d1"], ["đồng nghiệp", "1f4bc"],
  ["công việc", "1f4bc"], ["công ty", "1f3e2"], ["văn phòng", "1f4bc"],
  ["họp", "1f4ca"], ["dự án", "1f4ca"], ["nghề", "1f4bc"],
  ["du lịch", "1f9ed"], ["khách sạn", "1f3e8"], ["vé", "1f3ab"], ["hành lý", "1f9f3"],
  ["thành phố", "1f3d9"], ["quần", "1f456"], ["áo", "1f455"], ["giày", "1f45f"],
  ["mũ", "1f9e2"], ["kính", "1f453"], ["váy", "1f457"],
  ["vui", "1f60a"], ["buồn", "1f622"], ["yêu", "2764"], ["nghĩ", "1f4ad"],
  ["nói", "1f5e3"], ["hỏi", "2753"], ["chuyện", "1f5e3"],
  ["điểm", "1f4ca"], ["bảng", "1f4ca"], ["thứ hạng", "1f3c6"],
  ["bóng", "26bd"], ["chạy", "1f3c3"], ["bơi", "1f3ca"], ["tập", "1f3cb"],
  ["cây", "1f333"], ["hoa", "1f338"], ["núi", "1f3d4"], ["rừng", "1f332"],
  ["quà", "1f381"], ["tiệc", "1f389"], ["hát", "1f3a4"],
  ["khóa", "1f512"], ["chìa", "1f511"], ["mất", "1f50d"], ["tìm", "1f50d"],
  ["cảnh sát", "1f693"], ["tai nạn", "1f6a8"], ["đèn", "1f6a6"], ["phạt", "1f4b8"],
  ["tin", "1f4f0"], ["báo", "1f4f0"], ["bằng", "1f393"], ["chứng chỉ", "1f4c4"],
  ["cảm thấy", "1f4ad"], ["ý kiến", "1f4ad"], ["tôi", "1f9d1"],
];

const GENERIC = "1f4ac";
const HINTS = [
  "2728", "1f31f", "1f4a1", "1f9e0", "1f3af", "1f9ed", "1f50d", "1f4cc", "1f4cd", "1f6a9",
  "1f3c6", "1f947", "1f3b5", "1f3a4", "1f3ac", "1f4f7", "1f4fa", "1f4bb", "1f4f1", "1f4e2",
  "1f4e3", "1f4dd", "1f4da", "1f4c4", "1f4c5", "1f4c6", "1f5d3", "23f0", "23f1", "1f550",
  "1f305", "1f307", "1f319", "2600", "1f324", "1f327", "2744", "1f32c", "1f525", "1f976",
  "1f9f3", "1f6eb", "1f682", "1f68c", "1f695", "1f697", "1f6b2", "1f6b6", "1f3e0", "1f3e2",
  "1f3e5", "1f3e6", "1f3e8", "1f3eb", "1f6aa", "1f6cf", "1f373", "1f37d", "1f35a", "1f35c",
  "1f34e", "1f34c", "1f349", "1f353", "1f436", "1f431", "1f43e", "1f41f", "1f468", "1f469",
  "1f9d1", "1f9d2", "1f466", "1f467", "1f474", "1f475", "1f91d", "1f44b", "1f44d", "1f64f",
  "2764", "1f60a", "1f622", "1f624", "1f914", "1f4ad", "2753", "2705", "274c", "1f389",
  "1f381", "1f4b0", "1f4b5", "1f4b8", "1f6d2", "1f3ab", "1f4b3", "2696", "1f4cf", "1f522",
];

function tokens(text) {
  return text
    .toLowerCase()
    .split(/[^a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]+/i)
    .filter(Boolean);
}

export function pictureFor(hanzi, meaning = "") {
  if (EXACT[hanzi]) return EXACT[hanzi];
  const words = tokens(`${hanzi} ${meaning}`);
  const sorted = [...TOKENS].sort((a, b) => b[0].length - a[0].length);
  for (const [phrase, code] of sorted) {
    const parts = tokens(phrase);
    if (parts.length === 1) {
      if (words.includes(parts[0])) return code;
    } else if (parts.every((part) => words.includes(part))) {
      return code;
    }
  }
  let hash = 0;
  for (const char of hanzi) hash = (hash * 33 + char.codePointAt(0)) >>> 0;
  return HINTS[hash % HINTS.length] ?? "2728";
}

export function distinctPictures(words) {
  const used = new Set();
  let cursor = 0;
  for (const word of words) {
    let image = word.image;
    if (!image || image === GENERIC || used.has(image)) {
      while (HINTS[cursor % HINTS.length] === GENERIC || used.has(HINTS[cursor % HINTS.length])) cursor += 1;
      image = HINTS[cursor % HINTS.length];
      cursor += 1;
    }
    used.add(image);
    word.image = image;
  }
}
