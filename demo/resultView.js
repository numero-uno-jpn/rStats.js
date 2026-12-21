// The result of the [Run] modal (demo/runModal.js): a "Summary" view that picks a form to suit the value (an htest as
// R prints it, a coefficient table, a vector, a matrix, records, key/value) and a "JSON" view that is a collapsible
// tree of the raw value. The values come from a worker through postMessage, so numbers can be NaN and Infinity, and
// typed arrays, Maps and Sets are kept; functions, errors and cycles arrive as { __rs } markers (exampleEval.js).

import { t } from "./i18n.js";
import { fmt, h, matrixView, table, vectorView } from "./util.js";

const isMarker = (v) => v !== null && typeof v === "object" && typeof v.__rs === "string";
const isTyped = (v) => ArrayBuffer.isView(v) && !(v instanceof DataView);
const isList = (v) => Array.isArray(v) || isTyped(v);
const isPlain = (v) => v !== null && typeof v === "object" && !isList(v) && !(v instanceof Map) && !(v instanceof Set) && !(v instanceof Date) && !isMarker(v) && !(v instanceof ArrayBuffer);
const isNum = (x) => typeof x === "number";
const isPrim = (x) => x === null || x === undefined || ["number", "string", "boolean", "bigint"].includes(typeof x);

const MAX_ROWS = 100;
const MAX_COLS = 30;
const MAX_ITEMS = 100;

/** One value on one line: numbers in full precision, strings quoted, containers abbreviated */
export function brief(v, depth = 0) {
  if (v === undefined) return "undefined";
  if (v === null) return "null";
  if (typeof v === "number") return fmt(v);
  if (typeof v === "string") return JSON.stringify(v.length > 80 ? `${v.slice(0, 80)}…` : v);
  if (typeof v === "bigint") return `${v}n`;
  if (typeof v === "boolean") return String(v);
  if (isMarker(v)) return markerText(v);
  if (isTyped(v)) return `${v.constructor.name}(${v.length}) [${Array.from(v.subarray(0, 6), fmt).join(", ")}${v.length > 6 ? ", …" : ""}]`;
  if (Array.isArray(v)) {
    if (depth > 0 && v.length > 0 && !v.every(isPrim)) return `Array(${v.length})`;
    return `[${v.slice(0, 6).map((x) => brief(x, depth + 1)).join(", ")}${v.length > 6 ? `, … (${v.length})` : ""}]`;
  }
  if (v instanceof Map) return `Map(${v.size})`;
  if (v instanceof Set) return `Set(${v.size})`;
  if (v instanceof Date) return v.toISOString();
  if (isPlain(v)) {
    const keys = Object.keys(v);
    return `{ ${keys.slice(0, 4).join(", ")}${keys.length > 4 ? ", …" : ""} }`;
  }
  return String(v);
}

function markerText(m) {
  if (m.__rs === "function") return `ƒ ${m.name || "(anonymous)"}`;
  if (m.__rs === "error") return `${m.name}: ${m.message}`;
  if (m.__rs === "circular") return "[circular]";
  return "[…]";
}

/** R's signif(x, digits) printed: 0.07939, 2.2e-16 */
function sig(x, digits = 4) {
  if (!isNum(x)) return String(x);
  if (!Number.isFinite(x)) return fmt(x);
  return String(Number(x.toPrecision(digits)));
}

function pText(p) {
  if (!isNum(p)) return String(p);
  if (Number.isNaN(p)) return "NA";
  return p < 2.2e-16 ? "< 2.2e-16" : `= ${sig(p, 4)}`;
}

const asArray = (x) => (x == null ? [] : isList(x) ? Array.from(x) : [x]);

// ---------- summary ----------

