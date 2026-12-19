import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { buildSync } from "esbuild";
import { chromium, type Browser } from "playwright-core";

// The DOM fallback rewrites stray Vietnamese UI text in the page. Pinyin such as "máng" is spelled
// exactly like a Vietnamese word, so pinyin, hanzi and user-written text must never be rewritten,
// while ordinary Vietnamese UI labels must still be translated.

const TOKENS = ["máng", "bù", "cái", "lái", "dài dòng", "mì", "táo", "báo", "sùdù", "nénglì"];
const UI = ["Đóng vai", "Tiếp tục", "Quay lại"];

function table(locale: string) {
  const merged: Record<string, string> = {};
  if (locale === "en") return JSON.parse(readFileSync("src/i18n/en.json", "utf8")) as Record<string, string>;
  for (const name of readdirSync("public/i18n").filter((n) => n.startsWith(`${locale}-`)).sort()) {
    Object.assign(merged, JSON.parse(readFileSync(join("public/i18n", name), "utf8")));
  }
  return merged;
}

function bundle() {
  const entry = `
    import { startEnglishDomFallback } from "./src/i18n/dom-fallback";
    import { setEnglish, setTable } from "./src/i18n";
    window.__t = { startEnglishDomFallback, setEnglish, setTable };
  `;
  return buildSync({ stdin: { contents: entry, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "iife", platform: "browser", alias: { "@": join(process.cwd(), "src") }, logLevel: "silent" }).outputFiles[0].text;
}

function fixture() {
  const tok = TOKENS.map((t, i) => `<span class="tok" data-i="${i}">${t}</span>`).join(" ");
  const sentence = "Mā, nǐ máng ma?";
  return `<!doctype html><html lang="vi"><body>
    <p id="ui-text">Đóng vai</p>
    <button id="ui-attr" aria-label="Quay lại" title="Tiếp tục">x</button>
    <p id="mixed"> Tiếp tục </p>
    <div id="a-data" data-no-translate>${tok}</div>
    <div id="a-translate" translate="no">${tok}</div>
    <div id="a-class" class="notranslate">${tok}</div>
    <div id="a-lang" lang="zh-Latn-pinyin">${tok}</div>
    <div id="a-langzh" lang="zh-Hans">${tok}</div>
    <div id="a-pinyin" class="pinyin">${tok}</div>
    <div id="a-hanzi" class="hanzi">${tok}</div>
    <div id="a-dpinyin" data-pinyin="x">${tok}</div>
    <p id="a-usage" data-usage-pinyin="忙">${tok}</p>
    <div id="nested" data-no-translate><div><span>${sentence}</span><b aria-label="máng">y</b></div></div>
    <p id="sentence" class="pinyin">${sentence}</p>
    <p id="bare-collision">máng</p>
    <div id="later"></div>
  </body></html>`;
}

let browser: Browser | null = null;
test.after(async () => { await browser?.close(); });

type EvalResult = Record<string, string> & { protected: Record<string, string[]> };
const evaluateBody = `async ({ locale, en, other }) => {
        const t = (window).__t;
        t.setEnglish(en);
        if (locale !== "en") t.setTable(locale, other);
        const stop = t.startEnglishDomFallback(document.body, locale);
        // Later insertions and text changes go through the mutation observer.
        const later = document.getElementById("later");
        later.innerHTML = \`<p class="pinyin" id="later-py">máng</p><p id="later-ui">Quay lại</p><p translate="no" id="later-name">bù</p>\`;
        document.getElementById("sentence").firstChild.nodeValue = "Bù máng, xiūxi yíxià.";
        await new Promise((resolve) => setTimeout(resolve, 400));
        stop();
        const texts = (id) => [...document.getElementById(id).querySelectorAll(".tok")].map((el) => el.textContent);
        const ids = ["a-data", "a-translate", "a-class", "a-lang", "a-langzh", "a-pinyin", "a-hanzi", "a-dpinyin", "a-usage"];
        return {
          protected: Object.fromEntries(ids.map((id) => [id, texts(id)])),
          nested: document.getElementById("nested").textContent,
          nestedLabel: document.querySelector("#nested b").getAttribute("aria-label"),
          sentence: document.getElementById("sentence").textContent,
          laterPy: document.getElementById("later-py").textContent,
          laterName: document.getElementById("later-name").textContent,
          laterUi: document.getElementById("later-ui").textContent,
          uiText: document.getElementById("ui-text").textContent,
          uiAria: document.getElementById("ui-attr").getAttribute("aria-label"),
          uiTitle: document.getElementById("ui-attr").getAttribute("title"),
          mixed: document.getElementById("mixed").textContent,
          bare: document.getElementById("bare-collision").textContent,
        };
}`;

for (const locale of ["en", "es", "ja", "th"]) {
  test(`DOM fallback (${locale}) never rewrites protected pinyin/hanzi but still translates UI labels`, async () => {
    browser ??= await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
    const page = await browser.newPage();
    try {
      await page.setContent(fixture());
      await page.addScriptTag({ content: bundle() });
      const en = table("en");
      const other = locale === "en" ? {} : table(locale);
      const result = await page.evaluate(`(${evaluateBody})(${JSON.stringify({ locale, en, other })})`) as EvalResult;
      for (const [id, values] of Object.entries(result.protected)) assert.deepEqual(values, TOKENS, `${locale}: #${id} was rewritten`);
      assert.equal(result.nested, "Mā, nǐ máng ma?y");
      assert.equal(result.nestedLabel, "máng");
      assert.equal(result.sentence, "Bù máng, xiūxi yíxià.");
      assert.equal(result.laterPy, "máng");
      assert.equal(result.laterName, "bù");
      const expected = (vi: string) => (locale === "en" ? table("en")[vi] : table(locale)[vi] ?? table("en")[vi]);
      assert.equal(result.uiText, expected("Đóng vai"));
      assert.equal(result.uiAria, expected("Quay lại"));
      assert.equal(result.uiTitle, expected("Tiếp tục"));
      assert.equal(result.mixed, ` ${expected("Tiếp tục")} `);
      assert.equal(result.laterUi, expected("Quay lại"));
      for (const vi of UI) assert.notEqual(expected(vi), vi, `${locale}: UI sample ${vi} has no translation`);
      // Documents the collision itself: an unprotected "máng" is a Vietnamese word to the fallback.
      assert.equal(result.bare, expected("máng"));
    } finally {
      await page.close();
    }
  });
}

function sources(dir: string, out: string[] = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sources(path, out);
    else if (path.endsWith(".tsx")) out.push(path);
  }
  return out;
}

