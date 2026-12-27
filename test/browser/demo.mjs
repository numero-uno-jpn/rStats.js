// End-to-end test of the demo (demo/) in headless Chromium (Playwright).
//
// The repository is served on a fake origin (http://rstats.test/) through page.route, and the jsDelivr URL of
// the library (dist/rstats.js, dist/mixed.js, dist/regression.js, dist/multivariate.js and their chunks) is
// intercepted and answered with the local dist/, so the real CDN code path is tested.
// Every form operation is driven through the UI: every distribution with d/p/q, every r* function, every test
// and every linear algebra operation. The page must not throw, and no error message may be shown (except where
// an error is the expected outcome). The "Compare with R" tab must report all examples as passing.
//
//   npm run test:browser          (builds first, then runs run.mjs and this file)
//   node test/browser/demo.mjs    (after npm run build)
//   DEMO_SCREENSHOTS=dir node test/browser/demo.mjs   also saves screenshots into dir
//
// Install Chromium beforehand with `npx playwright install chromium`.

import { chromium } from "playwright";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const origin = "http://rstats.test";
const CDN = /^https:\/\/cdn\.jsdelivr\.net\/npm\/@numero-uno-jpn\/rstats@([^/]+)\/dist\/(.+\.js)$/;
/** The release the demo loads and the one before it (demo/app.js) */
const appSource = readFileSync(join(root, "demo", "app.js"), "utf8");
const [VERSION, PREVIOUS] = ["VERSION", "PREVIOUS"].map((k) => new RegExp(`^const ${k} = "v([^"]+)";`, "m").exec(appSource)?.[1]);
/** The plotting libraries of the Plots tab (demo/plotLibs.js): answered with the same versions from node_modules */
const PLOT_LIBS = {
  "https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js": "node_modules/d3/dist/d3.min.js",
  "https://cdn.jsdelivr.net/npm/@observablehq/plot@0.6.19/dist/plot.umd.min.js": "node_modules/@observablehq/plot/dist/plot.umd.min.js",
  "https://cdn.jsdelivr.net/npm/plotly.js-dist-min@4.3.0/plotly.min.js": "node_modules/plotly.js-dist-min/plotly.min.js",
};
/** The libraries of the code blocks (demo/codeFormat.js): Prettier and highlight.js, the same versions from node_modules */
const CODE_LIBS = {
  "https://cdn.jsdelivr.net/npm/prettier@3.10.1/standalone.js": "node_modules/prettier/standalone.js",
  "https://cdn.jsdelivr.net/npm/prettier@3.10.1/plugins/babel.js": "node_modules/prettier/plugins/babel.js",
  "https://cdn.jsdelivr.net/npm/prettier@3.10.1/plugins/estree.js": "node_modules/prettier/plugins/estree.js",
  "https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.12.0/highlight.min.js": "node_modules/@highlightjs/cdn-assets/highlight.min.js",
  "https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.12.0/languages/r.min.js": "node_modules/@highlightjs/cdn-assets/languages/r.min.js",
};
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".R": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
};
const shotsDir = process.env.DEMO_SCREENSHOTS;
const examplesPath = join(root, "demo", "examples.json");
const exampleCount = existsSync(examplesPath) ? JSON.parse(readFileSync(examplesPath, "utf8")).examples.length : 0;
/** The examples on the sample datasets (datasets/; computed only when a tab wants them) */
const datasetExampleIds = existsSync(examplesPath) ? JSON.parse(readFileSync(examplesPath, "utf8")).examples.filter((e) => e.data).map((e) => e.id) : [];
const datasetExampleCount = datasetExampleIds.length;

let failures = 0;
let checks = 0;
function check(name, ok, detail = "") {
  checks++;
  if (!ok) {
    failures++;
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
  }
}

/** Serves files of the repository for the fake origin; directories serve index.html. */
function serveFile(route) {
  const url = new URL(route.request().url());
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith("/")) rel += "index.html";
  const file = normalize(join(root, rel));
  if (!file.startsWith(root.endsWith(sep) ? root : root + sep) || !existsSync(file) || statSync(file).isDirectory()) {
    return route.fulfill({ status: 404, contentType: "text/plain", body: "not found" });
  }
  return route.fulfill({ status: 200, contentType: MIME[extname(file)] ?? "application/octet-stream", body: readFileSync(file) });
}

async function openDemo(browser, { cdn = "ok", query = "", contextOptions = {}, plotLibs = "ok", codeLibs = "ok" } = {}) {
  const context = await browser.newContext({ locale: "en-US", viewport: { width: 1280, height: 900 }, ...contextOptions });
  const page = await context.newPage();
  const errors = [];
  // every request of the page and its workers (the sample datasets must not be fetched when the page opens)
  const requests = [];
  context.on("request", (r) => requests.push(r.url()));
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error" && cdn === "ok") errors.push(`console: ${m.text()}`);
  });
  await page.route(`${origin}/**`, serveFile);
  // cdn: "ok", "404", or "new404" (the new release not yet on npm: its URLs 404, the previous release's are served)
  await page.route(CDN, (route) =>
    cdn === "ok" || (cdn === "new404" && CDN.exec(route.request().url())[1] !== VERSION)
      ? route.fulfill({
          status: 200,
          contentType: "text/javascript; charset=utf-8",
          headers: { "access-control-allow-origin": "*" },
          body: readFileSync(join(root, "dist", ...CDN.exec(route.request().url())[2].split("/"))),
        })
      : route.fulfill({ status: 404, contentType: "text/plain", headers: { "access-control-allow-origin": "*" }, body: "Couldn't find the requested file" }),
  );
  for (const [url, file] of Object.entries(PLOT_LIBS)) {
    await page.route(url, (route) =>
      plotLibs === "ok"
        ? route.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", headers: { "access-control-allow-origin": "*" }, body: readFileSync(join(root, file)) })
        : route.fulfill({ status: 404, contentType: "text/plain", headers: { "access-control-allow-origin": "*" }, body: "not found" }),
    );
  }
  for (const [url, file] of Object.entries(CODE_LIBS)) {
    await page.route(url, (route) =>
      codeLibs === "ok"
        ? route.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", headers: { "access-control-allow-origin": "*" }, body: readFileSync(join(root, file)) })
        : route.fulfill({ status: 404, contentType: "text/plain", headers: { "access-control-allow-origin": "*" }, body: "not found" }),
    );
  }
  await page.goto(`${origin}/demo/${query}`);
  return { context, page, errors, requests };
}

const settle = (page) => page.waitForTimeout(220);

/** Messages of visible error boxes inside a container. */
async function shownErrors(page, scope = "body") {
  return page.$$eval(`${scope} .error-box`, (els) => els.filter((e) => !e.hidden && e.offsetParent !== null).map((e) => e.textContent));
}

async function noErrors(page, name, scope) {
  const errs = await shownErrors(page, scope);
  check(`${name}: no error shown`, errs.length === 0, errs.join(" | "));
}

const tid = (id) => `[data-testid="${id}"]`;

async function setCheck(page, id, on) {
  const box = page.locator(`${tid(id)}`);
  if ((await box.isChecked()) !== on) await box.click();
}

// ---------- tabs ----------

async function testDistributions(page) {
  await page.click(tid("tab-distributions"));
  const dists = await page.$$eval(`${tid("dist-select")} option`, (os) => os.map((o) => o.value));
  check("26 distributions", dists.length === 26, String(dists.length));
  for (const d of dists) {
    await page.selectOption(tid("dist-select"), d);
    const kinds = await page.$$eval(`${tid("dist-kind")} option`, (os) => os.map((o) => o.value));
    check(`${d}: kinds`, kinds.length === (d === "tukey" ? 2 : 3), kinds.join());
    for (const k of kinds) {
      await page.selectOption(tid("dist-kind"), k);
      await settle(page);
      const name = `${k}${d}`;
      await noErrors(page, name, tid("panel-distributions"));
      const cells = await page.$$eval(`${tid("dist-table")} tbody td`, (tds) => tds.map((td) => td.textContent));
      check(`${name}: results`, cells.length >= 1 && cells.some((c) => Number.isFinite(Number(c))), cells.join());
      const plots = await page.$$eval(`${tid("dist-plots")} svg`, (s) => s.map((x) => x.querySelectorAll("path.curve, rect.bar").length));
      check(`${name}: plots`, plots.length >= 1 && plots.every((n) => n > 0), JSON.stringify(plots));
      const r = await page.textContent(`${tid("dist-code-r")} code`);
      const js = await page.textContent(`${tid("dist-code-js")} code`);
      // R lacks the arcsine distribution: its R code goes through the beta functions
      check(`${name}: code`, r.includes(d === "arcsine" ? "beta(" : `${name}(`) && js.includes(`${name}(`), `${r} / ${js}`);
      if (k === "d") {
        const summary = await page.$$eval(`${tid("dist-summary-table")} tbody tr`, (rows) => rows.length);
        check(`${d}: distSummary`, summary === (["signrank", "wilcox", "tukey"].includes(d) ? 0 : 7), String(summary));
      }
      // flags
      if (k === "d") {
        await setCheck(page, "dist-log", true);
        await settle(page);
        check(`${name} log: R code`, (await page.textContent(`${tid("dist-code-r")} code`)).includes("log = TRUE"));
        await noErrors(page, `${name} log`, tid("panel-distributions"));
        await setCheck(page, "dist-log", false);
      } else {
        await setCheck(page, "dist-lowerTail", false);
        await setCheck(page, "dist-logP", true);
        if (k === "q") await page.fill(tid("dist-values"), "-3, -0.5, -0.01");
        await settle(page);
        const rc = await page.textContent(`${tid("dist-code-r")} code`);
        check(`${name} upper/log: R code`, rc.includes("lower.tail = FALSE") && rc.includes("log.p = TRUE"), rc);
        await noErrors(page, `${name} upper/log`, tid("panel-distributions"));
        const c2 = await page.$$eval(`${tid("dist-table")} tbody td`, (tds) => tds.length);
        check(`${name} upper/log: results`, c2 >= 1);
        await setCheck(page, "dist-lowerTail", true);
        await setCheck(page, "dist-logP", false);
        if (k === "q") await page.fill(tid("dist-values"), "0.025, 0.5, 0.975");
      }
    }
  }
  // a non-central variant
  await page.selectOption(tid("dist-select"), "chisq");
  await page.selectOption(tid("dist-kind"), "p");
  await page.fill(tid("dist-param-ncp"), "2.5");
  await settle(page);
  check("pchisq ncp: R code", (await page.textContent(`${tid("dist-code-r")} code`)).includes("ncp = 2.5"));
  await noErrors(page, "pchisq ncp", tid("panel-distributions"));
  check("pchisq ncp: no distSummary table (it has no noncentral distributions)", (await page.$(tid("dist-summary-table"))) === null);
  // invalid input is reported next to the form
  await page.fill(tid("dist-values"), "1, abc");
  await settle(page);
  check("invalid input shows an error", (await shownErrors(page, tid("panel-distributions"))).length === 1);
  await page.fill(tid("dist-values"), "1, 2");
  await settle(page);
}

