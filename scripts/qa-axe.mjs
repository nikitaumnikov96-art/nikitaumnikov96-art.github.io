import { chromium } from "playwright-core";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const axeSource = await fs.readFile(require.resolve("axe-core/axe.min.js"), "utf8");
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const base = process.env.QA_BASE || "http://127.0.0.1:4321";
const pages = (process.env.QA_PAGES || "/,/wedding/,/business/,/anniversary/,/graduation/,/conference/,/graduation/9-class/,/graduation/11-class/,/about/,/prices/,/cases/,/reviews/,/contacts/,/blog/,/pdd/,/blog/kak-vybrat-vedushchego-na-svadbu/,/blog/moderator-konferentsii/").split(",");

const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--disable-gpu"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "ru-RU", reducedMotion: "reduce" });
await context.addInitScript(() => { try { localStorage.setItem("nu_cookie_ok", "1"); } catch {} });
const page = await context.newPage();
const report = [];
for (const route of pages) {
  await page.goto(base + route, { waitUntil: "load", timeout: 90000 });
  await page.waitForTimeout(350);
  await page.addScriptTag({ content: axeSource });
  const result = await page.evaluate(async () => await window.axe.run(document, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
    resultTypes: ["violations", "incomplete"],
  }));
  const violations = result.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.length,
    targets: v.nodes.slice(0, 4).map((n) => n.target.join(" ")),
  }));
  const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  report.push({ route, violations, seriousCount: serious.length, totalNodes: violations.reduce((n, v) => n + v.nodes, 0) });
  console.log(route, "violations", violations.length, "serious", serious.length, violations.map((v) => `${v.id}(${v.impact})x${v.nodes}`).join(", ") || "—");
}
await fs.writeFile(path.resolve(__dirname, "../../research/axe-report.json"), JSON.stringify(report, null, 2), "utf8");
await browser.close();
