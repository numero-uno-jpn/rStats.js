// Curated examples (demo/examples.json) compared with R's output (demo/r-results.json): the example cards on each
// tab and the "Compare with R" tab.

import { getLang, t } from "./i18n.js";
import { codeBlock, fmt, fmtRelErr, fmtValue, h, select, setChildren, checkbox } from "./util.js";
import { formatCode } from "./codeFormat.js";
import { makeRunner } from "./exampleEval.js";
import { loadDataset } from "./datasetSource.js";

export const TABS = ["distributions", "descriptive", "files", "datasets", "special", "random", "tests", "power", "models", "survival", "meta", "multivariate", "timeseries", "smoothing", "causal", "linalg", "numerics", "plots"];

/** Parses one of R's "%.17g" strings. */
export function parseR(s) {
  if (typeof s === "number") return s;
  const v = String(s).trim();
  if (v === "NA" || v === "NaN" || v === "-NaN") return NaN;
  if (v === "Inf") return Infinity;
  if (v === "-Inf") return -Infinity;
  if (v === "TRUE") return 1;
  if (v === "FALSE") return 0;
  return Number(v);
}

/** Largest relative error (absolute where R's value is 0); Infinity if NaN/Inf do not match or lengths differ. */
export function maxRelErr(js, r) {
  if (js.length !== r.length) return Infinity;
  let worst = 0;
  for (let i = 0; i < js.length; i++) {
    const a = js[i];
    const b = r[i];
    if (!Number.isFinite(b) || !Number.isFinite(a)) {
      if (!(Object.is(a, b) || (Number.isNaN(a) && Number.isNaN(b)) || a === b)) return Infinity;
      continue;
    }
    const e = b === 0 ? Math.abs(a) : Math.abs(a - b) / Math.abs(b);
    if (e > worst) worst = e;
  }
  return worst;
}

/** The examples that take a second or more: computed after the others of their tab */
const SLOW = new Set(["mvt-probabilities", "lmer-confint-sim", "many-one", "glmer-confint-sim", "clmm-judges"]);

/** Compares an example's result with R's and sets its status (as the demo always has) */
function settle(entry, res) {
  entry.value = res.value ?? null;
  entry.jsError = res.jsErrorKey ? `TypeError: ${t(res.jsErrorKey)}` : (res.jsError ?? null);
  if (entry.rStatus === "noR") entry.status = "noR";
  else {
    if (entry.rError != null || entry.jsError != null) entry.pass = entry.rError != null && entry.jsError != null;
    else {
      entry.relErr = maxRelErr(entry.value, entry.rValue);
      entry.pass = entry.relErr <= entry.tol;
    }
    entry.status = entry.pass ? "pass" : "fail";
  }
}

/** The order of computation: the open tab's examples, then the others; the slow ones after the others of their tab */
function orderFor(ctx, tab, held = new Set()) {
  const rank = (e) => (e.ex.tab === tab ? 0 : 2) + (SLOW.has(e.ex.id) ? 1 : 0);
  return ctx.evaluated
    .filter((e) => e.status === "pending" && !held.has(e.ex.id))
    .map((e, i) => [rank(e), i, e.ex.id])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map((x) => x[2]);
}

/**
 * Whether the examples of the sample datasets are wanted on a tab: their own tab, and the Compare tab while its filter
 * shows them (all the tabs, or theirs)
 */
const wantsData = (ctx, tab) => tab === "datasets" || (tab === "compare" && ["all", "datasets"].includes(ctx.compareFilter?.() ?? "all"));

/**
 * Every example's entry, at once and pending; the results come from demo/exampleWorker.js (off the page's thread)
 * and are announced to ctx.onExample's listeners as they arrive. Without a worker (or when its library cannot be
 * loaded) the page computes them itself, one per task.
 *
 * The examples of a sample dataset (`data`) are held until a tab wants them (wantsData): their files (Bank and Metro
 * about 3 MB each) are then fetched, each once, and not when the page opens.
 */
