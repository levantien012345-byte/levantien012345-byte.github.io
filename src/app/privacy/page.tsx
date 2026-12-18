"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale } from "@/i18n/locale";

type Lang = "vi" | "en" | "th";

const COPY: Record<Lang, { title: string; updated: string; body: string[] }> = {
  vi: {
    title: "Chính sách quyền riêng tư",
    updated: "Cập nhật: 11 tháng 12 năm 2026",
    body: [
      "Chinese SayHi là ứng dụng học tiếng Trung của Lê Văn Tiên. Bản phát hành này gồm cấp 1 đến cấp 7.",
      "Micro. Khi bạn luyện nói, máy nhận giọng bằng Web Speech API của trình duyệt (SpeechRecognition trên iOS Safari và Chrome). Âm thanh được xử lý trên thiết bị hoặc bởi dịch vụ nhận dạng giọng nói của chính trình duyệt / hệ điều hành. Chinese SayHi không tải âm thanh luyện nói lên máy chủ và không lưu bản ghi âm.",
      "Dữ liệu trên máy. Tiến độ học, điểm, xu, quốc gia và ngôn ngữ giao diện được lưu trên chính thiết bị. Không cần đăng ký tài khoản. Nếu bạn chọn ảnh từ thư viện làm ảnh đại diện, ứng dụng chỉ thu nhỏ ảnh đó và lưu trên máy; khi bạn vào phòng trò chuyện, ảnh đại diện được gửi cho những người cùng phòng để hiển thị cạnh tên bạn.",
      "Phòng trò chuyện (người thật). Khi bạn vào phòng, ứng dụng đăng nhập ẩn danh bằng Google Firebase (Firebase Authentication, Realtime Database) với một mã ngẫu nhiên, không cần email hay số điện thoại. Máy chủ lưu tên hiển thị bạn chọn, tin nhắn trong phòng, quà tặng, lượt Thích và Theo dõi bạn bấm sau mỗi phòng, danh sách người bạn chặn và báo cáo vi phạm, để phòng hoạt động và để chúng tôi xem xét báo cáo. Giọng nói đi thẳng giữa các máy (WebRTC) và không được ghi lại; để kết nối, các máy trao đổi địa chỉ mạng (IP) với nhau và với máy chủ STUN công khai của Google và Cloudflare. Người khác trong phòng thấy tên hiển thị và tin nhắn của bạn và nghe giọng bạn khi bạn bật mic.",
      "Bạn bè, tin nhắn và Khoảnh khắc (người thật). Với cùng mã ẩn danh đó, máy chủ lưu tên hiển thị và ảnh đại diện của bạn, lời mời kết bạn, danh sách bạn bè, tin nhắn giữa bạn và từng người bạn (chỉ hai người đọc được), bài Khoảnh khắc bạn đăng (chữ và ảnh đã được thu nhỏ trên máy), lượt Thích và bình luận. Bạn chọn ai xem được mỗi bài: Chỉ mình tôi, Bạn bè hoặc Tất cả. Bạn đổi người xem hoặc xóa bài, bình luận và tin nhắn của mình bất cứ lúc nào; người bạn chặn không thấy bài của bạn và không nhắn tin được cho bạn.",
      "Quảng cáo. Nút \"Xem quảng cáo +1 xu\" dùng Google AdMob. Quảng cáo được yêu cầu ở chế độ không cá nhân hóa và ứng dụng không xin quyền theo dõi (App Tracking Transparency). Google có thể thu thập mã thiết bị và dữ liệu sử dụng quảng cáo theo chính sách của Google (policies.google.com/privacy). Ở khu vực EEA/Anh, bạn được hỏi đồng ý trước.",
      "Mua trong ứng dụng. Gói học (1 tháng, 1 năm, trọn đời; gói 1 tháng và 1 năm không tự gia hạn), hoa tặng và thêm 10 phút được thanh toán qua App Store. Thông tin gói học được lưu trên máy và đọc lại từ lịch sử mua của Apple ID khi bạn bấm Khôi phục giao dịch. Chinese SayHi không nhận số thẻ hay thông tin thanh toán của bạn.",
      "Chúng tôi không bán dữ liệu cá nhân và không chia sẻ cho bên mua dữ liệu. Bạn có thể xin xóa dữ liệu phòng trò chuyện bằng cách liên hệ nhà phát triển; tin nhắn của phòng đã hết giờ có thể bị xóa định kỳ.",
      "Trẻ em. Phòng trò chuyện dành cho người từ 13 tuổi trở lên. Có lọc lời tục, nút báo cáo và chặn; báo cáo được xem trong vòng 24 giờ.",
      "Liên hệ: Lê Văn Tiên. Bạn có thể liên hệ nhà phát triển ghi trên trang cửa hàng.",
      "Bản quyền © 2026 Lê Văn Tiên.",
    ],
  },
  en: {
    title: "Privacy policy",
    updated: "Updated: 11 December 2026",
    body: [
      "Chinese SayHi is a Mandarin-learning app by Lê Văn Tiên. This release includes levels 1 through 7.",
      "Microphone. When you practice speaking, the app uses the browser Web Speech API (SpeechRecognition on iOS Safari and Chrome). Audio is processed on the device or by the browser or operating system’s own speech recognizer. Chinese SayHi does not upload practice audio to a server and does not store recordings.",
      "On-device data. Your lesson progress, scores, coins, country and interface language stay on the device. No sign-up is needed. If you choose a photo from your photo library as your avatar, the app only shrinks it and stores it on the device; when you join a chat room, the avatar is shared with the people in that room so it shows next to your name.",
      "Chat rooms (real people). When you enter a room, the app signs in anonymously with Google Firebase (Firebase Authentication, Realtime Database) using a random ID, with no email or phone number. The server stores the display name you choose, room messages, gifts, the Likes and Follows you tap after a room, the people you block and abuse reports, so rooms work and we can review reports. Voice goes directly between phones (WebRTC) and is never recorded; to connect, phones exchange network (IP) addresses with each other and with Google’s and Cloudflare’s public STUN servers. Other people in the room see your display name and messages and hear your voice when your mic is on.",
      "Friends, messages and Moments (real people). With the same anonymous ID, the server stores your display name and avatar, friend requests, your friends list, messages between you and each friend (only the two of you can read them), the Moments you post (text and a photo shrunk on your phone), Likes and comments. You choose who sees each post: Only me, Friends or Everyone. You can change who sees a post or delete your posts, comments and messages at any time; people you block cannot see your posts or message you.",
      "Ads. The “Watch an ad +1 coin” button uses Google AdMob. Ads are requested as non-personalized and the app does not ask for tracking permission (App Tracking Transparency). Google may collect device identifiers and ad usage data under Google’s policy (policies.google.com/privacy). In the EEA/UK you are asked for consent first.",
      "In-app purchases. Learning packages (1 month, 1 year, lifetime; the 1-month and 1-year packages do not renew automatically), flowers and +10 minutes are paid through the App Store. Your package is saved on the device and read again from your Apple ID purchase history when you tap Restore Purchases. Chinese SayHi never receives your card or payment details.",
      "We do not sell personal data or share it with data buyers. You can ask for your chat-room data to be deleted by contacting the developer; messages of rooms that have ended may be deleted periodically.",
      "Children. Chat rooms are for people aged 13 and over. They have a profanity filter, report and block buttons, and reports are reviewed within 24 hours.",
      "Contact: Lê Văn Tiên. You can reach the developer named on the store page.",
      "Copyright © 2026 Lê Văn Tiên.",
    ],
  },
  th: {
    title: "นโยบายความเป็นส่วนตัว",
    updated: "อัปเดต: 11 ธันวาคม 2026",
    body: [
      "Chinese SayHi เป็นแอปเรียนภาษาจีนของ Lê Văn Tiên รุ่นนี้มีระดับ 1 ถึง 7",
      "ไมโครโฟน เมื่อคุณฝึกพูด แอปใช้ Web Speech API ของเบราว์เซอร์ (SpeechRecognition บน iOS Safari และ Chrome) เสียงถูกประมวลผลบนเครื่อง หรือโดยตัวรู้จำเสียงของเบราว์เซอร์หรือระบบปฏิบัติการ Chinese SayHi ไม่อัปโหลดเสียงฝึกพูดขึ้นเซิร์ฟเวอร์และไม่เก็บบันทึกเสียง",
      "ข้อมูลบนเครื่อง ความคืบหน้า คะแนน xu ประเทศ และภาษาของหน้าจออยู่บนเครื่อง ไม่ต้องสมัครบัญชี หากคุณเลือกรูปจากคลังรูปเป็นรูปโปรไฟล์ แอปจะย่อรูปและเก็บไว้บนเครื่องเท่านั้น เมื่อคุณเข้าห้องแชต รูปโปรไฟล์จะถูกส่งให้คนในห้องเดียวกันเพื่อแสดงข้างชื่อของคุณ",
      "ห้องแชต (คนจริง) เมื่อคุณเข้าห้อง แอปจะลงชื่อเข้าใช้แบบไม่ระบุตัวตนด้วย Google Firebase (Firebase Authentication, Realtime Database) ด้วยรหัสสุ่ม ไม่ต้องใช้อีเมลหรือเบอร์โทร เซิร์ฟเวอร์เก็บชื่อที่แสดงที่คุณเลือก ข้อความในห้อง ของขวัญ การกดถูกใจและติดตามหลังจบห้อง รายชื่อคนที่คุณบล็อก และรายงานการละเมิด เพื่อให้ห้องทำงานและเพื่อตรวจสอบรายงาน เสียงส่งตรงระหว่างเครื่อง (WebRTC) และไม่ถูกบันทึก ในการเชื่อมต่อ เครื่องจะแลกเปลี่ยนที่อยู่เครือข่าย (IP) กันเองและกับเซิร์ฟเวอร์ STUN สาธารณะของ Google และ Cloudflare คนอื่นในห้องเห็นชื่อและข้อความของคุณ และได้ยินเสียงคุณเมื่อเปิดไมค์",
      "เพื่อน ข้อความ และโมเมนต์ (คนจริง) ด้วยรหัสไม่ระบุตัวตนเดียวกัน เซิร์ฟเวอร์เก็บชื่อที่แสดงและรูปโปรไฟล์ คำขอเป็นเพื่อน รายชื่อเพื่อน ข้อความระหว่างคุณกับเพื่อนแต่ละคน (อ่านได้เฉพาะสองคน) โมเมนต์ที่คุณโพสต์ (ข้อความและรูปที่ย่อขนาดบนเครื่อง) การกดถูกใจและความคิดเห็น คุณเลือกได้ว่าใครเห็นแต่ละโพสต์: เฉพาะฉัน เพื่อน หรือทุกคน คุณเปลี่ยนผู้เห็นหรือลบโพสต์ ความคิดเห็น และข้อความของคุณได้ทุกเมื่อ คนที่คุณบล็อกจะไม่เห็นโพสต์ของคุณและส่งข้อความหาคุณไม่ได้",
      "โฆษณา ปุ่ม \"ดูโฆษณา +1 xu\" ใช้ Google AdMob โฆษณาถูกขอแบบไม่ปรับตามบุคคล และแอปไม่ขอสิทธิ์ติดตาม (App Tracking Transparency) Google อาจเก็บรหัสอุปกรณ์และข้อมูลการใช้โฆษณาตามนโยบายของ Google (policies.google.com/privacy) ในเขต EEA/สหราชอาณาจักร คุณจะถูกขอความยินยอมก่อน",
      "การซื้อในแอป แพ็กเรียน (1 เดือน 1 ปี ตลอดชีพ แพ็ก 1 เดือนและ 1 ปีไม่ต่ออายุอัตโนมัติ) ดอกไม้ และเวลาเพิ่ม 10 นาทีชำระผ่าน App Store ข้อมูลแพ็กเก็บไว้บนเครื่องและอ่านใหม่จากประวัติการซื้อของ Apple ID เมื่อคุณกดกู้คืนการซื้อ Chinese SayHi ไม่ได้รับข้อมูลบัตรหรือการชำระเงินของคุณ",
      "เราไม่ขายข้อมูลส่วนบุคคลและไม่แบ่งปันให้ผู้ซื้อข้อมูล คุณขอลบข้อมูลห้องแชตได้โดยติดต่อนักพัฒนา ข้อความของห้องที่หมดเวลาแล้วอาจถูกลบเป็นระยะ",
      "เด็ก ห้องแชตสำหรับผู้ที่อายุ 13 ปีขึ้นไป มีตัวกรองคำหยาบ ปุ่มรายงานและบล็อก และรายงานจะถูกตรวจสอบภายใน 24 ชั่วโมง",
      "ติดต่อ: Lê Văn Tiên คุณติดต่อนักพัฒนาที่ระบุบนหน้าร้านได้",
      "ลิขสิทธิ์ © 2026 Lê Văn Tiên",
    ],
  },
};