async function testSpecial(page) {
  await page.click(tid("tab-special"));
  const fns = await page.$$eval(`${tid("special-fn")} option`, (os) => os.map((o) => o.value));
  check("21 special functions", fns.length === 21, String(fns.length));
  for (const f of fns) {
    await page.selectOption(tid("special-fn"), f);
    await settle(page);
    await noErrors(page, f, tid("panel-special"));
    const cells = await page.$$eval(`${tid("special-table")} tbody td`, (tds) => tds.map((td) => td.textContent));
    check(`${f}: results`, cells.length >= 3 && cells.some((c) => Number.isFinite(Number(c))), cells.join());
    check(`${f}: plot`, (await page.$$(`${tid("special-plot")} path.curve`)).length > 0);
  }
}

async function testRandom(page) {
  await page.click(tid("tab-random"));
  await page.click(tid("random-nav-rfun"));
  const fns = await page.$$eval(`${tid("random-fn")} option`, (os) => os.map((o) => o.value));
  check("25 r* distributions", fns.length === 25, String(fns.length));
  for (const d of fns) {
    await page.selectOption(tid("random-fn"), d);
    await settle(page);
    await noErrors(page, `r${d}`, tid("panel-random"));
    const n = await page.$$eval(`${tid("random-values")} .vec-item`, (x) => x.length);
    check(`r${d}: 500 values`, n === 500, String(n));
    check(`r${d}: histogram`, (await page.$$(`${tid("random-hist")} rect.bar`)).length > 0);
    check(`r${d}: code`, (await page.textContent(`${tid("random-code-r")} code`)).startsWith("set.seed(42)"));
  }
  // the same seed gives the same numbers
  await page.selectOption(tid("random-fn"), "norm");
  await page.fill(tid("random-n"), "3");
  await settle(page);
  const first = await page.$$eval(`${tid("random-values")} .num`, (x) => x.map((e) => e.textContent));
  check("setSeed(42); rnorm(3) matches R", first.join() === "1.3709584471466685,-0.5646981713960887,0.3631284113373392", first.join());

  await page.click(tid("random-nav-sample"));
  await settle(page);
  await noErrors(page, "sample", tid("panel-random"));
  check("sample: permutation", (await page.$$eval(`${tid("sample-output")} .vec-item`, (x) => x.length)) === 5);
  await setCheck(page, "sample-replace", true);
  await page.fill(tid("sample-size"), "8");
  await page.fill(tid("sample-prob"), "1, 2, 3, 4, 5");
  await settle(page);
  await noErrors(page, "sample replace prob", tid("panel-random"));
  check("sample: size 8 with replacement", (await page.$$eval(`${tid("sample-output")} .vec-item`, (x) => x.length)) === 8);
  await page.selectOption(tid("sample-mode"), "sampleInt");
  await settle(page);
  await page.fill(tid("sample-prob"), "");
  await settle(page);
  await noErrors(page, "sampleInt", tid("panel-random"));
  const ints = await page.$$eval(`${tid("sample-output")} .num`, (x) => x.map((e) => Number(e.textContent)));
  check("sampleInt: 0-based integers", ints.length === 8 && ints.every((v) => Number.isInteger(v) && v >= 0 && v < 10), ints.join());

  await page.click(tid("random-nav-multinom"));
  await settle(page);
  await noErrors(page, "rmultinom", tid("panel-random"));
  check("rmultinom: 5 rows", (await page.$$(`${tid("multinom-output")} tbody tr`)).length === 5);

  await page.click(tid("random-nav-state"));
  await settle(page);
  await noErrors(page, "state", tid("panel-random"));
  check("getRandomSeed/setRandomSeed: identical", (await page.textContent(tid("state-identical"))) === "true");
  await page.click(tid("random-nav-rfun"));
}

async function htestOk(page, id, name, expect) {
  await settle(page);
  await noErrors(page, name, tid("panel-tests"));
  const text = (await page.textContent(tid(`${id}-print`))) ?? "";
  check(`${name}: printed`, expect.every((s) => text.includes(s)), text);
  check(`${name}: JSON`, ((await page.textContent(tid(`${id}-json`))) ?? "").includes('"method"'));
}

async function testTests(page) {
  await page.click(tid("tab-tests"));
  // tTest
  await page.click(tid("tests-nav-ttest"));
  for (const type of ["two", "one", "paired"]) {
    await page.selectOption(tid("ttest-type"), type);
    await htestOk(page, "ttest", `tTest ${type}`, ["t = ", "p-value", "confidence interval"]);
  }
  await page.selectOption(tid("ttest-type"), "two");
  await setCheck(page, "ttest-varEqual", true);
  await page.selectOption(tid("ttest-alternative"), "less");
  await page.fill(tid("ttest-mu"), "0.5");
  await page.fill(tid("ttest-conf"), "0.9");
  await htestOk(page, "ttest", "tTest varEqual", ["Two Sample t-test", "less than 0.5", "90 percent"]);
  // chisqTest
  await page.click(tid("tests-nav-chisq"));
  await htestOk(page, "chisq", "chisqTest matrix", ["X-squared", "df = 2"]);
  await page.fill(tid("chisq-matrix"), "12 5\n7 9");
  await htestOk(page, "chisq", "chisqTest 2x2", ["Yates"]);
  await setCheck(page, "chisq-correct", false);
  await htestOk(page, "chisq", "chisqTest 2x2 uncorrected", ["X-squared"]);
  await page.selectOption(tid("chisq-mode"), "vector");
  await htestOk(page, "chisq", "chisqTest p", ["given probabilities"]);
  await setCheck(page, "chisq-rescale", true);
  await page.fill(tid("chisq-p"), "4, 2, 2, 1.9, 0.1");
  await htestOk(page, "chisq", "chisqTest rescale.p", ["X-squared"]);
  await page.fill(tid("chisq-p"), "");
  await htestOk(page, "chisq", "chisqTest uniform", ["X-squared"]);
  // fisherTest
  await page.click(tid("tests-nav-fisher"));
  await htestOk(page, "fisher", "fisherTest 2x2", ["odds ratio", "confidence interval"]);
  for (const alt of ["less", "greater"]) {
    await page.selectOption(tid("fisher-alternative"), alt);
    await htestOk(page, "fisher", `fisherTest ${alt}`, [`${alt} than 1`]);
  }
  await page.fill(tid("fisher-conf"), "0.99");
  await htestOk(page, "fisher", "fisherTest conf 0.99", ["99 percent"]);
  await page.click(tid("fisher-preset-rxc"));
  await htestOk(page, "fisher", "fisherTest r x c", ["p-value", "alternative hypothesis: greater"]);
  // wilcoxTest
  await page.click(tid("tests-nav-wilcox"));
  for (const exact of ["auto", "true", "false"]) {
    await page.selectOption(tid("wilcox-exact"), exact);
    await htestOk(page, "wilcox", `wilcoxTest paired exact=${exact}`, ["V = ", "p-value"]);
  }
  await setCheck(page, "wilcox-correct", false);
  await htestOk(page, "wilcox", "wilcoxTest no correction", ["V = "]);
  await page.selectOption(tid("wilcox-type"), "two");
  await htestOk(page, "wilcox", "wilcoxTest two-sample", ["W = ", "difference in location"]);
  await page.selectOption(tid("wilcox-type"), "one");
  await page.fill(tid("wilcox-mu"), "1");
  await setCheck(page, "wilcox-confInt", false);
  await htestOk(page, "wilcox", "wilcoxTest one-sample", ["V = ", "location is not equal to 1"]);
  // cor / corTest
  await page.click(tid("tests-nav-cor"));
  for (const m of ["pearson", "kendall", "spearman"]) {
    await page.selectOption(tid("cor-method"), m);
    await htestOk(page, "cor", `corTest ${m}`, ["p-value", "sample estimates"]);
    check(`cor ${m}: value`, Number.isFinite(Number((await page.textContent(`${tid("cor-value")} strong`)) ?? "x")));
  }
  await page.selectOption(tid("cor-exact"), "false");
  await setCheck(page, "cor-continuity", true);
  await page.selectOption(tid("cor-alternative"), "greater");
  await htestOk(page, "cor", "corTest spearman approx", ["greater than 0"]);
  // pAdjust
  await page.click(tid("tests-nav-padjust"));
  await settle(page);
  await noErrors(page, "pAdjust", tid("panel-tests"));
  check("pAdjust: table", (await page.$$(`${tid("padjust-table")} tbody tr`)).length === 7);
  check("pAdjust: 8 methods", (await page.$$(`${tid("padjust-table")} thead th`)).length === 9);
  await page.fill(tid("padjust-n"), "10");
  await settle(page);
  await noErrors(page, "pAdjust n", tid("panel-tests"));
  // the other tests and models, chosen from a list
  // the other tests, one section per kind (from 2026-11-28; aov, TukeyHSD and lm are on the Models tab)
  const kinds = { counts: 5, spread: 5, ksample: 4, blocks: 3, pairwise: 3 };
  let total = 0;
  for (const [kind, n] of Object.entries(kinds)) {
    await page.click(tid(`tests-nav-${kind}`));
    total += await runMore(page, kind, "panel-tests", n);
  }
  check("20 other tests in five sections", total === 20, String(total));
}

/** Runs every test of a more-<kind> section; returns how many it has */
async function runMore(page, kind, panel, expected) {
  const key = `more-${kind}`;
  const more = await page.$$eval(`${tid(`${key}-test`)} option`, (os) => os.map((o) => o.value));
  check(`${kind}: ${expected} tests`, more.length === expected, more.join());
  for (const m of more) {
    await page.selectOption(tid(`${key}-test`), m);
    await settle(page);
    await noErrors(page, m, tid(panel));
    const printed = (await page.textContent(tid(`${key}-print`))) ?? "";
    const tables = await page.$$(`${tid(panel)} [data-testid^="more-"] tbody tr`);
    check(`${m}: result`, printed.includes("data:") || tables.length > 0, printed.slice(0, 60));
    check(`${m}: code`, ((await page.textContent(`${tid(`${key}-code-js`)} code`)) ?? "").includes(`${m}(`));
    // R's "data:" line names the R code's arguments (not a placeholder), and the data are summarised under the result
    check(`${m}: data line`, !printed.includes("data:  data\n"), printed.slice(0, 80));
    const inputs = (await page.$$(tid(`${key}-inputs`))).length;
    check(`${m}: input data`, inputs === (["binomTest", "poissonTest"].includes(m) ? 0 : 1));
    if (m === "kruskalTest") {
      const summary = await page.textContent(tid(`${key}-inputs`));
      check("kruskalTest: data:  groups, and the groups summarised", printed.includes("data:  groups\n") && /groups: \d+ groups, n = /.test(summary) && summary.includes("group 1: n = "), `${printed}\n${summary}`);
    }
  }
  return more.length;
}

