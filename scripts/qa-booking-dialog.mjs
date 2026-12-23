import { chromium } from "playwright-core";
import { fileURLToPath } from "node:url";
import fs from "node:fs/promises";
import { createRequire } from "node:module";

const base = process.env.QA_BASE || "http://127.0.0.1:4321";
const require = createRequire(import.meta.url);
const axeSource = await fs.readFile(require.resolve("axe-core/axe.min.js"), "utf8");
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

await page.goto(base + "/", { waitUntil: "load", timeout: 90000 });
const dialog = page.locator("dialog#booking");
check("Попап: до нажатия CTA скрыт", await dialog.isHidden());
check("Попап: в DOM ровно одна форма и один диалог #booking", (await dialog.count()) === 1 && (await page.locator("[data-booking-form]").count()) === 1);
const triggerMeta = await page.locator('a[href="#booking"]').evaluateAll((links) =>
  links.map((link) => ({ label: link.textContent?.trim(), haspopup: link.getAttribute("aria-haspopup"), controls: link.getAttribute("aria-controls") })),
);
check(
  "Все CTA бронирования размечены как триггеры диалога",
  triggerMeta.length >= 3 && triggerMeta.every((t) => t.haspopup === "dialog" && t.controls === "booking"),
  `${triggerMeta.length} ссылок`,
);

const heroTrigger = page.locator('[data-goal="cta_hero"]');
await heroTrigger.click();
await page.waitForTimeout(200);
check("CTA «Проверить свободную дату» открывает попап", (await dialog.evaluate((el) => el.open)) && (await dialog.isVisible()));
check("Попап имеет доступное имя", (await dialog.getAttribute("aria-labelledby")) === "booking-title" && (await page.locator("#booking-title").innerText()).length > 3);
check("Фокус после открытия внутри формы", await page.evaluate(() => !!document.activeElement?.closest("#booking")));
check("Страница заблокирована от прокрутки, пока попап открыт", await page.evaluate(() => document.documentElement.classList.contains("is-booking-open")));
await page.screenshot({ path: fileURLToPath(new URL("../../research/qa-screens/booking-popup-desktop.png", import.meta.url)), fullPage: false });
await page.addScriptTag({ content: axeSource });
const popupAxe = await page.evaluate(async () => await window.axe.run(document.querySelector("dialog#booking"), {
  runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
  resultTypes: ["violations"],
}));
check("Axe в открытом попапе: 0 нарушений", popupAxe.violations.length === 0, popupAxe.violations.map((v) => `${v.id}(${v.impact})x${v.nodes.length}`).join(", "));

await page.keyboard.press("Escape");
await page.waitForTimeout(250);
check("Escape закрывает попап", !(await dialog.evaluate((el) => el.open)));
check("После закрытия скролл страницы возвращается", await page.evaluate(() => !document.documentElement.classList.contains("is-booking-open")));
check("После закрытия фокус вернулся на CTA", await page.evaluate(() => document.activeElement?.getAttribute("data-goal") === "cta_hero"));

await page.locator('[data-goal="cta_header"]').click();
await page.waitForTimeout(200);
check("CTA в шапке открывает тот же попап", await dialog.evaluate((el) => el.open));
await dialog.locator("[data-booking-close]").click();
await page.waitForTimeout(200);
check("Кнопка «×» закрывает попап", !(await dialog.evaluate((el) => el.open)));

await heroTrigger.click();
await page.waitForTimeout(200);
await page.mouse.click(8, 8);
await page.waitForTimeout(200);
check("Клик по затемнению закрывает попап", !(await dialog.evaluate((el) => el.open)));

const hashPage = await context.newPage();
await hashPage.goto(base + "/#booking", { waitUntil: "load", timeout: 90000 });
await hashPage.waitForTimeout(350);
check("Прямой адрес /#booking открывает попап", await hashPage.locator("dialog#booking").evaluate((el) => el.open));
check("После открытия служебный hash убирается из адреса", !hashPage.url().includes("#booking"), hashPage.url());
await hashPage.close();

const crossPage = await context.newPage();
await crossPage.goto(base + "/pdd/", { waitUntil: "load", timeout: 90000 });
await crossPage.locator('a[href="/#booking"]').first().click();
await crossPage.waitForURL(base + "/", { timeout: 15000 });
await crossPage.waitForTimeout(400);
check("Ссылка /#booking со страницы политики открывает попап на главной", await crossPage.locator("dialog#booking").evaluate((el) => el.open));
await crossPage.close();

const mobile = await context.newPage();
await mobile.setViewportSize({ width: 390, height: 844 });
await mobile.goto(base + "/wedding/", { waitUntil: "load", timeout: 90000 });
await mobile.locator('[data-goal="cta_hero_wedding"]').click();
await mobile.waitForTimeout(250);
const box = await mobile.locator("dialog#booking").boundingBox();
check("Мобильный попап помещается в экран", !!box && box.x >= 0 && box.y >= 0 && box.width <= 390 && box.height <= 844, JSON.stringify(box));
check("В мобильном попапе виден первый шаг формы", await mobile.locator('#booking [data-step="1"]').isVisible());
check("Мобильный попап не вызывает горизонтальный overflow", await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
await mobile.screenshot({ path: fileURLToPath(new URL("../../research/qa-screens/booking-popup-mobile.png", import.meta.url)), fullPage: false });
await mobile.close();

check("JS: нет ошибок в консоли и window.onerror", errors.length === 0, errors.join(" | "));
await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(`\nTOTAL ${results.length}, PASS ${results.length - failed.length}, FAIL ${failed.length}`);
if (failed.length) process.exitCode = 1;