/** An htest as R prints it (statistic, parameter, p-value, alternative, interval, estimates) */
function htestView(v) {
  const lines = [];
  lines.push(`\t${v.method ?? "htest"}`, "");
  const parts = [];
  if (isNum(v.statistic)) parts.push(`${v.statisticName ?? "statistic"} = ${sig(v.statistic)}`);
  asArray(v.parameter).forEach((p, i) => parts.push(`${asArray(v.parameterName)[i] ?? "parameter"} = ${sig(p)}`));
  if (isNum(v.pValue)) parts.push(`p-value ${pText(v.pValue)}`);
  lines.push(parts.join(", "));
  if (typeof v.alternative === "string") {
    const rel = { "two.sided": "not equal to", two_sided: "not equal to", less: "less than", greater: "greater than" }[v.alternative];
    lines.push(v.nullValueName && isNum(v.nullValue) && rel ? `alternative hypothesis: true ${v.nullValueName} is ${rel} ${sig(v.nullValue)}` : `alternative hypothesis: ${v.alternative}`);
  }
  if (Array.isArray(v.confInt) || isTyped(v.confInt)) {
    lines.push(`${sig((v.confLevel ?? 0.95) * 100, 6)} percent confidence interval:`, ` ${Array.from(v.confInt, (x) => sig(x, 7)).join(" ")}`);
  }
  if (v.estimate != null) {
    const est = asArray(v.estimate).map((x) => sig(x, 7));
    const names = asArray(v.estimateNames);
    lines.push("sample estimates:");
    const width = est.map((e, i) => Math.max(e.length, (names[i] ?? "").length));
    if (names.length) lines.push(names.map((n, i) => n.padStart(width[i])).join(" "));
    lines.push(est.map((e, i) => e.padStart(width[i])).join(" "));
  }
  return h("pre", { class: "run-htest", tabindex: "0", "data-testid": "run-htest", text: lines.join("\n") });
}

const isHtest = (v) => isPlain(v) && isNum(v.pValue) && (isNum(v.statistic) || typeof v.method === "string");

/** Parallel arrays of a model fit: names, estimates, standard errors, statistics, p-values; null if there are none */
function coefColumns(v) {
  const tab = isPlain(v.coefTable) ? v.coefTable : v;
  let est = tab.estimate ?? tab.coefficients ?? v.coefficients;
  let names = v.coefNames ?? v.names ?? v.termNames ?? tab.names;
  if (isPlain(est) && Object.values(est).every(isNum)) {
    names = Object.keys(est);
    est = Object.values(est);
  }
  if (!isList(est) || est.length === 0 || !Array.from(est).every(isNum) || est.length > 500) return null;
  const col = (...keys) => {
    for (const k of keys) if (isList(tab[k]) && tab[k].length === est.length && Array.from(tab[k]).every(isNum)) return Array.from(tab[k]);
    return null;
  };
  const cols = {
    names: isList(names) && names.length === est.length && Array.from(names).every((x) => typeof x === "string") ? Array.from(names) : Array.from(est, (_, i) => String(i + 1)),
    est: Array.from(est),
    se: col("stdError", "se", "stdErrors", "stdErr"),
    stat: col("tValue", "zValue", "statistic", "wald"),
    p: col("pValue", "pValues", "pvalue"),
  };
  return cols;
}

function coefView(c, v) {
  const heads = [t("run.term"), t("run.estimate")];
  const rows = c.names.map((n, i) => [n, fmt(c.est[i])]);
  const add = (arr, label, f = fmt) => {
    if (!arr) return;
    heads.push(label);
    rows.forEach((r, i) => r.push(f(arr[i])));
  };
  add(c.se, t("run.stdError"));
  add(c.stat, v.zValue || (isPlain(v.coefTable) && v.coefTable.zValue) ? "z" : "t");
  add(c.p, "p", (p) => (isNum(p) ? sig(p, 4) : String(p)));
  return table(heads, rows, { testid: "run-coef" });
}

/** key / value rows of an object's fields, the containers abbreviated */
function kvView(obj, skip = []) {
  const entries = Object.entries(obj).filter(([k]) => !skip.includes(k));
  if (!entries.length) return h("p", { class: "hint", text: "{}" });
  return h(
    "dl",
    { class: "run-kv", "data-testid": "run-kv" },
    entries.flatMap(([k, x]) => [h("dt", { class: "mono", text: k }), h("dd", { class: "num", text: brief(x) })]),
  );
}

function more(n, shown, key) {
  return n > shown ? h("p", { class: "hint", "data-testid": "run-truncated", text: t(key, n - shown, n) }) : null;
}

