# Tiểu Long — Học tiếng Trung

Ứng dụng web cho người Việt mới học tiếng Trung phổ thông. Học trên điện thoại, thêm vào Màn hình chính từ Safari, và dùng được khi đã mở một lần.

Có ba phần:

- **Từ vựng hằng ngày** — chào hỏi, số, gia đình, ăn uống, mua sắm, đi lại, thời gian, màu sắc, thời tiết. Mỗi bài có thẻ, quiz chọn nghĩa, quiz nghe, và câu ví dụ.
- **Luyện viết chữ Hán** — xem thứ tự nét và tô theo, dùng [Hanzi Writer](https://hanziwriter.org/).
- **Phòng luyện nói** — nghe mẫu, nói lại, hội thoại đóng vai. iPhone Safari chưa chấm phát âm tự động thì thu âm và tự so.

Phần **Giao tiếp đi làm** (văn phòng và công xưởng) có hai bài miễn phí. Các bài sau nằm trong gói học. Bản này mở khóa giả lập, lưu trên máy, để sau gắn thanh toán thật.

Tiến độ, chuỗi ngày và gói học nằm trong `localStorage` của trình duyệt.

## Chạy trên máy

```bash
npm install
npm test
npm run dev
```

Mở [http://127.0.0.1:43123](http://127.0.0.1:43123).

```bash
npm run build
```

Bản tĩnh nằm trong thư mục `out/`.

## Trên iPhone

Mở bằng Safari, nhấn Chia sẻ, rồi **Thêm vào Màn hình chính**. Nếu máy không đọc tiếng Trung, vào Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói và tải giọng Trung Quốc.
