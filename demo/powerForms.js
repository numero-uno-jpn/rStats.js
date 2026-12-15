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

/** R's NA as a value of rArgs (an argument the function needs, given as missing) */
const NA = Symbol("NA");
/** A value as JS code: a number, a boolean or a string */
const jsValue = (v) => (typeof v === "number" ? jsNum(v) : typeof v === "boolean" ? String(v) : jsStr(v));
/** A value as R code: a number, a logical, NA or a string */
const rValue = (v) => (v === NA ? "NA" : typeof v === "number" ? rNum(v) : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : rStr(v));
/** An options object of JS code from [name, value] pairs, the undefined ones left out ("{ }" when none is left) */
const jsOpts = (pairs) => `{ ${pairs.filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${jsValue(v)}`).join(", ")} }`;
/** R's named arguments from [name, value] pairs, the undefined ones left out */
const rArgs = (pairs) => pairs.filter(([, v]) => v !== undefined).map(([k, v]) => `${k} = ${rValue(v)}`).join(", ");
/** A value left out of the code when it is the function's default (R's and rStats.js's) */
const unless = (v, def) => (v === def ? undefined : v);

/** Solving for the sample size or for the power (the options' words are power.solve.*) */
const solve = (def = "n") => ({ key: "solve", label: "solve for", kind: "select", def, options: ["n", "power"], optionI18n: "power.solve" });
const ifN = (d) => d.solve === "n";
const ifPower = (d) => d.solve === "power";
const alpha = (def = 0.05) => ({ key: "alpha", label: "alpha (significance level)", kind: "num", def });
const power = (def = 0.8) => ({ key: "power", label: "power (1 − beta)", kind: "num", def, when: ifN });

// ---------- the forms ----------

export const POWER = [
  {
    id: "phase2",
    title: true,
    fns: ["ph2single", "ph2simon"],
    inputs: [
      { key: "pu", label: "pu (unacceptable response rate)", kind: "num", def: 0.2 },
      { key: "pa", label: "pa (desirable response rate)", kind: "num", def: 0.4 },
      { key: "ep1", label: "ep1 (type I error)", kind: "num", def: 0.05 },
      { key: "ep2", label: "ep2 (type II error)", kind: "num", def: 0.2 },
    ],
    run: (l, d) => collect(l, () => ({ single: l.ph2single(d.pu, d.pa, d.ep1, d.ep2), simon: l.ph2simon(d.pu, d.pa, d.ep1, d.ep2) })),
    code: (d) => {
      const a = [d.pu, d.pa, d.ep1, d.ep2];
      return {
        rPre: ["library(clinfun)"],
        r: `single <- ph2single(${a.map(rNum).join(", ")})\nsimon <- ph2simon(${a.map(rNum).join(", ")})\nsingle\nsimon`,
        js: `const single = ph2single(${a.map(jsNum).join(", ")});\nconst simon = ph2simon(${a.map(jsNum).join(", ")});\n[single.designs[0], simon.minimax, simon.optimal];`,
      };
    },
    view: ({ single, simon, warnings }) =>
      h(
        "div",
        {},
        warn({ warnings }),
        methods(["design", "n", "r", "typeI", "typeII"], single.designs.map((x, i) => [`ph2single ${i + 1}`, x.n, x.r, x.typeIError, x.typeIIError]), "forms-power-table"),
        methods(
          ["design", "r1", "n1", "r", "n", "EN", "PET"],
          [["minimax", simon.minimax], ["optimal", simon.optimal]].map(([k, x]) => [t(`power.simon.${k}`), x.r1, x.n1, x.r, x.n, x.enP0, x.petP0]),
          "forms-power-simon",
        ),
      ),
    check: {
      inputs: [{}, { pu: 0.1, pa: 0.3, ep1: 0.05, ep2: 0.1 }],
      js: ({ single, simon }) => [single.designs[0].n, single.designs[0].r, single.designs[0].typeIError, single.designs[0].typeIIError, ...[simon.minimax, simon.optimal].flatMap((x) => [x.r1, x.n1, x.r, x.n, x.enP0, x.petP0])],
      // ph2simon's out: the candidate designs by n (the minimax first) with the columns r1, n1, r, n, EN(p0), PET(p0)
      r: () => "unname(c(unlist(single[1, ]), simon$out[1, ], simon$out[which.min(simon$out[, 5]), ]))",
    },
  },
  {
    id: "propCI",
    title: true,
    fns: ["epiSssimpleestb"],
    inputs: [
      { key: "Py", label: "Py (expected proportion)", kind: "num", def: 0.15 },
      { key: "epsilon", label: "epsilon (largest error)", kind: "num", def: 0.2 },
      { key: "error", label: "error", kind: "select", def: "relative", options: ["relative", "absolute"] },
      { key: "conf", label: "confidence level", kind: "num", def: 0.95 },
      { key: "se", label: "se (sensitivity of the test)", kind: "num", def: 1 },
      { key: "sp", label: "sp (specificity of the test)", kind: "num", def: 1 },
      { key: "N", label: "N (population size, 0 = infinite)", kind: "num", def: 0 },
    ],
    run: (l, d) => collect(l, () => ({ n: l.epiSssimpleestb(d.Py, d.epsilon, propCiOpts(d)), exact: l.epiSssimpleestb(d.Py, d.epsilon, { ...propCiOpts(d), nfractional: true }) })),
    code: (d) => {
      const o = propCiOpts(d);
      const js = (fractional) => {
        const pairs = [...Object.entries(o), ...(fractional ? [["nfractional", true]] : [])];
        return `epiSssimpleestb(${jsNum(d.Py)}, ${jsNum(d.epsilon)}${pairs.length ? `, ${jsOpts(pairs)}` : ""})`;
      };
      // (epiR's functions take every argument: the defaults are written out, as in its help)
      const r = (fractional) => `epi.sssimpleestb(${rArgs([["N", d.N > 0 ? d.N : NA], ["Py", d.Py], ["epsilon", d.epsilon], ["error", d.error], ["se", d.se], ["sp", d.sp], ["nfractional", fractional], ["conf.level", d.conf]])})`;
      return {
        rPre: ["library(epiR)"],
        r: `n <- ${r(false)}\nexact <- ${r(true)}\nc(n, exact)`,
        js: `const n = ${js(false)};\nconst exact = ${js(true)};\n[n, exact];`,
      };
    },
    view: (x) => h("div", {}, warn(x), methods(["method", "R", "n", "unrounded"], [["epiR", "epi.sssimpleestb", x.n, x.exact]], "forms-power-table")),
    check: {
      inputs: [{}, { Py: 0.3, epsilon: 0.05, error: "absolute", se: 0.94, sp: 0.88, N: 1000, conf: 0.9 }],
      js: (x) => [x.n, x.exact],
      r: () => "c(n, exact)",
    },
  },
  {
    id: "oneProp",
    title: true,
    fns: ["pwrPTest", "esH"],
    inputs: [
      solve(),
      { key: "p", label: "p (expected proportion)", kind: "num", def: 0.75 },
      { key: "p0", label: "p0 (proportion under the null hypothesis)", kind: "num", def: 0.5 },
      alpha(),
      power(0.9),
      { key: "n", label: "n", kind: "num", def: 30, when: ifPower },
      { key: "alternative", label: "alternative", kind: "select", def: "two.sided", options: ["two.sided", "greater", "less"] },
    ],
    run: (l, d) => collect(l, () => ({ pwr: l.pwrPTest({ h: l.esH(d.p, d.p0), ...(ifN(d) ? { power: d.power } : { n: d.n }), sigLevel: d.alpha, alternative: d.alternative }) })),
    code: (d) => {
      const given = ifN(d) ? ["power", d.power] : ["n", d.n];
      const js = jsOpts([["h", undefined], given, ["sigLevel", unless(d.alpha, 0.05)], ["alternative", unless(d.alternative, "two.sided")]]).replace("{ ", `{ h: esH(${jsNum(d.p)}, ${jsNum(d.p0)}), `);
      return {
        rPre: ["library(pwr)"],
        r: `res <- pwr.p.test(${rArgs([["h", undefined], given, ["sig.level", unless(d.alpha, 0.05)], ["alternative", unless(d.alternative, "two.sided")]]).replace(/^/, `h = ES.h(${rNum(d.p)}, ${rNum(d.p0)}), `)})\nres`,
        js: `const res = pwrPTest(${js});\nres.${d.solve};`,
      };
    },
    view: (x, d) => h("div", {}, warn(x), methods(answerHeads(d), [["pwr (arcsine)", "pwr.p.test", ...answer(d, x.pwr.n, x.pwr.power)]], "forms-power-table")),
    check: {
      inputs: [{}, { solve: "power" }, { alpha: 0.01, alternative: "greater", p: 0.6 }, { solve: "power", n: 80, alternative: "less", p: 0.4 }],
      js: (x, d) => [x.pwr[d.solve]],
      r: (d) => `res$${d.solve}`,
    },
  },
  {
    id: "twoProps",
    title: true,
    fns: ["powerPropTest", "pwr2pTest", "pwr2p2nTest", "esH", "twoSampleProportionEquality"],
    inputs: [
      solve(),
      { key: "p1", label: "p1 (group 1)", kind: "num", def: 0.65 },
      { key: "p2", label: "p2 (group 2)", kind: "num", def: 0.85 },
      alpha(),
      power(),
      { key: "k", label: "k = n1/n2 (TrialSize)", kind: "num", def: 1, when: ifN },
      { key: "n1", label: "n1", kind: "num", def: 70, when: ifPower },
      { key: "n2", label: "n2", kind: "num", def: 70, when: ifPower },
    ],
    run: (l, d) =>
      collect(l, () => {
        const h2 = l.esH(d.p1, d.p2);
        if (ifN(d)) return { prop: l.powerPropTest({ p1: d.p1, p2: d.p2, power: d.power, sigLevel: d.alpha }), arcsine: l.pwr2pTest({ h: h2, power: d.power, sigLevel: d.alpha }), trialsize: l.twoSampleProportionEquality(d.alpha, 1 - d.power, d.p1, d.p2, d.k) };
        return { prop: d.n1 === d.n2 ? l.powerPropTest({ n: d.n1, p1: d.p1, p2: d.p2, sigLevel: d.alpha }) : null, arcsine: l.pwr2p2nTest({ h: h2, n1: d.n1, n2: d.n2, sigLevel: d.alpha }) };
      }),
    code: (d) => {
      const sl = unless(d.alpha, 0.05);
      const h2 = { js: `esH(${jsNum(d.p1)}, ${jsNum(d.p2)})`, r: `ES.h(${rNum(d.p1)}, ${rNum(d.p2)})` };
      if (ifN(d))
        return {
          rPre: ["library(pwr)", "library(TrialSize)"],
          r: `prop <- power.prop.test(${rArgs([["p1", d.p1], ["p2", d.p2], ["sig.level", sl], ["power", d.power]])})\narcsine <- pwr.2p.test(h = ${h2.r}, ${rArgs([["sig.level", sl], ["power", d.power]])})\ntrialsize <- TwoSampleProportion.Equality(${rNum(d.alpha)}, 1 - ${rNum(d.power)}, ${rNum(d.p1)}, ${rNum(d.p2)}, ${rNum(d.k)})\nc(prop$n, arcsine$n, trialsize)`,
          js: `const prop = powerPropTest(${jsOpts([["p1", d.p1], ["p2", d.p2], ["power", d.power], ["sigLevel", sl]])});\nconst arcsine = pwr2pTest(${jsOpts([["power", d.power], ["sigLevel", sl]]).replace("{ ", `{ h: ${h2.js}, `)});\nconst trialsize = twoSampleProportionEquality(${jsNum(d.alpha)}, 1 - ${jsNum(d.power)}, ${jsNum(d.p1)}, ${jsNum(d.p2)}, ${jsNum(d.k)});\n[prop.n, arcsine.n, trialsize];`,
        };
      const equal = d.n1 === d.n2;
      return {
        rPre: ["library(pwr)"],
        r: `${equal ? `prop <- power.prop.test(${rArgs([["n", d.n1], ["p1", d.p1], ["p2", d.p2], ["sig.level", sl]])})\n` : ""}arcsine <- pwr.2p2n.test(h = ${h2.r}, ${rArgs([["n1", d.n1], ["n2", d.n2], ["sig.level", sl]])})\n${equal ? "c(prop$power, arcsine$power)" : "arcsine$power"}`,
        js: `${equal ? `const prop = powerPropTest(${jsOpts([["n", d.n1], ["p1", d.p1], ["p2", d.p2], ["sigLevel", sl]])});\n` : ""}const arcsine = pwr2p2nTest(${jsOpts([["n1", d.n1], ["n2", d.n2], ["sigLevel", sl]]).replace("{ ", `{ h: ${h2.js}, `)});\n${equal ? "[prop.power, arcsine.power];" : "arcsine.power;"}`,
      };
    },
    view: (x, d) =>
      h(
        "div",
        {},
        warn(x),
        ifN(d)
          ? methods(answerHeads(d), [["stats (normal)", "power.prop.test", ...answer(d, x.prop.n)], ["pwr (arcsine)", "pwr.2p.test", ...answer(d, x.arcsine.n)], ["TrialSize (n1)", "TwoSampleProportion.Equality", ...answer(d, x.trialsize)]], "forms-power-table")
          : methods(answerHeads(d), [["stats (normal)", "power.prop.test", x.prop ? x.prop.power : t("power.equalOnly")], ["pwr (arcsine)", "pwr.2p2n.test", x.arcsine.power]], "forms-power-table"),
      ),
    check: {
      inputs: [{}, { solve: "power" }, { solve: "power", n1: 60, n2: 90 }, { k: 2, alpha: 0.01, power: 0.9 }],
      js: (x, d) => (ifN(d) ? [x.prop.n, x.arcsine.n, x.trialsize] : [...(x.prop ? [x.prop.power] : []), x.arcsine.power]),
      r: (d) => (ifN(d) ? "c(prop$n, arcsine$n, trialsize)" : d.n1 === d.n2 ? "c(prop$power, arcsine$power)" : "arcsine$power"),
    },
  },
  {
    id: "propNI",
    title: true,
    fns: ["twoSampleProportionNis", "twoSampleProportionEquivalence", "epiSsninfb"],
    inputs: [
      solve(),
      { key: "p1", label: "p1 (test treatment)", kind: "num", def: 0.85 },
      { key: "p2", label: "p2 (reference)", kind: "num", def: 0.85 },
      { key: "margin", label: "margin (positive)", kind: "num", def: 0.1 },
      { key: "k", label: "k = n1/n2 (test/reference)", kind: "num", def: 1 },
      alpha(),
      power(),
      { key: "n", label: "n (total)", kind: "num", def: 316, when: ifPower },
    ],
    run: (l, d) =>
      collect(l, () =>
        ifN(d)
          ? {
              nis: l.twoSampleProportionNis(d.alpha, 1 - d.power, d.p1, d.p2, d.k, d.p1 - d.p2, -d.margin),
              equivalence: l.twoSampleProportionEquivalence(d.alpha, 1 - d.power, d.p1, d.p2, d.k, d.p1 - d.p2, d.margin),
              epi: l.epiSsninfb(d.p1, d.p2, d.margin, { power: d.power, r: d.k, alpha: d.alpha }),
            }
          : { epi: l.epiSsninfb(d.p1, d.p2, d.margin, { n: d.n, r: d.k, alpha: d.alpha }) },
      ),
    code: (d) => {
      const a = (n) => [n(d.alpha), `1 - ${n(d.power)}`, n(d.p1), n(d.p2), n(d.k), `${n(d.p1)} - ${n(d.p2)}`];
      const epiR = `epi <- epi.ssninfb(${rArgs([["treat", d.p1], ["control", d.p2], ["delta", d.margin], ["n", ifN(d) ? NA : d.n], ["power", ifN(d) ? d.power : NA], ["r", d.k], ["nfractional", false], ["alpha", d.alpha]])})`;
      const epiJs = `const epi = epiSsninfb(${jsNum(d.p1)}, ${jsNum(d.p2)}, ${jsNum(d.margin)}, ${jsOpts([ifN(d) ? ["power", d.power] : ["n", d.n], ["r", d.k], ["alpha", d.alpha]])});`;
      if (ifN(d))
        return {
          rPre: ["library(TrialSize)", "library(epiR)"],
          r: `nis <- TwoSampleProportion.NIS(${[...a(rNum), rNum(-d.margin)].join(", ")})\nequivalence <- TwoSampleProportion.Equivalence(${[...a(rNum), rNum(d.margin)].join(", ")})\n${epiR}\nc(nis, equivalence, epi$n.total)`,
          js: `const nis = twoSampleProportionNis(${[...a(jsNum), jsNum(-d.margin)].join(", ")});\nconst equivalence = twoSampleProportionEquivalence(${[...a(jsNum), jsNum(d.margin)].join(", ")});\n${epiJs}\n[nis, equivalence, epi.nTotal];`,
        };
      return { rPre: ["library(epiR)"], r: `${epiR}\nepi$power`, js: `${epiJs}\nepi.power;` };
    },
    view: (x, d) =>
      h(
        "div",
        {},
        warn(x),
        ifN(d)
          ? methods(["method", "R", "n", "ceiling"], [["TrialSize: non-inferiority (n1)", "TwoSampleProportion.NIS", x.nis, Math.ceil(x.nis)], ["TrialSize: equivalence (n1)", "TwoSampleProportion.Equivalence", x.equivalence, Math.ceil(x.equivalence)], [t("power.epiTotal"), "epi.ssninfb", x.epi.nTotalUnrounded, x.epi.nTotal]], "forms-power-table")
          : methods(["method", "R", "power"], [["epiR", "epi.ssninfb", x.epi.power]], "forms-power-table"),
      ),
    check: {
      inputs: [{}, { solve: "power" }, { p1: 0.8, p2: 0.75, margin: 0.1, k: 2, power: 0.9 }, { solve: "power", n: 200, p1: 0.7, p2: 0.65, k: 1.5 }],
      js: (x, d) => (ifN(d) ? [x.nis, x.equivalence, x.epi.nTotal, x.epi.nTreat, x.epi.nControl] : [x.epi.power]),
      r: (d) => (ifN(d) ? "unname(c(nis, equivalence, epi$n.total, epi$n.treat, epi$n.control))" : "epi$power"),
    },
  },
];

/** The options of epiSssimpleestb other than its defaults (N 0 is no finite population) */
function propCiOpts(d) {
  return Object.fromEntries(
    [["N", d.N > 0 ? d.N : undefined], ["error", unless(d.error, "relative")], ["se", unless(d.se, 1)], ["sp", unless(d.sp, 1)], ["confLevel", unless(d.conf, 0.95)]].filter(([, v]) => v !== undefined),
  );
}

/** The headings of a form's answers: the sample size and its ceiling, or the power */
const answerHeads = (d) => (ifN(d) ? ["method", "R", "n", "ceiling"] : ["method", "R", "power"]);
/** The answer of a method: n and n rounded up, or the power */
const answer = (d, n, p) => (ifN(d) ? [n, Math.ceil(n)] : [p]);

/**
 * A form's inputs as the page reads them: the defaults with some changed (a check's inputs), less the inputs hidden by
 * the choices (the page does not read them)
 */
export function formInputs(spec, changes = {}) {
  const d = { ...Object.fromEntries(spec.inputs.map((i) => [i.key, i.def])), ...changes };
  for (const i of spec.inputs) if (i.when && !i.when(d)) delete d[i.key];
  return d;
}

/** The R code a form shows for its inputs (these forms declare no data: every input is a number or a choice) */
export function formR(spec, d) {
  const c = spec.code(d);
  return [...(c.rPre ?? []), c.r].join("\n");
}