function vectorSummary(v) {
  const arr = Array.from(v.length > MAX_ITEMS ? v.slice(0, MAX_ITEMS) : v);
  return h("div", {}, h("p", { class: "hint", text: `${isTyped(v) ? v.constructor.name : "Array"}, ${t("run.length", v.length)}` }), vectorView(arr, (x) => (isNum(x) ? fmt(x) : brief(x))), more(v.length, MAX_ITEMS, "run.more"));
}

function matrixSummary(m) {
  const rows = m.slice(0, MAX_ROWS).map((r) => Array.from(r).slice(0, MAX_COLS));
  const ncol = Math.max(...m.map((r) => r.length));
  return h(
    "div",
    {},
    h("p", { class: "hint", text: t("run.dims", m.length, ncol) }),
    matrixView(rows, (x) => (isNum(x) ? fmt(x) : brief(x))),
    more(m.length, MAX_ROWS, "run.moreRows"),
    ncol > MAX_COLS ? h("p", { class: "hint", text: t("run.moreCols", ncol - MAX_COLS) }) : null,
  );
}

function recordsSummary(a) {
  const cols = [...new Set(a.slice(0, MAX_ROWS).flatMap((r) => Object.keys(r)))].slice(0, 12);
  return h("div", {}, h("p", { class: "hint", text: t("run.records", a.length) }), table(["#", ...cols], a.slice(0, MAX_ROWS).map((r, i) => [String(i + 1), ...cols.map((c) => (c in r ? brief(r[c], 1) : ""))]), { testid: "run-records" }), more(a.length, MAX_ROWS, "run.moreRows"));
}

/** The summary of a result value */
export function summaryView(v) {
  const wrap = h("div", { class: "run-summary", "data-testid": "run-summary" });
  const warnings = isPlain(v) && Array.isArray(v.warnings) && v.warnings.length ? v.warnings : null;
  if (warnings) {
    wrap.append(
      h("div", { class: "notice run-warnings", role: "status", "data-testid": "run-warnings" }, h("strong", { text: `${t("run.warnings")} (${warnings.length})` }), h("ul", {}, warnings.map((w) => h("li", { text: String(w) })))),
    );
  }
  wrap.append(body(v));
  return wrap;
}

function body(v) {
  if (v === undefined) return h("p", { class: "hint", i18n: "run.undefined" });
  if (isPrim(v)) return h("div", { class: "scalar num", "data-testid": "run-scalar", text: brief(v) });
  if (isMarker(v)) return h("div", { class: "scalar num", text: markerText(v) });
  if (isList(v)) {
    if (v.length === 0) return h("div", { class: "scalar num", text: "[]" });
    if (Array.from(v.length > 1000 ? v.slice(0, 1000) : v).every((x) => isPrim(x))) return vectorSummary(v);
    const head = Array.from(v.slice(0, 1000));
    if (head.every((r) => isList(r) && Array.from(r).every(isPrim))) return matrixSummary(v);
    if (head.every((r) => isPlain(r))) return recordsSummary(v);
    return h("dl", { class: "run-kv" }, Array.from(v.slice(0, MAX_ITEMS)).flatMap((x, i) => [h("dt", { class: "mono", text: `[${i}]` }), h("dd", { class: "num", text: brief(x) })]));
  }
  if (v instanceof Map) return kvView(Object.fromEntries([...v].map(([k, x]) => [String(k), x])));
  if (v instanceof Set) return vectorSummary([...v]);
  if (v instanceof Date) return h("div", { class: "scalar num", text: v.toISOString() });
  if (v instanceof ArrayBuffer) return h("div", { class: "scalar num", text: `ArrayBuffer(${v.byteLength})` });
  if (isHtest(v)) {
    const rest = h("details", { class: "run-more" }, h("summary", { i18n: "run.otherFields" }), kvView(v, ["warnings"]));
    return h("div", {}, htestView(v), rest);
  }
  const c = coefColumns(v);
  if (c) {
    const skip = ["warnings", "coefficients", "coefTable", "coefNames", "names", "termNames", "estimate", "stdError", "se", "tValue", "zValue", "pValue"];
    return h("div", {}, h("h4", { class: "run-sub", i18n: "run.coef" }), coefView(c, v), h("h4", { class: "run-sub", i18n: "run.otherFields" }), kvView(v, skip));
  }
  return kvView(v, ["warnings"]);
}

