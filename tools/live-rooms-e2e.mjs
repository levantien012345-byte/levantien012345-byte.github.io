// Browser check of the rooms against the emulators: 4 phones match, chat, voice handshake (fake mic), gift, extend, report, block.
// Needs: emulators running, an emulator build served at BASE (NEXT_PUBLIC_FIREBASE_EMULATOR=127.0.0.1 NEXT_PUBLIC_ROOM_IAP_MOCK=true).
import { chromium } from "playwright-core";
const BASE = process.env.BASE || "http://127.0.0.1:43190";
const SHOTS = process.env.SHOTS || "/tmp/rooms-shots";
import { mkdirSync } from "node:fs";
mkdirSync(SHOTS, { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
const names = ["An", "Bình", "Chi", "Dũng"];
const locales = ["vi", "en", "th", "vi"];
const pages = [];
for (let i = 0; i < 4; i++) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ["microphone"], locale: { vi: "vi-VN", en: "en-US", th: "th-TH" }[locales[i]] });
  await ctx.addInitScript(([name, loc, accept]) => {
    if (localStorage.getItem("seeded")) return;
    localStorage.setItem("seeded", "1");
    localStorage.setItem("tieulong.locale.v1", loc);
    localStorage.setItem("tieulong.profile.v1", JSON.stringify({ name, country: "VN" }));
    localStorage.setItem("tieulong.reminders.v1", JSON.stringify({ status: "off", days: [], time: "20:00" }));
    localStorage.setItem("tieulong.progress.v1", JSON.stringify({ name, welcomed: true, xu: 10 }));
    if (accept) localStorage.setItem("tieulong.room-terms.v1", "1");
  }, [names[i], locales[i], i !== 0]);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`[${names[i]}] pageerror`, e.message));
  pages.push(page);
}
const [a, b, c, d] = pages;
// A: consent screen first
await a.goto(`${BASE}/tro-chuyen/ghep/`);
await a.getByText("Quy định phòng trò chuyện").first().waitFor({ timeout: 20000 });
await a.screenshot({ path: `${SHOTS}/01-terms.png` });
await a.locator("input[type=checkbox]").check();
await a.getByRole("button", { name: "Đồng ý và vào phòng" }).click();
await a.waitForURL(/tro-chuyen\/phong\/\?id=/, { timeout: 20000 });
const url = a.url();
console.log("A room", url);
for (const p of [b, c, d]) {
  await p.goto(`${BASE}/tro-chuyen/ghep/`);
  await p.waitForURL(/tro-chuyen\/phong\/\?id=/, { timeout: 20000 });
  console.log("joined", p.url() === url ? "same" : p.url());
}
await a.waitForTimeout(2500);
await a.screenshot({ path: `${SHOTS}/02-room-vi.png` });
await b.screenshot({ path: `${SHOTS}/03-room-en.png` });
await c.screenshot({ path: `${SHOTS}/04-room-th.png` });
const clock = await a.locator("span[aria-label]").filter({ hasText: /\d\d:\d\d/ }).first().textContent();
console.log("clock", clock);
// chat
await a.getByPlaceholder("Nhắn tin...").fill("你好! fuck");
await a.getByRole("button", { name: "Gửi" }).click();
await b.getByText("你好! ***").waitFor({ timeout: 8000 });
console.log("chat delivered + masked");
// voice
await a.getByRole("button", { name: /Bật mic/ }).click();
await a.waitForTimeout(6000);
const states = await a.evaluate(() => [...document.querySelectorAll("li span[aria-hidden]")].map((x) => x.textContent));
console.log("mic marks on A", JSON.stringify(states));
const bMarks = await b.evaluate(() => [...document.querySelectorAll("li span[aria-hidden]")].map((x) => x.textContent));
console.log("mic marks on B", JSON.stringify(bMarks));
// gift from A to B
await a.getByRole("button", { name: "Tặng hoa" }).first().click();
await a.screenshot({ path: `${SHOTS}/05-gift-sheet.png` });
await a.getByRole("button", { name: /🌸 Bình/ }).click();
await b.getByRole("status").filter({ hasText: /sent you a flower/ }).first().waitFor({ timeout: 8000 }).then(() => console.log("gift toast on B")).catch(() => console.log("no gift toast on B"));
await b.screenshot({ path: `${SHOTS}/05b-gift-received-en.png` });
const bXu = await b.evaluate(() => JSON.parse(localStorage.getItem("tieulong.progress.v1")).xu);
console.log("B xu after flower", bXu);
// extend
await c.getByRole("button", { name: /\+10/ }).first().click();
await a.waitForTimeout(1500);
console.log("clock after extend", await a.locator("span[aria-label]").filter({ hasText: /\d\d:\d\d/ }).first().textContent());
// report + block D from A
await a.locator("li button").nth(3).click();
await a.screenshot({ path: `${SHOTS}/06-person-sheet.png` });
await a.getByRole("button", { name: "Báo cáo" }).click();
await a.getByRole("button", { name: "Quấy rối" }).click();
await a.getByText(/24 giờ/).waitFor({ timeout: 5000 });
console.log("report ok");
await a.locator("li button").nth(3).click();
await a.getByRole("button", { name: "Chặn người này" }).click();
await d.getByPlaceholder("Nhắn tin...").fill("tin của Dũng");
await d.getByRole("button", { name: "Gửi" }).click();
await b.getByText("tin của Dũng").waitFor({ timeout: 8000 });
await a.waitForTimeout(1000);
console.log("A sees blocked msg?", await a.getByText("tin của Dũng").count());
// topics list on D (vi)
await d.goto(`${BASE}/tro-chuyen/chu-de/`);
await d.waitForTimeout(3000);
await d.screenshot({ path: `${SHOTS}/07-topics.png` });
await d.goto(`${BASE}/tro-chuyen/`);
await d.waitForTimeout(2000);
await d.screenshot({ path: `${SHOTS}/08-hub.png` });
await browser.close();
