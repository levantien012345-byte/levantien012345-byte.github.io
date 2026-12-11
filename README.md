# Chinese SayHi

Ứng dụng học tiếng Trung cho người Việt và người Thái. Tên trên cửa hàng là Chinese SayHi. Nhân vật trong bài vẫn là Tiểu Long. Mở bằng Safari trên iPhone, rồi Thêm vào Màn hình chính.

Mỗi từ mới mở bằng thẻ (hình, từ loại, nghĩa, nghe thường và chậm, mic, viết, lưu). Tiếp theo là một hoặc hai câu ngắn: từ mới tô cam, từ đã học gạch chấm — chạm để xem “Từ đã học · bài X”. Rồi bài tập chọn nghĩa, chọn tranh, ghép từ với hình, nghe rồi chọn tranh, điền từ, chọn câu trả lời. Sai thì hiện đáp án và xếp lại cuối bài. Từ sai vào ôn tập sau 1, 3 và 7 ngày. Sao lưu vào sổ tay. Bài mở đầu đang thử thêm hai thứ, chưa áp cho bài khác: chấm phát âm từng chữ trên câu ví dụ, và hai bài sắp xếp từ thành câu.

Bản cửa hàng gồm cấp 1–7. Cấp 5, 6 và 7 dùng nội dung hiện có và mở trên bản đồ theo thứ tự, cùng kiểu với các cấp trước. Cấp 1 có bài mở đầu về pinyin, thanh và nét, rồi 24 bài, 150 từ. Cấp 2 có 24 bài, 300 từ. Cấp 3 có 24 bài, 600 từ. Cấp 4 có 24 bài, 1.200 từ. Lần đầu mở app chọn tiếng Việt hoặc tiếng Thái, rồi tên và lời nhắc học. Lựa chọn nằm trong `localStorage`. Chuỗi giao diện nằm trong `src/i18n/`. Chính sách quyền riêng tư nằm tại `/privacy/` (tiếng Việt, English, ภาษาไทย).

Bài mở theo thứ tự. Đừng đặt `NEXT_PUBLIC_UNLOCK_ALL` khi đóng gói cửa hàng. `NEXT_PUBLIC_SKIP_ONBOARDING=true` chỉ dùng cho bản xem thử muốn bỏ bước chọn ngôn ngữ. Chấm nói dùng Web Speech trên máy, không dùng Azure. Cách đóng gói Android và iOS nằm trong `store/RELEASE.md`.

## Chạy trên máy

```bash
npm install
npm test
npm run dev
```

Mở http://127.0.0.1:43123

```bash
npm run build
```

Bản tĩnh nằm trong `out/`.

## Bài khóa

Mỗi bài có hội thoại dùng ảnh động, không dùng video. Đặt file trong `public/bai-khoa/<id-bài>/`: `line-01.webp` … `line-08.webp` là WebP động, lặp, rộng 480px, khoảng 12 khung/giây, một file cho một câu theo đúng thứ tự hội thoại. `line-01-still.webp` … là khung đầu của từng clip. Lúc nghỉ, thẻ dính hiện khung đứng. Vào bài thì tải sẵn cả 8 ảnh động và khung đứng. Bấm phát cả bài hoặc loa của một câu thì gắn lại ảnh đã tải (không thêm `?r=`) để chạy từ khung đầu, cùng lúc với tiếng đọc. Bài `l1-00` giữ file ngay trong `public/bai-khoa/`. Bài sau làm giống `l1-01`.

## Trên iPhone

Safari → Chia sẻ → Thêm vào Màn hình chính. Nếu máy không đọc tiếng Trung: Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → tải giọng Trung Quốc.

## Xu và gói

Cấp 1 miễn phí. Cấp 2 đổi bằng xu. Cấp 3 trở đi chỉ mở bằng gói: 1 tháng 150.000đ, 12 tháng 500.000đ, trọn đời 2.000.000đ. Bản web này là thanh toán giả lập, lưu trên máy, chưa trừ tiền. Khi lên App Store, gắn In-App Purchase vào `src/lib/purchase.ts`.

Từ bản 1.1, xu chỉ đến từ đọc câu trong phần Luyện nói của mỗi bài: mỗi câu đọc đạt từ 40% được +1 xu, mỗi lượt đọc bài trả một lần cho mỗi câu (đọc lại cả bài thì được xu lại). Từ vựng, ghép cặp, bài kiểm tra và trò Đoán từ chỉ cho điểm, không cho xu. Bài chỉ tính là qua khi một lượt đọc đúng hết mọi câu; sai hay bỏ qua câu nào thì phải học lại từ đầu. Bản iPhone: mở bài sau tốn 2 lượt đọc đúng của bài trước (số câu × 2, cấp 1 và 2 là 8 xu), mở cấp sau tốn số câu của cả cấp trước (cấp 2 = 99 xu). Xu miễn phí, không mua được. Quảng cáo mẫu tối đa 8 lần/ngày, 2 xu, cả đời 10 lần. Chia sẻ mẫu tối đa 2 lần/ngày, 2 xu, cả đời 10 lần. Apple không cho thưởng xu khi chia sẻ trên App Store: đặt `NEXT_PUBLIC_REWARD_SHARES=false`.

Xu miễn phí bị trần nên không bao giờ đủ để mở cấp 3.

## Cần khóa thì mới chạy thật

- **Chấm nói:** dùng Web Speech của trình duyệt, trên máy. Không có khóa Azure và không tải âm thanh lên máy chủ của ứng dụng.
- **Phòng nói hai người:** cần LiveKit (`LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`) hoặc Daily.co (`DAILY_API_KEY`), rồi `NEXT_PUBLIC_VOICE_ROOM_URL` trỏ tới endpoint phát token. Giao diện ghép nhóm, +15 phút (30.000đ) và hoa (10.000đ) đang giả lập.
- **Giáo viên AI và bảng xếp hạng nhiều người:** cần cùng máy chủ tài khoản. Hiện chỉ có câu trả lời mẫu và bảng mẫu.
- **Quảng cáo:** web dùng quảng cáo mẫu. App sau này gắn AdMob.