/** The code blocks: R formatted by demo/rformat.js, JavaScript by Prettier, both highlighted (demo/codeFormat.js) */
async function testCodeBlocks(page, { libs = true } = {}) {
  // an example's code is in its modal (1.40.1): JavaScript in the code area of Usage, R on Compared with R
  const card = '[data-testid="example-card"][data-id="clm-nominal-scale-tests"]';
  await page.click(tid("tab-models"));
  await page.click(`${card} [data-testid="example-open"]`);
  await page.waitForSelector(`${tid("run-modal")}[open]`);
  await page.click(tid("modal-tab-compare"));
  const code = '[data-testid="ex-r-code"] code.lang-r';
  await page.waitForFunction((sel) => document.querySelector(sel)?.textContent.includes("\n"), code, { timeout: 20000 });
  const r = await page.textContent(code);
  check("code: R formatted on several lines", r.split("\n").length > 20 && r.includes("\n  d <- data.frame("), r.slice(0, 60));
  // (the block's width in characters is 40 to 100, codeBlock() in demo/util.js: the code is first laid out at 80 and
  // again at the block's width once it is shown, which is wider in the 960-px dialog; the check read either. A limit of
  // 90 failed on CI's Linux, where the second layout came first: 5b4aa183, 3c0bac40)
  check("code: R lines within the width (bar long atoms)", r.split("\n").filter((l) => l.length > 100).length === 0);
  if (libs) {
    await page.waitForFunction(() => /\n {2}\S/.test(document.querySelector('[data-testid="run-code"]')?.value ?? ""), null, { timeout: 20000 });
    const js = await page.inputValue(tid("run-code"));
    check("code: JS formatted by Prettier in the code area, after its import line", js.startsWith("const {") && js.includes("await import(") && js.split("\n").length > 10, js.slice(0, 80));
    check("code: R highlighted", (await page.$$(`${code} [class^="hljs-"]`)).length > 0);
  } else {
    await settle(page);
    const js = await page.inputValue(tid("run-code"));
    check("code libraries 404: JS shown as it is", !/\n {2}\S/.test(js), js.slice(0, 80));
  }
  // the long R code scrolls the dialog itself, so a press on its scrollbar has the dialog as its target, as a press on
  // the backdrop (it closed the dialog): one inside the dialog's rectangle keeps it open, one outside closes it. The
  // presses are dispatched on the dialog: headless Chromium on macOS draws overlay scrollbars, of no width to aim at
  const press = (inside) => page.evaluate((inside) => {
    const d = document.querySelector('[data-testid="run-modal"]');
    const r = d.getBoundingClientRect();
    const x = inside ? r.right - 3 : Math.max(1, r.left / 2), y = inside ? (r.top + r.bottom) / 2 : Math.max(1, r.top / 2);
    d.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, clientX: x, clientY: y }));
    return { open: d.open, scrolls: d.scrollHeight > d.clientHeight };
  }, inside);
  const inside = await press(true);
  check("run modal: long content scrolls the dialog itself", inside.scrolls);
  check("run modal: a press on the dialog inside its box (its scrollbar) keeps it open", inside.open);
  const outside = await press(false);
  check("run modal: a press outside its box (the backdrop) closes it", !outside.open);
}

