// Autoregressive fits and simulation on covering arrays of their options and the input axes (1.35.1 P2,
// briefs/check-1.35.1.ja.md; experiments/fuzz1351-timeseries-arsim.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-timeseries-arsim.json): ar, predictAr (predict.ar) and arimaSim (arima.sim, after
// setSeed of the case's seed: R's stream). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { ar, arimaSim, predictAr } from "../src/entries/timeseries.js";
import { runif, setSeed } from "../src/entries/distributions.js";
import { setWarningHandler } from "../src/index.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-timeseries-arsim";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;

/** The fields of f's value and the warnings given through the handler while it runs (and any of its own). */
const warned = (f: () => Fields): Fields => {
  const warnings: string[] = [];
  const previous = setWarningHandler((w) => { warnings.push(...(Array.isArray(w) ? w : [String((w as { message?: string }).message ?? w)])); });
  try {
    const v = f();
    return { ...v, warnings: [...new Set([...((v.warnings as string[] | undefined) ?? []), ...warnings])] };
  } finally {
    setWarningHandler(previous);
  }
};

const CALLS: Record<string, FuzzCall> = {
  ar: {
    call: (i, o) => warned(() => {
      const r = ar(nums(i.x), o as Opts);
      return { order: r.order, ar: r.ar, varPred: r.varPred, xMean: r.xMean, aic: r.aic, resid: r.residuals, warnings: r.warnings };
    }),
  },
  "predict.ar": {
    call: (i) => warned(() => {
      const p = predictAr(ar(nums(i.x), { method: String(i.method) as Opts }), Number(i.nAhead));
      return { pred: p.pred, se: p.se };
    }),
  },
  "arima.sim": {
    call: (i, o) => warned(() => {
      const opts: Opts = { ...o };
      if (opts.randGen !== undefined) opts.randGen = (n: number) => runif(n, { min: -1, max: 1 });
      if (opts.innov !== undefined) opts.innov = nums(opts.innov);
      if (opts.startInnov !== undefined) opts.startInnov = nums(opts.startInnov);
      const m = i.model as Record<string, unknown>;
      const model: Opts = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, nums(v)]));
      setSeed(Number(i.seed));
      return { x: arimaSim(model, Number(i.n), opts) };
    }),
  },
};

// ---- the known differences ----
const series = (c: FuzzCase): number[] => nums(c.input.x).filter((v) => !Number.isNaN(v));
const exactConstant = (c: FuzzCase): boolean => { const o = series(c); return o.length > 0 && o.every((v) => v === o[0]); };
/** the series far from unit scale: above 1e100 or below 1e-3 in size */
const farScale = (c: FuzzCase): boolean => { const m = Math.max(0, ...series(c).map(Math.abs)); return m > 1e100 || m < 1e-3; };
const method = (c: FuzzCase): string => String(c.opts.method ?? c.input.method ?? "yule-walker");
const rError = (c: FuzzCase, re: RegExp): boolean => c.r.error !== undefined && re.test(c.r.error);
const rWarns = (c: FuzzCase, re: RegExp): boolean => c.r.warnings.some((w) => re.test(w));
const D0808 = "D0808: far from unit scale R's ar overflows or underflows (\"NA/NaN/Inf in foreign function call\", \"zero-variance series\" for tiny series, NaN fits, the MLE's \"non-finite value supplied by optim\"); rStats.js fits the series divided by a power of two";
const SINGULAR = "D1237 (NEW-ts-7, r-fails): ar(method = \"ols\") of degenerate series (a constant, too few values for the order): R warns \"model order: k singularities in the computation of the projection matrix ...\", gives the singular orders an AIC of Inf or fails (\"argument is not a matrix\", \"non-conformable arguments\"); rStats.js fits them without a warning";
const KNOWN: KnownFuzz[] = [
  { fn: "ar", when: (c) => farScale(c) && (c.r.error !== undefined || method(c) === "ols"), reason: D0808 },
  { fn: "ar", when: (c) => method(c) === "ols" && (rWarns(c, /singularities/) || rError(c, /not a matrix|non-conformable/)), reason: SINGULAR },
  { fn: "ar", when: (c) => method(c) === "mle" && (exactConstant(c) || nums(c.input.x).length <= 5) && rError(c, /coercible to non-negative integer|all parameters were fixed/),
    reason: "D1237 (NEW-ts-35, r-fails): ar(method = \"mle\") with order.max below 1 of a constant series or of a few values: R stops (\"argument must be coercible to non-negative integer\", \"all parameters were fixed\"); rStats.js fits the mean" },
  { fn: "ar", when: (c) => method(c) === "mle" && c.r.error === undefined, reason: "D1035: ar(method = \"mle\"): R's optimiser stops short of the maximum" },
  { fn: "predict.ar", when: (c) => farScale(c), reason: D0808 },
  { fn: "predict.ar", when: (c) => method(c) === "ols" && rWarns(c, /singularities/), reason: SINGULAR },
  { fn: "predict.ar", when: (c) => method(c) === "mle" && rWarns(c, /convergence problem/), reason: "D1035: ar(method = \"mle\"): R's optimiser stops short of the maximum (\"possible convergence problem: optim gave code = 1\" on three values)" },
  { fn: "arima.sim", when: (c) => Number(c.opts.sd) < 0 && c.opts["rand.gen"] === undefined, reason: "D1238 (NEW-ts-34): rnorm with a negative sd gives NaN in both; R warns \"NAs produced\", rStats.js's generators give no warning (the random area)" },
];

describe("fuzz1351-timeseries-arsim: autoregressive fits and simulation on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
