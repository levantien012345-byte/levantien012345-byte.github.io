import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const profile = readFileSync("src/components/profile-screen.tsx", "utf8");
const account = readFileSync("src/components/account-backup-card.tsx", "utf8");

test("v22: Cá nhân drops the display-name box, coin headline, dark package banner, home-screen card and sources", () => {
  assert.ok(!profile.includes(">\n        {text(\"Tên hiển thị\")}"));
  assert.ok(!profile.includes("Gói đang mở"));
  assert.ok(!profile.includes("Thêm vào Màn hình chính"));
  assert.ok(!profile.includes("Nguồn và giấy phép"));
  assert.ok(!profile.includes("{text(rank.name)} · {text(\"{n} xu\""));
  assert.ok(profile.includes("<ReminderCorner />"));
});

test("v22: name is edited inline from the header and saved through setName", () => {
  assert.ok(profile.includes("onClick={startEditName}"));
  assert.ok(profile.includes("onBlur={"));
  assert.ok(profile.includes("setName(draftName)"));
});

test("v22: order is avatar picker, account, Gói học, stats, rank card, sound", () => {
  const order = ["<AvatarPicker", "<AccountBackupCard />", "<ProfilePackageCard />", "Từ thuộc", "7 ngày gần đây", "data-rank-card", "Tắt âm thanh", "/privacy/"];
  let last = -1;
  for (const marker of order) {
    const at = profile.indexOf(marker, marker === "<ProfilePackageCard />" ? 0 : last + 1);
    assert.ok(at > last, marker);
    last = at;
  }
  assert.ok(profile.includes("Điều khoản sử dụng"));
});

test("v22: Hạng học tập & VIP grid is collapsed by default and privacy switches stay", () => {
  assert.ok(profile.includes("const [rankOpen, setRankOpen] = useState(false)"));
  assert.ok(profile.includes("{rankOpen ? ("));
  assert.ok(profile.includes("Xem 7 cấp"));
  assert.ok(profile.includes("Ẩn cấp độ"));
  assert.ok(profile.includes("Ẩn thời gian học"));
});

test("v22: linked account collapses to one row with an expandable drawer", () => {
  assert.ok(account.includes("data-account-linked"));
  assert.ok(account.includes("const [expanded, setExpanded] = useState(false)"));
  assert.ok(account.includes("Đã sao lưu"));
  for (const label of ["Đồng bộ ngay", "Khôi phục dữ liệu", "Đăng xuất", "Xóa tài khoản", "Liên kết Email", "Đăng nhập", "Xóa vĩnh viễn"]) {
    assert.ok(account.includes(label), label);
  }
  for (const fn of ["linkEmailPassword", "signInEmailPassword", "backupToCloud", "restoreFromCloud", "signOutEmailAccount", "deleteAccountAndCloudData"]) {
    assert.ok(account.includes(fn), fn);
  }
});
