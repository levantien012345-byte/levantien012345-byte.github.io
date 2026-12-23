"use client";

import { ExitButton } from "@/components/exit-button";
import { RoomRulesList } from "@/components/live/room-terms";
import { useText } from "@/i18n/locale";

/** Terms of Use (EULA) for the real-person chat rooms. Linked from the consent screen and the App Store review notes. */
export default function Page() {
  const text = useText();
  return (
    <div className="min-h-[100dvh] bg-[#fff8f3] px-4 pt-[max(0.8rem,env(safe-area-inset-top))] pb-10">
      <ExitButton href="/tro-chuyen/" />
      <article className="card mt-4 space-y-4 p-5 text-sm leading-6">
        <h1 className="text-xl font-extrabold">{text("Điều khoản sử dụng phòng trò chuyện")}</h1>
        <RoomRulesList />
        <p>{text("Khi dùng phòng trò chuyện, bạn đồng ý với Điều khoản sử dụng tiêu chuẩn của Apple (EULA) và các quy định trên. Vi phạm có thể bị xóa nội dung, mời ra khỏi phòng hoặc cấm vĩnh viễn mà không báo trước.")}</p>
        <p>{text("Mua trong app: gói học, hoa và thêm 10 phút được thanh toán qua App Store. Hoa và thêm giờ dùng một lần. Gói học 1 tháng hoặc 1 năm không tự gia hạn, gói trọn đời mua một lần; gói học còn hạn có quyền chủ phòng và khôi phục được bằng nút Khôi phục giao dịch. Người có gói học tạo được phòng chủ phòng: phòng không giới hạn thời gian khi chủ phòng còn trong phòng; khi chủ phòng thoát, phòng đếm ngược 10 phút.")}</p>
        <p>{text("Báo cáo vi phạm: bấm vào tên người đó trong phòng rồi chọn Báo cáo, hoặc liên hệ nhà phát triển qua trang hỗ trợ ghi trên App Store.")}</p>
      </article>
    </div>
  );
}
