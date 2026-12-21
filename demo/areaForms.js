// Forms for the area tabs (survival, meta-analysis, multivariate, time series, causal inference, smoothing, models): the most used
// functions of each area run on the user's own data, with the equivalent R and JavaScript code for the inputs and the
// result as a table and as raw JSON. A section is a list of function specs; the engine below draws the inputs of the
// chosen function and recomputes as they change (the style of the forms of the other tabs).
//
// A spec: { id, fns: [names the code imports], inputs: [{ key, label, kind, def, ... }], run(lib, d) -> result,
//   code(d) -> { r, js } (after the data declarations), view(result, d) -> Node }.
// Input kinds: vec (numbers), strs (words), num, int, select (options), check, mat (a matrix, one row per line), csv
// (a header line and rows: a data frame; numeric columns become numbers).
// Optional parts (the forms of the Sample size and power tab, demo/powerForms.js): a spec's `title` names it in the list
// by forms.<id>.title instead of its id; an input's `when(d)` (d: the values of the selects) shows it only when true,
// as the inputs of one "solve for" choice; a select's `optionI18n` (a key prefix) translates its options.

import { t } from "./i18n.js";
import { POWER } from "./powerForms.js";
import {
  checkbox, codePanel, debounce, errorBox, field, fmt, h, jsArr, jsMat, jsNum, jsStr, jsonDetails, parseMatrix, parseNumber, parseNumbers,
  rMat, rNum, rStr, rVec, select, setChildren, table, textArea, textInput,
} from "./util.js";

// ---------- parsing and code of the input kinds ----------

const parseStrs = (text) => text.split(/[\s,;]+/).filter(Boolean);

/** A data frame from CSV text: the header names the columns; a column is numeric when every entry is a number */
export function parseCsv(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) throw new Error(t("forms.csvShort"));
  const names = lines[0].split(/[,\t;]\s*|\s+/).filter(Boolean);
  const cells = lines.slice(1).map((l) => l.split(/[,\t;]\s*|\s+/).filter(Boolean));
  cells.forEach((r, i) => {
    if (r.length !== names.length) throw new Error(t("err.ragged", i + 2, r.length, names.length));
  });
  const out = {};
  names.forEach((n, j) => {
    const col = cells.map((r) => r[j]);
    out[n] = col.every((x) => x !== "" && !Number.isNaN(Number(x))) ? col.map(Number) : col;
  });
  return out;
}

const jsData = (d) => `{ ${Object.entries(d).map(([k, v]) => `${/^[A-Za-z_]\w*$/.test(k) ? k : jsStr(k)}: ${typeof v[0] === "number" ? jsArr(v) : `[${v.map(jsStr).join(", ")}]`}`).join(", ")} }`;
const rFrame = (d) => `data.frame(${Object.entries(d).map(([k, v]) => `${k} = ${typeof v[0] === "number" ? rVec(v) : `c(${v.map(rStr).join(", ")})`}`).join(", ")})`;
const rStrVec = (a) => `c(${a.map(rStr).join(", ")})`;
const strArr = (a) => `[${a.map(jsStr).join(", ")}]`;

/** The declarations (JS and R) of the inputs the code uses, in order */
function declarations(spec, d) {
  const js = [];
  const r = [];
  for (const i of spec.inputs) {
    if (i.nodecl) continue;
    const v = d[i.key];
    if (i.kind === "vec") {
      js.push(`const ${i.key} = ${jsArr(v)};`);
      r.push(`${i.key} <- ${rVec(v)}`);
    } else if (i.kind === "strs") {
      if (!v.length) continue;
      js.push(`const ${i.key} = ${strArr(v)};`);
      r.push(`${i.key} <- ${rStrVec(v)}`);
    } else if (i.kind === "mat") {
      js.push(`const ${i.key} = ${jsMat(v)};`);
      r.push(`${i.key} <- ${rMat(v)}`);
    } else if (i.kind === "csv") {
      js.push(`const ${i.key} = ${jsData(v)};`);
      r.push(`${i.key} <- ${rFrame(v)}`);
    }
  }
  return { js, r };
}

// ---------- a section ----------

