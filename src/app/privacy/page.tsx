"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale } from "@/i18n/locale";

type Lang = "vi" | "en" | "th";

const COPY: Record<Lang, { title: string; updated: string; body: string[] }> = {
  vi: {
    title: "Chính sách quyền riêng tư",
    updated: "Cập nhật: 8 tháng 12 năm 2026",
    body: [
      "Chinese SayHi là ứng dụng học tiếng Trung của Lê Văn Tiên. Bản phát hành này gồm cấp 1 đến cấp 7.",
      "Micro. Khi bạn luyện nói, máy nhận giọng bằng Web Speech API của trình duyệt (SpeechRecognition trên iOS Safari và Chrome). Âm thanh được xử lý trên thiết bị hoặc bởi dịch vụ nhận dạng giọng nói của chính trình duyệt / hệ điều hành. Chinese SayHi không tải âm thanh lên máy chủ của ứng dụng, không dùng Azure hay dịch vụ giọng nói trả phí, và không lưu bản ghi âm.",
      "Dữ liệu trên máy. Tên hiển thị, quốc gia, ngôn ngữ giao diện, tiến độ học và điểm được lưu trên chính thiết bị (bộ nhớ cục bộ của ứng dụng). Không có tài khoản Chinese SayHi. Chúng tôi không bán dữ liệu cá nhân, không chia sẻ dữ liệu cho bên mua dữ liệu, và không dùng dữ liệu để quảng cáo theo dõi bạn.",
      "Thanh toán. Bản này không bán gì và không có mua trong ứng dụng: bài học và cấp học mở dần khi bạn học, bằng xu kiếm được khi học. Ứng dụng không hiển thị quảng cáo và không thu tiền. Nếu sau này có bản trả phí, cửa hàng (App Store hoặc Google Play) sẽ xử lý thanh toán, Chinese SayHi không nhận số thẻ, và chính sách này sẽ được cập nhật trước khi có thay đổi đó.",
      "Trẻ em. Nội dung là tiếng Trung đời thường (gia đình, lớp học, công việc). Ứng dụng không yêu cầu tài khoản và không có mạng xã hội công khai.",
      "Liên hệ: Lê Văn Tiên. Bạn có thể liên hệ nhà phát triển ghi trên trang cửa hàng.",
      "Bản quyền © 2026 Lê Văn Tiên.",
    ],
  },
  en: {
    title: "Privacy policy",
    updated: "Updated: 8 December 2026",
    body: [
      "Chinese SayHi is a Mandarin-learning app by Lê Văn Tiên. This release includes levels 1 through 7.",
      "Microphone. When you practice speaking, the app uses the browser Web Speech API (SpeechRecognition on iOS Safari and Chrome). Audio is processed on the device or by the browser or operating system’s own speech recognizer. Chinese SayHi does not upload audio to an app server, does not use Azure or any paid speech service, and does not store recordings.",
      "On-device data. Your display name, country, interface language, lesson progress, and scores stay on the device (the app’s local storage). There is no Chinese SayHi account. We do not sell personal data, we do not share it with data buyers, and we do not use it for tracking ads.",
      "Payments. This version sells nothing and has no in-app purchases: lessons and levels unlock as you study, using xu you earn while learning. The app shows no ads and takes no money. If a paid version is added later, the store (App Store or Google Play) will process the payment, Chinese SayHi will not receive your card number, and this policy will be updated before that change.",
      "Children. The lessons are everyday Mandarin (family, school, work). The app does not require an account and has no public social network.",
      "Contact: Lê Văn Tiên. You can reach the developer named on the store page.",
      "Copyright © 2026 Lê Văn Tiên.",
    ],
  },
  th: {
    title: "นโยบายความเป็นส่วนตัว",
    updated: "อัปเดต: 8 ธันวาคม 2026",
    body: [
      "Chinese SayHi เป็นแอปเรียนภาษาจีนของ Lê Văn Tiên รุ่นนี้มีระดับ 1 ถึง 7",
      "ไมโครโฟน เมื่อคุณฝึกพูด แอปใช้ Web Speech API ของเบราว์เซอร์ (SpeechRecognition บน iOS Safari และ Chrome) เสียงถูกประมวลผลบนเครื่อง หรือโดยตัวรู้จำเสียงของเบราว์เซอร์หรือระบบปฏิบัติการ Chinese SayHi ไม่อัปโหลดเสียงขึ้นเซิร์ฟเวอร์ของแอป ไม่ใช้ Azure หรือบริการเสียงแบบเสียเงิน และไม่เก็บบันทึกเสียง",
      "ข้อมูลบนเครื่อง ชื่อที่แสดง ประเทศ ภาษาของหน้าจอ ความคืบหน้า และคะแนนอยู่บนเครื่อง (ที่เก็บในตัวแอป) ไม่มีบัญชี Chinese SayHi เราไม่ขายข้อมูลส่วนบุคคล ไม่แบ่งปันให้ผู้ซื้อข้อมูล และไม่ใช้ข้อมูลเพื่อโฆษณาติดตาม",
      "การชำระเงิน รุ่นนี้ไม่ขายอะไรและไม่มีการซื้อในแอป: บทเรียนและระดับจะเปิดทีละขั้นเมื่อคุณเรียน โดยใช้เหรียญ (xu) ที่ได้จากการเรียน แอปไม่แสดงโฆษณาและไม่เก็บเงิน หากมีรุ่นเสียเงินในอนาคต ร้านค้า (App Store หรือ Google Play) จะเป็นผู้รับชำระเงิน Chinese SayHi จะไม่ได้รับหมายเลขบัตร และนโยบายนี้จะถูกอัปเดตก่อนมีการเปลี่ยนแปลงนั้น",
      "เด็ก บทเรียนเป็นภาษาจีนในชีวิตประจำวัน (ครอบครัว โรงเรียน การงาน) แอปไม่บังคับให้มีบัญชี และไม่มีโซเชียลสาธารณะ",
      "ติดต่อ: Lê Văn Tiên คุณติดต่อนักพัฒนาที่ระบุบนหน้าร้านได้",
      "ลิขสิทธิ์ © 2026 Lê Văn Tiên",
    ],
  },
};

export default function PrivacyPage() {
  const appLocale = useLocale();
  const [lang, setLang] = useState<Lang>(appLocale === "th" ? "th" : "vi");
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
