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
// numbers comes with `tolNote`, its reason (a known difference from R, with its D number); a tolerance is relative, or
// absolute when written { abs }.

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

/**
 * The tolerance of WebPower's solved n in the R check, absolute: wp.correlation and wp.rmanova stop R's uniroot at its
 * default tolerance (about 1.22e-4 on n), rStats.js solves to the last digits (D1453). The checks' n agree to 2e-8
 * (relative) at most, but a root finder stopping anywhere within its tolerance is R's documented behaviour
 */
const WEBPOWER_TOL = { abs: 1.3e-4 };
const WEBPOWER_NOTE = "D1453: WebPower solves n with uniroot's default tolerance (about 1.22e-4 on n, absolute); rStats.js solves to the last digits";

/** The tolerance of exact2x2's power: its default errbound, an absolute error (D0663) */
const EXACT2X2_TOL = { abs: 1e-6 };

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
  {
    id: "selection",
    title: true,
    fns: ["selectionDesign"],
    inputs: [
      { key: "solve", label: "solve for", kind: "select", def: "n", options: ["n", "power"], optionI18n: "power.select" },
      { key: "p", label: "p (response rate of the other arms)", kind: "num", def: 0.2 },
      { key: "D", label: "D (the best arm's advantage)", kind: "num", def: 0.15 },
      { key: "k", label: "k (arms)", kind: "int", def: 3 },
      { key: "probability", label: "probability of selecting the best arm", kind: "num", def: 0.9, when: ifN },
      { key: "n", label: "n (per arm)", kind: "int", def: 44, when: ifPower },
    ],
    run: (l, d) => collect(l, () => ({ design: l.selectionDesign({ p: d.p, D: d.D, k: d.k, ...(ifN(d) ? { probability: d.probability } : { n: d.n }) }) })),
    code: (d) => {
      const pdk = (n) => [n(d.p), n(d.D), n(d.k)].join(", ");
      return {
        r: [
          "# R has no function for the selection design: the probability of selecting the best arm (ties broken at random),",
          "# summed over every outcome of n patients per arm",
          "correct <- function(n, p, D, k) {",
          "  x <- 0:n",
          "  fb <- dbinom(x, n, p + D)",
          "  fo <- dbinom(x, n, p)",
          "  Fo <- c(0, cumsum(fo))[seq_along(x)]",
          "  s <- 0",
          "  for (i in seq_along(x)) for (j in 0:(k - 1)) s <- s + fb[i] * choose(k - 1, j) * fo[i]^j * Fo[i]^(k - 1 - j) / (j + 1)",
          "  s",
          "}",
          ...(ifN(d) ? ["n <- 1", `while (correct(n, ${pdk(rNum)}) < ${rNum(d.probability)}) n <- n + 1`, `c(n, correct(n, ${pdk(rNum)}))`] : [`correct(${rNum(d.n)}, ${pdk(rNum)})`]),
        ].join("\n"),
        js: `const design = selectionDesign(${jsOpts([["p", d.p], ["D", d.D], ["k", d.k], ifN(d) ? ["probability", unless(d.probability, 0.9)] : ["n", d.n]])});\n${ifN(d) ? "[design.n, design.probability];" : "design.probability;"}`,
      };
    },
    view: ({ design, warnings }) => h("div", {}, warn({ warnings }), methods(["method", "n", "probability"], [[t("power.selection"), design.n, design.probability]], "forms-power-table")),
    check: {
      inputs: [{}, { solve: "power" }, { p: 0.3, D: 0.15, k: 2, probability: 0.85 }, { solve: "power", n: 20, p: 0.1, D: 0.2, k: 4 }],
      js: ({ design }, d) => (ifN(d) ? [design.n, design.probability] : [design.probability]),
      r: (d) => (ifN(d) ? `c(n, correct(n, ${rNum(d.p)}, ${rNum(d.D)}, ${rNum(d.k)}))` : `correct(${rNum(d.n)}, ${rNum(d.p)}, ${rNum(d.D)}, ${rNum(d.k)})`),
    },
  },
  {
    id: "meanCI",
    title: true,
    fns: ["epiSssimpleestc"],
    inputs: [
      { key: "xbar", label: "xbar (expected mean)", kind: "num", def: 200 },
      { key: "sigma", label: "sigma (expected standard deviation)", kind: "num", def: 30 },
      { key: "epsilon", label: "epsilon (largest error)", kind: "num", def: 10 },
      { key: "error", label: "error", kind: "select", def: "absolute", options: ["absolute", "relative"] },
      { key: "conf", label: "confidence level", kind: "num", def: 0.95 },
      { key: "N", label: "N (population size, 0 = infinite)", kind: "num", def: 278 },
    ],
    run: (l, d) => collect(l, () => ({ n: l.epiSssimpleestc(d.xbar, d.sigma, d.epsilon, meanCiOpts(d)), exact: l.epiSssimpleestc(d.xbar, d.sigma, d.epsilon, { ...meanCiOpts(d), nfractional: true }) })),
    code: (d) => {
      const o = meanCiOpts(d);
      const js = (fractional) => {
        const pairs = [...Object.entries(o), ...(fractional ? [["nfractional", true]] : [])];
        return `epiSssimpleestc(${[d.xbar, d.sigma, d.epsilon].map(jsNum).join(", ")}${pairs.length ? `, ${jsOpts(pairs)}` : ""})`;
      };
      const r = (fractional) => `epi.sssimpleestc(${rArgs([["N", d.N > 0 ? d.N : NA], ["xbar", d.xbar], ["sigma", d.sigma], ["epsilon", d.epsilon], ["error", d.error], ["nfractional", fractional], ["conf.level", d.conf]])})`;
      return {
        rPre: ["library(epiR)"],
        r: `n <- ${r(false)}\nexact <- ${r(true)}\nc(n, exact)`,
        js: `const n = ${js(false)};\nconst exact = ${js(true)};\n[n, exact];`,
      };
    },
    view: (x) => h("div", {}, warn(x), methods(["method", "R", "n", "unrounded"], [["epiR", "epi.sssimpleestc", x.n, x.exact]], "forms-power-table")),
    check: {
      inputs: [{}, { N: 0, error: "relative", epsilon: 0.05, conf: 0.99 }],
      js: (x) => [x.n, x.exact],
      r: () => "c(n, exact)",
      // without N, epiR takes N = 1e7 and rStats.js the infinite population: the unrounded sizes differ by about n / 1e7
      // (6e-6 for the 60 here), the rounded ones not (D1077)
      tol: (d) => (d.N > 0 ? 1e-8 : [1e-8, 1e-5]),
      tolNote: "D1077: without N, epiR's epi.sssimpleestc takes N = 1e7 (rStats.js an infinite population), about n / 1e7 off",
    },
  },
  {
    id: "twoMeans",
    title: true,
    fns: ["powerTTest", "pwrTTest", "pwrT2nTest", "twoSampleMeanEquality"],
    inputs: [
      solve(),
      { key: "delta", label: "delta (difference of the means)", kind: "num", def: 0.5 },
      { key: "sd", label: "sd (standard deviation)", kind: "num", def: 1 },
      alpha(),
      power(),
      { key: "k", label: "k = n1/n2 (TrialSize)", kind: "num", def: 1, when: ifN },
      { key: "n1", label: "n1", kind: "num", def: 50, when: ifPower },
      { key: "n2", label: "n2", kind: "num", def: 50, when: ifPower },
    ],
    run: (l, d) =>
      collect(l, () => {
        if (ifN(d)) return { t: l.powerTTest({ delta: d.delta, sd: d.sd, power: d.power, sigLevel: d.alpha }), cohen: l.pwrTTest({ d: d.delta / d.sd, power: d.power, sigLevel: d.alpha }), trialsize: l.twoSampleMeanEquality(d.alpha, 1 - d.power, d.sd, d.k, d.delta) };
        return { t: d.n1 === d.n2 ? l.powerTTest({ n: d.n1, delta: d.delta, sd: d.sd, sigLevel: d.alpha }) : null, cohen: l.pwrT2nTest({ n1: d.n1, n2: d.n2, d: d.delta / d.sd, sigLevel: d.alpha }) };
      }),
    code: (d) => {
      const sl = unless(d.alpha, 0.05);
      const es = (n) => `${n(d.delta)} / ${n(d.sd)}`;
      if (ifN(d))
        return {
          rPre: ["library(pwr)", "library(TrialSize)"],
          r: `ttest <- power.t.test(${rArgs([["delta", d.delta], ["sd", d.sd], ["sig.level", sl], ["power", d.power]])})\ncohen <- pwr.t.test(d = ${es(rNum)}, ${rArgs([["sig.level", sl], ["power", d.power]])})\ntrialsize <- TwoSampleMean.Equality(${rNum(d.alpha)}, 1 - ${rNum(d.power)}, ${rNum(d.sd)}, ${rNum(d.k)}, ${rNum(d.delta)})\nc(ttest$n, cohen$n, trialsize)`,
          js: `const ttest = powerTTest(${jsOpts([["delta", d.delta], ["sd", d.sd], ["power", d.power], ["sigLevel", sl]])});\nconst cohen = pwrTTest(${jsOpts([["power", d.power], ["sigLevel", sl]]).replace("{ ", `{ d: ${es(jsNum)}, `)});\nconst trialsize = twoSampleMeanEquality(${jsNum(d.alpha)}, 1 - ${jsNum(d.power)}, ${jsNum(d.sd)}, ${jsNum(d.k)}, ${jsNum(d.delta)});\n[ttest.n, cohen.n, trialsize];`,
        };
      const equal = d.n1 === d.n2;
      return {
        rPre: ["library(pwr)"],
        r: `${equal ? `ttest <- power.t.test(${rArgs([["n", d.n1], ["delta", d.delta], ["sd", d.sd], ["sig.level", sl]])})\n` : ""}cohen <- pwr.t2n.test(${rArgs([["n1", d.n1], ["n2", d.n2]])}, d = ${es(rNum)}${sl === undefined ? "" : `, sig.level = ${rNum(sl)}`})\n${equal ? "c(ttest$power, cohen$power)" : "cohen$power"}`,
        js: `${equal ? `const ttest = powerTTest(${jsOpts([["n", d.n1], ["delta", d.delta], ["sd", d.sd], ["sigLevel", sl]])});\n` : ""}const cohen = pwrT2nTest(${jsOpts([["n1", d.n1], ["n2", d.n2], ["sigLevel", sl]]).replace(/ }$/, `, d: ${es(jsNum)} }`)});\n${equal ? "[ttest.power, cohen.power];" : "cohen.power;"}`,
      };
    },
    view: (x, d) =>
      h(
        "div",
        {},
        warn(x),
        ifN(d)
          ? methods(answerHeads(d), [["stats (noncentral t)", "power.t.test", ...answer(d, x.t.n)], ["pwr (Cohen's d)", "pwr.t.test", ...answer(d, x.cohen.n)], ["TrialSize (n1, normal)", "TwoSampleMean.Equality", ...answer(d, x.trialsize)]], "forms-power-table")
          : methods(answerHeads(d), [["stats (noncentral t)", "power.t.test", x.t ? x.t.power : t("power.equalOnly")], ["pwr (Cohen's d)", "pwr.t2n.test", x.cohen.power]], "forms-power-table"),
      ),
    check: {
      inputs: [{}, { solve: "power" }, { solve: "power", n1: 40, n2: 60, alpha: 0.01 }, { k: 2 }, { delta: 3, sd: 8, alpha: 0.01, power: 0.9 }],
      js: (x, d) => (ifN(d) ? [x.t.n, x.cohen.n, x.trialsize] : [...(x.t ? [x.t.power] : []), x.cohen.power]),
      r: (d) => (ifN(d) ? "c(ttest$n, cohen$n, trialsize)" : d.n1 === d.n2 ? "c(ttest$power, cohen$power)" : "cohen$power"),
    },
  },
  {
    id: "meanNI",
    title: true,
    fns: ["twoSampleMeanNis", "twoSampleMeanEquivalence"],
    inputs: [
      { key: "sigma", label: "sigma (standard deviation)", kind: "num", def: 1 },
      { key: "diff", label: "true difference (TrialSize's margin)", kind: "num", def: 0 },
      { key: "margin", label: "margin (positive)", kind: "num", def: 0.3 },
      { key: "k", label: "k = n1/n2 (TrialSize)", kind: "num", def: 1 },
      alpha(),
      { key: "power", label: "power (1 − beta)", kind: "num", def: 0.8 },
    ],
    run: (l, d) => collect(l, () => ({ nis: l.twoSampleMeanNis(d.alpha, 1 - d.power, d.sigma, d.k, -d.margin, d.diff), equivalence: l.twoSampleMeanEquivalence(d.alpha, 1 - d.power, d.sigma, d.k, d.margin, d.diff) })),
    code: (d) => {
      const a = (n, m) => [n(d.alpha), `1 - ${n(d.power)}`, n(d.sigma), n(d.k), n(m), n(d.diff)].join(", ");
      return {
        rPre: ["library(TrialSize)"],
        r: `nis <- TwoSampleMean.NIS(${a(rNum, -d.margin)})\nequivalence <- TwoSampleMean.Equivalence(${a(rNum, d.margin)})\nc(nis, equivalence)`,
        js: `const nis = twoSampleMeanNis(${a(jsNum, -d.margin)});\nconst equivalence = twoSampleMeanEquivalence(${a(jsNum, d.margin)});\n[nis, equivalence];`,
      };
    },
    view: (x) => h("div", {}, warn(x), methods(["method", "R", "n", "ceiling"], [["TrialSize: non-inferiority (n1)", "TwoSampleMean.NIS", x.nis, Math.ceil(x.nis)], ["TrialSize: equivalence (n1)", "TwoSampleMean.Equivalence", x.equivalence, Math.ceil(x.equivalence)]], "forms-power-table")),
    check: {
      inputs: [{}, { diff: 0.1, margin: 0.4, k: 2, power: 0.9, sigma: 2 }],
      js: (x) => [x.nis, x.equivalence],
      r: () => "c(nis, equivalence)",
    },
  },
  {
    id: "paired",
    title: true,
    fns: ["powerTTest", "pwrTTest"],
    inputs: [
      solve(),
      { key: "delta", label: "delta (mean difference)", kind: "num", def: 0.5 },
      { key: "sd", label: "sd (of the differences)", kind: "num", def: 1 },
      alpha(),
      power(),
      { key: "n", label: "n (pairs)", kind: "num", def: 34, when: ifPower },
      { key: "alternative", label: "alternative", kind: "select", def: "two.sided", options: ["two.sided", "one.sided"] },
    ],
    run: (l, d) =>
      collect(l, () => {
        const given = ifN(d) ? { power: d.power } : { n: d.n };
        return {
          t: l.powerTTest({ ...given, delta: d.delta, sd: d.sd, sigLevel: d.alpha, type: "paired", alternative: d.alternative }),
          cohen: l.pwrTTest({ ...given, d: d.delta / d.sd, sigLevel: d.alpha, type: "paired", alternative: pwrSide(d) }),
        };
      }),
    code: (d) => {
      const sl = unless(d.alpha, 0.05);
      const given = ifN(d) ? ["power", d.power] : ["n", d.n];
      const es = (n) => `${n(d.delta)} / ${n(d.sd)}`;
      const side = unless(d.alternative, "two.sided");
      // (pwr's one-sided test is "greater": a positive difference, as power.t.test's one.sided)
      const pside = unless(pwrSide(d), "two.sided");
      return {
        rPre: ["library(pwr)"],
        r: `ttest <- power.t.test(${rArgs([["delta", d.delta], ["sd", d.sd], given, ["sig.level", sl], ["type", "paired"], ["alternative", side]])})\ncohen <- pwr.t.test(d = ${es(rNum)}, ${rArgs([given, ["sig.level", sl], ["type", "paired"], ["alternative", pside]])})\nc(ttest$${d.solve}, cohen$${d.solve})`,
        js: `const ttest = powerTTest(${jsOpts([["delta", d.delta], ["sd", d.sd], given, ["sigLevel", sl], ["type", "paired"], ["alternative", side]])});\nconst cohen = pwrTTest(${jsOpts([given, ["sigLevel", sl], ["type", "paired"], ["alternative", pside]]).replace("{ ", `{ d: ${es(jsNum)}, `)});\n[ttest.${d.solve}, cohen.${d.solve}];`,
      };
    },
    view: (x, d) => h("div", {}, warn(x), methods(answerHeads(d), [["stats (noncentral t)", "power.t.test", ...answer(d, x.t.n, x.t.power)], ["pwr (Cohen's d)", "pwr.t.test", ...answer(d, x.cohen.n, x.cohen.power)]], "forms-power-table")),
    check: {
      inputs: [{}, { solve: "power" }, { alternative: "one.sided", delta: 0.3, alpha: 0.025 }, { solve: "power", n: 20, alternative: "one.sided", sd: 2, delta: 1.2 }],
      js: (x, d) => [x.t[d.solve], x.cohen[d.solve]],
      r: (d) => `c(ttest$${d.solve}, cohen$${d.solve})`,
    },
  },
  {
    id: "survCurves",
    title: true,
    fns: ["twoSampleSurvivalEquality", "ssizeCT", "powerCT"],
    inputs: [
      solve(),
      alpha(),
      power(),
      { key: "lam1", label: "lam1 (hazard of group 1, control)", kind: "num", def: 1, when: ifN },
      { key: "lam2", label: "lam2 (hazard of group 2, test)", kind: "num", def: 2, when: ifN },
      { key: "ttotal", label: "ttotal (length of the trial)", kind: "num", def: 3, when: ifN },
      { key: "taccrual", label: "taccrual (accrual period)", kind: "num", def: 1, when: ifN },
      { key: "gamma", label: "gamma (entry distribution, 0 = uniform)", kind: "num", def: 0, when: ifN },
      { key: "kT", label: "k = n1/n2 (TrialSize)", kind: "num", def: 1, when: ifN },
      { key: "pE", label: "pE (probability of an event, test)", kind: "num", def: 0.5 },
      { key: "pC", label: "pC (probability of an event, control)", kind: "num", def: 0.6 },
      { key: "RR", label: "RR (hazard ratio, test/control)", kind: "num", def: 0.7 },
      { key: "kF", label: "k = nE/nC (Freedman)", kind: "num", def: 1, when: ifN },
      { key: "nE", label: "nE (test)", kind: "num", def: 150, when: ifPower },
      { key: "nC", label: "nC (control)", kind: "num", def: 150, when: ifPower },
    ],
    run: (l, d) =>
      collect(l, () =>
        ifN(d)
          ? { trialsize: l.twoSampleSurvivalEquality(d.alpha, 1 - d.power, d.lam1, d.lam2, d.kT, d.ttotal, d.taccrual, d.gamma), freedman: l.ssizeCT(d.power, d.kF, d.pE, d.pC, d.RR, { alpha: d.alpha }) }
          : { freedman: l.powerCT(d.nE, d.nC, d.pE, d.pC, d.RR, { alpha: d.alpha }) },
      ),
    code: (d) => {
      const opt = d.alpha === 0.05 ? "" : `, ${jsOpts([["alpha", d.alpha]])}`;
      if (ifN(d)) {
        const ts = (n, gamma) => [n(d.alpha), `1 - ${n(d.power)}`, n(d.lam1), n(d.lam2), n(d.kT), n(d.ttotal), n(d.taccrual), n(gamma)].join(", ");
        return {
          rPre: ["library(TrialSize)", "library(powerSurvEpi)"],
          r: [
            ...(d.gamma === 0 ? ["# TrialSize gives NaN at gamma = 0 (uniform entry; its help passes a small gamma): rStats.js takes the limit"] : []),
            `trialsize <- TwoSampleSurvival.Equality(${ts(rNum, survGamma(d.gamma))})`,
            `freedman <- ssizeCT.default(${rArgs([["power", d.power], ["k", d.kF], ["pE", d.pE], ["pC", d.pC], ["RR", d.RR], ["alpha", unless(d.alpha, 0.05)]])})`,
            "c(trialsize, freedman[[1]], freedman[[2]])",
          ].join("\n"),
          js: `const trialsize = twoSampleSurvivalEquality(${ts(jsNum, d.gamma)});\nconst freedman = ssizeCT(${[d.power, d.kF, d.pE, d.pC, d.RR].map(jsNum).join(", ")}${opt});\n[trialsize, freedman.nE, freedman.nC];`,
        };
      }
      return {
        rPre: ["library(powerSurvEpi)"],
        r: `freedman <- powerCT.default(${rArgs([["nE", d.nE], ["nC", d.nC], ["pE", d.pE], ["pC", d.pC], ["RR", d.RR], ["alpha", unless(d.alpha, 0.05)]])})\nfreedman`,
        js: `const freedman = powerCT(${[d.nE, d.nC, d.pE, d.pC, d.RR].map(jsNum).join(", ")}${opt});\nfreedman;`,
      };
    },
    view: (x, d) =>
      h(
        "div",
        {},
        warn(x),
        ifN(d)
          ? methods(["method", "R", "n", "ceiling"], [["TrialSize (n2, exponential)", "TwoSampleSurvival.Equality", x.trialsize, Math.ceil(x.trialsize)], ["Freedman (nE, nC)", "ssizeCT.default", `${x.freedman.nE}, ${x.freedman.nC}`, x.freedman.nE + x.freedman.nC]], "forms-power-table")
          : methods(["method", "R", "power"], [["Freedman", "powerCT.default", x.freedman]], "forms-power-table"),
      ),
    check: {
      inputs: [{}, { solve: "power" }, { gamma: 0.5, kT: 2, kF: 2, RR: 0.6, alpha: 0.01 }, { solve: "power", nE: 200, nC: 100, pE: 0.3707, pC: 0.489 }],
      js: (x, d) => (ifN(d) ? [x.trialsize, x.freedman.nE, x.freedman.nC] : [x.freedman]),
      r: (d) => (ifN(d) ? "unname(c(trialsize, freedman[[1]], freedman[[2]]))" : "freedman"),
      // gamma = 0: R's code takes gamma = 1e-6 (D1450: TrialSize gives NaN at 0), whose value is 2.6e-9 (relative) off
      // the limit rStats.js computes: within the default tolerance
    },
  },
  {
    id: "survNI",
    title: true,
    fns: ["coxEquality", "coxNis", "coxEquivalence", "twoSampleSurvivalEquality", "twoSampleSurvivalNis", "twoSampleSurvivalEquivalence"],
    inputs: [
      { key: "hypothesis", label: "hypothesis", kind: "select", def: "noninferiority", options: ["noninferiority", "equivalence", "equality"], optionI18n: "power.hyp" },
      alpha(),
      { key: "power", label: "power (1 − beta)", kind: "num", def: 0.8 },
      { key: "hr", label: "HR (true hazard ratio, Cox)", kind: "num", def: 1 },
      { key: "p1", label: "p1 (proportion in group 1, Cox)", kind: "num", def: 0.5 },
      { key: "d", label: "d (probability of an event, Cox)", kind: "num", def: 0.8 },
      { key: "delta", label: "delta (margin of the log hazard ratio, Cox)", kind: "num", def: -0.2, when: (d) => d.hypothesis !== "equality" },
      { key: "lam1", label: "lam1 (hazard of group 1, control)", kind: "num", def: 1 },
      { key: "lam2", label: "lam2 (hazard of group 2, test)", kind: "num", def: 2 },
      { key: "ttotal", label: "ttotal (length of the trial)", kind: "num", def: 3 },
      { key: "taccrual", label: "taccrual (accrual period)", kind: "num", def: 1 },
      { key: "gamma", label: "gamma (entry distribution, 0 = uniform)", kind: "num", def: 0 },
      { key: "k", label: "k = n1/n2 (TrialSize)", kind: "num", def: 1 },
      { key: "margin", label: "margin (of lam2 − lam1, TrialSize)", kind: "num", def: 0.2, when: (d) => d.hypothesis !== "equality" },
    ],
    run: (l, d) =>
      collect(l, () => {
        const [cox, surv] = SURV_NI[d.hypothesis];
        const b = Math.log(d.hr);
        const coxArgs = [d.alpha, 1 - d.power, b, d.p1, d.d, ...(d.hypothesis === "equality" ? [] : [d.delta])];
        const survArgs = [d.alpha, 1 - d.power, d.lam1, d.lam2, d.k, d.ttotal, d.taccrual, d.gamma, ...(d.hypothesis === "equality" ? [] : [d.margin])];
        return { cox: l[cox.js](...coxArgs), trialsize: l[surv.js](...survArgs) };
      }),
    code: (d) => {
      const [cox, surv] = SURV_NI[d.hypothesis];
      const eq = d.hypothesis === "equality";
      const coxA = (n, log) => [n(d.alpha), `1 - ${n(d.power)}`, `${log}(${n(d.hr)})`, n(d.p1), n(d.d), ...(eq ? [] : [n(d.delta)])].join(", ");
      const survA = (n, gamma) => [n(d.alpha), `1 - ${n(d.power)}`, n(d.lam1), n(d.lam2), n(d.k), n(d.ttotal), n(d.taccrual), n(gamma), ...(eq ? [] : [n(d.margin)])].join(", ");
      return {
        rPre: ["library(TrialSize)"],
        r: [
          `cox <- ${cox.r}(${coxA(rNum, "log")})`,
          ...(d.gamma === 0 ? ["# TrialSize gives NaN at gamma = 0 (uniform entry; its help passes a small gamma): rStats.js takes the limit"] : []),
          `trialsize <- ${surv.r}(${survA(rNum, survGamma(d.gamma))})`,
          "c(cox, trialsize)",
        ].join("\n"),
        js: `const cox = ${cox.js}(${coxA(jsNum, "Math.log")});\nconst trialsize = ${surv.js}(${survA(jsNum, d.gamma)});\n[cox, trialsize];`,
      };
    },
    view: (x, d) => {
      const [cox, surv] = SURV_NI[d.hypothesis];
      return h("div", {}, warn(x), methods(["method", "R", "n", "ceiling"], [["Cox (total)", cox.r, x.cox, Math.ceil(x.cox)], ["TrialSize (n2, exponential)", surv.r, x.trialsize, Math.ceil(x.trialsize)]], "forms-power-table"));
    },
    check: {
      inputs: [{}, { hypothesis: "equality", hr: 2 }, { hypothesis: "equivalence", hr: 1.1, delta: 0.5, lam2: 1.2, margin: 0.5, gamma: 0.5 }, { hr: 0.8, delta: -0.3, margin: -0.2, k: 2, gamma: -0.5, power: 0.9 }],
      js: (x) => [x.cox, x.trialsize],
      r: () => "c(cox, trialsize)",
    },
  },
  {
    id: "mcnemar",
    title: true,
    fns: ["mcnemarSampleSize", "ssizePaired2x2", "powerPaired2x2"],
    inputs: [
      solve(),
      { key: "p10", label: "p10 (pairs changing one way)", kind: "num", def: 0.5 },
      { key: "p01", label: "p01 (pairs changing the other way)", kind: "num", def: 0.2 },
      alpha(),
      power(),
      { key: "n", label: "n (pairs)", kind: "int", def: 59, when: ifPower },
    ],
    run: (l, d) =>
      collect(l, () =>
        ifN(d)
          ? { trialsize: l.mcnemarSampleSize(d.alpha, 1 - d.power, d.p01 / d.p10, d.p10 + d.p01), exact: l.ssizePaired2x2(d.p10, d.p01, d.power, { sigLevel: d.alpha }) }
          : { exact: l.powerPaired2x2(d.p10, d.p01, d.n, { sigLevel: d.alpha }) },
      ),
    code: (d) => {
      const sl = unless(d.alpha, 0.05);
      const opt = sl === undefined ? "" : `, ${jsOpts([["sigLevel", sl]])}`;
      const pp = (npairs) => `powerPaired2x2(${rArgs([["pb", d.p10], ["pc", d.p01]])}, npairs = ${npairs}${sl === undefined ? "" : `, sig.level = ${rNum(sl)}`})`;
      if (ifN(d))
        return {
          rPre: ["library(TrialSize)", "library(exact2x2)"],
          r: [
            `trialsize <- McNemar.Test(${rNum(d.alpha)}, 1 - ${rNum(d.power)}, ${rNum(d.p01)} / ${rNum(d.p10)}, ${rNum(d.p10)} + ${rNum(d.p01)})`,
            "# exact2x2 has no sample size function: the smallest number of pairs whose exact power reaches the target",
            "npairs <- 1",
            `while (${pp("npairs")}$power < ${rNum(d.power)}) npairs <- npairs + 1`,
            `exact <- ${pp("npairs")}`,
            "c(trialsize, npairs, exact$power)",
          ].join("\n"),
          js: `const trialsize = mcnemarSampleSize(${jsNum(d.alpha)}, 1 - ${jsNum(d.power)}, ${jsNum(d.p01)} / ${jsNum(d.p10)}, ${jsNum(d.p10)} + ${jsNum(d.p01)});\nconst exact = ssizePaired2x2(${[d.p10, d.p01, d.power].map(jsNum).join(", ")}${opt});\n[trialsize, exact.npairs, exact.power];`,
        };
      return { rPre: ["library(exact2x2)"], r: `exact <- ${pp(rNum(d.n))}\nexact$power`, js: `const exact = powerPaired2x2(${[d.p10, d.p01, d.n].map(jsNum).join(", ")}${opt});\nexact.power;` };
    },
    view: (x, d) =>
      h(
        "div",
        {},
        warn(x),
        ifN(d)
          ? methods(["method", "R", "n", "power"], [["TrialSize (Connor 1987)", "McNemar.Test", x.trialsize, null], [t("power.exactSearch"), "powerPaired2x2", x.exact.npairs, x.exact.power]], "forms-power-table")
          : methods(["method", "R", "power"], [["exact2x2 (exact)", "powerPaired2x2", x.exact.power]], "forms-power-table"),
      ),
    check: {
      inputs: [{}, { solve: "power" }, { p10: 0.3, p01: 0.1, alpha: 0.01, power: 0.9 }, { solve: "power", n: 40, p10: 0.25, p01: 0.1, alpha: 0.1 }],
      js: (x, d) => (ifN(d) ? [x.trialsize, x.exact.npairs, x.exact.power] : [x.exact.power]),
      r: (d) => (ifN(d) ? "c(trialsize, npairs, exact$power)" : "exact$power"),
      // exact2x2's power leaves out tails of the number of discordant pairs up to errbound (1e-6); rStats.js's value is
      // within errbound of R's (D0663)
      tol: (d) => (ifN(d) ? [1e-8, 1e-8, EXACT2X2_TOL] : [EXACT2X2_TOL]),
      tolNote: "D0663: exact2x2's powerPaired2x2 leaves out tails up to its errbound (1e-6, absolute); rStats.js is within errbound of it",
    },
  },
  {
    id: "correlation",
    title: true,
    fns: ["wpCorrelation", "pwrRTest", "pwrF2Test"],
    inputs: [
      solve(),
      { key: "r", label: "r (correlation)", kind: "num", def: 0.3 },
      alpha(),
      power(),
      { key: "n", label: "n", kind: "num", def: 50, when: ifPower },
      { key: "alternative", label: "alternative", kind: "select", def: "two.sided", options: ["two.sided", "greater", "less"] },
      { key: "u", label: "u (predictors of the regression)", kind: "int", def: 3 },
      { key: "f2", label: "f2 (effect size of the regression)", kind: "num", def: 0.15 },
    ],
    run: (l, d) =>
      collect(l, () => {
        const given = ifN(d) ? { power: d.power } : { n: d.n };
        return {
          webpower: l.wpCorrelation({ ...given, r: d.r, alpha: d.alpha, alternative: d.alternative }),
          arctanh: l.pwrRTest({ ...given, r: d.r, sigLevel: d.alpha, alternative: d.alternative }),
          regression: l.pwrF2Test({ u: d.u, ...(ifN(d) ? { power: d.power } : { v: d.n - d.u - 1 }), f2: d.f2, sigLevel: d.alpha }),
        };
      }),
    code: (d) => {
      const given = ifN(d) ? ["power", d.power] : ["n", d.n];
      const side = unless(d.alternative, "two.sided");
      const sl = unless(d.alpha, 0.05);
      const v = ifN(d) ? ["power", d.power] : ["v", undefined];
      const vr = ifN(d) ? "" : `v = ${rNum(d.n)} - ${rNum(d.u)} - 1, `;
      const vj = ifN(d) ? "" : `v: ${jsNum(d.n)} - ${jsNum(d.u)} - 1, `;
      return {
        rPre: ["library(WebPower)", "library(pwr)"],
        r: [
          `webpower <- wp.correlation(${rArgs([["r", d.r], given, ["alpha", sl], ["alternative", side]])})`,
          `arctanh <- pwr.r.test(${rArgs([["r", d.r], given, ["sig.level", sl], ["alternative", side]])})`,
          `# a regression of n on u predictors: v = n - u - 1 residual degrees of freedom`,
          `regression <- pwr.f2.test(u = ${rNum(d.u)}, ${vr}${rArgs([["f2", d.f2], ["sig.level", sl], v])})`,
          ifN(d) ? "c(webpower$n, arctanh$n, regression$v)" : "c(webpower$power, arctanh$power, regression$power)",
        ].join("\n"),
        js: [
          `const webpower = wpCorrelation(${jsOpts([["r", d.r], given, ["alpha", sl], ["alternative", side]])});`,
          `const arctanh = pwrRTest(${jsOpts([["r", d.r], given, ["sigLevel", sl], ["alternative", side]])});`,
          `const regression = pwrF2Test({ u: ${jsNum(d.u)}, ${vj}${jsOpts([["f2", d.f2], ["sigLevel", sl], v]).slice(2)});`,
          ifN(d) ? "[webpower.n, arctanh.n, regression.v];" : "[webpower.power, arctanh.power, regression.power];",
        ].join("\n"),
      };
    },
    view: (x, d) =>
      h(
        "div",
        {},
        warn(x),
        ifN(d)
          ? methods(["method", "R", "n", "ceiling"], [["WebPower (correlation)", "wp.correlation", x.webpower.n, Math.ceil(x.webpower.n)], ["pwr (correlation)", "pwr.r.test", x.arctanh.n, Math.ceil(x.arctanh.n)], [t("power.regressionN"), "pwr.f2.test", x.regression.v + d.u + 1, Math.ceil(x.regression.v + d.u + 1)]], "forms-power-table")
          : methods(["method", "R", "power"], [["WebPower (correlation)", "wp.correlation", x.webpower.power], ["pwr (correlation)", "pwr.r.test", x.arctanh.power], [t("power.regression"), "pwr.f2.test", x.regression.power]], "forms-power-table"),
      ),
    check: {
      inputs: [{}, { solve: "power" }, { r: 0.5, alternative: "greater", u: 2, f2: 0.35, alpha: 0.01 }, { solve: "power", n: 30, r: -0.4, alternative: "less", u: 5, f2: 0.4 }],
      js: (x, d) => (ifN(d) ? [x.webpower.n, x.arctanh.n, x.regression.v] : [x.webpower.power, x.arctanh.power, x.regression.power]),
      r: (d) => (ifN(d) ? "c(webpower$n, arctanh$n, regression$v)" : "c(webpower$power, arctanh$power, regression$power)"),
      // WebPower solves n with R's uniroot at its default tolerance, rStats.js to the last digits (D1453)
      tol: (d) => (ifN(d) ? [WEBPOWER_TOL, 1e-8, 1e-8] : 1e-8),
      tolNote: WEBPOWER_NOTE,
    },
  },
  {
    id: "anova",
    title: true,
    fns: ["powerAnovaTest", "pwrAnovaTest", "wpRmanova"],
    inputs: [
      solve(),
      alpha(),
      power(),
      { key: "groups", label: "groups (one-way)", kind: "int", def: 4 },
      { key: "between", label: "between.var (variance of the group means)", kind: "num", def: 1 },
      { key: "within", label: "within.var (variance within the groups)", kind: "num", def: 3 },
      { key: "n", label: "n (per group, one-way)", kind: "num", def: 12, when: ifPower },
      { key: "ng", label: "ng (groups, repeated measures)", kind: "int", def: 1 },
      { key: "nm", label: "nm (measurements)", kind: "int", def: 4 },
      { key: "f", label: "f (effect size, repeated measures)", kind: "num", def: 0.25 },
      { key: "nscor", label: "nscor (nonsphericity correction)", kind: "num", def: 0.8 },
      { key: "type", label: "effect (repeated measures)", kind: "select", def: 1, options: [0, 1, 2], optionI18n: "power.rmtype" },
      { key: "nrm", label: "n (total, repeated measures)", kind: "num", def: 206, when: ifPower },
    ],
    run: (l, d) =>
      collect(l, () => {
        const given = ifN(d) ? { power: d.power } : { n: d.n };
        return {
          oneway: l.powerAnovaTest({ groups: d.groups, ...given, betweenVar: d.between, withinVar: d.within, sigLevel: d.alpha }),
          cohen: l.pwrAnovaTest({ k: d.groups, ...given, f: Math.sqrt(((d.groups - 1) / d.groups) * (d.between / d.within)), sigLevel: d.alpha }),
          rmanova: l.wpRmanova({ ...(ifN(d) ? { power: d.power } : { n: d.nrm }), ng: d.ng, nm: d.nm, f: d.f, nscor: d.nscor, alpha: d.alpha, type: d.type }),
        };
      }),
    code: (d) => {
      const given = ifN(d) ? ["power", d.power] : ["n", d.n];
      const sl = unless(d.alpha, 0.05);
      const f = (n, sqrt) => `${sqrt}((${n(d.groups)} - 1) / ${n(d.groups)} * (${n(d.between)} / ${n(d.within)}))`;
      const rmGiven = ifN(d) ? ["power", d.power] : ["n", d.nrm];
      return {
        rPre: ["library(pwr)", "library(WebPower)"],
        r: [
          `oneway <- power.anova.test(${rArgs([["groups", d.groups], given, ["between.var", d.between], ["within.var", d.within], ["sig.level", sl]])})`,
          "# Cohen's f of the same design",
          `cohen <- pwr.anova.test(k = ${rNum(d.groups)}, ${rArgs([given])}, f = ${f(rNum, "sqrt")}${sl === undefined ? "" : `, sig.level = ${rNum(sl)}`})`,
          `rmanova <- wp.rmanova(${rArgs([rmGiven, ["ng", d.ng], ["nm", d.nm], ["f", d.f], ["nscor", d.nscor], ["alpha", sl], ["type", d.type]])})`,
          `c(oneway$${d.solve}, cohen$${d.solve}, rmanova$${d.solve})`,
        ].join("\n"),
        js: [
          `const oneway = powerAnovaTest(${jsOpts([["groups", d.groups], given, ["betweenVar", d.between], ["withinVar", d.within], ["sigLevel", sl]])});`,
          "// Cohen's f of the same design",
          `const cohen = pwrAnovaTest({ k: ${jsNum(d.groups)}, ${given[0]}: ${jsNum(given[1])}, f: ${f(jsNum, "Math.sqrt")}${sl === undefined ? "" : `, sigLevel: ${jsNum(sl)}`} });`,
          `const rmanova = wpRmanova(${jsOpts([rmGiven, ["ng", d.ng], ["nm", d.nm], ["f", d.f], ["nscor", d.nscor], ["alpha", sl], ["type", d.type]])});`,
          `[oneway.${d.solve}, cohen.${d.solve}, rmanova.${d.solve}];`,
        ].join("\n"),
      };
    },
    view: (x, d) =>
      h(
        "div",
        {},
        warn(x),
        methods(answerHeads(d), [
          ["stats (one-way, n per group)", "power.anova.test", ...answer(d, x.oneway.n, x.oneway.power)],
          ["pwr (one-way, n per group)", "pwr.anova.test", ...answer(d, x.cohen.n, x.cohen.power)],
          ["WebPower (repeated measures, total)", "wp.rmanova", ...answer(d, x.rmanova.n, x.rmanova.power)],
        ], "forms-power-table"),
      ),
    check: {
      inputs: [{}, { solve: "power" }, { groups: 3, between: 0.5, within: 2, ng: 2, nm: 3, f: 0.3, nscor: 1, type: 2, alpha: 0.01 }, { solve: "power", n: 20, nrm: 60, ng: 3, nm: 4, f: 0.36, nscor: 0.7, type: 0 }],
      js: (x, d) => [x.oneway[d.solve], x.cohen[d.solve], x.rmanova[d.solve]],
      r: (d) => `c(oneway$${d.solve}, cohen$${d.solve}, rmanova$${d.solve})`,
      // WebPower solves n with R's uniroot at its default tolerance, rStats.js to the last digits (D1453)
      tol: (d) => (ifN(d) ? [1e-8, 1e-8, WEBPOWER_TOL] : 1e-8),
      tolNote: WEBPOWER_NOTE,
    },
  },
];

