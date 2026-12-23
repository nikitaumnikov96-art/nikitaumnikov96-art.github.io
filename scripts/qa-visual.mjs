import { chromium } from "playwright-core";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, "../../research/qa-screens");
await fs.mkdir(outDir, { recursive: true });

const base = process.env.QA_BASE || "http://127.0.0.1:4321";
const executablePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ["--disable-gpu", "--hide-scrollbars", "--force-color-profile=srgb"],
});

const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, locale: "ru-RU" });
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: "ru-RU" });
for (const context of [desktop, mobile]) {
  await context.addInitScript(() => {
    try {
      localStorage.setItem("nu_cookie_ok", "1");
    } catch {}
  });
}

const shotPages = (process.env.QA_PAGES || "/").split(",").filter(Boolean);
const report = [];

for (const route of shotPages) {
  for (const [kind, context] of [["desktop", desktop], ["mobile", mobile]]) {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (err) => errors.push("PAGEERROR " + err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push("CONSOLE " + msg.text());
    });
    page.on("requestfailed", (req) => errors.push("REQUESTFAIL " + req.url() + " " + (req.failure()?.errorText || "")));
    await page.goto(base + route, { waitUntil: "load", timeout: 90000 });
    await page.evaluate(async () => { await document.fonts.ready; });
    await page.waitForTimeout(800);
    const metrics = await page.evaluate(() => ({
      title: document.title,
      h1: [...document.querySelectorAll("h1")].map((h) => h.innerText.trim()),
      h2: [...document.querySelectorAll("h2")].map((h) => h.innerText.trim()).slice(0, 12),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      height: document.documentElement.scrollHeight,
      navDisplay: getComputedStyle(document.querySelector(".site-nav")).display,
      imageCount: document.images.length,
      brokenImgs: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src),
      brokenRealImgs: [...document.images].filter((i) => i.getAttribute("src") && i.complete && i.naturalWidth === 0).map((i) => i.src),
      fonts: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
    }));
    const name = `${route === "/" ? "home" : route.replace(/^\/|\/$/g, "").replaceAll("/", "-")}-${kind}`;
    if (kind === "desktop") {
      await page.screenshot({ path: path.join(outDir, `${name}-viewport.png`), fullPage: false });
      // Trigger lazy content, then take full-page screenshot.
      await page.evaluate(async () => {
        document.documentElement.style.scrollBehavior = "auto";
        for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight * 0.85) {
          window.scrollTo({ top: y, behavior: "instant" });
          await new Promise((r) => setTimeout(r, 160));
        }
        window.scrollTo({ top: 0, behavior: "instant" });
        await new Promise((r) => setTimeout(r, 800));
      });
      await page.waitForFunction(
        () => [...document.images].filter((i) => i.getAttribute("src")).every((i) => i.complete),
        null,
        { timeout: 45000 }
      ).catch(() => {});
      await page.waitForTimeout(800);
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(outDir, `${name}-full.png`), fullPage: true });
    } else {
      await page.screenshot({ path: path.join(outDir, `${name}-viewport.png`), fullPage: false });
    }
    report.push({ route, kind, errors, ...metrics });
    await page.close();
  }
}

await fs.writeFile(path.join(outDir, "visual-report.json"), JSON.stringify(report, null, 2), "utf8");
console.log(JSON.stringify(report.map((r) => ({ route: r.route, kind: r.kind, errors: r.errors.length, overflow: r.scrollWidth - r.innerWidth, height: r.height, h1: r.h1, broken: r.brokenRealImgs })), null, 2));
await browser.close();