/** A card with a function chosen from a list, its inputs, its result and its code. specs without lib support are left out. */
function formsSection(ctx, area, specs, { titleKey, introKey }) {
  const available = specs.filter((s) => s.fns.every((f) => ctx.lib[f]));
  if (!available.length) return null;
  const key = `forms-${area}`;
  const err = errorBox(`${key}-error`);
  const view = h("div", { class: "output", "data-testid": `${key}-view` });
  const jsonHost = h("div");
  const code = codePanel(`${key}-code`);
  const which = select(available.map((s) => (s.title ? { value: s.id, i18n: `forms.${s.id}.title` } : { value: s.id, text: s.id })), { testid: `${key}-fn`, onChange: () => change() });
  const desc = h("p", { class: "hint", "data-testid": `${key}-desc` });
  const inputsHost = h("div", { class: "forms-inputs" });
  const run = debounce(update, 150);
  let spec = available[0];
  let controls = {};
  // the field of each input (laid out when its `when` holds), and the keys of the inputs in the current layout
  let fields = {};
  let laidOut = null;

  function control(i) {
    if (i.kind === "select") return select(i.options.map((o) => (i.optionI18n ? { value: String(o), i18n: `${i.optionI18n}.${o}` } : { value: String(o), text: String(o) })), { value: String(i.def), testid: `${key}-${i.key}`, onChange: update });
    if (i.kind === "check") return checkbox(null, { checked: i.def, testid: `${key}-${i.key}`, onChange: update });
    if (i.kind === "mat" || i.kind === "csv") {
      const ta = textArea({ value: i.def, rows: i.rows ?? 6, testid: `${key}-${i.key}`, onInput: run });
      ta.classList.add("mono");
      return ta;
    }
    return textInput({ value: String(i.def ?? ""), testid: `${key}-${i.key}`, inputmode: i.kind === "strs" ? undefined : "decimal", onInput: run });
  }

  function change() {
    spec = available.find((s) => s.id === which.value);
    desc.textContent = t(`forms.${spec.id}.desc`);
    desc.dataset.i18n = `forms.${spec.id}.desc`;
    controls = {};
    fields = {};
    laidOut = null;
    for (const i of spec.inputs) {
      const c = control(i);
      controls[i.key] = c;
      if (i.kind === "check") {
        const box = checkbox(null, { checked: i.def, testid: `${key}-${i.key}`, onChange: update });
        box.el.querySelector("span").dataset.i18n = `forms.lbl.${i.label}`;
        box.el.querySelector("span").textContent = t(`forms.lbl.${i.label}`);
        controls[i.key] = box.input;
        fields[i.key] = box.el;
        continue;
      }
      fields[i.key] = field(`forms.lbl.${i.label}`, c, { hintKey: i.hint });
    }
    update();
  }

  /**
   * Lays out the inputs shown: short ones (numbers and choices) two to a row, the others alone. Done again only when
   * the inputs shown change (a select's choice), not while typing, which would take the focus away
   */
  function layout(visible) {
    const keys = visible.map((i) => i.key).join(",");
    if (keys === laidOut) return;
    laidOut = keys;
    const rows = [];
    let pair = [];
    const flush = () => {
      if (pair.length) rows.push(h("div", { class: "field-row" }, ...pair));
      pair = [];
    };
    for (const i of visible) {
      if (i.kind === "check") {
        flush();
        rows.push(h("div", { class: "checks" }, fields[i.key]));
        continue;
      }
      if (i.kind === "num" || i.kind === "int" || i.kind === "select") pair.push(fields[i.key]);
      else {
        flush();
        rows.push(fields[i.key]);
      }
      if (pair.length === 2) flush();
    }
    flush();
    setChildren(inputsHost, rows);
  }

  /** The values of the selects, which decide the inputs shown (`when`) */
  function choices() {
    const d = {};
    for (const i of spec.inputs) if (i.kind === "select") d[i.key] = i.options.find((o) => String(o) === controls[i.key].value);
    return d;
  }

  /** Shows the inputs whose `when` holds for the current choices (all of them for a spec without `when`) */
  function visibility() {
    const d = choices();
    layout(spec.inputs.filter((i) => !i.when || i.when(d)));
  }

  /** Whether an input is in use: one not shown is not read (a stale entry there is no error) */
  const shown = (i) => inputsHost.contains(fields[i.key]);

  function read() {
    const d = {};
    for (const i of spec.inputs) {
      if (!shown(i)) continue;
      const el = controls[i.key];
      if (i.kind === "vec") d[i.key] = parseNumbers(el.value);
      else if (i.kind === "strs") d[i.key] = parseStrs(el.value);
      else if (i.kind === "num") d[i.key] = parseNumber(el.value);
      else if (i.kind === "int") {
        const v = parseNumber(el.value);
        if (!Number.isInteger(v)) throw new Error(t("err.parseNumber", el.value));
        d[i.key] = v;
      } else if (i.kind === "select") d[i.key] = i.options.find((o) => String(o) === el.value);
      else if (i.kind === "check") d[i.key] = el.checked;
      else if (i.kind === "mat") d[i.key] = parseMatrix(el.value);
      else if (i.kind === "csv") d[i.key] = parseCsv(el.value);
      else d[i.key] = el.value;
    }
    return d;
  }

  function update() {
    err.clear();
    visibility();
    try {
      const d = read();
      const result = spec.run(ctx.lib, d);
      const decl = declarations(spec, d);
      const c = spec.code(d);
      setChildren(view, spec.view(result, d));
      setChildren(jsonHost, jsonDetails(result, `${key}-json`));
      code.set([...(c.rPre ?? []), ...decl.r, c.r].join("\n"), [ctx.importLine(spec.fns), ...decl.js, c.js].join("\n"));
    } catch (e) {
      err.show(e);
      setChildren(view);
      setChildren(jsonHost);
    }
  }

  const form = h(
    "form",
    { class: "card form-card", "data-testid": key, on: { submit: (e) => e.preventDefault() } },
    h("h2", { class: "card-title", i18n: titleKey }),
    h("p", { class: "hint", i18n: introKey }),
    field("forms.function", which),
    desc,
    inputsHost,
    err.el,
  );
  const el = h("div", { class: "workbench forms-section" }, form, h("div", { class: "card result-card" }, h("h3", { class: "sub-heading", i18n: "results" }), view, jsonHost, code.el));
  change();
  return {
    el,
    update() {
      desc.textContent = t(`forms.${spec.id}.desc`);
      update();
    },
  };
}

// ---------- result views ----------

/** A number as R prints it: 7 significant digits (the code and the JSON keep every digit) */
function sig(x) {
  if (Number.isNaN(x) || !Number.isFinite(x)) return String(x);
  if (x === 0) return "0";
  if (Math.abs(x) < 1e-4 || Math.abs(x) >= 1e15) return String(Number(x.toExponential(6)));
  return String(Number(x.toPrecision(7)));
}
/** A word of a result (heading, label) in the language of the page; words without a translation stay as they are */
const w = (s) => {
  const key = `forms.w.${s}`;
  const v = t(key);
  return v === key ? s : v;
};
const cell = (x) => (typeof x === "number" ? sig(x) : x == null ? "" : w(String(x)));
const tab = (heads, rows, id) => table(heads.map(w), rows.map((r) => r.map(cell)), { testid: id, className: "data-table compact" });
const kv = (pairs) => h("p", { class: "mono forms-kv" }, pairs.filter(([, v]) => v !== undefined).map(([k, v]) => `${w(k)} = ${cell(v)}`).join(", "));
const wrap = (...nodes) => h("div", {}, ...nodes);
const warn = (r) => (r.warnings?.length ? h("div", { class: "notice", role: "status", text: r.warnings.join(" / ") }) : null);
const range = (n) => Array.from({ length: n }, (_, i) => i);

/** Column names "x1, x2, ..." for a matrix input */
const colLabels = (m) => range(m[0].length).map((j) => `x${j + 1}`);

// ---------- the specs ----------

