import { chromium } from "playwright-core";

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--disable-gpu", "--host-resolver-rules=MAP nikitaumnikov.ru 127.0.0.1"],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "ru-RU", ignoreHTTPSErrors: true });
const page = await context.newPage();
await page.route("https://mc.yandex.ru/**", (route) => route.abort());
let apiResponse = null;
page.on("response", async (res) => {
  if (res.url().includes("forms.tildaapi.com/procces/") && res.request().method() === "POST") {
    let body = "";
    try { body = (await res.text()).slice(0, 700); } catch {}
    apiResponse = { status: res.status(), body };
  }
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto("https://nikitaumnikov.ru:8443/", { waitUntil: "load", timeout: 60000 });
console.log("origin", await page.evaluate(() => location.origin));
console.log("analytics", await page.evaluate(() => typeof window.nuMetrikaId));
await page.locator("#booking").scrollIntoViewIfNeeded();
await page.locator('input[name="Формат мероприятия"][value="Свадьба"]').check({ force: true });
await page.locator("#booking-date").fill("2027-06-12");
await page.locator("[data-booking-next]").click();
await page.locator("#booking-name").fill("QA проверка происхождения");
await page.locator("#booking-phone").fill("9990000000");
await page.locator("#booking-consent").check();
await page.locator("[data-booking-submit]").click();
await page.waitForTimeout(3500);
const state = {
  captchaVisible: await page.locator("#nu-tilda-captcha").isVisible().catch(() => false),
  captchaFrame: await page.locator("#nu-tilda-captcha iframe").getAttribute("src").catch(() => null),
  successVisible: await page.locator("[data-booking-success]").isVisible().catch(() => false),
  fallbackVisible: await page.locator("[data-form-error]").isVisible().catch(() => false),
  errorText: await page.locator("[data-form-error]").innerText().catch(() => ""),
  frames: page.frames().map((f) => f.url()).filter((u) => u.includes("captcha")),
};
console.log(JSON.stringify({ state, apiResponse, errors }, null, 2));
if (state.captchaVisible) {
  const frame = page.frames().find((f) => f.url().includes("/procces/captcha/"));
  console.log("captcha frame title:", await frame.title().catch(() => "?"));
  console.log("captcha frame text:", (await frame.locator("body").innerText().catch(() => "")).slice(0, 500));
  const sc = page.frames().find((f) => f.url().includes("smartcaptcha.yandexcloud.net/checkbox"));
  if (sc) {
    console.log("smartcaptcha html:", (await sc.locator("body").innerHTML().catch(() => "")).slice(0, 1800));
    await sc.locator('input[role="checkbox"]').click().catch((e) => console.log("captcha click failed", String(e).slice(0, 200)));
    await page.waitForTimeout(5000);
    console.log(
      JSON.stringify({
        afterCaptchaClick: {
          successVisible: await page.locator("[data-booking-success]").isVisible().catch(() => false),
          captchaVisible: await page.locator("#nu-tilda-captcha").isVisible().catch(() => false),
          apiResponse,
          frames: page.frames().map((f) => f.url()).filter((u) => u.includes("smartcaptcha") || u.includes("/procces/captcha/")),
        },
      }, null, 2)
    );
  }
}
await page.screenshot({ path: "../../research/qa-screens/prod-origin-captcha.png", fullPage: false });
await browser.close();