// ---------- JSON tree ----------

function leaf(v) {
  let cls = "json-num";
  if (typeof v === "string") cls = "json-str";
  else if (typeof v === "boolean" || v === null || v === undefined) cls = "json-lit";
  return h("span", { class: `json-leaf ${cls}`, text: v === undefined ? "undefined" : typeof v === "string" ? JSON.stringify(v) : typeof v === "bigint" ? `${v}n` : v === null ? "null" : fmt(v) });
}

function node(key, v, depth) {
  const keyEl = key === null ? null : h("span", { class: "json-key", text: `${key}: ` });
  if (isPrim(v)) return h("div", { class: "json-row" }, keyEl, leaf(v));
  if (isMarker(v)) return h("div", { class: "json-row" }, keyEl, h("span", { class: "json-leaf json-lit", text: markerText(v) }));
  if (v instanceof Date) return h("div", { class: "json-row" }, keyEl, h("span", { class: "json-leaf json-str", text: v.toISOString() }));
  if (v instanceof ArrayBuffer) return h("div", { class: "json-row" }, keyEl, h("span", { class: "json-leaf", text: `ArrayBuffer(${v.byteLength})` }));
  let label;
  let entries;
  let total;
  if (isTyped(v)) {
    total = v.length;
    label = `${v.constructor.name}(${v.length})`;
    entries = (n) => Array.from({ length: Math.min(n, v.length) }, (_, i) => [i, v[i]]);
  } else if (Array.isArray(v)) {
    total = v.length;
    label = `Array(${v.length})`;
    entries = (n) => v.slice(0, n).map((x, i) => [i, x]);
  } else if (v instanceof Map) {
    total = v.size;
    label = `Map(${v.size})`;
    entries = (n) => [...v].slice(0, n).map(([k, x]) => [typeof k === "string" ? k : brief(k), x]);
  } else if (v instanceof Set) {
    total = v.size;
    label = `Set(${v.size})`;
    entries = (n) => [...v].slice(0, n).map((x, i) => [i, x]);
  } else {
    const keys = Object.keys(v);
    total = keys.length;
    label = keys.length ? "{…}" : "{}";
    entries = (n) => keys.slice(0, n).map((k) => [k, v[k]]);
  }
  // a short list of primitives on one line
  const first = entries(9);
  if (Array.isArray(first) && total <= 8 && first.every(([, x]) => isPrim(x)) && label !== "{…}" && label !== "{}") {
    return h("div", { class: "json-row" }, keyEl, h("span", { class: "json-leaf" }, `${label} [`, ...first.flatMap(([, x], i) => [i ? ", " : "", leaf(x)]), "]"));
  }
  const details = h("details", { class: "json-node" });
  if (depth < 1) details.open = true;
  const kids = h("div", { class: "json-kids" });
  let shown = 0;
  const showMore = h("button", { type: "button", class: "btn btn-small json-more", on: { click: () => fill() } });
  const fill = () => {
    const next = Math.min(total, shown + MAX_ITEMS);
    for (const [k, x] of entries(next).slice(shown)) kids.insertBefore(node(k, x, depth + 1), showMore);
    shown = next;
    showMore.hidden = shown >= total;
    showMore.textContent = t("run.showMore", total - shown);
  };
  kids.append(showMore);
  let filled = false;
  const open = () => {
    if (filled) return;
    filled = true;
    fill();
  };
  details.addEventListener("toggle", () => details.open && open());
  details.append(h("summary", {}, keyEl, h("span", { class: "json-label", text: label }), total === 0 ? "" : h("span", { class: "json-count", text: ` ${total}` })), kids);
  if (details.open) open();
  return details;
}

/** A collapsible tree of the raw value */
export function jsonTree(v) {
  return h("div", { class: "json-tree", "data-testid": "run-json" }, node(null, v, 0));
}