const TIME = "5, 3, 8, 1, 9, 4, 7, 2, 6, 11, 10, 12";
const STATUS = "1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1";
const POINTS = "5.1 3.5\n4.9 3.0\n4.7 3.2\n4.6 3.1\n5.0 3.6\n7.0 3.2\n6.4 3.2\n6.9 3.1\n5.5 2.3\n6.5 2.8";
const SERIES = "1120, 1160, 963, 1210, 1160, 1160, 813, 1230, 1370, 1140, 995, 935, 1110, 994, 1020, 960, 1180, 799, 958, 1140";
const XS = "1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12";
const YS = "2.1, 4.2, 3.4, 6.1, 8.3, 7.2, 10.4, 12.1, 11.3, 14.2, 13.8, 17.1";
const EFFECTS = "0.12, 0.31, -0.24, 0.52, 0.09, 0.40";
const SES = "0.10, 0.15, 0.20, 0.12, 0.18, 0.14";

const CSV_MM = "conc,rate\n0.02,76\n0.06,97\n0.11,123\n0.22,159\n0.56,191\n1.1,207";
const CSV_RLM = "x,y\n1,2.2\n2,3.8\n3,6.1\n4,7.9\n5,10.2\n6,11.8\n7,14.1\n8,15.9\n9,18.2\n10,19.8\n11,22.1\n12,40";
const CSV_MATCH = "treat,score,age\n1,0.31,52\n0,-0.42,40\n1,1.25,61\n0,0.97,58\n0,-1.6,33\n1,0.05,47\n0,0.28,50\n0,-0.21,45\n1,0.66,39\n0,0.6,55\n0,0.9,60\n1,0.4,49";

const SURVIVAL = [
  {
    id: "survfit",
    fns: ["survfit"],
    inputs: [
      { key: "time", label: "time", kind: "vec", def: TIME },
      { key: "status", label: "status (1 = event, 0 = censored)", kind: "vec", def: STATUS },
      { key: "group", label: "group (optional)", kind: "strs", def: "A A A A A A B B B B B B" },
    ],
    run: (l, d) => {
      if (d.group.length && d.group.length !== d.time.length) throw new RangeError(t("forms.sameLength", "group", "time"));
      return l.survfit(d.time, d.status, d.group.length ? { group: d.group } : {});
    },
    code: (d) => ({
      rPre: ["library(survival)"],
      js: `survfit(time, status${d.group.length ? ", { group }" : ""});`,
      r: `fit <- survfit(Surv(time, status) ~ ${d.group.length ? "group" : "1"})\nsummary(fit)`,
    }),
    view: (f) =>
      wrap(
        warn(f),
        tab(
          [...(f.strata ? ["strata"] : []), "time", "nRisk", "nEvent", "nCensor", "surv", "stdErr", "lower", "upper"],
          f.time.map((tm, i) => [...(f.strata ? [f.strata[i]] : []), tm, f.nRisk[i], f.nEvent[i], f.nCensor[i], f.surv[i], f.stdErr[i], f.lower[i], f.upper[i]]),
          "forms-survfit-table",
        ),
        f.table ? tab(["", ...f.table.colNames], f.table.rowNames.map((n, i) => [n, ...f.table.table[i]]), "forms-survfit-summary") : null,
      ),
  },
  {
    id: "coxph",
    fns: ["coxph"],
    inputs: [
      { key: "time", label: "time", kind: "vec", def: TIME },
      { key: "status", label: "status (1 = event, 0 = censored)", kind: "vec", def: STATUS },
      { key: "x", label: "x (covariate)", kind: "vec", def: "61, 70, 55, 74, 58, 66, 60, 72, 59, 52, 64, 50" },
    ],
    run: (l, d) => l.coxph("Surv(time, status) ~ x", { time: d.time, status: d.status, x: d.x }),
    code: () => ({ rPre: ["library(survival)"], js: 'coxph("Surv(time, status) ~ x", { time, status, x });', r: "fit <- coxph(Surv(time, status) ~ x)\nsummary(fit)" }),
    view: (f) =>
      wrap(
        warn(f),
        tab(
          ["", "coef", "exp(coef)", "se(coef)", "z", "Pr(>|z|)"],
          f.coefNames.map((n, i) => [n, f.coefficients[i], Math.exp(f.coefficients[i]), f.stdError[i], f.zValue[i], f.pValue[i]]),
          "forms-coxph-table",
        ),
        kv([["n", f.n], ["events", f.nevent], ["loglik (null, fitted)", `${sig(f.loglik[0])}, ${sig(f.loglik[1])}`]]),
      ),
  },
  {
    id: "survdiff",
    fns: ["survdiff"],
    inputs: [
      { key: "time", label: "time", kind: "vec", def: TIME },
      { key: "status", label: "status (1 = event, 0 = censored)", kind: "vec", def: STATUS },
      { key: "group", label: "group", kind: "strs", def: "A A A A A A B B B B B B" },
    ],
    run: (l, d) => {
      if (d.group.length !== d.time.length) throw new RangeError(t("forms.sameLength", "group", "time"));
      return l.survdiff(d.time, d.status, d.group);
    },
    code: () => ({ rPre: ["library(survival)"], js: "survdiff(time, status, group);", r: "survdiff(Surv(time, status) ~ group)" }),
    view: (r) => wrap(warn(r), tab(["group", "N", "Observed", "Expected"], r.groups.map((g, i) => [g, r.n[i], r.obs[i], r.exp[i]]), "forms-survdiff-table"), kv([["chisq", r.chisq], ["df", r.df], ["p", r.pValue]])),
  },
];

