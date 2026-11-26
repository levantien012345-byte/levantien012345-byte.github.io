import { mkdirSync } from "node:fs";
import { webkit } from "playwright-core";

const base = process.env.SHOT_BASE ?? "http://127.0.0.1:43124";
const dir = "/opt/cursor/artifacts";
mkdirSync(dir, { recursive: true });

const browser = await webkit.launch();
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
});
page.on("pageerror", (error) => console.error("pageerror", String(error)));

async function shot(name) {
  await page.screenshot({ path: `${dir}/${name}.png`, fullPage: false });
  console.log("shot", name);
}

await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
await page.getByText("L1-1").first().waitFor();
await shot("screenshot_map");

await page.goto(`${base}/bai/?id=l1-01`, { waitUntil: "domcontentloaded" });
await page.getByRole("link", { name: "Bắt đầu" }).waitFor();
await shot("screenshot_lesson_intro");

await page.getByRole("link", { name: "Bắt đầu" }).click();
await page.getByText("Từ vựng").waitFor();
await shot("screenshot_lesson_detail");

await page.getByRole("link", { name: /Từ vựng/ }).click();
await page.getByRole("button", { name: "Mic" }).waitFor();
for (let step = 0; step < 8 && (await page.getByText("Thẻ câu").count()) === 0; step += 1) {
  await page.getByRole("button", { name: "Tiếp" }).click();
}
await page.getByText("Thẻ câu").waitFor();
await shot("screenshot_read_along");
await page.getByRole("button", { name: "Tự chấm: tạm đạt" }).click();
await page.getByText("+1 xu").waitFor();
await shot("screenshot_coin");

await page.goto(`${base}/mua-goi/`, { waitUntil: "domcontentloaded" });
await page.getByText("150.000đ").waitFor();
await shot("screenshot_paywall");

await page.goto(`${base}/noi/`, { waitUntil: "domcontentloaded" });
await page.getByText("Hỏi giáo viên AI").waitFor();
await shot("screenshot_speaking");

await page.goto(`${base}/kham-pha/`, { waitUntil: "domcontentloaded" });
await page.getByText("Miễn phí").waitFor();
await shot("screenshot_discover");

await page.goto(`${base}/tro-chuyen/`, { waitUntil: "domcontentloaded" });
await page.getByText("Ghép nhóm").waitFor();
await shot("screenshot_chat");

await page.goto(`${base}/noi/phong/`, { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: "Ghép ngẫu nhiên" }).waitFor();
await shot("screenshot_room");

await page.goto(`${base}/toi/`, { waitUntil: "domcontentloaded" });
await page.getByText("Đồng").waitFor();
await shot("screenshot_profile");

await page.goto(`${base}/xep-hang/`, { waitUntil: "domcontentloaded" });
await page.getByText("Cao thủ").first().waitFor();
await shot("screenshot_ranks");

await browser.close();
