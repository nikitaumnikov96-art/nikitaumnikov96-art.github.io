import { chromium } from "playwright-core";
import { fileURLToPath } from "node:url";

const base = process.env.QA_BASE || "http://127.0.0.1:4321";
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
};

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--disable-gpu"],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "ru-RU", reducedMotion: "reduce" });
await context.addInitScript(() => { try { localStorage.setItem("nu_cookie_ok", "1"); } catch {} });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

await page.goto(base + "/about/", { waitUntil: "load", timeout: 90000 });
await page.waitForTimeout(350);
await page.locator(".about-bento").scrollIntoViewIfNeeded();
await page.waitForFunction(() => {
  const img = document.querySelector(".mars-card img");
  return !!img && img.complete && img.naturalWidth > 200;
}, null, { timeout: 15000 });
await page.locator(".looks-grid").scrollIntoViewIfNeeded();
for (const card of await page.locator(".look-card").all()) await card.scrollIntoViewIfNeeded();
await page.waitForFunction(() => [...document.querySelectorAll(".look-card img")].every((img) => img.complete && img.naturalWidth > 100), null, { timeout: 15000 });

const marsCard = page.locator(".mars-card");
const marsImage = marsCard.locator("img");
check("Марс: карточка с фото присутствует", (await marsCard.count()) === 1);
check("Марс: фото загрузилось и видно", (await marsImage.isVisible()) && (await marsImage.evaluate((img) => img.complete && img.naturalWidth > 200)));
check("Марс: у фото подписанный alt", (await marsImage.getAttribute("alt") || "").includes("Марс"));
check("Марс: фото вписано в карточку и не выходит за неё", await marsCard.evaluate((card) => {
  const photo = card.querySelector(".mars-card__media").getBoundingClientRect();
  const box = card.getBoundingClientRect();
  return photo.width > 130 && photo.width < box.width && photo.left >= box.left && photo.right <= box.right && photo.top >= box.top && photo.bottom <= box.bottom;
}));

const lookCards = page.locator(".look-card");
const expected = ["Классика", "Smart casual", "Светлый образ", "Black tie"];
const lookTitles = await lookCards.locator(".look-card__title").allInnerTexts();
check("Костюмы: ровно 4 карточки-образа", (await lookCards.count()) === 4 && JSON.stringify(lookTitles) === JSON.stringify(expected), lookTitles.join(" / "));
const lookInfo = await lookCards.evaluateAll((cards) => cards.map((card) => {
  const img = card.querySelector("img");
  const media = card.querySelector(".look-card__media").getBoundingClientRect();
  return {
    title: card.querySelector(".look-card__title")?.textContent?.trim(),
    src: img?.currentSrc || "",
    complete: !!img?.complete && img.naturalWidth > 100,
    alt: img?.getAttribute("alt") || "",
    ratio: media.width / media.height,
    top: Math.round(card.getBoundingClientRect().top),
  };
}));
check("Костюмы: все 4 фото загрузились и подписаны", lookInfo.every((x) => x.complete && x.alt.length > 20));
check("Костюмы: четыре разных фотографии, не повторы", new Set(lookInfo.map((x) => x.src)).size === 4);
check("Костюмы: на десктопе четыре образа в один ряд", new Set(lookInfo.map((x) => x.top)).size === 1 && lookInfo.every((x) => Math.abs(x.ratio - 0.8) < 0.02));

const desktopDir = fileURLToPath(new URL("../../research/qa-screens/", import.meta.url));
await marsCard.screenshot({ path: desktopDir + "about-mars-desktop.png" });
await page.locator(".looks-grid").screenshot({ path: desktopDir + "about-looks-desktop.png" });
await page.locator('section:has(.looks-grid)').screenshot({ path: desktopDir + "about-looks-section-desktop.png" });

const mobile = await context.newPage();
mobile.on("pageerror", (e) => errors.push(e.message));
mobile.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await mobile.setViewportSize({ width: 390, height: 844 });
await mobile.goto(base + "/about/", { waitUntil: "load", timeout: 90000 });
await mobile.waitForTimeout(300);
await mobile.locator(".about-bento").scrollIntoViewIfNeeded();
await mobile.waitForFunction(() => {
  const img = document.querySelector(".mars-card img");
  return !!img && img.complete && img.naturalWidth > 200;
}, null, { timeout: 15000 });
await mobile.locator(".looks-grid").scrollIntoViewIfNeeded();
for (const card of await mobile.locator(".look-card").all()) await card.scrollIntoViewIfNeeded();
await mobile.waitForFunction(() => [...document.querySelectorAll(".look-card img")].every((img) => img.complete && img.naturalWidth > 100), null, { timeout: 15000 });
check("Мобильный: нет горизонтального overflow", await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
check("Мобильный: фото Марса видно и помещается в экран", await mobile.locator(".mars-card img").evaluate((img) => {
  const r = img.getBoundingClientRect();
  return img.complete && r.width > 100 && r.left >= 0 && r.right <= window.innerWidth;
}));
check("Мобильный: 4 образа идут компактным списком с фото слева", await mobile.locator(".look-card").evaluateAll((cards) => {
  const boxes = cards.map((c) => c.getBoundingClientRect());
  return boxes.length === 4 && boxes.every((b) => b.left >= 0 && b.right <= window.innerWidth) && boxes.every((b, i) => i === 0 || b.top > boxes[i - 1].top) && boxes.every((b) => b.width > b.height / 2);
}));
await mobile.locator(".mars-card").screenshot({ path: desktopDir + "about-mars-mobile.png" });
await mobile.locator(".looks-grid").screenshot({ path: desktopDir + "about-looks-mobile.png" });

check("JS: нет ошибок в консоли и window.onerror", errors.length === 0, errors.join(" | "));
await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(`\nTOTAL ${results.length}, PASS ${results.length - failed.length}, FAIL ${failed.length}`);
if (failed.length) process.exitCode = 1;
