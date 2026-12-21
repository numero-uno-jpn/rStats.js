// The published demo in headless Chromium: the release it loads, page errors, and the "Compare with R" tab.
import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
await page.goto("https://numero-uno-jpn.github.io/rStats.js/demo/", { waitUntil: "load", timeout: 120000 });
await page.waitForFunction(() => document.querySelector('[data-testid="status"]')?.dataset.state !== "loading", null, { timeout: 180000 });
const status = await page.$eval('[data-testid="status"]', (e) => ({ state: e.dataset.state, text: e.textContent }));
const previous = await page.$$('[data-testid="status-previous"]');
await page.click('[data-testid="tab-compare"]');
await page.waitForSelector('[data-testid="compare-summary"][data-done="true"]', { timeout: 300000 });
const compare = await page.$eval('[data-testid="compare-summary"]', (e) => ({ ...e.dataset }));
const newExamples = await page.$$eval('[data-testid="compare-table"] tr[data-id]', (rs) =>
  rs.filter((r) => ["report-apa", "translate-warning"].includes(r.dataset.id)).map((r) => `${r.dataset.id} ${r.className}`));
console.log(JSON.stringify({ status, previousShown: previous.length, compare, newExamples, errors }, null, 1));
await browser.close();