export function evaluateAll(ctx) {
  if (ctx.evaluated) return ctx.evaluated;
  const results = ctx.rResults?.results ?? {};
  ctx.exampleListeners = new Set();
  ctx.onExample = (fn) => ctx.exampleListeners.add(fn);
  ctx.examplesDone = false;
  ctx.evaluated = (ctx.examples ?? []).map((ex) => {
    const entry = { ex, tol: ex.tol ?? 1e-12, value: null, jsError: null, rValue: null, rError: null, relErr: NaN, pass: false, status: "pending" };
    const r = results[ex.id];
    if (r == null) entry.rStatus = "noR";
    else if (Array.isArray(r)) entry.rValue = r.map(parseR);
    else entry.rError = r.error ?? "error";
    return entry;
  });
  const byId = new Map(ctx.evaluated.map((e) => [e.ex.id, e]));
  let left = ctx.evaluated.length;
  const announce = (entry) => {
    if (entry) for (const fn of ctx.exampleListeners) fn(entry);
    if (left === 0 && !ctx.examplesDone) {
      ctx.examplesDone = true;
      for (const fn of ctx.exampleListeners) fn(null);
    }
  };
  const receive = (id, res) => {
    const entry = byId.get(id);
    if (!entry || entry.status !== "pending") return;
    settle(entry, res);
    left--;
    announce(entry);
  };
  const hashTab = location.hash.slice(1);
  const firstTab = TABS.includes(hashTab) ? hashTab : "distributions";
  /** The ids of the examples held until they are wanted (none when the page opens on a tab that wants them) */
  const held = new Set(wantsData(ctx, hashTab) ? [] : ctx.evaluated.filter((e) => e.ex.data && e.status === "pending").map((e) => e.ex.id));

  // the page's own loop: one example per task (an example of a dataset waits for its file)
  let localTab = null;
  const computeHere = () => {
    const run = makeRunner(ctx.lib);
    let order = orderFor(ctx, firstTab, held);
    let running = false;
    const compute = async (ex) => {
      if (!ex.data) return run(ex.js);
      try {
        return run(ex.js, { d: (await loadDataset(ex.data, ctx.lib.readCsv)).data });
      } catch (e) {
        return { jsError: `${e?.name ?? "Error"}: ${e?.message ?? e}` };
      }
    };
    const step = async () => {
      if (localTab) {
        if (wantsData(ctx, localTab)) held.clear();
        order = orderFor(ctx, localTab, held);
        localTab = null;
      }
      const id = order.shift();
      if (id === undefined) {
        running = false;
        return announce(null);
      }
      receive(id, await compute(byId.get(id).ex));
      setTimeout(step, 0);
    };
    const start = () => {
      if (running) return;
      running = true;
      setTimeout(step, 0);
    };
    ctx.frontExamples = (tab) => {
      localTab = tab;
      start();
    };
    start();
  };

  if (left === 0) {
    setTimeout(() => announce(null), 0);
    return ctx.evaluated;
  }
  let worker = null;
  try {
    worker = typeof Worker === "function" && ctx.libUrls && !ctx.noWorker ? new Worker(new URL("./exampleWorker.js", import.meta.url), { type: "module" }) : null;
  } catch {
    worker = null;
  }
  if (!worker) {
    computeHere();
    return ctx.evaluated;
  }
  let fellBack = false;
  const fallBack = () => {
    if (fellBack) return;
    fellBack = true;
    worker.terminate();
    computeHere();
  };
  worker.onmessage = ({ data }) => {
    if (data.type === "result") receive(data.id, data);
    else if (data.type === "failed") fallBack();
    else if (data.type === "done") announce(null);
  };
  worker.onerror = (e) => {
    e.preventDefault?.();
    fallBack();
  };
  ctx.frontExamples = (tab) => {
    if (fellBack) return;
    if (tab === "compare") {
      // (the Compare tab computes the held examples after the others, when its filter shows them)
      if (held.size && wantsData(ctx, tab)) {
        held.clear();
        worker.postMessage({ type: "release" });
      }
      return;
    }
    if (wantsData(ctx, tab)) held.clear();
    worker.postMessage({ type: "front", ids: orderFor(ctx, tab).filter((id) => byId.get(id).ex.tab === tab) });
  };
  worker.postMessage({
    type: "start",
    urls: ctx.libUrls,
    examples: ctx.evaluated.map((e) => ({ id: e.ex.id, js: e.ex.js, data: e.ex.data })),
    order: orderFor(ctx, firstTab, held),
    held: [...held],
  });
  return ctx.evaluated;
}

