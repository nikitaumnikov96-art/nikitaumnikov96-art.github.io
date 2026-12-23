import { chromium } from "playwright-core";
import fs from "node:fs/promises";

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--disable-gpu"],
});
const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "ru-RU" });
const page = await context.newPage();
let captured = null;
await page.route("**/procces/**", async (route) => {
  const req = route.request();
  captured = {
    url: req.url(),
    method: req.method(),
    headers: await req.allHeaders(),
    postData: req.postData(),
  };
  await route.abort();
});
await page.goto("https://nikitaumnikov.ru/", { waitUntil: "load", timeout: 90000 });
await page.waitForTimeout(2500);
await page.locator('a[href="#popup:obshiy"], a[href$="#popup:obshiy"]').first().click({ force: true });
await page.waitForTimeout(1200);
const form = page.locator('form[name="form2689312801"]:visible').first();
await form.locator('input[name="Name"]').fill("ТЕСТ захвата запроса");
await form.locator('input[name="Phone"]').fill("+79990000000");
await form.locator('input[name="Date"]').fill("12-06-2027");
await form.locator('select[name="Формат мероприятия"]').selectOption({ label: "Свадьба" }).catch(async () => {
  await form.locator('select[name="Формат мероприятия"]').selectOption({ index: 1 });
});
await form.locator('button[type="submit"]').click();
await page.waitForTimeout(2500);
console.log(JSON.stringify(captured, null, 2));
await fs.writeFile("../../research/tilda-form-request-capture.json", JSON.stringify(captured, null, 2), "utf8");
await page.screenshot({ path: "../../research/qa-screens/tilda-form-capture.png", fullPage: false });
await browser.close();
