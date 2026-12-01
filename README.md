# Tiểu Long — Học tiếng Trung

Ứng dụng web cho người Việt mới học tiếng Trung phổ thông. Mở bằng Safari trên iPhone, rồi Thêm vào Màn hình chính.

Mỗi từ mới mở bằng thẻ (hình, từ loại, nghĩa, nghe thường và chậm, mic, viết, lưu). Tiếp theo là một hoặc hai câu ngắn: từ mới tô cam, từ đã học gạch chấm — chạm để xem “Từ đã học · bài X”. Rồi bài tập chọn nghĩa, chọn tranh, ghép từ với hình, nghe rồi chọn tranh, điền từ, chọn câu trả lời. Sai thì hiện đáp án và xếp lại cuối bài. Từ sai vào ôn tập sau 1, 3 và 7 ngày. Sao lưu vào sổ tay. Bài mở đầu đang thử thêm hai thứ, chưa áp cho bài khác: chấm phát âm từng chữ trên câu ví dụ, và hai bài sắp xếp từ thành câu.

Bảy cấp. Cấp 1 có bài mở đầu về pinyin, thanh và nét, rồi 24 bài, 150 từ. Cấp 1 đã có câu ví dụ cho từng từ. Cấp 2–7 vẫn học bằng thẻ và bài tập; câu ví dụ riêng sẽ thêm theo từng cấp. Cấp 2 có 24 bài, 300 từ. Cấp 3 có 24 bài, 600 từ. Cấp 4 có 24 bài, 1.200 từ. Cấp 5 đủ 24 bài, 2.000 từ. Cấp 6 đủ 24 bài, 3.000 từ. Cấp 7 đủ 24 bài, 5.000 từ. Lần đầu mở app chọn tiếng Việt hoặc tiếng Thái. Lựa chọn nằm trong `localStorage` và đổi lại ở màn Cá nhân. Chuỗi giao diện nằm trong `src/i18n/`. Nghĩa từ, câu, bài khóa và đáp án quiz có cả tiếng Việt và tiếng Thái trong JSON từng cấp. Thêm ngôn ngữ sau bằng cách thêm một mã vào `LOCALES`, một bảng chuỗi, và một trường trong `Gloss`. Hán tự và pinyin đối chiếu danh sách MIT ghi trong `DATA.md`.

Bản xem thử đặt `NEXT_PUBLIC_UNLOCK_ALL=true` khi build để mở mọi cấp. Bản cửa hàng bỏ biến này. Logic trả xu và gói vẫn nằm trong mã.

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

Mỗi câu đọc đạt từ 40% được +1 xu lần đầu, nửa xu khi đọc lại. Quảng cáo mẫu tối đa 8 lần/ngày, 2 xu, cả đời 10 lần. Chia sẻ mẫu tối đa 2 lần/ngày, 2 xu, cả đời 10 lần. Apple không cho thưởng xu khi chia sẻ trên App Store: đặt `NEXT_PUBLIC_REWARD_SHARES=false`.

Xu miễn phí bị trần nên không bao giờ đủ để mở cấp 3.

## Cần khóa thì mới chạy thật

- **Chấm phát âm trên iPhone:** Safari không có nhận dạng giọng. Nối Azure Pronunciation Assessment (tiếng Trung). Máy chủ giữ `AZURE_SPEECH_KEY` và `AZURE_SPEECH_REGION`, trình duyệt chỉ gọi `NEXT_PUBLIC_PRONUNCIATION_URL`. Không có khóa thì người học bấm “Tự chấm”.
- **Phòng nói hai người:** cần LiveKit (`LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`) hoặc Daily.co (`DAILY_API_KEY`), rồi `NEXT_PUBLIC_VOICE_ROOM_URL` trỏ tới endpoint phát token. Giao diện ghép nhóm, +15 phút (30.000đ) và hoa (10.000đ) đang giả lập.
- **Giáo viên AI và bảng xếp hạng nhiều người:** cần cùng máy chủ tài khoản. Hiện chỉ có câu trả lời mẫu và bảng mẫu.
- **Quảng cáo:** web dùng quảng cáo mẫu. App sau này gắn AdMob.