/** The [Run] button of the JavaScript code blocks: the modal, the result views, errors, Stop, Esc, focus */
async function testRunModal(page) {
  const modal = tid("run-modal");
  const done = () =>
    page.waitForFunction(() => document.querySelector('[data-testid="run-modal"]')?.dataset.state === "idle" && document.querySelector('[data-testid="run-out"]').children.length > 0, null, { timeout: 30000 });
  const runCode = async (code) => {
    await page.fill(tid("run-code"), code);
    await page.evaluate(() => (document.querySelector('[data-testid="run-out"]').textContent = ""));
    await page.click(tid("run-again"));
    await done();
  };
  await page.click(tid("tab-distributions"));
  // R blocks have no [Run]; JavaScript blocks do; the plots' own code (it needs the DOM) does not
  check("run: no button on the R code", (await page.$$(`${tid("dist-code-r")} .run-btn`)).length === 0);
  check("run: button on the JS code of a form", (await page.$$(tid("dist-code-js-run"))).length === 1);
  const cards = await page.$$eval('[data-testid="example-card"]', (els) => els.map((e) => [e.querySelectorAll('[data-testid="example-open"]').length, e.querySelectorAll(".code-block").length]));
  check("run: every example card is small (no code) and opens its modal", cards.length > 100 && cards.every(([o, c]) => o === 1 && c === 0), JSON.stringify(cards.find(([o, c]) => !(o === 1 && c === 0))));

  await page.click(tid("dist-code-js-run"));
  await page.waitForSelector(`${modal}[open]`);
  await done();
  check("run: the form's code is shown in an editable area", (await page.inputValue(tid("run-code"))).length > 10);
  check("run: focus is inside the dialog", await page.evaluate(() => document.querySelector('[data-testid="run-modal"]').contains(document.activeElement)));
  const first = (await page.textContent(tid("run-out"))).trim();
  check("run: the form's code gives a result", (await page.$$(tid("run-error"))).length === 0 && (await page.$$(tid("run-summary"))).length === 1, first);

  // an htest: R-like print, warnings, the JSON tab
  await runCode("const x = [1, 2, 3, 4, 5];\nconst y = [2, 4, 5, 4, 6.5];\ntTest(x, y);");
  // the Readable tab of the modal: what rStats.js/format prints (from 1.39.0; a tab of the modal from 1.40.1)
  check("run: the modal opens on Usage, no comparison tab for a code block", (await page.getAttribute(tid("modal-tab-use"), "aria-selected")) === "true" && (await page.isHidden(tid("modal-tab-compare"))));
  await page.click(tid("modal-tab-readable"));
  const readable = await page.textContent(tid("run-readable"));
  check("run: the Readable tab shows format's text (format)", readable.includes("Welch Two Sample t-test") && /p-value = [\d.]+/.test(readable), readable);
  await page.selectOption(tid("run-read-lang"), "de");
  const de = await page.textContent(tid("run-readable"));
  check("run: the Readable tab in another language (localeDe)", de.includes("Welch-t-Test") && de.includes("locale: localeDe()"), de.slice(0, 200));
  await page.click(tid("run-read-markdown"));
  check("run: the Readable tab as Markdown", (await page.textContent(tid("run-readable"))).includes("### Welch-t-Test"));
  await page.click(tid("run-read-text"));
  await page.selectOption(tid("run-read-lang"), "en");
  await page.click(tid("modal-tab-use"));
  await page.click(tid("run-tab-summary"));
  const ht = await page.textContent(tid("run-htest"));
  check("run: htest printed like R", ht.includes("Welch Two Sample t-test") && /t = -?[\d.]+, df = [\d.]+, p-value = [\d.]+/.test(ht) && ht.includes("percent confidence interval") && ht.includes("mean of x"), ht);
  await page.click(tid("run-tab-json"));
  check("run: JSON tab shows the raw fields", (await page.textContent(tid("run-json"))).includes("pValue"));
  await runCode("chisqTest([[1, 2], [3, 4]]);");
  await page.click(tid("run-tab-summary"));
  check("run: warnings shown prominently", (await page.$$(tid("run-warnings"))).length === 1 && (await page.textContent(tid("run-warnings"))).length > 12);

  // a model: the coefficient table
  await runCode('lm("y ~ x", { x: [1, 2, 3, 4, 5, 6], y: [2.1, 3.9, 6.2, 7.8, 10.1, 12.2] });');
  await page.click(tid("modal-tab-readable"));
  const lmReadable = await page.textContent(tid("run-readable"));
  const lmHints = (await page.textContent(tid("run-hints"))) ?? "";
  const lmBody = await page.$eval('[data-testid="run-readable"] pre.run-readable', (e) => e.textContent);
  check("run: format's hints for the programmer under the text, in English, not in it (1.40.1)", lmHints.startsWith("Not shown: residuals") && !lmBody.includes("Not shown"), `${lmHints} | ${lmBody.slice(-80)}`);
  check("run: lm's Readable tab has its coefficients and its data frame", lmReadable.includes("(Intercept)") && lmReadable.includes("argument 2: 6 rows × 2 columns") && lmReadable.includes("x: n = 6, mean 3.5"), lmReadable);
  await page.click(tid("modal-tab-use"));
  await page.click(tid("run-tab-summary"));
  const coef = await page.$$eval(`${tid("run-coef")} tbody tr`, (rows) => rows.map((r) => r.textContent));
  check("run: lm gives a coefficient table", coef.length === 2 && coef[0].includes("(Intercept)"), coef.join(" | "));
  // several calls: each result in order, and a callback's calls are not recorded
  await runCode("const a = tTest([1, 2, 3, 4], [2, 4, 6, 9]);\nconst b = wilcoxTest([1, 2, 3, 4], [2, 4, 6, 9]);\nintegrate((x) => dnorm(x), -1, 1);\n[a.pValue, b.pValue];");
  const names = await page.$$eval('[data-testid="run-readable-item"] h4', (els) => els.map((e) => e.textContent));
  check("run: the results of several calls, in order", names.join() === "tTest,wilcoxTest,integrate", names.join());
  await page.click(tid("modal-tab-use"));

  // numbers and matrices as tables, special values and typed arrays in the JSON tree
  await runCode("[[1, 2, 3], [4, 5, 6]];");
  check("run: an array has no Readable tab (nothing to read)", await page.$eval(tid("modal-tab-readable"), (b) => b.hidden));
  check("run: a matrix as a table", (await page.$$(`${tid("run-summary")} table.matrix tbody tr`)).length === 2);
  await runCode("new Float64Array([1, NaN, Infinity, -0]);");
  const vec = await page.textContent(tid("run-summary"));
  check("run: a typed array as a vector", vec.includes("Float64Array") && vec.includes("NaN"), vec);
  await page.click(tid("run-tab-json"));
  const js = await page.textContent(tid("run-json"));
  check("run: JSON tree handles NaN, Infinity and typed arrays", js.includes("NaN") && js.includes("Infinity") && js.includes("Float64Array(4)"), js);
  await runCode("new Map([['a', [1, 2]], ['b', { c: 3 }]]);");
  check("run: a Map", (await page.textContent(tid("run-summary"))).includes("a"));
  await runCode("Array.from({ length: 5000 }, (_, i) => i);");
  check("run: a long array is truncated", (await page.$$(tid("run-truncated"))).length === 1);
  await page.click(tid("run-tab-json"));
  check("run: the JSON tree of a long array is truncated", (await page.$$(`${tid("run-json")} .json-more`)).length >= 1 && (await page.$$(`${tid("run-json")} .json-row`)).length <= 120);
  await runCode("console.log('hello', 1); 42;");
  check("run: console output kept", (await page.$$(tid("run-tab-console"))).length === 1);
  await runCode("const a = 1;");
  check("run: no value says so", (await page.$$(tid("run-summary"))).length === 1 && (await page.textContent(tid("run-summary"))).length > 10);

  // errors with their class and message
  for (const [code, name] of [["pnorm(", "SyntaxError"], ["null.x;", "TypeError"], ["new Array(-1);", "RangeError"], ["throw new Error('boom');", "Error"], ["nonexistentFunction(1);", "ReferenceError"]]) {
    await runCode(code);
    const got = await page.textContent(tid("run-error-name"));
    check(`run: ${name} shown with its class`, got === name, `${got}`);
    check(`run: ${name} has a message`, (await page.textContent(tid("run-error-message"))).length > 3);
  }

  // Stop: a loop that never ends; a fresh worker runs the next code
  await page.fill(tid("run-code"), "let s = 0; for (;;) s++;");
  await page.evaluate(() => (document.querySelector('[data-testid="run-out"]').textContent = ""));
  await page.click(tid("run-again"));
  await page.waitForFunction(() => document.querySelector('[data-testid="run-modal"]').dataset.state === "running");
  check("run: Stop is enabled while running", (await page.isEnabled(tid("run-stop"))) && !(await page.isEnabled(tid("run-again"))));
  await page.waitForTimeout(500);
  await page.click(tid("run-stop"));
  await page.waitForFunction(() => document.querySelector('[data-testid="run-modal"]').dataset.state === "idle");
  check("run: stopped", (await page.textContent(tid("run-status"))).length > 3 && (await page.$$(tid("run-error"))).length === 0);
  await runCode("1 + 1;");
  check("run: after Stop a fresh worker runs", (await page.textContent(tid("run-scalar"))).trim() === "2");

  // Esc closes, focus returns to the button
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector('[data-testid="run-modal"]').open);
  check("run: Esc closes and focus returns to the button", (await page.evaluate(() => document.activeElement?.dataset.testid)) === "dist-code-js-run");

  // a distribution's card returns numbers only: no Readable tab (it opened on a notice that there was nothing to read)
  await page.locator('[data-testid="panel-distributions"] [data-testid="example-card"][data-id="t-dist"] [data-testid="example-open"]').click();
  await done();
  check("run: a card that returns numbers only has no Readable tab", await page.$eval(tid("modal-tab-readable"), (b) => b.hidden));
  check("run: ... and stays on Usage", (await page.getAttribute(tid("modal-tab-use"), "aria-selected")) === "true");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector('[data-testid="run-modal"]').open);

  // an example card: its code runs too; 360 px; Japanese text
  await page.click(tid("tab-tests"));
  await page.locator('[data-testid="panel-tests"] [data-testid="example-card"][data-id="ttest-welch"] [data-testid="example-open"]').click();
  await done();
  // the card's modal: its title, the code up to the result with its import line, the readable text, the comparison
  const cardCode = await page.inputValue(tid("run-code"));
  check("run: an example's modal: its title and the code up to the result", (await page.textContent(tid("run-title"))).includes("Welch") && cardCode.includes("tTest") && cardCode.includes("await import(") && !cardCode.includes("=>"), cardCode.slice(0, 160));
  check("run: an example card's code runs to its result", (await page.$$(tid("run-error"))).length === 0 && (await page.$$(tid("run-htest"))).length === 1);
  await page.click(tid("modal-tab-readable"));
  const cardReadable = (await page.textContent(tid("run-readable"))) ?? "";
  check("run: the example's result on the Readable tab with the input data", cardReadable.includes("Welch Two Sample t-test") && cardReadable.includes("argument 1: n = 8, mean 5.612"), cardReadable);
  await page.click(tid("modal-tab-compare"));
  const cmp = (await page.textContent(tid("ex-compare"))) ?? "";
  check("run: Compared with R: the values compared, both sides, R's code", cmp.includes("r.statistic") && cmp.includes("t.test(") && (await page.$$(`${tid("ex-compare")} dd`)).length === 3, cmp.slice(0, 160));
  await page.click(tid("modal-tab-use"));
  await page.setViewportSize({ width: 360, height: 700 });
  await page.waitForTimeout(100);
  const fits = await page.evaluate(() => {
    const d = document.querySelector('[data-testid="run-modal"]');
    const r = d.getBoundingClientRect();
    return { w: Math.round(r.width), sx: d.scrollWidth - d.clientWidth, doc: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
  check("run: usable at 360 px (no sideways scroll)", fits.w <= 360 && fits.sx <= 0 && fits.doc <= 0, JSON.stringify(fits));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.keyboard.press("Escape");
  await page.click(tid("lang-toggle"));
  await page.locator('[data-testid="panel-tests"] [data-testid="example-card"] [data-testid="example-open"]').first().click();
  await done();
  check("run: Japanese text", (await page.textContent(tid("run-again"))) === "もう一度実行" && (await page.textContent(tid("run-stop"))) === "中止");
  // the first example of the tests tab is format's; the Readable tab in Japanese (localeJa)
  check("run: format's example first on the tests tab", (await page.$eval('[data-testid="panel-tests"] [data-testid="example-card"]', (c) => c.dataset.id)) === "format-print");
  await runCode("tTest([5.1, 4.9, 6.2, 5.8], [4.1, 4.5, 5.0, 4.8]);");
  await page.click(tid("modal-tab-readable"));
  const ja = await page.textContent(tid("run-readable"));
  check("run: the Readable tab in Japanese", (await page.textContent(tid("modal-tab-readable"))) === "読みやすい表示" && ja.includes("Welch の 2 標本 t 検定") && ja.includes("p 値") && ja.includes("1 番目の引数: n = 4, 平均"), ja);
  await page.keyboard.press("Escape");
  await page.click(tid("lang-toggle"));
  await noErrors(page, "run");
}

/** The forms of the area tabs: every function of every form runs on its default inputs and shows a result and its code */
async function testAreaForms(page) {
  const areas = { survival: ["survfit", "coxph", "survdiff"], meta: ["metagen", "rma"], multivariate: ["kmeans", "hclust", "princomp"], timeseries: ["arima", "acf"], smoothing: ["loess", "smoothSpline"], models: ["emmeans", "lmer", "polr", "multinom"] };
  for (const [area, fns] of Object.entries(areas)) {
    await page.click(tid(`tab-${area}`));
    await settle(page);
    const key = `forms-${area}`;
    const listed = await page.$$eval(`${tid(`${key}-fn`)} option`, (os) => os.map((o) => o.value));
    check(`${area} form: functions ${fns.join(", ")}`, fns.every((f) => listed.includes(f)), listed.join());
    for (const fn of fns) {
      await page.selectOption(tid(`${key}-fn`), fn);
      await settle(page);
      await noErrors(page, `${area} form ${fn}`, tid(`panel-${area}`));
      const view = await page.textContent(tid(`${key}-view`));
      const jsCode = await page.textContent(`${tid(`${key}-code-js`)} code`);
      const rCode = await page.textContent(`${tid(`${key}-code-r`)} code`);
      check(`${area} form ${fn}: a result is shown`, view.trim().length > 20 && !view.includes("NaN NaN"), view.slice(0, 80));
      check(`${area} form ${fn}: JS and R code shown`, jsCode.includes(fn) && rCode.length > 10, jsCode.slice(0, 60));
      check(`${area} form ${fn}: its description`, (await page.textContent(tid(`${key}-desc`))).length > 20);
    }
    // the code of the last function runs in the [Run] modal to the same kind of result
    await page.click(tid(`${key}-code-js-run`));
    await page.waitForFunction(() => document.querySelector('[data-testid="run-modal"]')?.dataset.state === "idle" && document.querySelector('[data-testid="run-out"]').children.length > 0, null, { timeout: 30000 });
    check(`${area} form: its JS code runs in the modal`, (await page.$$(tid("run-error"))).length === 0, await page.textContent(tid("run-out")));
    await page.keyboard.press("Escape");
  }
  // an input error is shown as an error, not thrown
  await page.click(tid("tab-survival"));
  await page.selectOption(tid("forms-survival-fn"), "survfit");
  await page.fill(tid("forms-survival-time"), "1, 2, x");
  await page.waitForSelector(`${tid("forms-survival-error")}:not([hidden])`, { timeout: 5000 }).catch(() => {});
  check("form: a bad number shows an error", (await shownErrors(page, tid("panel-survival"))).length === 1);
  await page.fill(tid("forms-survival-time"), "1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12");
  await page.waitForSelector(`${tid("forms-survival-error")}[hidden]`, { state: "attached", timeout: 5000 }).catch(() => {});
  check("form: and clears it", (await shownErrors(page, tid("panel-survival"))).length === 0);
  // smoothing tab: example cards of the smoothing functions
  await page.click(tid("tab-smoothing"));
  const cards = await page.$$(`${tid("panel-smoothing")} [data-testid="example-card"]`);
  check("smoothing: the examples that call its functions", cards.length >= 4, String(cards.length));
}

/** The area tabs: their intro, their example cards, and on Models the aov / TukeyHSD / lm section */
async function testAreas(page) {
  const all = JSON.parse(readFileSync(examplesPath, "utf8")).examples;
  for (const area of ["models", "survival", "meta", "multivariate", "timeseries", "smoothing", "causal"]) {
    await page.click(tid(`tab-${area}`));
    await settle(page);
    await noErrors(page, area, tid(`panel-${area}`));
    check(`${area}: intro`, (await page.$$(tid(`area-${area}`))).length === 1);
    const cards = await page.$$(`${tid(`panel-${area}`)} [data-testid="example-card"]`);
    const expected = all.filter((e) => e.tab === area).length;
    // smoothing has no examples of its own tab yet: it shows those that call its functions
    check(`${area}: ${expected} example cards`, area === "smoothing" ? cards.length > 0 : cards.length === expected && expected > 0, String(cards.length));
  }
  await page.click(tid("tab-models"));
  await settle(page);
  await runMore(page, "models", "panel-models", 3);
  const plotCards = await page.$$(`${tid("panel-plots")} [data-testid="example-card"]`);
  check("plots: example cards", plotCards.length === all.filter((e) => e.tab === "plots").length);
  const testCards = await page.$$(`${tid("panel-tests")} [data-testid="example-card"]`);
  check("tests: example cards only of tests", testCards.length === all.filter((e) => e.tab === "tests").length, String(testCards.length));
}

/** The text of a result view, its cells apart (textContent runs the cells of a table together) */
const viewText = (page, testid) => page.$$eval(`[data-testid="${testid}"] :is(th, td, p, div.notice)`, (cs) => cs.map((c) => c.textContent).join(" | "));
/** The numbers of a result view (every number in its text) */
const viewNumbers = (text) => [...text.matchAll(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/g)].map((m) => Number(m[0]));
/** Whether some number of the text, rounded as the guide prints it, is that number */
const showsGuide = (text, want) => {
  const digits = (String(want).split(".")[1] ?? "").length;
  return viewNumbers(text).some((x) => Number(x.toFixed(digits)) === want);
};

/**
 * The Sample size and power tab: its menu table, its 15 forms with the guide's numbers at the defaults (and after
 * switching what to solve for), every choice of every select without an error, its examples and those of other tabs
 * that call its functions, the moved examples gone from the tests tab, and the tab in Japanese
 */
async function testPower(page) {
  const all = JSON.parse(readFileSync(examplesPath, "utf8")).examples;
  await page.click(tid("tab-power"));
  await settle(page);
  await noErrors(page, "power", tid("panel-power"));
  check("power: intro", (await page.$$(tid("area-power"))).length === 1);
  check("power: the table of EZR's and ReactiveStat's menus", (await page.$$(`${tid("power-menus")} tbody tr`)).length === 17);
  const forms = ["phase2", "propCI", "oneProp", "twoProps", "propNI", "selection", "meanCI", "twoMeans", "meanNI", "paired", "survCurves", "survNI", "mcnemar", "correlation", "anova"];
  const listed = await page.$$eval(`${tid("forms-power-fn")} option`, (os) => os.map((o) => o.value));
  check("power: the 15 forms", JSON.stringify(listed) === JSON.stringify(forms), listed.join());
  // the guide's numbers (docs/guide/15-sample-size.md) at the defaults, then with "solve for" power
  const guide = {
    phase2: [33, 43, 20.58], propCI: [545], twoProps: [72.39, 70.85, 69.66], propNI: [157.66], selection: [44, 0.9028], meanCI: [31],
    twoMeans: [63.77, 62.79], meanNI: [137.39, 190.31], survCurves: [40.23], survNI: [772.82], mcnemar: [58.63], correlation: [83.95, 84.07], anova: [205.02],
  };
  const guidePower = { twoMeans: [0.6969], survCurves: [0.6205], correlation: [0.5729] };
  const key = "forms-power";
  for (const fn of forms) {
    await page.selectOption(tid(`${key}-fn`), fn);
    await settle(page);
    await noErrors(page, `power form ${fn}`, tid("panel-power"));
    const view = await viewText(page, `${key}-view`);
    const jsCode = await page.textContent(`${tid(`${key}-code-js`)} code`);
    const rCode = await page.textContent(`${tid(`${key}-code-r`)} code`);
    check(`power form ${fn}: a table of the methods`, (await page.$$(`${tid(`${key}-view`)} ${tid("forms-power-table")} tbody tr`)).length > 0 && !view.includes("NaN"), view.slice(0, 80));
    check(`power form ${fn}: JS and R code shown`, jsCode.length > 20 && rCode.length > 20, jsCode.slice(0, 60));
    check(`power form ${fn}: its title and description`, (await page.textContent(tid(`${key}-desc`))).length > 40 && !(await page.textContent(`${tid(`${key}-fn`)} option:checked`)).startsWith("forms."));
    for (const want of guide[fn] ?? []) check(`power form ${fn}: the guide's ${want}`, showsGuide(view, want), view.slice(0, 200));
    // every choice of what to solve for and of the hypothesis runs without an error; the other selects (the alternative,
    // the effect of the repeated measures) may meet an input with no answer, as in R (an alternative against the
    // direction of the effect; a between-group effect with one group): a message then, never an uncaught error
    const selects = await page.$$eval(`${tid("panel-power")} .forms-inputs select`, (ss) => ss.map((s) => ({ id: s.dataset.testid, values: [...s.options].map((o) => o.value), value: s.value })));
    for (const s of selects) {
      for (const v of s.values) {
        await page.selectOption(tid(s.id), v);
        await settle(page);
        const shown = await viewText(page, `${key}-view`);
        const errs = await shownErrors(page, tid("panel-power"));
        if ([`${key}-solve`, `${key}-hypothesis`].includes(s.id)) {
          check(`power form ${fn}: ${s.id} ${v}: no error shown`, errs.length === 0, errs.join(" | "));
          check(`power form ${fn}: ${s.id} ${v} shows a result`, shown.trim().length > 10, shown.slice(0, 80));
        } else check(`power form ${fn}: ${s.id} ${v}: a result or a message`, (shown.trim().length > 10) !== (errs.length === 1), `${shown.slice(0, 60)} / ${errs.join(" | ")}`);
        if (s.id === `${key}-solve` && v === "power") for (const want of guidePower[fn] ?? []) check(`power form ${fn}: the guide's power ${want}`, showsGuide(shown, want), shown.slice(0, 200));
      }
      await page.selectOption(tid(s.id), s.value);
      await settle(page);
    }
    // the inputs of the other choice are hidden: "solve for power" shows n and hides the target power
    if (selects.some((s) => s.id === `${key}-solve`) && (await page.$$(tid(`${key}-power`))).length) {
      const visible = async (k) => page.$eval(tid(`${key}-${k}`), (e) => e.offsetParent !== null).catch(() => false);
      check(`power form ${fn}: the power input only when solving for n`, await visible("power"), "power hidden");
      await page.selectOption(tid(`${key}-solve`), "power");
      await settle(page);
      check(`power form ${fn}: no target power when solving for power`, !(await visible("power")));
      await page.selectOption(tid(`${key}-solve`), "n");
      await settle(page);
    }
  }
  // the code of a form runs in the [Run] modal
  await page.selectOption(tid(`${key}-fn`), "twoMeans");
  await settle(page);
  await page.click(tid(`${key}-code-js-run`));
  await page.waitForFunction(() => document.querySelector('[data-testid="run-modal"]')?.dataset.state === "idle" && document.querySelector('[data-testid="run-out"]').children.length > 0, null, { timeout: 30000 });
  const out = await page.textContent(tid("run-out"));
  check("power form: its JS code runs in the modal", (await page.$$(tid("run-error"))).length === 0 && out.includes("63.7657"), out.slice(0, 120));
  await page.keyboard.press("Escape");
  // a bad number is shown as an error, and cleared
  await page.fill(tid(`${key}-delta`), "0.5x");
  await page.waitForSelector(`${tid(`${key}-error`)}:not([hidden])`, { timeout: 5000 }).catch(() => {});
  check("power form: a bad number shows an error", (await shownErrors(page, tid("panel-power"))).length === 1);
  await page.fill(tid(`${key}-delta`), "0.5");
  await page.waitForSelector(`${tid(`${key}-error`)}[hidden]`, { state: "attached", timeout: 5000 }).catch(() => {});
  check("power form: and clears it", (await shownErrors(page, tid("panel-power"))).length === 0);
  // its examples, and those of the other tabs that call its functions
  const ids = await page.$$eval(`${tid("panel-power")} [data-testid="example-card"]`, (cs) => cs.map((c) => c.dataset.id));
  const own = all.filter((e) => e.tab === "power").map((e) => e.id);
  check("power: its 14 examples", own.length === 14 && own.every((id) => ids.includes(id)), ids.join());
  check("power: the examples of other tabs that call its functions", ["roc-partial-var-power", "free1way-power-133"].every((id) => ids.includes(id)), ids.join());
  // the moved examples are no longer on the tests tab (nor survival's on the survival tab)
  const testIds = await page.$$eval(`${tid("panel-tests")} [data-testid="example-card"]`, (cs) => cs.map((c) => c.dataset.id));
  check("tests: the moved examples are gone", own.every((id) => !testIds.includes(id)) && testIds.length === all.filter((e) => e.tab === "tests").length, String(testIds.length));
  const survivalIds = await page.$$eval(`${tid("panel-survival")} [data-testid="example-card"]`, (cs) => cs.map((c) => c.dataset.id));
  check("survival: the moved example is gone", !survivalIds.includes("survival-sample-size-and-power"));
  // in Japanese: the tab, the menus, the form's title and description
  await page.click(tid("lang-toggle"));
  await settle(page);
  check("power in Japanese: tab label", (await page.textContent(tid("tab-power"))) === "標本サイズと検出力");
  check("power in Japanese: the form's title", (await page.textContent(`${tid(`${key}-fn`)} option:checked`)) === "2 群の平均 (I、J、Q)");
  check("power in Japanese: the description", /[ぁ-んァ-ヶ一-龠]/.test(await page.textContent(tid(`${key}-desc`))));
  check("power in Japanese: the menus", (await page.textContent(tid("power-menus"))).includes("単群の第 II 相試験"));
  const jaView = await viewText(page, `${key}-view`);
  check("power in Japanese: the table's headings", jaView.includes("切り上げ") && showsGuide(jaView, 63.77), jaView.slice(0, 120));
  await page.selectOption(tid(`${key}-solve`), "power");
  await settle(page);
  await noErrors(page, "power in Japanese, solving for power", tid("panel-power"));
  await page.selectOption(tid(`${key}-solve`), "n");
  await page.click(tid("lang-toggle"));
  await settle(page);
  check("power in English again", (await page.textContent(tid("tab-power"))) === "Sample size and power");
  await noErrors(page, "power after the language switch", tid("panel-power"));
}

async function testDescriptive(page) {
  await page.click(tid("tab-descriptive"));
  await settle(page);
  await noErrors(page, "descriptive", tid("panel-descriptive"));
  const rows = await page.$$eval(`${tid("desc-table")} tbody tr`, (r) => r.map((x) => x.textContent));
  check("descriptive: summaries", rows.length === 26 && rows.every((r) => /\d/.test(r)), String(rows.length));
  check("descriptive: 9 quantile types", (await page.$$(`${tid("desc-quantiles")} tbody tr`)).length === 9);
  check("descriptive: histogram", (await page.$$(`${tid("desc-hist")} rect.bar`)).length > 0);
  check("descriptive: ecdf", (await page.$$(`${tid("desc-ecdf")} path.curve`)).length > 0);
  await page.fill(tid("desc-y"), "");
  await settle(page);
  await noErrors(page, "descriptive without y", tid("panel-descriptive"));
  check("descriptive without y: no pair rows", (await page.$$(`${tid("desc-table")} tbody tr`)).length === 21);
}

/** Waits until the Plots tab has drawn the current figure (or fallen back) */
async function plotsDrawn(page, title) {
  await page.waitForFunction(
    (t) => {
      const f = document.querySelector('[data-testid="plots-figure"]');
      return (f?.dataset.state === "drawn" || f?.dataset.state === "fallback") && (!t || document.querySelector('[data-testid="plots-title"]')?.textContent === t);
    },
    title,
    { timeout: 30000 },
  ).catch(async (e) => {
    const info = await page.evaluate(() => ({ state: document.querySelector('[data-testid="plots-figure"]')?.dataset.state, status: document.querySelector('[data-testid="plots-lib-status"]')?.textContent, hidden: document.querySelector('[data-testid="panel-plots"]')?.hidden, h: document.querySelector('[data-testid="plots-figure"]')?.getBoundingClientRect().height, err: [...document.querySelectorAll('[data-testid="panel-plots"] .error-box')].map((x) => x.textContent) }));
    throw new Error(`plotsDrawn: ${JSON.stringify(info)}`);
  });
}

async function testPlots(page) {
  await page.click(tid("tab-plots"));
  await plotsDrawn(page);
  await noErrors(page, "plots", tid("panel-plots"));
  const ids = await page.$$eval('[data-testid^="plots-fig-"]', (bs) => bs.map((b) => b.dataset.id));
  check("plots: 27 figures listed", ids.length === 27, ids.join());
  for (const library of ["observable", "plotly"]) {
    await page.click(tid(`plots-lib-${library}`));
    for (const id of ids) {
      await page.click(tid(`plots-fig-${id}`));
      const title = await page.textContent(tid(`plots-fig-${id}`));
      await plotsDrawn(page, title);
      const datasets = await page.$$eval(`${tid("plots-dataset")} option`, (os) => os.map((o) => o.value).filter((v) => v !== "csv"));
      for (const ds of datasets) {
        await page.selectOption(tid("plots-dataset"), ds);
        await plotsDrawn(page, title);
        const state = await page.getAttribute(tid("plots-figure"), "data-state");
        const drawn = library === "observable" ? (await page.$$(`${tid("plots-figure")} svg`)).length > 0 : (await page.$$(`${tid("plots-figure")} .main-svg`)).length > 0;
        check(`plots ${library} ${id}/${ds}: drawn`, state === "drawn" && drawn, state);
        if (library === "observable") {
          const ok = await page.getAttribute(tid("plots-checks-summary"), "data-ok");
          const n = Number(await page.getAttribute(tid("plots-checks-summary"), "data-count"));
          check(`plots ${id}/${ds}: every value matches R`, ok === "true" && n > 0, `${ok} ${n}`);
        }
      }
    }
  }
  await noErrors(page, "plots after every figure", tid("panel-plots"));
  // the example CSV of the figures of 1.23.0 to 1.28.0 (no R values of their own: the checks are against the library)
  for (const id of ["survtable", "coxforest", "labbe", "baujat", "emmip", "emmplot", "ordinalprob", "blandaltman", "qccchart", "cusumchart", "ewmachart"]) {
    await page.click(tid(`plots-fig-${id}`));
    await page.selectOption(tid("plots-dataset"), "csv");
    await plotsDrawn(page);
    check(`plots ${id}: own CSV drawn`, (await page.getAttribute(tid("plots-figure"), "data-state")) === "drawn" && (await page.$$(`${tid("plots-figure")} svg`)).length > 0);
    await noErrors(page, `plots ${id} csv`, tid("panel-plots"));
  }
  // labels: every form control of the tab has a name
  const unnamed = await page.$$eval(`${tid("panel-plots")} input, ${tid("panel-plots")} select, ${tid("panel-plots")} textarea`, (els) => els.filter((e) => !e.labels?.length && !e.getAttribute("aria-label")).map((e) => e.dataset.testid));
  check("plots: every control has a label", unnamed.length === 0, unnamed.join());
  // the user's CSV, the rows of a layer, the downloads and the code
  await page.click(tid("plots-lib-observable"));
  await page.click(tid("plots-fig-km"));
  await plotsDrawn(page);
  await page.selectOption(tid("plots-dataset"), "csv");
  await page.fill(tid("plots-csv"), "time,status,group\n5,1,A\n8,0,A\n12,1,A\n3,1,B\n9,1,B\n15,0,B");
  await plotsDrawn(page);
  check("plots: own CSV drawn", (await page.$$(`${tid("plots-figure")} svg`)).length > 0);
  check("plots: own CSV without R checks", (await page.$$(tid("plots-checks-summary"))).length === 0);
  const layers = await page.$$eval(`${tid("plots-layer")} option`, (os) => os.map((o) => o.value));
  check("plots: layers listed", layers.includes("steps") && layers.includes("censor") && layers.includes("riskTable"), layers.join());
  await page.selectOption(tid("plots-layer"), "censor");
  const rows = await page.$$(`${tid("plots-rows-table")} tbody tr`);
  check("plots: rows of the chosen layer", rows.length === 2, String(rows.length));
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click(tid("plots-download-csv"))]);
  check("plots: CSV download", dl.suggestedFilename() === "km-censor.csv", dl.suggestedFilename());
  const code = await page.textContent(tid("plots-code-observable"));
  check("plots: Observable Plot code", code.includes("survPlotData(survfit(") && code.includes("step-after"), code.slice(0, 80));
  const codeP = await page.textContent(tid("plots-code-plotly"));
  check("plots: Plotly code", codeP.includes("Plotly.newPlot") && codeP.includes("fromRows"), codeP.slice(0, 80));
  await page.fill(tid("plots-csv"), "time,status\n");
  await page.waitForSelector(`${tid("plots-error")}:not([hidden])`);
  check("plots: a bad CSV shows an error", (await page.textContent(tid("plots-error"))).length > 10);
}

