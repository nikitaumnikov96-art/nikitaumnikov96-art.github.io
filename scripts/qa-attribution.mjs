import { chromium } from "playwright-core";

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
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "ru-RU" });
await context.addInitScript(() => { try { localStorage.setItem("nu_cookie_ok", "1"); } catch {} });
const page = await context.newPage();
let payload = null;
let postCount = 0;
await page.route("https://forms.tildaapi.com/procces/**", async (route) => {
  if (route.request().method() === "POST") {
    postCount++;
    payload = new URLSearchParams(route.request().postData() || "");
    await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    return;
  }
  await route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>captcha stub</title>" });
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

const query = "utm_source=yandex&utm_medium=cpc&utm_campaign=winter&utm_content=ad-1&utm_term=vedushchiy&yclid=yabc123&gclid=gabc456";
await page.goto(`${base}/?${query}`, { waitUntil: "load", timeout: 90000 });
const stored = await page.evaluate(() => JSON.parse(sessionStorage.getItem("nu_attribution") || "{}"));
check("UTM: параметры первого входа сохранены в сессии", stored.utm_source === "yandex" && stored.utm_medium === "cpc" && stored.utm_campaign === "winter" && stored.yclid === "yabc123" && stored.gclid === "gabc456");
check("UTM: сохранён landing page", String(stored.landing || "").includes("utm_source=yandex"));

await page.locator('[data-goal="cta_hero"]').click();
await page.waitForTimeout(250);
await page.locator('input[name="Формат мероприятия"][value="Свадьба"]').check({ force: true });
await page.locator("#booking-date").fill("2027-08-14");
await page.locator("#booking-city").fill("Москва");
await page.locator("[data-booking-next]").click();
await page.locator("#booking-name").fill("Анна UTM");
await page.locator("#booking-phone").fill("9990000002");
await page.locator("#booking-contact").selectOption("Telegram");
await page.locator("#booking-consent").check();
await page.locator("[data-booking-submit]").click();
await page.waitForTimeout(500);

check("UTM: форма отправила данные", postCount === 1 && !!payload);
if (payload) {
  check("Payload: UTM Source", payload.get("UTM Source") === "yandex", payload.get("UTM Source") || "");
  check("Payload: UTM Medium", payload.get("UTM Medium") === "cpc", payload.get("UTM Medium") || "");
  check("Payload: UTM Campaign", payload.get("UTM Campaign") === "winter", payload.get("UTM Campaign") || "");
  check("Payload: UTM Content", payload.get("UTM Content") === "ad-1", payload.get("UTM Content") || "");
  check("Payload: UTM Term", payload.get("UTM Term") === "vedushchiy", payload.get("UTM Term") || "");
  check("Payload: Yclid", payload.get("Yclid") === "yabc123", payload.get("Yclid") || "");
  check("Payload: Gclid", payload.get("Gclid") === "gabc456", payload.get("Gclid") || "");
  check("Payload: Landing Page", (payload.get("Landing Page") || "").includes("utm_source=yandex"));
}

await page.goto(base + "/about/", { waitUntil: "load", timeout: 90000 });
const afterNav = await page.evaluate(() => JSON.parse(sessionStorage.getItem("nu_attribution") || "{}"));
check("UTM: источник сохраняется при переходе на другую страницу", afterNav.utm_source === "yandex" && afterNav.utm_campaign === "winter");
check("JS: нет ошибок", errors.length === 0, errors.join(" | "));

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\nTOTAL ${results.length}, PASS ${results.length - failed.length}, FAIL ${failed.length}`);
if (failed.length) process.exitCode = 1;
