// rStats.js demo: loads the library (jsDelivr by default, ../dist/rstats.js with ?src=local) and the area bundles that
// are separate files (mixed, regression, multivariate, timeseries, smoothing, causal, plot, emmeans, io, format, locales, r-code), and builds the
// tabs.

import { applyI18n, getLang, initLang, setLang, t } from "./i18n.js";
import { h, setChildren, setCodeRunner, storage } from "./util.js";
import { createRunModal } from "./runModal.js";
import { createDistributionsTab } from "./distributions.js";
import { createSpecialTab } from "./special.js";
import { createRandomTab } from "./random.js";
import { createTestsTab } from "./tests.js";
import { createLinalgTab } from "./linalg.js";
import { createPlotsTab } from "./plots.js";
import { createAreaTab } from "./areas.js";
import { POWER_NAMES } from "./powerForms.js";
import { createDescriptiveTab } from "./descriptive.js";
import { createNumericsTab } from "./numerics.js";
import { createCompareTab } from "./examples.js";
import { createDataFilesTab } from "./dataFiles.js";
import { createDatasetsTab } from "./datasets.js";
import { mergeLib } from "./exampleEval.js";

/** The release whose build is loaded from jsDelivr. */
const VERSION = "v1.52.2";
/**
 * The release before VERSION. Pages rebuilds the demo from main as soon as a new VERSION is pushed, before that
 * version is approved on npm: until then jsDelivr has no files for it, and the demo loads this one instead (the
 * status line says so). Raised with VERSION at every release.
 */
const PREVIOUS = "v1.52.1";
// jsDelivr's npm route: its GitHub route (cdn.jsdelivr.net/gh/...) does not serve release tags from v0.12.0 on, since
// the repository with its test fixtures exceeds its size limit of 50 MB
const cdnDist = (version) => `https://cdn.jsdelivr.net/npm/@numero-uno-jpn/rstats@${version.slice(1)}/dist/`;
const LOCAL_DIST = "../dist/";

const params = new URLSearchParams(location.search);
const source = params.get("src") === "local" ? "local" : "cdn";
/** The release whose files are loaded: VERSION, or PREVIOUS while VERSION is not on npm or too slow */
let loaded = VERSION;
/**
 * How long VERSION's files may take before the demo runs PREVIOUS instead (1.48.0, the review table of 1.47.0): in
 * 1.42.0 four chunks that jsDelivr never answered kept the demo at "loading" for good. An import cannot be
 * cancelled; one that settles later is ignored (PREVIOUS's files have other URLs).
 */
const LOAD_TIMEOUT_MS = 30000;
/** Why PREVIOUS runs: "missing" (VERSION not on npm) or "timeout" (VERSION's files too slow) */
let fallbackReason = "missing";
class LoadTimeout extends Error {}
/** p, or a LoadTimeout rejection after ms */
function withTimeout(p, ms) {
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new LoadTimeout(`not loaded within ${ms / 1000} s`)), ms); });
  return Promise.race([p, late]).finally(() => clearTimeout(timer));
}
let distUrl;
let libUrl;
/** The areas that are not in dist/rstats.js, in the order of start(): mixed (lmer), regression (polr, rlm, nls),
 * multivariate (manova, lda, cancor), timeseries (from 1.11.0), smoothing (from 1.30.0), causal (from 1.12.0), plot
 * (from 1.21.0), emmeans (from 1.23.0), io (from 1.36.0), format (from 1.39.0), locales (from 1.40.0), r-code
 * (from 1.51.0) */
let areaUrls;
/**
 * The random numbers of the per-area bundles (their shared chunks): the areas above have a generator of their own,
 * apart from dist/rstats.js's, so setSeed seeds both (mediate in causal.js draws from the area generator, from 1.16.0)
 */
let areaRandomUrl;
/** Points the URLs at a release's files (or at the local build) */
function useRelease(version) {
  loaded = version;
  distUrl = new URL(source === "local" ? LOCAL_DIST : cdnDist(version), location.href).href;
  libUrl = `${distUrl}rstats.js`;
  areaUrls = ["mixed", "regression", "multivariate", "timeseries", "smoothing", "causal", "plot", "emmeans", "io", "format", "locales", "r-code"].map((a) => `${distUrl}${a}.js`);
  areaRandomUrl = `${distUrl}distributions.js`;
}
useRelease(VERSION);