async function testNumerics(page) {
  await page.click(tid("tab-numerics"));
  const presets = await page.$$eval(`${tid("num-preset")} option`, (os) => os.map((o) => o.value));
  for (const v of presets) {
    await page.selectOption(tid("num-preset"), v);
    await settle(page);
    await noErrors(page, `numerics preset ${v}`, tid("panel-numerics"));
    check(`numerics preset ${v}: 6 results`, (await page.$$(`${tid("num-table")} tbody tr`)).length === 6);
    check(`numerics preset ${v}: plot`, (await page.$$(`${tid("num-plot")} path.curve`)).length > 0);
  }
  await page.click(tid("num-nav-interp"));
  await settle(page);
  await noErrors(page, "interpolation", tid("panel-numerics"));
  check("interpolation: 6 methods", (await page.$$(`${tid("interp-table")} tbody tr`)).length === 6);
  await page.click(tid("num-nav-functions"));
}

const LINALG_SQUARE_OPS = [
  "t", "diag", "matMul", "add", "subtract", "multiply", "divide", "kronecker", "cbind", "rbind",
  "crossprod", "tcrossprod", "norm", "backsolve", "forwardsolve", "chol", "chol2inv", "qr", "qrQ", "qrR", "qrX", "qrCoef", "qrQy", "qrQty",
  "qrResid", "qrFitted", "qrSolve", "rank", "pivot", "solve", "det", "determinant", "rcond", "kappa", "svd", "eigen", "ginv", "lu", "prcomp",
];
const LINALG_TALL_OPS = ["crossprod", "norm", "qr", "qrQ", "qrR", "qrX", "qrCoef", "qrQy", "qrQty", "qrResid", "qrFitted", "qrSolve", "rank", "pivot", "kappa", "svd", "ginv"];