/** A version number such as 1.27.0 in a title: history, not a name */
const VERSION = String.raw`1\.\d{1,2}\.\d`;

/** A title without its version numbers: "(1.27.0)" alone, or beside other words in the parentheses ("(1.28.0; irr)") */
const noVersion = (s) =>
  s
    .replace(new RegExp(String.raw`\s*\(${VERSION}\)`, "g"), "")
    .replace(new RegExp(String.raw`\(${VERSION}[;。、,]\s*`, "g"), "(")
    .replace(new RegExp(String.raw`[;。、,]\s*${VERSION}\)`, "g"), ")");

/** An example's title in the current language, without version numbers */
const title = (ex) => noVersion(ex.title?.[getLang()] ?? ex.title?.en ?? ex.id);

/**
 * A title split at its first ": " outside parentheses into the name and the detail ("Linear mixed model: lme4's lmer
 * with ..."), so that a long title reads as a short heading with smaller text after it; [title, null] without one
 */
export function titleParts(text) {
  let depth = 0;
  for (let i = 0; i < text.length - 1; i++) {
    const c = text[i];
    if (c === "(") depth++;
    else if (c === ")") depth = Math.max(0, depth - 1);
    else if (c === ":" && text[i + 1] === " " && depth === 0 && i > 0) return [text.slice(0, i), text.slice(i + 2)];
  }
  return [text, null];
}

/** The title as a heading's children: the name, then the detail in smaller text */
function titleNodes(ex) {
  const [name, detail] = titleParts(title(ex));
  return detail ? [h("span", { class: "example-name", text: `${name}:` }), " ", h("span", { class: "example-detail", text: detail })] : [name];
}

/** The label of an example's status, with its meaning as a tooltip */
function badge(entry) {
  return h("span", { class: `badge badge-${entry.status}`, "data-testid": "example-status", i18n: `cmp.${entry.status}`, i18nAttr: { title: `cmp.${entry.status}Title` } });
}

const PENDING = "…";
const jsShown = (e) => (e.status === "pending" ? PENDING : e.jsError ? e.jsError : fmtValue(e.value.length === 1 ? e.value[0] : e.value));
const rShown = (e) => (e.rError ? `${t("cmp.rError")}: ${e.rError}` : e.rValue ? fmtValue(e.rValue.length === 1 ? e.rValue[0] : e.rValue) : "–");
const errShown = (e) => (e.status === "pending" ? PENDING : `${fmtRelErr(e.relErr)} ${t("cmp.tolShown", fmt(e.tol))}`);