const META = [
  {
    id: "metagen",
    fns: ["metagen"],
    inputs: [
      { key: "TE", label: "TE (effects)", kind: "vec", def: EFFECTS },
      { key: "seTE", label: "seTE (standard errors)", kind: "vec", def: SES },
    ],
    run: (l, d) => l.metagen(d.TE, d.seTE),
    code: () => ({ rPre: ["library(meta)"], js: "metagen(TE, seTE);", r: "m <- metagen(TE, seTE)\nm" }),
    view: (m) =>
      wrap(
        warn(m),
        tab(
          ["", "TE", "seTE", "lower", "upper", "p"],
          [
            ["common", m["TE.common"], m["seTE.common"], m["lower.common"], m["upper.common"], m["pval.common"]],
            ["random", m["TE.random"], m["seTE.random"], m["lower.random"], m["upper.random"], m["pval.random"]],
          ],
          "forms-metagen-table",
        ),
        kv([["k", m.k], ["tau2", m.tau2], ["tau", m.tau], ["I2", m.I2], ["H", m.H], ["Q", m.Q], ["df.Q", m["df.Q"]], ["p(Q)", m["pval.Q"]]]),
      ),
  },
  {
    id: "rma",
    fns: ["rma"],
    inputs: [
      { key: "yi", label: "yi (effects)", kind: "vec", def: EFFECTS },
      { key: "vi", label: "vi (sampling variances)", kind: "vec", def: "0.0100, 0.0225, 0.0400, 0.0144, 0.0324, 0.0196" },
      { key: "method", label: "method", kind: "select", def: "REML", options: ["REML", "DL", "ML", "HE", "PM", "SJ", "EB", "HS", "FE"] },
    ],
    run: (l, d) => l.rma(d.yi, d.vi, { method: d.method }),
    code: (d) => ({ rPre: ["library(metafor)"], js: `rma(yi, vi, { method: ${jsStr(d.method)} });`, r: `fit <- rma(yi, vi, method = ${rStr(d.method)})\nfit` }),
    view: (f) =>
      wrap(
        warn(f),
        tab(["", "estimate", "se", "zval", "pval", "ci.lb", "ci.ub"], [["intrcpt", ...[f.beta, f.se, f.zval, f.pval, f["ci.lb"], f["ci.ub"]].map((v) => (v?.rows ? v.rows[0][0] : Array.isArray(v) || ArrayBuffer.isView(v) ? v[0] : v))]], "forms-rma-table"),
        kv([["k", f.k], ["tau2", f.tau2], ["I2", f.I2], ["H2", f.H2], ["QE", f.QE], ["p(QE)", f.QEp]]),
      ),
  },
];

const MULTIVARIATE = [
  {
    id: "kmeans",
    fns: ["kmeans", "setSeed"],
    inputs: [
      { key: "x", label: "x (one row per line)", kind: "mat", def: POINTS, rows: 6 },
      { key: "k", label: "centers (k)", kind: "int", def: 2 },
      { key: "seed", label: "seed", kind: "int", def: 1 },
    ],
    run: (l, d) => {
      if (d.k < 1 || d.k >= d.x.length) throw new RangeError(t("forms.kRange", d.x.length));
      l.setSeed(d.seed);
      return l.kmeans(d.x, d.k);
    },
    code: (d) => ({ js: `setSeed(${d.seed});\nkmeans(x, ${d.k});`, r: `set.seed(${d.seed})\nfit <- kmeans(x, ${d.k})\nfit` }),
    view: (f, d) =>
      wrap(
        warn(f),
        tab(["", ...colLabels(d.x), "cluster"], d.x.map((row, i) => [`${i + 1}`, ...row, f.cluster[i]]), "forms-kmeans-table"),
        tab(["cluster", ...colLabels(d.x), "size", "withinss"], f.centers.values.map((row, i) => [`${i + 1}`, ...row, f.size[i], f.withinss[i]]), "forms-kmeans-centers"),
        kv([["tot.withinss", f.totWithinss], ["betweenss", f.betweenss], ["totss", f.totss]]),
      ),
  },
  {
    id: "hclust",
    fns: ["hclust", "dist", "cutree"],
    inputs: [
      { key: "x", label: "x (one row per line)", kind: "mat", def: POINTS, rows: 6 },
      { key: "method", label: "method", kind: "select", def: "complete", options: ["complete", "average", "single", "ward.D", "ward.D2", "mcquitty", "median", "centroid"] },
      { key: "k", label: "k (cutree)", kind: "int", def: 3 },
    ],
    run: (l, d) => {
      if (d.k < 1 || d.k > d.x.length) throw new RangeError(t("forms.kRange", d.x.length));
      const hc = l.hclust(l.dist(d.x), { method: d.method });
      return { hc, groups: l.cutree(hc, { k: d.k }), merge: hc.merge, height: hc.height, order: hc.order };
    },
    code: (d) => ({ js: `const hc = hclust(dist(x), { method: ${jsStr(d.method)} });\nhc.merge; // hc.height, hc.order\ncutree(hc, { k: ${d.k} });`, r: `hc <- hclust(dist(x), method = ${rStr(d.method)})\nhc$merge  # hc$height, hc$order\ncutree(hc, k = ${d.k})` }),
    view: (r) =>
      wrap(
        warn(r.hc),
        tab(["step", "merge 1", "merge 2", "height"], r.merge.map((m, i) => [`${i + 1}`, m[0], m[1], r.height[i]]), "forms-hclust-table"),
        kv([["order", `[${Array.from(r.order).join(", ")}]`], ["cutree", `[${Array.from(r.groups.values).join(", ")}]`]]),
      ),
  },
  {
    id: "princomp",
    fns: ["princomp"],
    inputs: [
      { key: "x", label: "x (one row per line)", kind: "mat", def: POINTS, rows: 6 },
      { key: "cor", label: "cor (use the correlation matrix)", kind: "check", def: false },
    ],
    run: (l, d) => l.princomp(d.x, { cor: d.cor }),
    code: (d) => ({ js: `princomp(x${d.cor ? ", { cor: true }" : ""});`, r: `fit <- princomp(x${d.cor ? ", cor = TRUE" : ""})\nsummary(fit)\nunclass(fit$loadings)` }),
    view: (f, d) => {
      const sd = Array.from(f.sdev);
      const tot = sd.reduce((a, s) => a + s * s, 0);
      let cum = 0;
      return wrap(
        warn(f),
        tab(["", ...sd.map((_, i) => `Comp.${i + 1}`)], [["Standard deviation", ...sd], ["Proportion of Variance", ...sd.map((s) => (s * s) / tot)], ["Cumulative Proportion", ...sd.map((s) => (cum += (s * s) / tot))]], "forms-princomp-table"),
        tab(["loadings", ...sd.map((_, i) => `Comp.${i + 1}`)], f.loadings.map((row, i) => [colLabels(d.x)[i], ...row]), "forms-princomp-loadings"),
      );
    },
  },
];