async function linalgOk(page, name) {
  await settle(page);
  await noErrors(page, name, tid("panel-linalg"));
  const html = await page.innerHTML(tid("linalg-output"));
  check(`${name}: output`, html.length > 20, html.slice(0, 80));
  const js = (await page.textContent(`${tid("linalg-code-js")} code`)) ?? "";
  check(`${name}: code`, js.includes("const A = ["), js);
}

/** The Data files tab: every sample file read (12 rows), its options, a file of the user's own */
async function testDataFiles(page) {
  await page.click(tid("tab-files"));
  const samples = await page.$$eval('[data-testid^="files-sample-"]', (bs) => bs.map((b) => b.dataset.testid.slice("files-sample-".length)));
  check("files: the thirteen sample files listed", samples.length === 13, samples.join());
  for (const file of samples) {
    await page.click(tid(`files-sample-${file}`));
    await page.waitForFunction((f) => document.querySelector('[data-testid="files-summary"]')?.textContent.startsWith(f), file, { timeout: 20000 }).catch(() => {});
    const summary = await page.textContent(tid("files-summary")).catch(() => "");
    const error = await page.$eval(tid("files-error"), (e) => (e.hidden ? "" : e.textContent));
    check(`files: ${file} read`, summary.startsWith(file) && /12 (rows|行)/.test(summary) && !error, `${summary} ${error}`);
  }
  // the value labels of the Japanese .sav, then the second sheet of the workbook
  await page.click(tid("files-sample-survey-ja.sav"));
  await page.check(tid("files-asfactor"));
  const row = await page.$$eval(`${tid("files-data")} tbody tr:first-child td`, (tds) => tds.map((td) => td.textContent));
  check("files: asFactor gives the labels", row.includes("男性"), row.join("|"));
  // the Japanese Stata file: the value labels, and the label of the extended missing value .a (the fourth row)
  await page.click(tid("files-sample-survey-ja.dta"));
  // (the table is read again: wait until it is the Stata file's, not the .sav's still shown)
  await page.waitForFunction(() => document.querySelector('[data-testid="files-summary"]')?.textContent.startsWith("survey-ja.dta"), null, { timeout: 20000 });
  await page.check(tid("files-asfactor"));
  const rows = await page.$$eval(`${tid("files-data")} tbody tr`, (trs) => trs.slice(0, 4).map((tr) => [...tr.querySelectorAll("td")].map((td) => td.textContent).join("|")));
  check("files: Stata's labels and .a's label", rows[0]?.includes("男性") && rows[3]?.includes("回答拒否"), rows.join(" / "));
  await page.click(tid("files-sample-survey.xlsx"));
  await page.selectOption(tid("files-sheet"), "日本語");
  check("files: the second sheet", (await page.textContent(tid("files-summary"))).includes("日本語"));
  // a download link per sample, and a file chosen by the user
  check("files: download links", (await page.$$('[data-testid="files-samples"] a[download]')).length === 13);
  await page.setInputFiles(tid("files-input"), fileURLToPath(new URL("../../demo/samples/survey.por", import.meta.url)));
  await page.waitForFunction(() => document.querySelector('[data-testid="files-summary"]')?.textContent.startsWith("survey.por"), null, { timeout: 20000 }).catch(() => {});
  check("files: a file chosen by the user", (await page.textContent(tid("files-summary"))).startsWith("survey.por"));
}

