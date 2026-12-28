import { chromium } from "playwright-core";

const base = process.env.QA_BASE || "http://127.0.0.1:4321";
const specs = [
  { path: "/", count: 18 },
  { path: "/wedding/", count: 12 },
  { path: "/graduation/", count: 6 },
];
const viewports = [
  { name: "desktop", width: 1440, height: 1000, cols: 3 },
  { name: "mobile", width: 390, height: 844, cols: 2 },
];

let total = 0;
let failed = 0;
const check = (label, ok, detail = "") => {
  total++;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail ? " — " + detail : ""}`);
};

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--disable-gpu"],
});
for (const viewport of viewports) {
  const context = await browser.newContext({ viewport, locale: "ru-RU", reducedMotion: "reduce" });
  await context.addInitScript(() => { try { localStorage.setItem("nu_cookie_ok", "1"); } catch {} });
  for (const spec of specs) {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    await page.goto(base + spec.path, { waitUntil: "load", timeout: 90000 });
    const cards = page.locator(".gallery__item");
    const count = await cards.count();
    check(`${viewport.name} ${spec.path}: фото ${spec.count}`, count === spec.count, `найдено ${count}`);
    for (const card of await cards.all()) await card.scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () => [...document.querySelectorAll(".gallery__item img")].every((img) => img.complete && img.naturalWidth > 0),
      { timeout: 30000 }
    );
    const layout = await page.locator(".gallery").evaluate((gallery) => {
      const box = (element) => {
        const b = element.getBoundingClientRect();
        return {
          x: Math.round(b.x), y: Math.round(b.y + scrollY),
          width: Math.round(b.width), height: Math.round(b.height),
        };
      };
      const grid = box(gallery);
      const items = [...gallery.querySelectorAll(".gallery__item")].map((button) => ({
        ...box(button),
        image: box(button.querySelector("img")),
        alt: button.querySelector("img")?.getAttribute("alt") || "",
      }));
      return { grid, items };
    });
    const { items } = layout;
    const xs = new Set(items.map((item) => item.x));
    const ys = new Set(items.map((item) => item.y));
    check(`${viewport.name} ${spec.path}: ${viewport.cols} колонки`, xs.size === viewport.cols, `колонок ${xs.size}`);
    check(`${viewport.name} ${spec.path}: все ряды заполнены`, ys.size === Math.ceil(count / viewport.cols) && count % viewport.cols === 0, `рядов ${ys.size}, фото ${count}`);
    const maxWidthSpread = Math.max(...items.map((item) => item.width)) - Math.min(...items.map((item) => item.width));
    const maxHeightSpread = Math.max(...items.map((item) => item.height)) - Math.min(...items.map((item) => item.height));
    check(`${viewport.name} ${spec.path}: одинаковые карточки`, maxWidthSpread <= 1 && maxHeightSpread <= 1, `разброс ${maxWidthSpread}×${maxHeightSpread} px`);
    const ratioOk = items.every((item) => Math.abs(item.width / item.height - 4 / 3) < 0.01);
    check(`${viewport.name} ${spec.path}: пропорции 4:3`, ratioOk);
    const filled = items.every((item) => {
      const i = item.image;
      return Math.abs(i.x - item.x) <= 1 && Math.abs(i.y - item.y) <= 1
        && Math.abs(i.width - item.width) <= 1 && Math.abs(i.height - item.height) <= 1;
    });
    check(`${viewport.name} ${spec.path}: фото заполняют карточку без пустых полос`, filled);
    const datedAlts = items.every((item) => /202[56]/.test(item.alt) && item.alt.length > 20);
    check(`${viewport.name} ${spec.path}: у всех фото содержательный alt с годом 2025/2026`, datedAlts);
    check(`${viewport.name} ${spec.path}: нет JS-ошибок`, errors.length === 0, errors.join(" | "));

    if (spec.path === "/" && viewport.name === "desktop") {
      await page.screenshot({ path: "../research/qa-screens/gallery-home-desktop.png", fullPage: false });
    }
    await page.close();
  }
  await context.close();
}
await browser.close();
console.log(`\nTOTAL ${total}, PASS ${total - failed}, FAIL ${failed}`);
if (failed) process.exitCode = 1;