const ALL_TABS = ["distributions", "descriptive", "files", "datasets", "special", "random", "tests", "power", "models", "survival", "meta", "multivariate", "timeseries", "smoothing", "causal", "linalg", "numerics", "plots", "compare"];
/**
 * Tabs that need functions newer than some builds: shown only when the loaded build has them (the area tabs need
 * their area files, which older builds lack: mixed and regression from 1.7.0, timeseries from 1.11.0, causal from
 * 1.12.0, plot from 1.21.0, smoothing from 1.30.0, io from 1.36.0; the Sample datasets tab reads its files with io's
 * readCsv; the Sample size and power tab is in every release from 1.44.0, with powerTTest as its sign)
 */
const NEEDS = { files: "readCsv", datasets: "readCsv", descriptive: "quantile", numerics: "integrate", plots: "survPlotData", models: "lm", survival: "survfit", meta: "rma", multivariate: "hclust", timeseries: "acf", smoothing: "loess", causal: "match", power: "powerTTest" };
let TAB_IDS = ALL_TABS;

const statusEl = document.getElementById("status");
const main = document.getElementById("main");
const tabsNav = document.getElementById("tabs");

// ---------- theme ----------

const THEMES = ["auto", "light", "dark"];
let theme = THEMES.includes(storage.get("rstats-demo-theme")) ? storage.get("rstats-demo-theme") : "auto";
const themeButton = document.getElementById("theme-toggle");
function applyTheme() {
  if (theme === "auto") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  themeButton.textContent = `${t("theme.label")}: ${t(`theme.${theme}`)}`;
}
themeButton.addEventListener("click", () => {
  theme = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
  storage.set("rstats-demo-theme", theme);
  applyTheme();
});

// ---------- language ----------

const langButton = document.getElementById("lang-toggle");
const onLangChange = [];
function applyLang() {
  document.documentElement.lang = getLang();
  applyI18n(document);
  langButton.textContent = getLang() === "ja" ? "English" : "日本語";
  langButton.setAttribute("lang", getLang() === "ja" ? "en" : "ja");
  langButton.setAttribute("aria-label", t("lang.switch"));
  document.title = t("app.title");
  applyTheme();
  renderStatus();
  for (const fn of onLangChange) fn();
}
langButton.addEventListener("click", () => {
  setLang(getLang() === "ja" ? "en" : "ja");
  storage.set("rstats-demo-lang", getLang());
  applyLang();
});

// ---------- status line ----------

let state = { phase: "loading" };
function renderStatus() {
  statusEl.dataset.state = state.phase;
  statusEl.dataset.source = source;
  statusEl.dataset.version = loaded;
  const where = t(source === "local" ? "status.local" : "status.cdn");
  // the local build is for developers serving the repository themselves: offered only on such a host
  const switchLink =
    source === "local"
      ? h("a", { href: "?", i18n: "status.useCdn" })
      : localHost(location.hostname)
        ? h("a", { href: "?src=local", i18n: "status.useLocal" })
        : null;
  if (state.phase === "loading") setChildren(statusEl, t("status.loading", VERSION, where));
  else if (state.phase === "error") setChildren(statusEl, h("span", { class: "status-bad", text: t("status.failed", where) }));
  else
    setChildren(
      statusEl,
      h("span", { class: "status-dot", "aria-hidden": "true" }),
      h("span", {}, t("status.loaded", loaded, where, state.count)),
      loaded !== VERSION ? [" ", h("span", { class: "status-previous", "data-testid": "status-previous", text: t(fallbackReason === "timeout" ? "status.slow" : "status.previous", VERSION, LOAD_TIMEOUT_MS / 1000) })] : null,
      " ",
      h("code", { class: "status-url", text: libUrl }),
      switchLink ? [" · ", switchLink] : null,
    );
}

