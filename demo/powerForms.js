// The forms of the Sample size and power tab: one per menu of EZR and ReactiveStat (the table of the analysis guide's
// chapter 15, section 7), drawn by the forms engine of demo/areaForms.js. Each form shows the same design by the methods
// that cover it side by side (R's stats, pwr, TrialSize, WebPower, epiR, clinfun, powerSurvEpi, exact2x2), lets the
// reader choose what to solve for where the functions allow it, and starts from the guide's examples, so that the
// guide's numbers are the first ones shown.
//
// Each spec also has a `check`: inputs (overrides of the defaults, covering each "solve for" choice), `js(result, d)`
// the numbers of the result, and `r(d)` an R expression evaluated after the R code the form shows, giving the same
// numbers. scripts/demo-power-forms.mjs writes oracle/demopower.R from them; R's numbers (test/fixtures/
// demo-power-forms.json) are compared with run() by test/demoPowerForms.test.ts. A `tol(d)` looser than 1e-8 for some
// numbers comes with `tolNote`, its reason (a known difference from R, with its D number).

import { t } from "./i18n.js";
import { h, jsNum, jsStr, rNum, rStr, table } from "./util.js";

/**
 * The sample size and power functions: the tab also shows the examples of other tabs that call one of them (the
 * power of ROC curves, free1way's design functions), as the smoothing tab does for its functions
 */
export const POWER_NAMES = [
  // R's stats
  "powerTTest", "powerPropTest", "powerAnovaTest",
  // pwr
  "pwrTTest", "pwrT2nTest", "pwrNormTest", "pwrPTest", "pwr2pTest", "pwr2p2nTest", "pwrChisqTest", "pwrRTest", "pwrF2Test",
  "pwrAnovaTest", "cohenES", "esH", "esW1", "esW2",
  // TrialSize
  "twoSampleMeanEquality", "twoSampleMeanNis", "twoSampleMeanEquivalence", "twoSampleProportionEquality",
  "twoSampleProportionNis", "twoSampleProportionEquivalence", "twoSampleSurvivalEquality", "twoSampleSurvivalNis",
  "twoSampleSurvivalEquivalence", "coxEquality", "coxNis", "coxEquivalence", "mcnemarSampleSize",
  // WebPower
  "wpCorrelation", "wpRmanova",
  // epiR, clinfun, powerSurvEpi, exact2x2 and the selection design
  "epiSsequb", "epiSsequc", "epiSsninfb", "epiSsninfc", "epiSssupb", "epiSssupc", "epiSssimpleestb", "epiSssimpleestc",
  "ph2simon", "ph2single", "gsdesignNormal", "gsdesignBinomial", "gsdesignSurvival", "powerCT", "ssizeCT", "powerEpi",
  "ssizeEpi", "numDEpi", "powerEpiInt", "ssizeEpiInt", "powerStratify", "ssizeStratify", "powerPaired2x2",
  "ssizePaired2x2", "selectionDesign",
  // the power of other tests
  "powerRocTest", "powerFree1wayTest",
];

/** The menus of EZR (a key of power.ezr.*, null for ReactiveStat's only) and ReactiveStat (its letters), and the form of each */
export const POWER_MENUS = [
  { ezr: "phase2", rs: ["A"], form: "phase2" },
  { ezr: "propCI", rs: ["B"], form: "propCI" },
  { ezr: "oneProp", rs: ["C", "D"], form: "oneProp" },
  { ezr: "twoProps", rs: ["E", "F", "P"], form: "twoProps" },
  { ezr: "propNI", rs: ["G", "P"], form: "propNI" },
  { ezr: "selection", rs: ["X"], form: "selection" },
  { ezr: "meanCI", rs: ["H"], form: "meanCI" },
  { ezr: "twoMeans", rs: ["I", "J", "Q"], form: "twoMeans" },
  { ezr: "meanNI", rs: ["Q"], form: "meanNI" },
  { ezr: "paired", rs: ["K", "L"], form: "paired" },
  { ezr: "survival", rs: ["M", "N", "R"], form: "survCurves" },
  { ezr: "survivalNI", rs: ["O", "R", "S"], form: "survNI" },
  { ezr: null, rs: ["S"], form: "survNI" },
  { ezr: null, rs: ["U"], form: "mcnemar" },
  { ezr: null, rs: ["V"], form: "correlation" },
  { ezr: null, rs: ["W"], form: "correlation" },
  { ezr: null, rs: ["T"], form: "anova" },
];

// ---------- helpers ----------

/** A number as R prints it: 7 significant digits (the code and the JSON keep every digit) */
function sig(x) {
  if (typeof x !== "number") return x == null ? "—" : String(x);
  if (Number.isNaN(x) || !Number.isFinite(x)) return String(x);
  if (x === 0) return "0";
  if (Math.abs(x) < 1e-4 || Math.abs(x) >= 1e15) return String(Number(x.toExponential(6)));
  return String(Number(x.toPrecision(7)));
}

/**
 * The answers of the methods: one row per method (its name, R's function, then its numbers). The headings are keys of
 * power.col.*; numbers are shown as R prints them
 */
function methods(heads, rows, id) {
  return table(heads.map((k) => t(`power.col.${k}`)), rows.map((r) => r.map(sig)), { testid: id, className: "data-table compact" });
}

/** The warnings of a run (R's warnings: a true difference on the null side, for instance) */
const warn = (r) => (r.warnings?.length ? h("div", { class: "notice", role: "status", "data-testid": "forms-power-warning", text: r.warnings.join(" / ") }) : null);

/**
 * Runs fn with the library's warnings collected (the TrialSize functions return a bare number: their warnings reach
 * only the handler), and returns its result with them
 */
function collect(l, fn) {
  const seen = [];
  const previous = l.setWarningHandler ? l.setWarningHandler((m) => void (seen.includes(m) || seen.push(m))) : null;
  try {
    return { ...fn(), warnings: seen };
  } finally {
    l.setWarningHandler?.(previous ?? null);
  }
}

/** An options object of JS code from [name, value] pairs (numbers and strings), the undefined ones left out */
const jsOpts = (pairs) => `{ ${pairs.filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${typeof v === "number" ? jsNum(v) : jsStr(v)}`).join(", ")} }`;
/** R's named arguments from [name, value] pairs, the undefined ones left out */
const rArgs = (pairs) => pairs.filter(([, v]) => v !== undefined).map(([k, v]) => `${k} = ${typeof v === "number" ? rNum(v) : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : rStr(v)}`).join(", ");
/** A value left out of the code when it is the function's default (R's and rStats.js's) */
const unless = (v, def) => (v === def ? undefined : v);

/** Solving for the sample size or for the power (the options' words are power.solve.*) */
const solve = (def = "n") => ({ key: "solve", label: "solve for", kind: "select", def, options: ["n", "power"], optionI18n: "power.solve" });
const ifN = (d) => d.solve === "n";
const ifPower = (d) => d.solve === "power";
const alpha = (def = 0.05) => ({ key: "alpha", label: "alpha (significance level)", kind: "num", def });
const power = (def = 0.8) => ({ key: "power", label: "power (1 − beta)", kind: "num", def, when: ifN });

// ---------- the forms ----------

export const POWER = [];