/** The library functions an example's code calls, in order (string literals left out) */
const calls = (ctx, code) => [...new Set([...codeOnly(code).replace(/\.\.\./g, "   ").matchAll(/(?<![.\w$])([A-Za-z_$][\w$]*)\s*\(/g)].map((m) => m[1]).filter((n) => n in (ctx.lib ?? {})))];

/** The function a card names: the first one the code calls, after setSeed */
const mainCall = (ctx, code) => calls(ctx, code).find((n) => n !== "setSeed") ?? calls(ctx, code)[0] ?? null;

/** An example's code as its modal shows it: the import line, the statements up to the result (scripts/demo-display.mjs) */
function shownCode(ctx, ex) {
  const d = ctx.display?.[ex.id] ?? { code: `${ex.js};`, values: null };
  const used = calls(ctx, `${d.code}\n${d.values ?? ""}`);
  return `${ctx.importLine(used)}\n\n${d.code}`;
}

/** The comparison with R in an example's modal: the values compared, both sides' numbers, the error, R's code */
function comparePanel(ctx, entry) {
  const { ex } = entry;
  const d = ctx.display?.[ex.id];
  const r = codeBlock("r", "ex.rCode", "ex-r-code");
  // (an example of a sample dataset: its R code with the line that reads the file, scripts/demo-display.mjs)
  r.set(d?.r ?? ex.r);
  return h(
    "div",
    { class: "ex-compare", "data-testid": "ex-compare" },
    h("p", {}, h("strong", { i18n: "ex.values" }), ": ", d?.values ? h("code", { class: "mono", text: d.values }) : h("span", { i18n: "ex.valuesWhole" })),
    h(
      "dl",
      { class: "example-values" },
      h("dt", { text: "rStats.js" }),
      h("dd", { class: "num", "data-testid": "ex-js-value", text: jsShown(entry) }),
      h("dt", { text: "R" }),
      h("dd", { class: "num", text: rShown(entry) }),
      h("dt", { i18n: "cmp.relErr" }),
      h("dd", { class: "num", text: errShown(entry) }),
    ),
    ex.tolNote ? h("p", { class: "tol-note", "data-testid": "tol-note", text: `${t("cmp.tolNoteLead")}${ex.tolNote[getLang()] ?? ex.tolNote.en}` }) : null,
    r.el,
  );
}

/**
 * An example's card: its title, the function it calls and its status; pressing it opens the modal (the code, the
 * readable text of the result, the comparison with R). update() shows the status once the result has arrived
 */
function card(ctx, entry) {
  const { ex } = entry;
  const d = ctx.display?.[ex.id];
  // (an example of a sample dataset is named by its analysis, not by the readCsv of its load line)
  const fn = mainCall(ctx, d ? `${ex.data ? d.code.split("\n").slice(1).join("\n") : d.code}\n${d.values ?? ""}` : ex.js);
  const open = h(
    "button",
    {
      type: "button",
      class: "example-open",
      "data-testid": "example-open",
      on: {
        click: async (e) => {
          // the code runs at once as it is; Prettier's layout replaces it when ready (codeFormat.js)
          const raw = shownCode(ctx, ex);
          ctx.openExample?.(raw, e.currentTarget, { title: title(ex), badge: badge(entry), compare: comparePanel(ctx, entry) });
          ctx.replaceRunCode?.(raw, await formatCode("js", raw, 80));
        },
      },
    },
    h("span", { class: "example-title" }, titleNodes(ex)),
    fn ? h("code", { class: "example-call", text: `${fn}(…)` }) : null,
  );
  const status = h("span", { class: "example-status-host" }, badge(entry));
  const el = h("article", { class: `example-card status-${entry.status}`, "data-testid": "example-card", "data-id": ex.id }, open, status);
  const update = () => {
    el.className = `example-card status-${entry.status}`;
    setChildren(status, badge(entry));
  };
  return { el, update };
}

/** The code of an example without its string literals (so that a formula's "bs(x)" is not a call) */
const codeOnly = (js) => js.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');

/**
 * Whether an example is shown on a tab: its own, and on a tab with names of its own (ctx.crossTab: the smoothing
 * functions, the sample size and power functions) also the examples of other tabs that call one of them, so that a tab
 * gathers its functions' examples without moving them from the tab of their main subject
 */
function inTab(ctx, ex, tab) {
  if (ex.tab === tab) return true;
  const names = ctx.crossTab?.[tab];
  if (!names?.size) return false;
  const code = codeOnly(ex.js);
  return [...names].some((n) => new RegExp(`(?<![.\\w])${n}\\(`).test(code));
}

/** How to read an example's card: what each part is and what the labels mean (closed until opened) */
function guide() {
  const items = ["js", "r", "vector", "values", "err", "badges"].map((k) => h("li", { i18n: `examples.guide.${k}` }));
  return h(
    "details",
    { class: "example-guide", "data-testid": "example-guide" },
    h("summary", { i18n: "examples.guide" }),
    h("ul", {}, items),
    h("p", {}, h("a", { href: "#compare", i18n: "examples.guide.more" })),
  );
}

/**
 * The examples section shown at the bottom of a tab. With `group` (an example to its group's key, such as its dataset)
 * the cards are shown in groups, in the order the groups first appear, each under groupTitle(key)
 */
export function exampleSection(ctx, tab, { group, groupTitle } = {}) {
  const body = h("div", { class: group ? "example-groups" : "example-grid" });
  const count = h("span", { class: "count" });
  const el = h(
    "section",
    { class: "examples", "data-testid": `examples-${tab}` },
    h(
      "div",
      { class: "examples-head" },
      h("h2", { class: "section-title" }, h("span", { i18n: "examples.title" }), " ", count),
      h("p", { class: "hint" }, h("span", { i18n: "examples.hint" }), " ", h("a", { href: "examples.R", download: "examples.R", i18n: "examples.rLink" })),
      guide(),
    ),
    body,
  );
  function render() {
    if (!ctx.examples) {
      setChildren(body, h("p", { class: "notice", i18n: "examples.missing" }));
      count.textContent = "";
      return;
    }
    const list = evaluateAll(ctx).filter((e) => inTab(ctx, e.ex, tab));
    count.textContent = `(${list.length})`;
    cards = new Map(list.map((e) => [e, card(ctx, e)]));
    if (!list.length) setChildren(body, h("p", { class: "notice", i18n: "examples.none" }));
    else if (!group) setChildren(body, [...cards.values()].map((c) => c.el));
    else {
      const groups = new Map();
      for (const e of list) {
        const key = group(e.ex);
        groups.set(key, [...(groups.get(key) ?? []), e]);
      }
      setChildren(
        body,
        [...groups].map(([key, entries]) =>
          h("div", { class: "example-group", "data-testid": "example-group", "data-group": key },
            h("h3", { class: "example-group-title", text: groupTitle?.(key) ?? String(key) }),
            h("div", { class: "example-grid" }, entries.map((e) => cards.get(e).el))),
        ),
      );
    }
  }
  let cards = new Map();
  ctx.refreshers.push(render);
  render();
  // a card is filled in when its example's result arrives
  ctx.onExample?.((entry) => entry && cards.get(entry)?.update());
  return el;
}

/** When R's values were computed (demo/r-results.json's "2026-12-02T06:39:59+0000"), in the page's language */
function when(generated) {
  if (!generated) return "?";
  const d = new Date(String(generated).replace(/([+-]\d\d)(\d\d)$/, "$1:$2"));
  if (Number.isNaN(d.getTime())) return String(generated);
  return d.toLocaleString(getLang() === "ja" ? "ja-JP" : "en-GB", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" });
}

export function createCompareTab(ctx) {
  const summary = h("div", { class: "compare-summary", "data-testid": "compare-summary" });
  const tbodyHost = h("div", { class: "compare-table-host" });
  const filter = select([{ value: "all", i18n: "cmp.allTabs" }, ...TABS.map((x) => ({ value: x, i18n: `tab.${x}` }))], {
    testid: "compare-filter",
    onChange: () => {
      render();
      // the examples of the sample datasets are computed once the filter shows them (all, or their tab)
      ctx.frontExamples?.("compare");
    },
  });
  ctx.compareFilter = () => filter.value;
  const failuresOnly = checkbox("cmp.failuresOnly", { testid: "compare-failures", onChange: render });

  function render() {
    if (!ctx.examples) {
      setChildren(summary, h("p", { class: "notice", "data-testid": "compare-missing", i18n: "cmp.noExamples" }));
      setChildren(tbodyHost);
      return;
    }
    const all = evaluateAll(ctx);
    const pass = all.filter((e) => e.status === "pass").length;
    const fail = all.filter((e) => e.status === "fail").length;
    const noR = all.filter((e) => e.status === "noR").length;
    const pending = all.filter((e) => e.status === "pending").length;
    Object.assign(summary.dataset, { pass, fail, total: all.length, noR, pending, done: String(Boolean(ctx.examplesDone)) });
    const info = ctx.rResults
      ? h("p", { class: "hint" }, t("cmp.rInfo", ctx.rResults.r_version ?? "?", ctx.rResults.platform ?? "?", when(ctx.rResults.generated)))
      : h("p", { class: "notice", "data-testid": "compare-no-r", i18n: "cmp.noRFile" });
    setChildren(
      summary,
      h(
        "div",
        { class: "summary-row" },
        h("div", { class: `big-count ${fail ? "has-fail" : "all-pass"}` }, h("span", { class: "num", text: `${pass} / ${all.length}` }), " ", h("span", { i18n: "cmp.passed" })),
        fail ? h("span", { class: "badge badge-fail", text: `${fail} ${t("cmp.failed")}` }) : null,
        pending ? h("span", { class: "badge badge-pending", text: `${pending} ${t("cmp.pendingShort")}` }) : null,
        noR ? h("span", { class: "badge badge-noR", text: `${noR} ${t("cmp.noRShort")}` }) : null,
      ),
      info,
    );
    const rows = all.filter((e) => (filter.value === "all" || e.ex.tab === filter.value) && (!failuresOnly.input.checked || e.status === "fail"));
    setChildren(
      tbodyHost,
      h(
        "div",
        { class: "table-wrap", tabindex: "0" },
        h(
          "table",
          { class: "data-table compare-table", "data-testid": "compare-table" },
          h(
            "thead",
            {},
            h(
              "tr",
              {},
              ["cmp.example", "cmp.tab", "rStats.js", "R", "cmp.relErr", "cmp.tol", "cmp.status"].map((k) =>
                h("th", { scope: "col", text: k.includes(".") && !k.endsWith(".js") ? t(k) : k }),
              ),
            ),
          ),
          h(
            "tbody",
            {},
            rows.map((e) =>
              h(
                "tr",
                { class: `status-${e.status}`, "data-id": e.ex.id },
                h("th", { scope: "row" }, h("div", {}, titleNodes(e.ex)), h("code", { class: "small-code", text: e.ex.js })),
                h("td", { class: "tab-name", text: t(`tab.${e.ex.tab}`) }),
                h("td", { class: "num wrap", text: jsShown(e) }),
                h("td", { class: "num wrap", text: rShown(e) }),
                h("td", { class: "num", text: fmtRelErr(e.relErr) }),
                h("td", { class: "num", text: fmt(e.tol) }),
                h("td", {}, badge(e)),
              ),
            ),
          ),
        ),
      ),
      rows.length ? null : h("p", { class: "notice", i18n: "cmp.empty" }),
    );
  }

  const el = h(
    "div",
    { class: "tab-body" },
    h(
      "section",
      { class: "card" },
      h("h2", { class: "card-title", i18n: "tab.compare" }),
      h("p", { class: "hint" }, h("span", { i18n: "cmp.intro" }), " ", h("a", { href: "examples.R", download: "examples.R", i18n: "examples.rLink" })),
      summary,
      h("div", { class: "toolbar" }, h("label", { class: "inline-label" }, h("span", { i18n: "cmp.filter" }), filter), failuresOnly.el),
      tbodyHost,
    ),
  );
  ctx.refreshers.push(render);
  render();
  // the summary and the table follow the results as they arrive (at most every 200 ms), and once more at the end
  let timer = null;
  ctx.onExample?.((entry) => {
    if (entry === null) {
      clearTimeout(timer);
      timer = null;
      render();
    } else if (!timer) timer = setTimeout(() => ((timer = null), render()), 200);
  });
  return { el, update: render };
}
