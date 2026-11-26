import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const base = process.env.SHOT_BASE ?? "http://127.0.0.1:43123";
const dir = "/opt/cursor/artifacts";
mkdirSync(dir, { recursive: true });

const browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
});

async function shot(name) {
  await page.screenshot({ path: `${dir}/${name}.png`, fullPage: false });
  console.log("shot", name, page.url());
}

const errors = [];
page.on("pageerror", (error) => errors.push(String(error)));

await page.goto(base + "/", { waitUntil: "networkidle" });
await page.getByText("L1-1").first().waitFor();
await shot("screenshot_home");
await page.getByRole("link", { name: /L1-1/ }).click();
await page.getByRole("link", { name: "Bắt đầu" }).waitFor();
await shot("screenshot_lesson_intro");
await page.getByRole("link", { name: "Bắt đầu" }).click();
await page.getByText("Từ vựng").waitFor();
await shot("screenshot_lesson_detail");
await page.getByRole("link", { name: /Ngữ pháp/ }).click();
await page.getByText("Học xong").waitFor();
await shot("screenshot_grammar");
await page.goto(base + "/bai/hoc/?id=hop", { waitUntil: "networkidle" });
await page.getByText("Gói học").first().waitFor();
await shot("screenshot_lesson_locked");

await page.goto(base + "/chu-de/?bai=chao-hoi", { waitUntil: "networkidle" });
await page.getByText("你好").first().waitFor();
await shot("screenshot_topic");

await page.goto(base + "/the/?bai=chao-hoi", { waitUntil: "networkidle" });
await page.getByText("Chạm thẻ để lật nghĩa").waitFor();
await page.locator(".flip-inner").click();
await page.waitForTimeout(700);
await shot("screenshot_flashcards");

await page.goto(base + "/quiz/?bai=chao-hoi", { waitUntil: "networkidle" });
await page.getByText("Câu 1").waitFor();
await shot("screenshot_quiz");

await page.goto(base + "/viet/?bai=chao-hoi", { waitUntil: "networkidle" });
await page.getByRole("link", { name: /你好|你/ }).first().click();
await page.waitForURL(/viet\/luyen/);
await page.waitForSelector(".hanzi-pad svg", { timeout: 15000 });
await shot("screenshot_writing");

await page.goto(base + "/noi/luyen/?bai=chao-hoi", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Nghe mẫu|Thu âm|Nói/ }).first().waitFor();
await shot("screenshot_speaking");

await page.goto(base + "/noi/phong/", { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Tạo phòng" }).waitFor();
await shot("screenshot_room");

await page.goto(base + "/di-lam/", { waitUntil: "networkidle" });
await page.getByText("Phỏng vấn xin việc").waitFor();
await page.getByText("Họp").waitFor();
await shot("screenshot_workplace");

await page.goto(base + "/di-lam/?bai=hop", { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Mua gói học" }).waitFor();
const lockedText = await page.locator("body").innerText();
if (lockedText.includes("会议")) throw new Error("Locked lesson leaked vocabulary");
await shot("screenshot_paywall");
await page.getByRole("button", { name: "Mua gói học" }).click();
await page.getByText("会议").first().waitFor();
await shot("screenshot_unlocked");

await page.goto(base + "/toi/", { waitUntil: "networkidle" });
await page.getByText("Thêm vào Màn hình chính").waitFor();
await shot("screenshot_profile");

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
await browser.close();
console.log("screenshots ok");
