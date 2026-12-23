import { chromium } from "playwright-core";

const base = process.env.QA_BASE || "http://127.0.0.1:4321";
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--disable-gpu"],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "ru-RU" });
const page = await context.newPage();
if (process.env.QA_ORIGIN === "production") {
  await page.route("https://forms.tildaapi.com/procces/", async (route) => {
    const headers = { ...(await route.request().allHeaders()), origin: "https://nikitaumnikov.ru", referer: "https://nikitaumnikov.ru/" };
    await route.continue({ headers });
  });
}
let responseBody = null;
let responseStatus = null;
page.on("response", async (res) => {
  if (res.url().includes("forms.tildaapi.com/procces/")) {
    responseStatus = res.status();
    try { responseBody = (await res.text()).slice(0, 500); } catch {}
  }
});
let requestFailure = null;
page.on("requestfailed", (req) => {
  if (req.url().includes("forms.tildaapi.com")) requestFailure = req.failure()?.errorText || "failed";
});
await page.goto(base + "/", { waitUntil: "load", timeout: 90000 });
await page.locator("#booking").scrollIntoViewIfNeeded();
await page.locator('input[name="Формат мероприятия"][value="Свадьба"]').check({ force: true });
await page.locator("#booking-date").fill("2027-06-12");
await page.locator("#booking-city").fill("QA-проверка, Москва");
await page.locator("[data-booking-next]").click();
await page.locator("#booking-name").fill("ТЕСТ нового сайта (не обрабатывать)");
await page.locator("#booking-phone").fill("9990000000");
await page.locator("#booking-contact").selectOption("Telegram");
await page.locator("#booking-comment").fill("Автоматическая проверка отправки формы нового сайта. Это тест, отвечать не нужно.");
await page.locator("#booking-consent").check();
await page.locator("[data-booking-submit]").click();
const result = await Promise.race([
  page.locator("[data-booking-success]").waitFor({ state: "visible", timeout: 30000 }).then(() => "success").catch(() => null),
  page.locator("[data-form-error]").waitFor({ state: "visible", timeout: 30000 }).then(() => "fallback").catch(() => null),
]);
console.log(JSON.stringify({ result, responseStatus, responseBody, requestFailure }, null, 2));
await page.screenshot({ path: "../../research/qa-screens/form-real-result.png", fullPage: false });
await browser.close();