const TIMESERIES = [
  {
    id: "arima",
    fns: ["arima", "predictArima"],
    inputs: [
      { key: "x", label: "x (the series)", kind: "vec", def: SERIES },
      { key: "p", label: "p (AR order)", kind: "int", def: 1 },
      { key: "d", label: "d (differences)", kind: "int", def: 0 },
      { key: "q", label: "q (MA order)", kind: "int", def: 0 },
      { key: "ahead", label: "n.ahead (forecasts)", kind: "int", def: 3 },
    ],
    run: (l, d) => {
      const fit = l.arima(d.x, { order: [d.p, d.d, d.q] });
      return { fit, pred: l.predictArima(fit, d.ahead) };
    },
    code: (d) => ({
      rPre: [],
      js: `const fit = arima(x, { order: [${d.p}, ${d.d}, ${d.q}] });\nfit.coef; // fit.sigma2, fit.loglik, fit.aic\npredictArima(fit, ${d.ahead});`,
      r: `fit <- arima(x, order = c(${d.p}, ${d.d}, ${d.q}))\nfit\npredict(fit, n.ahead = ${d.ahead})`,
    }),
    view: ({ fit, pred }) => {
      const se = fit.varCoef ? Array.from(fit.coef, (_, i) => Math.sqrt(fit.varCoef[i][i])) : null;
      return wrap(
        warn(fit),
        tab(["", "coef", "s.e."], Array.from(fit.coefNames, (n, i) => [n, fit.coef[i], se ? se[i] : ""]), "forms-arima-table"),
        kv([["sigma^2", fit.sigma2], ["log likelihood", fit.loglik], ["aic", fit.aic]]),
        pred.pred.length ? tab(["step", "pred", "se"], Array.from(pred.pred, (p, i) => [`${i + 1}`, p, pred.se[i]]), "forms-arima-pred") : null,
      );
    },
  },
  {
    id: "acf",
    fns: ["acf", "pacf"],
    inputs: [
      { key: "x", label: "x (the series)", kind: "vec", def: SERIES },
      { key: "lagMax", label: "lagMax", kind: "int", def: 6 },
    ],
    run: (l, d) => ({ acf: l.acf(d.x, { lagMax: d.lagMax }), pacf: l.pacf(d.x, { lagMax: d.lagMax }) }),
    code: (d) => ({ js: `acf(x, { lagMax: ${d.lagMax} }).acf;\npacf(x, { lagMax: ${d.lagMax} }).acf;`, r: `acf(x, lag.max = ${d.lagMax}, plot = FALSE)\npacf(x, lag.max = ${d.lagMax}, plot = FALSE)` }),
    view: ({ acf, pacf }) =>
      wrap(
        tab(["lag", "acf", "pacf"], Array.from(acf.lag, (lag, i) => [`${lag}`, acf.acf[i], lag === 0 ? "" : pacf.acf[i - 1]]), "forms-acf-table"),
        kv([["95% limit", acf.clim]]),
      ),
  },
  {
    id: "autoArima",
    fns: ["autoArima", "forecast"],
    inputs: [
      { key: "x", label: "x (the series)", kind: "vec", def: SERIES },
      { key: "ic", label: "ic (criterion)", kind: "select", def: "aicc", options: ["aicc", "aic", "bic"] },
      { key: "stepwise", label: "stepwise search", kind: "check", def: true },
      { key: "h", label: "h (forecasts)", kind: "int", def: 3 },
    ],
    run: (l, d) => {
      if (d.h < 1) throw new RangeError(t("forms.hRange"));
      const fit = l.autoArima(d.x, { ic: d.ic, stepwise: d.stepwise });
      return { fit, fc: l.forecast(fit, { h: d.h }) };
    },
    code: (d) => ({
      js: `const fit = autoArima(x, { ic: ${jsStr(d.ic)}${d.stepwise ? "" : ", stepwise: false"} });\nfit.arma; // fit.coef, fit.sigma2, fit.aicc\nforecast(fit, { h: ${d.h} });`,
      r: `library(forecast)\nfit <- auto.arima(x, ic = ${rStr(d.ic)}${d.stepwise ? "" : ", stepwise = FALSE"})\nfit\nforecast(fit, h = ${d.h})`,
    }),
    view: ({ fit, fc }) => {
      const [p, q, P, Q, m, dd, D] = fit.arma;
      const lv = fc.level ?? [];
      return wrap(
        warn(fit),
        kv([["model", `ARIMA(${p},${dd},${q})${m > 1 ? `(${P},${D},${Q})[${m}]` : ""}${fit.drift ? w(" with drift") : ""}`], ["sigma^2", fit.sigma2], ["log likelihood", fit.loglik], ["aic", fit.aic], ["aicc", fit.aicc], ["bic", fit.bic]]),
        fit.coef.length ? tab(["", "coef"], Array.from(fit.coefNames, (n, i) => [n, fit.coef[i]]), "forms-autoarima-table") : null,
        tab(["step", "mean", ...lv.flatMap((v) => [`Lo ${v}`, `Hi ${v}`])], Array.from(fc.mean, (m1, i) => [`${i + 1}`, m1, ...lv.flatMap((_, j) => [fc.lower[i][j], fc.upper[i][j]])]), "forms-autoarima-fc"),
      );
    },
  },
];

