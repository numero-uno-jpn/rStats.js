// The demo's fall-back on a load timeout: VERSION's jsDelivr files never answer, so after 30 s PREVIOUS must run
// and the status line must say why. Served from the repository root on 127.0.0.1:8766 (/usr/bin/python3 -m http.server
// 8766 --bind 127.0.0.1); run from the root (playwright from node_modules): node <copy of this file> <VERSION without v>.
import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
const version = process.argv[2];
// one chunk of VERSION never answers (as in 1.42.0); the rest load
let held = 0;
await page.route(`**/rstats@${version}/dist/mixed.js`, () => { held++; /* never fulfilled */ });
const t0 = Date.now();
await page.goto("http://127.0.0.1:8766/demo/", { waitUntil: "load", timeout: 60000 });
await page.waitForFunction(() => document.querySelector('[data-testid="status"]')?.dataset.state !== "loading", null, { timeout: 120000 });
const status = await page.$eval('[data-testid="status"]', (e) => ({ state: e.dataset.state, text: e.textContent }));
console.log(JSON.stringify({ seconds: Math.round((Date.now() - t0) / 1000), held, status, errors }, null, 1));
await browser.close();