export default function PrivacyPage() {
  const appLocale = useLocale();
  const [lang, setLang] = useState<Lang>(appLocale === "vi" || appLocale === "th" ? appLocale : "en");
  const page = COPY[lang];
  return (
    <main className="min-h-dvh bg-[#fff6ea] px-5 pt-[max(1.2rem,env(safe-area-inset-top))] pb-16">
      <p className="text-sm font-extrabold text-cinnabar">Chinese SayHi</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {(["vi", "en", "th"] as const).map((code) => (
          <button key={code} type="button" className={`h-11 rounded-2xl text-sm font-extrabold ${lang === code ? "bg-cinnabar text-white" : "bg-white"}`} aria-pressed={lang === code} onClick={() => setLang(code)}>
            {code === "vi" ? "Tiếng Việt" : code === "en" ? "English" : "ภาษาไทย"}
          </button>
        ))}
      </div>
      <h1 className="mt-4 text-3xl font-extrabold">{page.title}</h1>
      <p className="mt-1 text-sm font-bold text-soft">{page.updated}</p>
      <div className="mt-4 space-y-4 text-base leading-7">
        {page.body.map((paragraph) => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)}
      </div>
      <Link href="/" className="mt-8 inline-flex h-12 items-center rounded-full bg-cinnabar px-5 font-extrabold text-white">Chinese SayHi</Link>
    </main>
  );
}
