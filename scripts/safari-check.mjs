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
if (!directText.includes("Chào hỏi")) throw new Error("direct load missing lesson title");

await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
await page.getByRole("link", { name: /L1-1/ }).click();
await page.getByRole("link", { name: "Bắt đầu" }).waitFor({ timeout: 8000 });
const tapped = await page.locator("body").innerText();
if (tapped.includes("Đang mở bài")) throw new Error("tap still shows Đang mở bài");

await page.getByRole("link", { name: "Bắt đầu" }).click();
await page.getByText("Từ vựng").waitFor({ timeout: 8000 });
console.log(JSON.stringify({ ok: true, directMs, errors }));
await browser.close();
