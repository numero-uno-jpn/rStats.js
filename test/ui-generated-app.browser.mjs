import { chromium } from "playwright";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const origin = "http://rstats-ui.test";
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

const browser = await chromium.launch();
let failures = 0;
function check(name, condition, detail = "") {
  if (!condition) {
    failures++;
    console.error("FAIL " + name + (detail ? ": " + detail : ""));
  } else {
    console.log("PASS " + name);
  }
}

try {
  const page = await browser.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.route(origin + "/**", (route) => {
    const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
    const file = normalize(join(root, pathname));
    if (!file.startsWith(root.endsWith(sep) ? root : root + sep) ||
        !existsSync(file) || statSync(file).isDirectory()) {
      return route.fulfill({ status: 404, contentType: "text/plain", body: "not found" });
    }
    return route.fulfill({
      status: 200,
      contentType: mime[extname(file)] ?? "application/octet-stream",
      body: readFileSync(file),
    });
  });

  await page.goto(origin + "/examples/ui-generated-app/index.html");
  await page.waitForFunction(() => document.querySelector("#settings")?.children.length > 0);

  await page.click("#run-mixed");
  await page.waitForFunction(() => document.querySelector("#mixed-result")?.textContent?.includes("fixedEffects"));
  const lmerPicker = page.locator("#lmer-anova-settings select[aria-label='Fits']");
  await lmerPicker.waitFor();
  await lmerPicker.selectOption([]);
  check("LMM multi-fit picker rejects fewer than two selected fits",
    !(await lmerPicker.evaluate((element) => element.validity.valid)));
  await lmerPicker.selectOption(["lmer-treatment-1", "lmer-intercept-1"]);
  check("LMM multi-fit picker accepts two selected fits",
    await lmerPicker.evaluate((element) => element.validity.valid));
  await page.click("#run-lmer-anova");
  await page.waitForTimeout(100);
  const lmerText = await page.locator("#lmer-anova-result").textContent();
  if (!lmerText.includes("Chisq")) throw new Error("LMM comparison output did not contain Chisq: " + lmerText + "; browser errors: " + pageErrors.join(" | "));
  const lmerResult = JSON.parse(lmerText);
  check("LMM comparison returns a finite likelihood-ratio statistic",
    lmerResult.Chisq.length === 2 && Number.isFinite(lmerResult.Chisq[1]), JSON.stringify(lmerResult.Chisq));

  await page.click("#run-glmer");
  await page.waitForFunction(() => document.querySelector("#glmer-result")?.textContent?.includes("logLikelihood"));
  const glmerPicker = page.locator("#glmer-anova-settings select[aria-label='Fits']");
  await glmerPicker.waitFor();
  await glmerPicker.selectOption([]);
  check("GLMM multi-fit picker rejects fewer than two selected fits",
    !(await glmerPicker.evaluate((element) => element.validity.valid)));
  await glmerPicker.selectOption(["glmer-reduced-1", "glmer-full-1"]);
  check("GLMM multi-fit picker accepts two selected fits",
    await glmerPicker.evaluate((element) => element.validity.valid));
  await page.click("#run-glmer-anova");
  await page.waitForTimeout(100);
  const glmerText = await page.locator("#glmer-anova-result").textContent();
  if (!glmerText.includes("Chisq")) throw new Error("GLMM comparison output did not contain Chisq: " + glmerText + "; browser errors: " + pageErrors.join(" | "));
  const glmerResult = JSON.parse(glmerText);
  check("GLMM comparison returns a finite likelihood-ratio statistic",
    glmerResult.Chisq.length === 2 && Number.isFinite(glmerResult.Chisq[1]), JSON.stringify(glmerResult.Chisq));

  check("sample page has no uncaught browser errors", pageErrors.length === 0, pageErrors.join(" | "));
} finally {
  await browser.close();
}

process.exitCode = failures > 0 ? 1 : 0;