const CAUSAL = [
  {
    id: "match",
    fns: ["match", "matchWeights", "balTab", "setSeed"],
    inputs: [
      { key: "data", label: "data (CSV: treat is 1 or 0, score is matched on, the other columns are checked for balance)", kind: "csv", def: CSV_MATCH, rows: 8 },
      { key: "estimand", label: "estimand", kind: "select", def: "ATT", options: ["ATT", "ATE", "ATC"] },
      { key: "caliper", label: "caliper (SD of score, 0 = none)", kind: "num", def: 0 },
      { key: "seed", label: "seed (ties)", kind: "int", def: 1234 },
    ],
    run: (l, d) => {
      if (!d.data.treat || !d.data.score) throw new RangeError(t("forms.noColumn", d.data.treat ? "score" : "treat"));
      const covs = Object.fromEntries(Object.entries(d.data).filter(([k, v]) => k !== "treat" && typeof v[0] === "number"));
      l.setSeed(d.seed);
      const m = l.match(d.data.treat, d.data.score, matchOpts(d));
      return { m, weights: l.matchWeights(m), bal: l.balTab(d.data.treat, covs, { match: m }) };
    },
    code: (d) => ({
      rPre: ["library(Matching)", "library(cobalt)"],
      js: `setSeed(${d.seed});\nconst m = match(data.treat, data.score${matchOptsJs(d)});\nm.indexTreated; // m.indexControl, m.weights\nconst covs = Object.fromEntries(Object.entries(data).filter(([k]) => k !== "treat"));\nbalTab(data.treat, covs, { match: m });`,
      r: `set.seed(${d.seed})\nm <- Match(Tr = data$treat, X = data$score${d.estimand === "ATT" ? "" : `, estimand = ${rStr(d.estimand)}`}${d.caliper > 0 ? `, caliper = ${rNum(d.caliper)}` : ""}, replace = FALSE, ties = FALSE)\nm$index.treated; m$index.control\nbal.tab(m, treat ~ score + age, data = data)`,
    }),
    view: ({ m, weights, bal }) =>
      wrap(
        warn(m),
        tab(["pair", "treated (row)", "control (row)", "weight"], range(m.indexTreated.length).map((i) => [`${i + 1}`, m.indexTreated[i], m.indexControl[i], m.weights[i]]), "forms-match-pairs"),
        kv([["estimand", m.estimand], ["matched units", m.wnobs], ["dropped", m.ndrops], ["ecaliper", m.ecaliper ?? undefined]]),
        tab(["", "type", "Diff.Un", "Diff.Adj", "V.Ratio.Un", "V.Ratio.Adj"], bal.rows.map((n, i) => [n, bal.type[i], bal.diffUn[i], bal.diffAdj[i], bal.vRatioUn[i], bal.vRatioAdj[i]]), "forms-match-bal"),
        tab(["", "control", "treated"], bal.observations.rows.map((n, i) => [n, bal.observations.control[i], bal.observations.treated[i]]), "forms-match-obs"),
        kv([["row weights", `[${Array.from(weights).map(sig).join(", ")}]`]]),
      ),
  },
];

const matchOpts = (d) => ({ estimand: d.estimand, ...(d.caliper > 0 ? { caliper: d.caliper } : {}) });
const matchOptsJs = (d) => (d.estimand === "ATT" && !(d.caliper > 0) ? "" : `, { ${[d.estimand === "ATT" ? null : `estimand: ${jsStr(d.estimand)}`, d.caliper > 0 ? `caliper: ${jsNum(d.caliper)}` : null].filter(Boolean).join(", ")} }`);

const SMOOTHING = [
  {
    id: "loess",
    fns: ["loess", "predictLoess"],
    inputs: [
      { key: "x", label: "x", kind: "vec", def: XS },
      { key: "y", label: "y", kind: "vec", def: YS },
      { key: "span", label: "span", kind: "num", def: 0.75 },
      { key: "degree", label: "degree", kind: "select", def: 2, options: [0, 1, 2] },
      { key: "xout", label: "predict at", kind: "vec", def: "2.5, 6.5" },
    ],
    run: (l, d) => {
      if (d.x.length !== d.y.length) throw new RangeError(t("forms.sameLength", "x", "y"));
      const fit = l.loess(d.x, d.y, { span: d.span, degree: d.degree });
      return { fit, pred: l.predictLoess(fit, d.xout) };
    },
    code: (d) => ({
      js: `const fit = loess(x, y, { span: ${jsNum(d.span)}, degree: ${d.degree} });\nfit.fitted; // fit.s, fit.enp\npredictLoess(fit, xout).fit;`,
      r: `fit <- loess(y ~ x, span = ${rNum(d.span)}, degree = ${d.degree})\nfitted(fit)\npredict(fit, data.frame(x = xout))`,
    }),
    view: ({ fit, pred }, d) =>
      wrap(
        warn(fit),
        tab(["x", "y", "fitted", "residual"], d.x.map((x, i) => [x, d.y[i], fit.fitted[i], fit.residuals[i]]), "forms-loess-table"),
        tab(["xout", "fit"], d.xout.map((x, i) => [x, pred.fit[i]]), "forms-loess-pred"),
        kv([["enp", fit.enp], ["residual standard error", fit.s]]),
      ),
  },
  {
    id: "smoothSpline",
    fns: ["smoothSpline"],
    inputs: [
      { key: "x", label: "x", kind: "vec", def: XS },
      { key: "y", label: "y", kind: "vec", def: YS },
      { key: "df", label: "df (equivalent degrees of freedom)", kind: "num", def: 4 },
    ],
    run: (l, d) => {
      if (d.x.length !== d.y.length) throw new RangeError(t("forms.sameLength", "x", "y"));
      return l.smoothSpline(d.x, d.y, { df: d.df });
    },
    code: (d) => ({ js: `const fit = smoothSpline(x, y, { df: ${jsNum(d.df)} });\nfit.y; // fit.df, fit.lambda`, r: `fit <- smooth.spline(x, y, df = ${rNum(d.df)})\nfit\nfit$y` }),
    view: (f, d) =>
      wrap(
        warn(f),
        tab(["x", "y", "smoothed"], Array.from(f.x, (x, i) => [x, d.y[d.x.indexOf(x)] ?? "", f.y[i]]), "forms-spline-table"),
        kv([["df", f.df], ["lambda", f.lambda], ["spar", f.spar], ["GCV", f.cvCrit]]),
      ),
  },
];

