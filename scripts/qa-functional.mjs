import { chromium } from "playwright-core";

const base = process.env.QA_BASE || "http://127.0.0.1:4321";
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
};

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--disable-gpu"],
});

const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "ru-RU" });
await desktop.addInitScript(() => { try { localStorage.setItem("nu_cookie_ok", "1"); } catch {} });
const page = await desktop.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

// --- FAQ, slider, dialogs on the home page ----------------------------------
await page.goto(base + "/", { waitUntil: "load", timeout: 90000 });
await page.waitForTimeout(700);

const faqItems = page.locator(".faq-item");
await faqItems.nth(1).locator("summary").click();
check("FAQ: второй вопрос раскрывается", await faqItems.nth(1).evaluate((el) => el.open));

await page.locator("#reviews").scrollIntoViewIfNeeded();
await page.waitForTimeout(300);
const track = page.locator("[data-reviews-track]").first();
const before = await track.evaluate((el) => el.scrollLeft);
await page.locator("[data-reviews-next]").first().click();
await page.waitForTimeout(700);
const after = await track.evaluate((el) => el.scrollLeft);
check("Отзывы: кнопка «вперёд» прокручивает слайдер", after > before + 50, `${before} → ${after}`);

await page.locator(".video-facade").first().scrollIntoViewIfNeeded();
await page.waitForTimeout(200);
await page.locator(".video-facade").first().click();
await page.waitForTimeout(400);
const videoOpen = await page.locator("#video-dialog").evaluate((el) => el.open);
const iframeSrc = await page.locator("#video-dialog iframe").getAttribute("src").catch(() => null);
check("Шоурил: открывается модальное окно с плеером", videoOpen && !!iframeSrc && iframeSrc.includes("video_ext.php"), iframeSrc || "");
await page.locator("#video-dialog [data-dialog-close]").click();
await page.waitForTimeout(200);
check("Шоурил: закрывается, iframe выгружается", await page.locator("#video-dialog").evaluate((el) => !el.open && !el.querySelector("iframe")));

await page.locator(".gallery__item").first().scrollIntoViewIfNeeded();
await page.waitForTimeout(800);
await page.locator(".gallery__item").first().click();
await page.waitForTimeout(300);
const lightboxOpen = await page.locator("#lightbox").evaluate((el) => el.open);
const lightboxSrc = await page.locator("#lightbox [data-lightbox-img]").getAttribute("src");
check("Галерея: открывается лайтбокс с фото", lightboxOpen && !!lightboxSrc && lightboxSrc.startsWith("/"), lightboxSrc || "");
await page.locator("#lightbox [data-dialog-close]").click();

// --- Booking form: validation, step transition, payload, success -----------
await page.locator('a[href="#booking"]').first().click();
await page.waitForTimeout(350);
check("Попап брони: открывается по CTA и показывает форму", await page.locator("#booking").evaluate((el) => el instanceof HTMLDialogElement && el.open));
check("Попап брони: форма одна и находится внутри диалога", await page.locator("form[data-booking-form]").count() === 1 && await page.locator("#booking form[data-booking-form]").count() === 1);
check("Попап брони: фокус перенесён внутрь формы", await page.evaluate(() => !!document.activeElement?.closest("#booking")));
await page.locator("[data-booking-next]").click();
check("Форма: без выбора повода второй шаг не открывается", await page.locator('[data-step="2"]').isHidden());
check("Форма: показывается понятная ошибка", (await page.locator("[data-event-error]").innerText()).length > 10);

await page.locator('input[name="Формат мероприятия"][value="Свадьба"]').check({ force: true });
await page.locator("#booking-date").fill("2027-06-12");
await page.locator("#booking-city").fill("Москва, загородная площадка");
await page.locator("[data-booking-next]").click();
check("Форма: шаг 2 открывается", await page.locator('[data-step="2"]').isVisible());
check("Форма: счётчик шагов обновлён", (await page.locator("[data-booking-count]").innerText()).includes("02"));

await page.locator("#booking-name").fill("Анна Тестова");
await page.locator("#booking-phone").fill("9533330972");
await page.locator("#booking-contact").selectOption("Telegram");
await page.locator("#booking-comment").fill("Тест формы, не обрабатывать");
await page.locator("#booking-consent").check();

let postData = null;
let requestContentType = null;
await page.route("https://forms.tildaapi.com/procces/", async (route) => {
  const req = route.request();
  requestContentType = req.headers()["content-type"] || "";
  postData = req.postData() || "";
  await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: "success" }) });
});
await page.locator("[data-booking-submit]").click();
await page.waitForTimeout(500);
const successVisible = await page.locator("[data-booking-success]").isVisible();
check("Форма: успешная отправка открывает экран благодарности", successVisible);
const parsed = new URLSearchParams(postData || "");
const payloadChecks = {
  "Name": "Анна Тестова",
  "Phone": "+7 (953) 333-09-72",
  "Date": "12-06-2027",
  "Формат мероприятия": "Свадьба",
  "tildaspec-formid": "form2689312801",
  "tildaspec-formskey": "f54d5328ec211751a92ee44713274727",
};
for (const [k, v] of Object.entries(payloadChecks)) {
  check(`Payload: ${k}`, parsed.get(k) === v, parsed.get(k) || "нет поля");
}
check("Payload: город и контакт упакованы в Комментарий", (parsed.get("Комментарий") || "").includes("Город/площадка") && (parsed.get("Комментарий") || "").includes("Telegram"));
check("Payload: есть оба получателя formservices[]", parsed.getAll("formservices[]").length === 2);
check("Payload: date отправлен в формате Tilda", parsed.get("Date") === "12-06-2027");
check("Форма: событие form_submit попало в dataLayer", await page.evaluate(() => window.dataLayer.some((e) => e.event === "form_submit")));
check("Форма: Content-Type корректный", (requestContentType || "").includes("application/x-www-form-urlencoded"), requestContentType || "");
await page.unroute("https://forms.tildaapi.com/procces/");

