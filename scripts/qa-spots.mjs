import { chromium } from "playwright-core";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(__dirname, "../../research/qa-screens");
const base = process.env.QA_BASE || "http://127.0.0.1:4321";
const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--disable-gpu", "--hide-scrollbars"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "ru-RU" });
await context.addInitScript(() => { try { localStorage.setItem("nu_cookie_ok", "1"); } catch {} });
const page = await context.newPage();
const logs = [];
page.on("console", (m) => { if (m.type() === "error") logs.push("CONSOLE " + m.text()); });
page.on("pageerror", (e) => logs.push("PAGEERROR " + e.message));
await page.goto(base + "/", { waitUntil: "load", timeout: 90000 });
await page.evaluate(async () => { await document.fonts.ready; });
await page.waitForTimeout(600);

for (const selector of ["#showreel", "#gallery", "#reviews", "#booking"]) {
  await page.evaluate((sel) => {
    document.documentElement.style.scrollBehavior = "auto";
    document.querySelector(sel)?.scrollIntoView({ block: "start", behavior: "instant" });
  }, selector);
  await page.waitForTimeout(1600);
  const info = await page.evaluate((sel) => {
    const root = document.querySelector(sel);
    const imgs = [...root.querySelectorAll("img")].map((i) => ({ src: i.currentSrc.slice(-100), complete: i.complete, nw: i.naturalWidth, nh: i.naturalHeight, rect: i.getBoundingClientRect().toJSON(), opacity: getComputedStyle(i).opacity }));
    return { sel, y: window.scrollY, rootRevealed: root.getAttribute("data-reveal") ? root.classList.contains("is-revealed") : null, images: imgs };
  }, selector);
  logs.push(JSON.stringify(info));
  await page.screenshot({ path: path.join(out, `spot-${selector.slice(1)}.png`), fullPage: false });
}
await fs.writeFile(path.join(out, "spot-report.txt"), logs.join("\n"), "utf8");
console.log(logs.join("\n"));
await browser.close();