const CSV_EMM = "y,g,x\n2.1,a,1\n3.9,a,2\n6.2,a,3\n7.8,a,4\n10.1,a,5\n12.2,a,6\n3.0,b,1\n5.0,b,2\n6.0,b,3\n9.0,b,4\n11.0,b,5\n13.0,b,6";
const CSV_LMER = "subj,day,rt\ns1,0,251\ns1,1,262\ns1,2,280\ns1,3,293\ns2,0,230\ns2,1,251\ns2,2,265\ns2,3,282\ns3,0,270\ns3,1,275\ns3,2,290\ns3,3,318\ns4,0,242\ns4,1,263\ns4,2,270\ns4,3,296\ns5,0,260\ns5,1,284\ns5,2,309\ns5,3,330\ns6,0,238\ns6,1,245\ns6,2,262\ns6,3,268";
const CSV_ORD = "y,x\nlow,1.0\nlow,1.5\nlow,0.5\nmid,2.0\nlow,2.5\nmid,2.5\nmid,3.0\nhigh,3.5\nmid,3.5\nhigh,4.0\nhigh,5.0\nlow,3.0\nhigh,4.5\nmid,2.2";

const MODELS = [
  {
    id: "emmeans",
    fns: ["lm", "emmeans", "pairs", "emmSummary"],
    inputs: [
      { key: "data", label: "data (CSV with a header)", kind: "csv", def: CSV_EMM, rows: 8 },
      { key: "formula", label: "formula (lm)", kind: "text", def: "y ~ g + x" },
      { key: "specs", label: "specs (a factor of the model)", kind: "text", def: "g" },
    ],
    run: (l, d) => {
      const fit = l.lm(d.formula, d.data);
      const em = l.emmeans(fit, d.specs);
      return { means: l.emmSummary(em), contrasts: l.emmSummary(l.pairs(em)) };
    },
    code: (d) => ({
      rPre: ["library(emmeans)"],
      js: `const fit = lm(${jsStr(d.formula)}, data);\nconst em = emmeans(fit, ${jsStr(d.specs)});\nemmSummary(em);\nemmSummary(pairs(em));`,
      r: `fit <- lm(${d.formula}, data = data)\nem <- emmeans(fit, ${rStr(d.specs)})\nsummary(em)\nsummary(pairs(em))`,
    }),
    view: ({ means, contrasts }) =>
      wrap(
        sumTable(means, "forms-emm-means"),
        sumTable(contrasts, "forms-emm-contrasts"),
        means.messages?.length ? h("p", { class: "hint", text: means.messages.join(" ") }) : null,
      ),
  },
  {
    id: "lmer",
    fns: ["lmer"],
    inputs: [
      { key: "data", label: "data (CSV with a header)", kind: "csv", def: CSV_LMER, rows: 8 },
      { key: "formula", label: "formula (lmer)", kind: "text", def: "rt ~ day + (1 | subj)" },
    ],
    run: (l, d) => l.lmer(d.formula, d.data),
    code: (d) => ({ rPre: ["library(lme4)"], js: `lmer(${jsStr(d.formula)}, data);`, r: `fit <- lmer(${d.formula}, data = data)\nsummary(fit)` }),
    view: (f) =>
      wrap(
        warn(f),
        tab(["", "Estimate", "Std. Error", "t value"], f.fixefNames.map((n, i) => [n, f.coefTable.estimate[i], f.coefTable.stdError[i], f.coefTable.tValue[i]]), "forms-lmer-table"),
        f.varCorr.length ? tab(["group", "term", "sd"], f.varCorr.flatMap((g) => g.columns.map((c, i) => [g.group, c, g.sd[i]])), "forms-lmer-var") : null,
        kv([["sigma (residual)", f.sigma], ["REML criterion", f.REMLcrit], ["AIC", f.AIC], ["BIC", f.BIC]]),
      ),
  },
  {
    id: "polr",
    fns: ["polr", "polrSummary"],
    inputs: [
      { key: "data", label: "data (CSV with a header)", kind: "csv", def: CSV_ORD, rows: 8 },
      { key: "formula", label: "formula (polr)", kind: "text", def: "y ~ x" },
      { key: "levels", label: "levels of y, in order", kind: "strs", def: "low mid high", nodecl: true },
    ],
    run: (l, d) => {
      const data = { ...d.data };
      const ykey = d.formula.split("~")[0].trim();
      if (!data[ykey]) throw new RangeError(t("forms.noColumn", ykey));
      return l.polrSummary(l.polr(d.formula, data, { levels: { [ykey]: d.levels } }));
    },
    code: (d) => ({
      rPre: ["library(MASS)"],
      js: `polrSummary(polr(${jsStr(d.formula)}, data, { levels: { ${d.formula.split("~")[0].trim()}: ${strArr(d.levels)} } }));`,
      r: `data$${d.formula.split("~")[0].trim()} <- factor(data$${d.formula.split("~")[0].trim()}, levels = ${rStrVec(d.levels)}, ordered = TRUE)\nfit <- polr(${d.formula}, data = data)\nsummary(fit)`,
    }),
    view: (s) => wrap(warn(s), tab(["", ...s.columns], s.rows.map((n, i) => [n, ...s.values[i]]), "forms-polr-table")),
  },
  {
    id: "multinom",
    fns: ["multinom"],
    inputs: [
      { key: "data", label: "data (CSV with a header)", kind: "csv", def: CSV_ORD, rows: 8 },
      { key: "formula", label: "formula (multinom)", kind: "text", def: "y ~ x" },
    ],
    run: (l, d) => l.multinom(d.formula, d.data),
    code: (d) => ({ rPre: ["library(nnet)"], js: `multinom(${jsStr(d.formula)}, data);`, r: `fit <- multinom(${d.formula}, data = data)\nsummary(fit)` }),
    view: (f) =>
      wrap(
        warn(f),
        tab(["", ...f.columnNames], f.coefficients.map((row, i) => [f.levels[i + 1], ...row]), "forms-multinom-coef"),
        tab(["", ...f.columnNames], f.se.map((row, i) => [f.levels[i + 1], ...row]), "forms-multinom-se"),
        kv([["residual deviance", f.deviance], ["AIC", f.aic]]),
      ),
  },
  {
    id: "nls",
    fns: ["nls", "nlsSummary", "nlsPredict"],
    inputs: [
      { key: "data", label: "data (CSV with a header)", kind: "csv", def: CSV_MM, rows: 7 },
      { key: "formula", label: "formula (a self-starting model needs no start)", kind: "text", def: "rate ~ SSmicmen(conc, Vm, K)" },
      { key: "xout", label: "predict at the first predictor", kind: "vec", def: "0.1, 0.5" },
    ],
    run: (l, d) => {
      const fit = l.nls(d.formula, d.data);
      const xname = Object.keys(d.data)[0];
      return { fit, summary: l.nlsSummary(fit), pred: l.nlsPredict(fit, { newdata: { [xname]: d.xout } }), xname };
    },
    code: (d) => {
      const x = Object.keys(d.data)[0];
      return {
        js: `const fit = nls(${jsStr(d.formula)}, data);\nnlsSummary(fit);\nnlsPredict(fit, { newdata: { ${x}: ${jsArr(d.xout)} } });`,
        r: `fit <- nls(${d.formula}, data = data)\nsummary(fit)\npredict(fit, newdata = data.frame(${x} = ${rVec(d.xout)}))`,
      };
    },
    view: ({ fit, summary, pred, xname }, d) =>
      wrap(
        warn(fit),
        tab(["", ...summary.coefficients.cols], summary.coefficients.rows.map((n, i) => [n, ...summary.coefficients.values[i]]), "forms-nls-table"),
        kv([["residual standard error", summary.sigma], ["df", summary.df[1]], ["deviance", fit.deviance], ["converged", fit.converged]]),
        tab([xname, "predicted"], d.xout.map((x, i) => [x, pred[i]]), "forms-nls-pred"),
      ),
  },
  {
    id: "rlm",
    fns: ["rlm", "rlmSummary"],
    inputs: [
      { key: "data", label: "data (CSV with a header)", kind: "csv", def: CSV_RLM, rows: 8 },
      { key: "formula", label: "formula (rlm)", kind: "text", def: "y ~ x" },
      { key: "method", label: "method", kind: "select", def: "M", options: ["M", "MM"] },
    ],
    run: (l, d) => {
      const fit = l.rlm(d.formula, d.data, { method: d.method });
      return { fit, summary: l.rlmSummary(fit) };
    },
    code: (d) => ({
      rPre: ["library(MASS)"],
      js: `const fit = rlm(${jsStr(d.formula)}, data${d.method === "M" ? "" : `, { method: ${jsStr(d.method)} }`});\nrlmSummary(fit);\nfit.robustWeights;`,
      r: `fit <- rlm(${d.formula}, data = data${d.method === "M" ? "" : `, method = ${rStr(d.method)}`})\nsummary(fit)\nfit$w`,
    }),
    view: ({ fit, summary }) =>
      wrap(
        warn(fit),
        tab(["", ...summary.columns], summary.rows.map((n, i) => [n, ...summary.values[i]]), "forms-rlm-table"),
        kv([["scale", fit.scale], ["converged", fit.converged], ["iterations", fit.iterations]]),
        tab(["obs", "weight"], Array.from(fit.robustWeights, (w, i) => [`${i + 1}`, w]), "forms-rlm-weights"),
      ),
  },
  {
    id: "clm",
    fns: ["clm", "clmSummary"],
    inputs: [
      { key: "data", label: "data (CSV with a header)", kind: "csv", def: CSV_ORD, rows: 8 },
      { key: "formula", label: "formula (clm)", kind: "text", def: "y ~ x" },
      { key: "levels", label: "levels of y, in order", kind: "strs", def: "low mid high", nodecl: true },
      { key: "link", label: "link", kind: "select", def: "logit", options: ["logit", "probit", "cloglog", "loglog", "cauchit"] },
    ],
    run: (l, d) => {
      const ykey = d.formula.split("~")[0].trim();
      if (!d.data[ykey]) throw new RangeError(t("forms.noColumn", ykey));
      const fit = l.clm(d.formula, d.data, { levels: { [ykey]: d.levels }, link: d.link });
      return { fit, summary: l.clmSummary(fit) };
    },
    code: (d) => {
      const y = d.formula.split("~")[0].trim();
      return {
        rPre: ["library(ordinal)"],
        js: `const fit = clm(${jsStr(d.formula)}, data, { levels: { ${y}: ${strArr(d.levels)} }${d.link === "logit" ? "" : `, link: ${jsStr(d.link)}`} });\nclmSummary(fit);`,
        r: `data$${y} <- factor(data$${y}, levels = ${rStrVec(d.levels)}, ordered = TRUE)\nfit <- clm(${d.formula}, data = data${d.link === "logit" ? "" : `, link = ${rStr(d.link)}`})\nsummary(fit)`,
      };
    },
    view: ({ fit, summary }) =>
      wrap(
        warn(fit),
        tab(["", ...summary.columns], summary.rows.map((n, i) => [n, ...summary.values[i]]), "forms-clm-table"),
        kv([["log-likelihood", fit.logLik], ["AIC", fit.aic], ["n", fit.nobs], ["convergence", fit.convergence?.message]]),
      ),
  },
];

/** A table of emmSummary()'s result: columns and one array per column */
function sumTable(s, id) {
  const n = s.data[s.columns[0]].length;
  return tab(s.columns, range(n).map((i) => s.columns.map((c) => s.data[c][i])), id);
}

/** The forms of an area tab (null when the area has none or the loaded build lacks the functions) */
export function createAreaForms(ctx, area) {
  const sets = {
    survival: [SURVIVAL, "forms.survival.title", "forms.survival.intro"],
    meta: [META, "forms.meta.title", "forms.meta.intro"],
    multivariate: [MULTIVARIATE, "forms.multivariate.title", "forms.multivariate.intro"],
    timeseries: [TIMESERIES, "forms.timeseries.title", "forms.timeseries.intro"],
    causal: [CAUSAL, "forms.causal.title", "forms.causal.intro"],
    smoothing: [SMOOTHING, "forms.smoothing.title", "forms.smoothing.intro"],
    models: [MODELS, "forms.models.title", "forms.models.intro"],
    power: [POWER, "forms.power.title", "forms.power.intro"],
  };
  const set = sets[area];
  return set ? formsSection(ctx, area, set[0], { titleKey: set[1], introKey: set[2] }) : null;
}