/** The options of epiSssimpleestb other than its defaults (N 0 is no finite population) */
function propCiOpts(d) {
  return Object.fromEntries(
    [["N", d.N > 0 ? d.N : undefined], ["error", unless(d.error, "relative")], ["se", unless(d.se, 1)], ["sp", unless(d.sp, 1)], ["confLevel", unless(d.conf, 0.95)]].filter(([, v]) => v !== undefined),
  );
}

/** The options of epiSssimpleestc other than its defaults (N 0 is no finite population) */
function meanCiOpts(d) {
  return Object.fromEntries([["N", d.N > 0 ? d.N : undefined], ["error", unless(d.error, "relative")], ["confLevel", unless(d.conf, 0.95)]].filter(([, v]) => v !== undefined));
}

/** pwr's alternative for power.t.test's: pwr's one-sided test of a positive difference is "greater" */
const pwrSide = (d) => (d.alternative === "one.sided" ? "greater" : "two.sided");

/**
 * TrialSize's survival functions give NaN at gamma = 0, which their help calls uniform entry (D1450); rStats.js takes
 * the limit. The R code passes a small gamma instead, as the help does: 1e-6 is 2.6e-9 (relative) off the limit, within
 * the default tolerance of the R check
 */
const survGamma = (gamma) => (gamma === 0 ? 1e-6 : gamma);

/** The functions of each hypothesis of the survNI form: Cox's model and exponential survival (TrialSize) */
const SURV_NI = {
  equality: [{ js: "coxEquality", r: "Cox.Equality" }, { js: "twoSampleSurvivalEquality", r: "TwoSampleSurvival.Equality" }],
  noninferiority: [{ js: "coxNis", r: "Cox.NIS" }, { js: "twoSampleSurvivalNis", r: "TwoSampleSurvival.NIS" }],
  equivalence: [{ js: "coxEquivalence", r: "Cox.Equivalence" }, { js: "twoSampleSurvivalEquivalence", r: "TwoSampleSurvival.Equivalence" }],
};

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
