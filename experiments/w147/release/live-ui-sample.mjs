// The published rstats-ui sample in headless Chromium: page errors, the versions it loads, and a first form run.
//   node experiments/w147/release/live-ui-sample.mjs   (from the rStats.js repository, which has playwright)
import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
const loaded = new Set();
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
page.on("response", (r) => { const m = /\/npm\/(@numero-uno-jpn\/rstats(?:-ui)?@[^/]+)\//.exec(r.url()); if (m) loaded.add(`${m[1]} ${r.status()}`); });
await page.goto("https://numero-uno-jpn.github.io/rstats-ui/", { waitUntil: "networkidle", timeout: 180000 });
const forms = await page.$$eval("form", (fs) => fs.length);
const runButtons = await page.$$('button[type="submit"]');
if (runButtons.length > 0) { await runButtons[0].click(); await page.waitForTimeout(5000); }
const results = await page.$$eval('[class*="result"]', (rs) => rs.length);
console.log(JSON.stringify({ title: await page.title(), forms, results, loaded: [...loaded].sort(), errors }, null, 1));
await browser.close();