/** The Sample datasets tab: the catalog's 12 cards, a dataset read, the examples on the datasets, Japanese */
async function testDatasets(page, requests) {
  await page.click(tid("tab-datasets"));
  await page.waitForFunction(() => document.querySelectorAll('[data-testid="datasets-card"]').length > 0, null, { timeout: 20000 });
  const cards = await page.$$eval(tid("datasets-card"), (cs) => cs.map((c) => c.dataset.id));
  check("datasets: the twelve datasets listed", cards.length === 12 && new Set(cards).size === 12, cards.join());
  const links = await page.$$eval(`${tid("datasets-card")} a`, (as) => as.map((a) => a.getAttribute("href")));
  check("datasets: a CSV, metadata and NOTICE link and a license link on each card", links.filter((h) => /^\.\.\/datasets\/.*\/data\.csv$/.test(h)).length === 12 && links.filter((h) => h.endsWith("NOTICE.md")).length === 12 && links.filter((h) => h.startsWith("https://creativecommons.org/")).length === 12, links.slice(0, 5).join());
  const credits = await page.$$eval('[data-testid="datasets-card"] .dataset-credit', (ps) => ps.map((p) => p.textContent));
  check("datasets: the credit of each dataset (CC BY's attribution)", credits.length === 12 && credits.filter((c) => c.includes("UCI Machine Learning Repository")).length === 6, credits.join(" | ").slice(0, 300));
  // Palmer Penguins read: 344 rows of 8 columns, the first 20 shown, the code in both languages
  await page.click(tid("datasets-read-palmer-penguins"));
  await page.waitForSelector(`${tid("datasets-summary")}[data-id="palmer-penguins"]`, { timeout: 20000 });
  const size = await page.$eval(tid("datasets-summary"), (e) => [Number(e.dataset.rows), Number(e.dataset.columns)]);
  check("datasets: Palmer Penguins reads as 344 rows × 8 columns", size[0] === 344 && size[1] === 8, size.join(" × "));
  const shown = await page.$$eval(`${tid("datasets-data")} tbody tr`, (rs) => rs.length);
  const na = await page.$$eval(`${tid("datasets-columns")} tbody tr`, (rs) => Object.fromEntries(rs.map((r) => [...r.querySelectorAll("td,th")].map((c) => c.textContent)).map((c) => [c[0], c[2]])));
  check("datasets: the first 20 rows and the NA counts (sex: 11)", shown === 20 && na.sex === "11" && na.bill_length_mm === "2", `${shown} ${JSON.stringify(na)}`);
  // (the code is laid out by Prettier and the demo's R formatter: compared without white space)
  const js = (await page.textContent(tid("datasets-code-js"))).replace(/\s+/g, "");
  const r = (await page.textContent(tid("datasets-code-r"))).replace(/\s+/g, "");
  const url = "https://numero-uno-jpn.github.io/rStats.js/datasets/real/palmer-penguins/data.csv";
  check("datasets: the code reads the published file in JS and R", js.includes(`readCsv(await(awaitfetch("${url}"`) && r.includes(`read.csv("${url}")`), `${js.slice(0, 260)} | ${r.slice(0, 120)}`);
  check("datasets: the file came from the demo's own site", requests.some((u) => u === `${origin}/datasets/real/palmer-penguins/data.csv`) && !requests.some((u) => u.startsWith("https://numero-uno-jpn.github.io/")));
  // Bank Marketing: NaN (the original unknown) read as NA
  await page.click(tid("datasets-read-bank-marketing"));
  await page.waitForSelector(`${tid("datasets-summary")}[data-id="bank-marketing"]`, { timeout: 30000 });
  const bank = await page.$$eval(`${tid("datasets-columns")} tbody tr`, (rs) => Object.fromEntries(rs.map((r) => [...r.querySelectorAll("td,th")].map((c) => c.textContent)).map((c) => [c[0], c[2]])));
  const bankR = await page.textContent(tid("datasets-code-r"));
  check("datasets: Bank Marketing's NaN read as NA (job 288), in R too", bank.job === "288" && bankR.includes('na.strings = c("NA", "NaN")'), `${JSON.stringify(bank)} ${bankR.slice(-60)}`);
  // the examples on the datasets: grouped by dataset, every one computed and equal to R
  const groups = await page.$$eval('[data-testid="panel-datasets"] [data-testid="example-group"]', (gs) => gs.map((g) => g.dataset.group));
  check("datasets: the examples grouped by dataset (12 groups)", new Set(groups).size === 12, groups.join());
  await page.waitForFunction((n) => document.querySelectorAll('[data-testid="panel-datasets"] .example-card:not(.status-pending)').length === n, datasetExampleCount, { timeout: 180000 }).catch(() => {});
  const status = await page.$$eval('[data-testid="panel-datasets"] .example-card', (cs) => cs.map((c) => [c.dataset.id, c.className.replace("example-card status-", "")]));
  check(`datasets: all ${datasetExampleCount} examples match R`, status.length === datasetExampleCount && status.every(([, s]) => s === "pass"), JSON.stringify(status.filter(([, s]) => s !== "pass")));
  // an example's code runs from its load line (the file fetched first; the worker has no top-level await)
  await page.locator('[data-testid="panel-datasets"] [data-testid="example-card"][data-id="ds-penguins-welch"] [data-testid="example-open"]').click();
  await page.waitForFunction(() => document.querySelector('[data-testid="run-modal"]')?.dataset.state === "idle" && document.querySelector('[data-testid="run-out"]').children.length > 0, null, { timeout: 30000 });
  const code = (await page.inputValue(tid("run-code"))).replace(/\s+/g, "");
  check("datasets: an example's code has the load line", code.includes("constd=readCsv(await(awaitfetch("), code.slice(0, 300));
  const out = (await page.textContent(tid("run-out"))) ?? "";
  check("datasets: ... and runs to its result (the file fetched first)", (await page.$$(tid("run-error"))).length === 0 && (await page.$$(tid("run-htest"))).length === 1, out.slice(0, 300));
  await page.click(tid("modal-tab-compare"));
  const rCode = ((await page.textContent(tid("ex-r-code"))) ?? "").replace(/\s+/g, "");
  check("datasets: R's code in the comparison reads the file too", rCode.includes("d<-read.csv(") && rCode.includes("t.test("), rCode.slice(0, 200));
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector('[data-testid="run-modal"]').open);
  // Japanese
  await page.click(tid("lang-toggle"));
  await settle(page);
  const ja = {
    tab: await page.textContent(tid("tab-datasets")),
    card: await page.textContent(`${tid("datasets-card")}[data-id="iris"] .dataset-name`),
    summary: await page.textContent(tid("datasets-summary")),
    group: await page.textContent('[data-testid="panel-datasets"] [data-testid="example-group"] .example-group-title'),
  };
  check("datasets: Japanese (tab, cards, the dataset read, the groups)", ja.tab === "サンプルデータ" && ja.card.includes("アヤメ") && ja.summary.includes("行") && ja.group.includes("ペンギン"), JSON.stringify(ja));
  await page.click(tid("lang-toggle"));
  await settle(page);
  check("datasets: English again", (await page.textContent(tid("tab-datasets"))) === "Sample datasets" && (await page.textContent(`${tid("datasets-card")}[data-id="iris"] .dataset-name`)) === "Iris");
  await noErrors(page, "datasets");
}

async function testLinalg(page) {
  await page.click(tid("tab-linalg"));
  const ops = await page.$$eval(`${tid("linalg-op")} option`, (os) => os.map((o) => o.value));
  check("linalg: every operation listed", LINALG_SQUARE_OPS.every((o) => ops.includes(o)) && ops.length === LINALG_SQUARE_OPS.length, ops.join());
  await page.click(tid("linalg-preset-spd"));
  for (const op of LINALG_SQUARE_OPS) {
    await page.selectOption(tid("linalg-op"), op);
    await linalgOk(page, `${op} (SPD)`);
  }
  // options
  for (const type of ["O", "I", "F", "M", "2"]) {
    await page.selectOption(tid("linalg-op"), "norm");
    await page.selectOption(tid("linalg-normType"), type);
    await linalgOk(page, `norm type ${type}`);
  }
  const toggles = [
    ["chol", "linalg-pivot"],
    ["qrQ", "linalg-complete"],
    ["qrR", "linalg-complete"],
    ["qrX", "linalg-complete"],
    ["determinant", "linalg-logarithm"],
    ["kappa", "linalg-exact"],
    ["eigen", "linalg-onlyValues"],
    ["backsolve", "linalg-transpose"],
    ["forwardsolve", "linalg-transpose"],
  ];
  for (const [op, box] of toggles) {
    await page.selectOption(tid("linalg-op"), op);
    const before = await page.isChecked(tid(box));
    await setCheck(page, box, !before);
    await linalgOk(page, `${op} ${box}=${!before}`);
    await setCheck(page, box, before);
  }
  await page.selectOption(tid("linalg-op"), "rcond");
  await page.selectOption(tid("linalg-rcondNorm"), "I");
  await linalgOk(page, "rcond norm I");
  await page.selectOption(tid("linalg-op"), "eigen");
  for (const s of ["true", "false", "auto"]) {
    await page.selectOption(tid("linalg-symmetric"), s);
    await linalgOk(page, `eigen symmetric=${s}`);
  }
  // general matrix with complex eigenvalues
  await page.click(tid("linalg-preset-nonsym"));
  await linalgOk(page, "eigen non-symmetric");
  const text = await page.textContent(tid("linalg-output"));
  check("eigen: complex values shown as a ± bi", /\d i|\di/.test(text) && /[+−] 2i/.test(text), text);
  // tall matrix: least squares
  await page.click(tid("linalg-preset-tall"));
  for (const op of LINALG_TALL_OPS) {
    await page.selectOption(tid("linalg-op"), op);
    await linalgOk(page, `${op} (tall)`);
  }
  // triangular solves
  await page.click(tid("linalg-preset-upper"));
  for (const op of ["backsolve", "forwardsolve", "det", "rcond"]) {
    await page.selectOption(tid("linalg-op"), op);
    await linalgOk(page, `${op} (upper)`);
  }
  // a singular matrix: the library's error is shown next to the form
  await page.click(tid("linalg-preset-singular"));
  await page.selectOption(tid("linalg-op"), "solve");
  await settle(page);
  const errs = await shownErrors(page, tid("panel-linalg"));
  check("solve(singular): error shown", errs.length === 1 && errs[0].length > 10, errs.join());
  await page.click(tid("linalg-preset-spd"));
  await settle(page);
}

async function testCompare(page) {
  await page.click(tid("tab-compare"));
  await settle(page);
  if (!exampleCount) {
    check("compare: notice without examples.json", (await page.$$(tid("compare-missing"))).length === 1);
    return;
  }
  // the examples are computed off the page's thread (demo/exampleWorker.js): wait for the last result
  await page.waitForSelector(`${tid("compare-summary")}[data-done="true"]`, { timeout: 120000 });
  const d = await page.$eval(tid("compare-summary"), (e) => ({ ...e.dataset }));
  check(`compare: all ${exampleCount} examples pass`, Number(d.total) === exampleCount && Number(d.pass) === exampleCount && Number(d.fail) === 0, JSON.stringify(d));
  if (Number(d.fail) > 0) {
    const failed = await page.$$eval(`${tid("compare-table")} tr.status-fail`, (rows) => rows.map((r) => r.dataset.id));
    console.log(`  failing examples: ${failed.join(", ")}`);
  }
  const rows = await page.$$(`${tid("compare-table")} tbody tr`);
  check("compare: table rows", rows.length === exampleCount, String(rows.length));
  await page.selectOption(tid("compare-filter"), "linalg");
  const lin = await page.$$(`${tid("compare-table")} tbody tr`);
  check("compare: filter by tab", lin.length > 0 && lin.length < exampleCount);
  await page.selectOption(tid("compare-filter"), "all");
  // example cards on the other tabs
  // (the smoothing tab repeats the cards of the examples that call its functions)
  const cards = await page.$$eval('[data-testid="example-card"]', (cs) => new Set(cs.map((c) => c.dataset.id)).size);
  check("example cards on the other tabs", cards === exampleCount, String(cards));
}

async function testLanguage(page) {
  const lang0 = await page.getAttribute("html", "lang");
  check("default language from navigator (en-US)", lang0 === "en");
  await page.click(tid("lang-toggle"));
  await settle(page);
  check("Japanese: html lang", (await page.getAttribute("html", "lang")) === "ja");
  check("Japanese: tab label", (await page.textContent(tid("tab-distributions"))) === "確率分布");
  check("Japanese: page text", /[ぁ-んァ-ヶ一-龠]/.test(await page.textContent("main")));
  await noErrors(page, "after switching to Japanese");
  await page.click(tid("lang-toggle"));
  await settle(page);
  check("English again: tab label", (await page.textContent(tid("tab-distributions"))) === "Distributions");
}