test("every pinyin render site in src/ carries translation protection", () => {
  const rendered = /\{[^{}]*(?:\.pinyin|\bpinyin|\.py|\bpy)\b[^{}]*\}/;
  const problems: string[] = [];
  let sites = 0;
  for (const file of sources("src")) {
    readFileSync(file, "utf8").split("\n").forEach((line, index) => {
      if (!rendered.test(line) || !/<[a-z]/.test(line)) return;
      // Only lines that put the pinyin into JSX output, not props passed to components or callbacks.
      if (!/>\s*\{[^{}]*(?:\.pinyin|\bpinyin|\.py|\bpy)\b[^{}]*\}\s*<\//.test(line)) return;
      sites += 1;
      if (!/translate="no"|data-no-translate|className="pinyin|className=\{`pinyin/.test(line)) problems.push(`${file}:${index + 1}: ${line.trim().slice(0, 140)}`);
    });
  }
  assert.ok(sites >= 35, `expected to find the pinyin render sites, found ${sites}`);
  assert.deepEqual(problems, []);
});

test("the DOM fallback skip list covers every protection marker", () => {
  const source = readFileSync("src/i18n/dom-fallback.ts", "utf8");
  const skip = source.match(/const SKIP = '([^']+)'/)?.[1] ?? "";
  for (const marker of ["[data-no-translate]", '[translate="no"]', ".notranslate", '[lang|="zh"]', ".hanzi", ".pinyin", "[data-pinyin]", "[data-usage-pinyin]", "input", "textarea", "[contenteditable]"]) {
    assert.ok(skip.split(",").includes(marker), `SKIP lacks ${marker}`);
  }
});
