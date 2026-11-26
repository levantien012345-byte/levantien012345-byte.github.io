import { webkit } from "playwright-core";

const base = process.env.SHOT_BASE ?? "http://127.0.0.1:43124";
const browser = await webkit.launch();
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
});
const errors = [];
page.on("pageerror", (error) => errors.push(String(error)));

const started = Date.now();
await page.goto(`${base}/bai/?id=l1-01`, { waitUntil: "domcontentloaded" });
await page.getByRole("link", { name: "Bắt đầu" }).waitFor({ timeout: 8000 });
const directMs = Date.now() - started;
const directText = await page.locator("body").innerText();
if (directText.includes("Đang mở bài")) throw new Error("direct load still shows Đang mở bài");
if (!directText.includes("Giới thiệu bản thân")) throw new Error("direct load missing lesson title");
await page.screenshot({ path: "/opt/cursor/artifacts/lesson-intro.png" });

await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
await page.getByRole("link", { name: "L1-1 Giới thiệu bản thân" }).click();
await page.getByRole("link", { name: "Bắt đầu" }).waitFor({ timeout: 8000 });
const tapped = await page.locator("body").innerText();
if (tapped.includes("Đang mở bài")) throw new Error("tap still shows Đang mở bài");

await page.getByRole("link", { name: "Bắt đầu" }).click();
await page.getByText("Từ vựng").waitFor({ timeout: 8000 });
await page.getByRole("link", { name: /Từ vựng|Phần 1/ }).click();
await page.getByRole("button", { name: "Nghe", exact: true }).waitFor({ timeout: 8000 });
await page.getByRole("button", { name: "Mic", exact: true }).waitFor({ timeout: 3000 });
await page.getByRole("link", { name: "Viết" }).waitFor({ timeout: 3000 });
await page.getByRole("button", { name: "Tiếp" }).waitFor({ timeout: 3000 });
const card = await page.locator("body").innerText();
if (!card.includes("tôi")) throw new Error("read-along missing meaning");
await page.screenshot({ path: "/opt/cursor/artifacts/read-along.png" });

await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
const switcher = page.getByRole("button", { name: "Đổi cấp" });
for (let step = 0; step < 5; step += 1) await switcher.click();
await page.getByRole("link", { name: "L6-1 Sửa chữa" }).waitFor({ timeout: 8000 });
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.getByText("Hết bài sẽ nhận cúp").waitFor({ timeout: 8000 });
const mapText = await page.locator("body").innerText();
const titles = [
  "Sửa chữa", "Cuộc sống đơn giản", "Chuẩn bị cho hội nghị", "Tìm việc", "Chuẩn bị thi cử",
  "Thăm bạn cũ", "Đặc điểm về tính cách", "Nghề nghiệp", "Tại phòng gym", "Du lịch cuối tuần",
  "Giáo dục gia đình", "Tình cảm và thái độ", "Quan niệm tiêu dùng", "Có cần kết hôn hay không?",
  "Nằm mơ", "Chất lượng giấc ngủ", "Thủ tục check-in", "Ấn tượng Lệ Giang", "Ô nhiễm",
  "Ăn ít đi như thế nào?", "Cạnh tranh", "Nghệ thuật nói chuyện", "Giới thiệu công việc", "Quản lý tài sản",
];
let cursor = 0;
for (const title of titles) {
  const at = mapText.indexOf(title, cursor);
  if (at < 0) throw new Error(`missing level 6 title: ${title}`);
  cursor = at + title.length;
}
await page.screenshot({ path: "/opt/cursor/artifacts/level-6-map.png", fullPage: true });
console.log(JSON.stringify({ ok: true, directMs, errors }));
await browser.close();