async function testNoHorizontalScroll(browser) {
  const { context, page, errors } = await openDemo(browser, { contextOptions: { viewport: { width: 360, height: 780 } } });
  await page.waitForSelector(`${tid("status")}[data-state="ready"]`);
  for (const tab of ["distributions", "descriptive", "datasets", "special", "random", "tests", "power", "models", "survival", "meta", "multivariate", "timeseries", "smoothing", "causal", "linalg", "numerics", "plots", "compare"]) {
    await page.click(tid(`tab-${tab}`));
    await settle(page);
    if (tab === "datasets") await page.waitForSelector(tid("datasets-card"), { timeout: 20000 });
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    check(`360px: no horizontal scroll on ${tab}`, w <= 360, String(w));
  }
  check("360px: no page errors", errors.length === 0, errors.join(" | "));
  await context.close();
}

async function screenshots(browser) {
  mkdirSync(shotsDir, { recursive: true });
  const configs = [
    { name: "en-light", contextOptions: { colorScheme: "light", viewport: { width: 1280, height: 900 } } },
    { name: "ja-dark", contextOptions: { colorScheme: "dark", locale: "ja-JP", viewport: { width: 1280, height: 900 } } },
    { name: "mobile-390", contextOptions: { colorScheme: "light", viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 } },
  ];
  for (const { name, contextOptions } of configs) {
    const { context, page } = await openDemo(browser, { contextOptions });
    await page.waitForSelector(`${tid("status")}[data-state="ready"]`);
    for (const tab of ["distributions", "descriptive", "datasets", "special", "random", "tests", "power", "models", "survival", "meta", "multivariate", "timeseries", "smoothing", "causal", "linalg", "numerics", "plots", "compare"]) {
      await page.click(tid(`tab-${tab}`));
      await settle(page);
      if (tab === "datasets") await page.waitForSelector(tid("datasets-card"), { timeout: 20000 });
      await page.screenshot({ path: join(shotsDir, `${name}-${tab}.png`), fullPage: true });
      await page.screenshot({ path: join(shotsDir, `${name}-${tab}-top.png`) });
    }
    await context.close();
  }
  console.log(`screenshots saved in ${shotsDir}`);
}

const browser = await chromium.launch();
try {
  // Main run: CDN URL intercepted and served from dist/rstats.js
  {
    const { context, page, errors, requests } = await openDemo(browser);
    await page.waitForSelector(`${tid("status")}[data-state="ready"]`, { timeout: 20000 });
    check("status shows the CDN source", (await page.getAttribute(tid("status"), "data-source")) === "cdn");
    // the busy cursor: while the status says loading (style.css), not once ready
    const cursors = await page.evaluate(() => {
      const st = document.querySelector("#status");
      const ready = getComputedStyle(document.body).cursor;
      st.dataset.state = "loading";
      const loading = [getComputedStyle(document.body).cursor, getComputedStyle(document.querySelector("button")).cursor];
      st.dataset.state = "ready";
      return { ready, loading };
    });
    check("cursor: busy while loading, also over buttons", cursors.loading.every((c) => c === "wait"), JSON.stringify(cursors));
    check("cursor: normal once ready", cursors.ready !== "wait", cursors.ready);
    // the demo loads dist/rstats.js and the areas that are not in it (dist/mixed.js, ..., dist/emmeans.js, dist/format.js)
    // names exported by both files (setWarningHandler) count once, as in the demo's merged library
    const exportCount = new Set(
      (
        await Promise.all(["rstats.js", "mixed.js", "regression.js", "multivariate.js", "timeseries.js", "smoothing.js", "causal.js", "plot.js", "emmeans.js", "io.js", "format.js", "locales.js", "r-code.js"].map((f) => import(new URL(`../../dist/${f}`, import.meta.url).href)))
      ).flatMap((m) => Object.keys(m)),
    ).size;
    check(`status mentions ${exportCount} functions`, (await page.textContent(tid("status"))).includes(String(exportCount)));
    // the sample datasets are fetched when a tab wants them, not when the page opens (the worker computes the others)
    await page.waitForTimeout(2000);
    check("no sample dataset fetched when the page opens", !requests.some((u) => u.includes("/datasets/")), requests.filter((u) => u.includes("/datasets/")).join());
    for (const [name, fn] of [
      ["code blocks", testCodeBlocks],
      ["run modal", testRunModal],
      ["distributions", testDistributions],
      ["special functions", testSpecial],
      ["random numbers", testRandom],
      ["descriptive statistics", testDescriptive],
      ["data files", testDataFiles],
      ["sample datasets", (p) => testDatasets(p, requests)],
      ["hypothesis tests", testTests],
      ["area tabs", testAreas],
      ["area forms", testAreaForms],
      ["sample size and power", testPower],
      ["linear algebra", testLinalg],
      ["numerical methods", testNumerics],
      ["plots", testPlots],
      ["compare with R", testCompare],
      ["language", testLanguage],
    ]) {
      if (process.env.DEMO_ONLY && !process.env.DEMO_ONLY.split(",").includes(name)) continue;
      const before = failures;
      const t0 = Date.now();
      await fn(page);
      console.log(`${failures === before ? "ok  " : "FAIL"} ${name} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    }
    check("no page errors", errors.length === 0, errors.join(" | "));
    await context.close();
  }
  // Japanese browser: Japanese by default
  {
    const { context, page, errors } = await openDemo(browser, { contextOptions: { locale: "ja-JP" } });
    await page.waitForSelector(`${tid("status")}[data-state="ready"]`);
    check("ja-JP browser: Japanese by default", (await page.getAttribute("html", "lang")) === "ja");
    check("ja-JP browser: no page errors", errors.length === 0, errors.join(" | "));
    await context.close();
  }
  // ?src=local loads ../dist/rstats.js
  {
    const { context, page, errors } = await openDemo(browser, { query: "?src=local" });
    await page.waitForSelector(`${tid("status")}[data-state="ready"]`);
    check("?src=local: local source", (await page.getAttribute(tid("status"), "data-source")) === "local");
    check("?src=local: no page errors", errors.length === 0, errors.join(" | "));
    await context.close();
  }
  // ?worker=0: the examples computed on the page itself (the fallback when no worker can be used) agree with R too
  {
    const { context, page, errors } = await openDemo(browser, { query: "?worker=0#compare" });
    await page.waitForSelector(`${tid("compare-summary")}[data-done="true"]`, { timeout: 120000 });
    const d = await page.$eval(tid("compare-summary"), (e) => ({ ...e.dataset }));
    check(`?worker=0: all ${exampleCount} examples pass`, Number(d.total) === exampleCount && Number(d.pass) === exampleCount, JSON.stringify(d));
    check("?worker=0: no page errors", errors.length === 0, errors.join(" | "));
    await context.close();
  }
  // the page is ready before the examples are computed, and stays responsive while they are
  {
    const { context, page, errors } = await openDemo(browser);
    await page.waitForSelector(`${tid("status")}[data-state="ready"]`, { timeout: 20000 });
    const t = await page.evaluate(async (held) => {
      // (the examples of the sample datasets are held until a tab wants them: not counted, on their cards or in the table)
      const waiting = () => [...document.querySelectorAll('[data-testid="example-status"].badge-pending')].filter((b) => !held.includes(b.closest("[data-id]")?.dataset.id));
      const pending = waiting().length;
      // the longest gap between animation frames while the examples are computed
      let worst = 0;
      let last = performance.now();
      const t0 = last;
      await new Promise((resolve) => {
        const tick = (now) => {
          worst = Math.max(worst, now - last);
          last = now;
          if (!waiting().length || now - t0 > 60000) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      return { pending, worst: Math.round(worst), total: Math.round(performance.now() - t0) };
    }, datasetExampleIds);
    check("examples: pending when the page is ready", t.pending > 0, JSON.stringify(t));
    check("examples: the page stays responsive (no frame gap over 1 s)", t.worst < 1000, JSON.stringify(t));
    console.log(`  examples computed in ${(t.total / 1000).toFixed(1)} s after ready; longest frame gap ${t.worst} ms`);
    check("worker run: no page errors", errors.length === 0, errors.join(" | "));
    await context.close();
  }
  // the plotting libraries unavailable: a message and the demo's own SVG
  {
    const { context, page, errors } = await openDemo(browser, { plotLibs: "404" });
    await page.waitForSelector(`${tid("status")}[data-state="ready"]`, { timeout: 20000 });
    await page.click(tid("tab-plots"));
    await plotsDrawn(page);
    check("plot libraries 404: fallback SVG", (await page.getAttribute(tid("plots-figure"), "data-state")) === "fallback" && (await page.$$(tid("plots-fallback"))).length === 1);
    check("plot libraries 404: message", (await page.textContent(tid("plots-lib-status"))).length > 10);
    check("plot libraries 404: no page errors", errors.filter((e) => !e.includes("Failed to load resource")).length === 0, errors.join(" | "));
    await context.close();
  }
  // the code libraries unavailable: R still formatted (no library), JavaScript as it is, no highlighting
  {
    const { context, page, errors } = await openDemo(browser, { codeLibs: "404" });
    await page.waitForSelector(`${tid("status")}[data-state="ready"]`, { timeout: 20000 });
    await testCodeBlocks(page, { libs: false });
    check("code libraries 404: no page errors", errors.filter((e) => !e.includes("Failed to load resource")).length === 0, errors.join(" | "));
    await context.close();
  }
  // the new release not yet on npm: the previous release is loaded and the status line says so
  if (PREVIOUS !== VERSION) {
    const { context, page } = await openDemo(browser, { cdn: "new404" });
    await page.waitForSelector(`${tid("status")}[data-state="ready"]`, { timeout: 60000 });
    check("new release missing: the previous release is loaded", (await page.getAttribute(tid("status"), "data-version")) === `v${PREVIOUS}`);
    const text = await page.textContent(tid("status-previous"));
    check("new release missing: the status line says so", text.includes(VERSION), text);
    await context.close();
  }
  // jsDelivr answering 404 (e.g. while the repository is private): a clear message, no uncaught error
  {
    const { context, page, errors } = await openDemo(browser, { cdn: "404" });
    await page.waitForSelector(tid("load-error"), { timeout: 20000 });
    const text = await page.textContent(tid("load-error"));
    check("CDN 404: message suggests ?src=local", text.includes("?src=local") && text.includes("npm run build"), text);
    check("CDN 404: cursor not busy after the error", (await page.evaluate(() => getComputedStyle(document.body).cursor)) !== "wait");
    check("CDN 404: no page errors", errors.length === 0, errors.join(" | "));
    await context.close();
  }
  await testNoHorizontalScroll(browser);
  if (shotsDir) await screenshots(browser);
} finally {
  await browser.close();
}

console.log(`demo: ${checks - failures} / ${checks} checks passed`);
process.exitCode = failures > 0 ? 1 : 0;