/** Whether the page is served from the developer's own machine or network (localhost, a private or Tailscale address, *.local) */
function localHost(host) {
  const name = host.replace(/^\[|\]$/g, "");
  if (name === "localhost" || name.endsWith(".localhost") || name.endsWith(".local") || name === "::1" || name === "0.0.0.0" || name === "") return true;
  const ip = name.split(".").map(Number);
  if (ip.length !== 4 || ip.some((n) => !Number.isInteger(n))) return false;
  const [a, b] = ip;
  return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

function showLoadError(err) {
  state = { phase: "error" };
  renderStatus();
  setChildren(
    main,
    h(
      "section",
      { class: "card load-error", role: "alert", "data-testid": "load-error" },
      h("h2", { class: "card-title", i18n: "load.title" }),
      h("p", {}, h("span", { i18n: "load.url" }), " ", h("code", { text: libUrl })),
      h("p", { class: "mono error-text", text: String(err?.message ?? err) }),
      source === "cdn" ? h("p", { i18n: "load.cdnHint" }) : h("p", { i18n: "load.localHint" }),
      h("ol", { class: "steps" }, h("li", {}, h("code", { text: "npm run build" })), h("li", {}, h("code", { text: "npx serve ." }), " ", h("span", { i18n: "load.serveHint" })), h("li", {}, h("span", { i18n: "load.open" }), " ", h("code", { text: "/demo/?src=local" }))),
    ),
  );
}

// ---------- data files ----------

async function fetchJSON(name) {
  try {
    const res = await fetch(name, { cache: "no-cache" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// ---------- tabs ----------

function buildTabs(ctx) {
  TAB_IDS = ALL_TABS.filter((id) => !NEEDS[id] || ctx.lib[NEEDS[id]]);
  const factories = {
    distributions: createDistributionsTab,
    descriptive: createDescriptiveTab,
    files: createDataFilesTab,
    datasets: createDatasetsTab,
    numerics: createNumericsTab,
    special: createSpecialTab,
    random: createRandomTab,
    tests: createTestsTab,
    power: (c) => createAreaTab(c, "power"),
    linalg: createLinalgTab,
    plots: createPlotsTab,
    models: (c) => createAreaTab(c, "models"),
    survival: (c) => createAreaTab(c, "survival"),
    meta: (c) => createAreaTab(c, "meta"),
    multivariate: (c) => createAreaTab(c, "multivariate"),
    timeseries: (c) => createAreaTab(c, "timeseries"),
    smoothing: (c) => createAreaTab(c, "smoothing"),
    causal: (c) => createAreaTab(c, "causal"),
    compare: createCompareTab,
  };
  const tabs = {};
  const buttons = {};
  const panels = {};
  for (const id of TAB_IDS) {
    buttons[id] = h("button", {
      type: "button",
      role: "tab",
      id: `tab-${id}`,
      class: "tab",
      "aria-controls": `panel-${id}`,
      "data-testid": `tab-${id}`,
      i18n: `tab.${id}`,
      on: { click: () => select(id, true), keydown: (e) => onKey(e, id) },
    });
    panels[id] = h("section", { role: "tabpanel", id: `panel-${id}`, class: "panel", "aria-labelledby": `tab-${id}`, "data-testid": `panel-${id}`, tabindex: "-1" });
  }
  setChildren(tabsNav, Object.values(buttons));
  setChildren(main, Object.values(panels));
  for (const id of TAB_IDS) {
    try {
      tabs[id] = factories[id](ctx);
      panels[id].append(tabs[id].el);
    } catch (e) {
      console.error(e);
      panels[id].append(h("p", { class: "error-box", role: "alert", text: `${t("error")}: ${e.message}` }));
    }
  }
  function select(id, focus = false) {
    for (const k of TAB_IDS) {
      const on = k === id;
      buttons[k].setAttribute("aria-selected", String(on));
      buttons[k].tabIndex = on ? 0 : -1;
      panels[k].hidden = !on;
    }
    if (focus) buttons[id].focus();
    if (location.hash !== `#${id}`) history.replaceState(null, "", `${location.search}#${id}`);
    // a tab that fetches what it shows when first opened (the Sample datasets tab's catalog)
    tabs[id]?.show?.();
    // the examples of the tab just opened are computed next
    ctx.frontExamples?.(id);
  }
  function onKey(e, id) {
    const i = TAB_IDS.indexOf(id);
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TAB_IDS.length - 1 }[e.key];
    if (next == null) return;
    e.preventDefault();
    select(TAB_IDS[(next + TAB_IDS.length) % TAB_IDS.length], true);
  }
  const fromHash = () => (TAB_IDS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "distributions");
  window.addEventListener("hashchange", () => select(fromHash()));
  select(fromHash());
  onLangChange.push(() => {
    for (const tab of Object.values(tabs)) tab.update?.();
    for (const fn of ctx.refreshers) fn();
  });
}

/**
 * Imports the library and its areas from the current URLs. mixed, regression and multivariate are in every release
 * the demo loads; the others are missing from older ones (timeseries before 1.11.0, causal before 1.12.0, plot before
 * 1.21.0, emmeans before 1.23.0, smoothing before 1.30.0, io before 1.36.0, format before 1.39.0, locales before 1.40.0, r-code before 1.51.0), and the demo then runs
 * without them
 */
function loadRelease() {
  const [mixedUrl, regressionUrl, multivariateUrl, ...optional] = areaUrls;
  return Promise.all([
    import(libUrl), import(mixedUrl), import(regressionUrl), import(multivariateUrl),
    ...optional.map((u) => import(u).catch(() => ({}))),
    import(areaRandomUrl).catch(() => ({})),
  ]);
}

async function start() {
  initLang(storage.get("rstats-demo-lang"), navigator.language);
  applyLang();
  let modules;
  const canFallBack = source === "cdn" && PREVIOUS !== VERSION;
  try {
    modules = await (canFallBack ? withTimeout(loadRelease(), LOAD_TIMEOUT_MS) : loadRelease());
  } catch (err) {
    // the new release not yet on npm (main is pushed before its approval), or its files too slow: the previous
    // release from jsDelivr (without a time limit: there is nothing else to fall back to)
    if (!canFallBack) {
      showLoadError(err);
      return;
    }
    fallbackReason = err instanceof LoadTimeout ? "timeout" : "missing";
    try {
      useRelease(PREVIOUS);
      modules = await loadRelease();
    } catch {
      useRelease(VERSION);
      showLoadError(err);
      return;
    }
  }
  const [lib, mixed, regression, multivariate, timeseries, smoothing, causal, plot, emm, io, fmt, locales, rcode, areaRandom] = modules;
  const [mixedUrl, regressionUrl, multivariateUrl, timeseriesUrl, smoothingUrl, causalUrl, plotUrl, emmeansUrl, ioUrl, formatUrl, localesUrl, rcodeUrl] = areaUrls;
  const mixedNames = new Set(Object.keys(mixed));
  const regressionNames = new Set(Object.keys(regression));
  const multivariateNames = new Set(Object.keys(multivariate));
  const timeseriesNames = new Set(Object.keys(timeseries));
  // (smoothing.js re-exports lowess and supsmu: those are imported from their own areas)
  const smoothingNames = new Set(Object.keys(smoothing).filter((n) => !(n in lib) && !timeseriesNames.has(n)));
  const causalNames = new Set(Object.keys(causal));
  const plotNames = new Set(Object.keys(plot));
  const emmNames = new Set(Object.keys(emm));
  const ioNames = new Set(Object.keys(io));
  const fmtNames = new Set(Object.keys(fmt));
  const localesNames = new Set(Object.keys(locales));
  const rcodeNames = new Set(Object.keys(rcode));
  const [examplesFile, rResults, display] = await Promise.all([fetchJSON("examples.json"), fetchJSON("r-results.json"), fetchJSON("examples-display.json")]);
  const ctx = {
    lib: mergeLib(lib, [mixed, regression, multivariate, timeseries, smoothing, causal, plot, emm, io, fmt, locales, rcode], areaRandom),
    // the same files for demo/exampleWorker.js, which computes the examples off the page's thread
    libUrls: { lib: libUrl, areas: [mixedUrl, regressionUrl, multivariateUrl, timeseriesUrl, smoothingUrl, causalUrl, plotUrl, emmeansUrl, ioUrl, formatUrl, localesUrl, rcodeUrl], areaRandom: areaRandomUrl },
    // ?worker=0: the examples computed on the page itself (the fallback, also for tests)
    noWorker: params.get("worker") === "0",
    examples: Array.isArray(examplesFile?.examples) ? examplesFile.examples : null,
    // the code of each example as its modal shows it, and the values compared with R (scripts/demo-display.mjs)
    display: display ?? {},
    rResults: rResults?.results ? rResults : null,
    refreshers: [],
    // the tabs that also show the examples of other tabs calling their functions: the functions only the smoothing area
    // has, and the sample size and power functions (demo/powerForms.js) of the loaded build
    crossTab: { smoothing: smoothingNames, power: new Set(POWER_NAMES.filter((n) => n in lib)) },
    importLine: (names) => {
      const unique = [...new Set(names)];
      const fromMixed = unique.filter((n) => mixedNames.has(n));
      const fromRegression = unique.filter((n) => regressionNames.has(n));
      const fromMultivariate = unique.filter((n) => multivariateNames.has(n));
      const fromTimeseries = unique.filter((n) => timeseriesNames.has(n));
      const fromSmoothing = unique.filter((n) => smoothingNames.has(n));
      const fromCausal = unique.filter((n) => causalNames.has(n));
      const fromPlot = unique.filter((n) => plotNames.has(n));
      const fromEmm = unique.filter((n) => emmNames.has(n));
      const fromIo = unique.filter((n) => ioNames.has(n));
      const fromFmt = unique.filter((n) => fmtNames.has(n));
      const fromLocales = unique.filter((n) => localesNames.has(n));
      const fromRcode = unique.filter((n) => rcodeNames.has(n));
      const fromMain = unique.filter((n) => !mixedNames.has(n) && !regressionNames.has(n) && !multivariateNames.has(n) &&
        !timeseriesNames.has(n) && !smoothingNames.has(n) && !causalNames.has(n) && !plotNames.has(n) && !emmNames.has(n) && !ioNames.has(n) &&
        !fmtNames.has(n) && !localesNames.has(n) && !rcodeNames.has(n));
      return [
        ...(fromMain.length ? [`const { ${fromMain.join(", ")} } = await import("${libUrl}");`] : []),
        ...(fromMixed.length ? [`const { ${fromMixed.join(", ")} } = await import("${mixedUrl}");`] : []),
        ...(fromRegression.length ? [`const { ${fromRegression.join(", ")} } = await import("${regressionUrl}");`] : []),
        ...(fromMultivariate.length ? [`const { ${fromMultivariate.join(", ")} } = await import("${multivariateUrl}");`] : []),
        ...(fromTimeseries.length ? [`const { ${fromTimeseries.join(", ")} } = await import("${timeseriesUrl}");`] : []),
        ...(fromSmoothing.length ? [`const { ${fromSmoothing.join(", ")} } = await import("${smoothingUrl}");`] : []),
        ...(fromCausal.length ? [`const { ${fromCausal.join(", ")} } = await import("${causalUrl}");`] : []),
        ...(fromPlot.length ? [`const { ${fromPlot.join(", ")} } = await import("${plotUrl}");`] : []),
        ...(fromEmm.length ? [`const { ${fromEmm.join(", ")} } = await import("${emmeansUrl}");`] : []),
        ...(fromIo.length ? [`const { ${fromIo.join(", ")} } = await import("${ioUrl}");`] : []),
        ...(fromFmt.length ? [`const { ${fromFmt.join(", ")} } = await import("${formatUrl}");`] : []),
        ...(fromLocales.length ? [`const { ${fromLocales.join(", ")} } = await import("${localesUrl}");`] : []),
        ...(fromRcode.length ? [`const { ${fromRcode.join(", ")} } = await import("${rcodeUrl}");`] : []),
      ].join("\n");
    },
  };
  const runModal = createRunModal(ctx);
  setCodeRunner((code, button) => runModal.open(code, button));
  // an example card opens the same modal with its title, status and comparison with R
  ctx.openExample = (code, button, example) => runModal.open(code, button, example);
  ctx.replaceRunCode = (from, to) => runModal.replaceCode(from, to);
  buildTabs(ctx);
  state = { phase: "ready", count: Object.keys(ctx.lib).length };
  renderStatus();
}

start();