// --- Booking form: network failure → Telegram fallback ----------------------
const page2 = await desktop.newPage();
await page2.goto(base + "/wedding/", { waitUntil: "load", timeout: 90000 });
await page2.locator('a[href="#booking"]').first().click();
await page2.waitForTimeout(250);
await page2.locator('input[name="Формат мероприятия"][value="Свадьба"]').check({ force: true });
await page2.locator("[data-booking-next]").click();
await page2.locator("#booking-name").fill("Иван Тестов");
await page2.locator("#booking-phone").fill("9533330972");
await page2.locator("#booking-consent").check();
await page2.route("https://forms.tildaapi.com/procces/", (route) => route.abort());
await page2.locator("[data-booking-submit]").click();
await page2.waitForTimeout(700);
const fallbackVisible = await page2.locator("[data-form-error]").isVisible();
const fallbackHref = await page2.locator("[data-telegram-fallback]").getAttribute("href");
check("Форма: при сбое сети показывается резервный способ", fallbackVisible && !!fallbackHref && fallbackHref.includes("t.me/umnikovlife?text="));
check("Форма: fallback содержит данные заявки", decodeURIComponent(fallbackHref || "").includes("Иван Тестов"));
await page2.close();

// --- Booking form: Tilda needcaptcha → token → resubmit success ------------
const page3 = await desktop.newPage();
let captchaCalls = 0;
let secondPayload = "";
await page3.route("https://forms.tildaapi.com/procces/", async (route) => {
  captchaCalls += 1;
  if (captchaCalls === 1) {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ needcaptcha: 1 }) });
  } else {
    secondPayload = route.request().postData() || "";
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: "success" }) });
  }
});
await page3.goto(base + "/", { waitUntil: "load", timeout: 90000 });
await page3.locator('a[href="#booking"]').first().click();
await page3.waitForTimeout(250);
await page3.locator('input[name="Формат мероприятия"][value="Юбилей"]').check({ force: true });
await page3.locator("[data-booking-next]").click();
await page3.locator("#booking-name").fill("Проверка Капчи");
await page3.locator("#booking-phone").fill("9990000000");
await page3.locator("#booking-consent").check();
await page3.locator("[data-booking-submit]").click();
await page3.waitForTimeout(300);
const captchaShown = await page3.locator("#nu-tilda-captcha iframe").isVisible();
const captchaSrc = await page3.locator("#nu-tilda-captcha iframe").getAttribute("src");
check("Captcha: при ответе needcaptcha показывается окно проверки", captchaShown && (captchaSrc || "").includes("/procces/captcha/?tildaspec-formid=form2689312801"), captchaSrc || "");
check("Captcha: окно проверки находится внутри открытого диалога и видно над формой", await page3.locator("#booking #nu-tilda-captcha").count() === 1);
await page3.evaluate(() => window.dispatchEvent(new MessageEvent("message", { data: "test-captcha-token", origin: "https://forms.tildaapi.com" })));
await page3.waitForTimeout(600);
check("Captcha: после решения форма отправляется повторно", await page3.locator("[data-booking-success]").isVisible());
check("Captcha: токен tildaspec-tildacaptcha уходит в повторном запросе", new URLSearchParams(secondPayload).get("tildaspec-tildacaptcha") === "test-captcha-token");
await page3.unroute("https://forms.tildaapi.com/procces/");
await page3.close();

// --- Mobile menu ------------------------------------------------------------
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "ru-RU" });
await mobile.addInitScript(() => { try { localStorage.setItem("nu_cookie_ok", "1"); } catch {} });
const m = await mobile.newPage();
await m.goto(base + "/", { waitUntil: "load", timeout: 90000 });
await m.locator("[data-menu-open]").click();
await m.waitForTimeout(250);
const menuVisible = await m.locator("#mobile-menu").isVisible();
const expanded = await m.locator("[data-menu-open]").getAttribute("aria-expanded");
check("Мобильное меню: открывается", menuVisible && expanded === "true");
check("Мобильное меню: блокирует скролл фона", await m.evaluate(() => document.body.classList.contains("is-locked")));
await m.locator("[data-menu-close]").click();
await m.waitForTimeout(200);
check("Мобильное меню: закрывается крестиком", await m.locator("#mobile-menu").isHidden());
await mobile.close();

check("JS: нет ошибок в консоли и window.onerror", errors.length === 0, errors.join(" | "));
await desktop.close();
await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(`\nTOTAL ${results.length}, PASS ${results.length - failed.length}, FAIL ${failed.length}`);
if (failed.length) process.exitCode = 1;
