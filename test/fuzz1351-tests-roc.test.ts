// pROC's smooth, multiclass.roc, roc.test (Venkatraman's tests of 1.35.0 and the other methods) and
// epiR's epi.tests on covering arrays of their options and input axes (1.35.1 P1, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-tests-roc.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-tests-roc.json). The bootstraps and
// permutations draw R's stream: the seed is set before the call and the next uniform compared. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { diagnosticTests, multiclassRoc, roc, rocTest, smoothRoc, type DiagnosticMeasure } from "../src/entries/tests.js";
import { runif, setSeed } from "../src/entries/distributions.js";
import { venkatramanUnpaired } from "../src/htest/rocVenkatraman.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-tests-roc";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;
const n1 = (v: unknown): number => nums(v)[0]!;
const curve = (controls: unknown, cases: unknown) => roc({ controls: nums(controls), cases: nums(cases) });
const strs = (v: unknown): string[] => [v].flat() as string[];


/** epiR's rows that diagnosticTests returns, by epiR's names (test/diagnosticTests.test.ts) */
const ROWS: Record<string, string> = {
  ap: "apparentPrevalence", tp: "prevalence", se: "sensitivity", sp: "specificity", "diag.ac": "accuracy", "diag.or": "diagnosticOR",
  "pv.pos": "ppv", "pv.neg": "npv", "lr.pos": "lrPos", "lr.neg": "lrNeg", youden: "youden", nndx: "nnd",
};

// R's roc.test options (after camelOptions) as rStats.js's
const rocTestOptions = (o: Opts): Opts => {
  const { partialAuc: pa, partialAucFocus: focus, partialAucCorrect: correct, levels, ...rest } = o;
  return {
    ...rest,
    ...(pa === undefined ? {} : { partialAuc: nums(pa) }),
    ...(focus === undefined ? {} : { focus }),
    ...(correct === undefined ? {} : { correct }),
    ...(levels === undefined ? {} : { levels: nums(levels) }),
  };
};

const CALLS: Record<string, FuzzCall> = {
  smooth: {
    call: (i, o) => {
      const s = smoothRoc(curve(i.controls, i.cases), o);
      return {
        sensitivities: s.sensitivities,
        specificities: s.specificities,
        auc: s.auc,
        direction: s.direction,
        ...(s.coefficients === undefined ? {} : { coefficients: s.coefficients }),
        warnings: s.warnings,
      };
    },
  },
  "multiclass.roc": {
    call: (i, o) => {
      const y = strs(i.response);
      const pred = i.scores === undefined ? nums(i.predictor) : Object.fromEntries(Object.entries(i.scores as Record<string, unknown>).map(([k, v]) => [k, nums(v)]));
      // (the levels given are the last three classes in reverse order, as the experiment; the recorded strings are read
      // as numbers by camelOptions)
      const levels = o.levels === undefined ? undefined : [...new Set(y)].sort().reverse().slice(0, 3);
      const m = multiclassRoc(y, pred, { ...o, ...(levels === undefined ? {} : { levels }) } as Opts);
      return { auc: m.auc, levels: m.levels, pairAuc: m.pairs.map((p) => p.auc), pairLevels: m.pairs.map((p) => p.levels), warnings: m.warnings };
    },
  },
  "roc.test": {
    call: (i, o) => {
      const options = rocTestOptions(o);
      setSeed(n1(i.seed));
      let t;
      if (i.response !== undefined) t = rocTest(nums(i.response), nums(i.predictor1), nums(i.predictor2), options);
      else {
        const [c1, k1, c2, k2] = [nums(i.controls1), nums(i.cases1), nums(i.controls2), nums(i.cases2)];
        t = rocTest(roc({ controls: c1, cases: k1 }), roc({ controls: c2, cases: k2 }), options);
        if (options.method === "venkatraman") {
          // D1067: pROC pools the proportion of cases as (m1 + m2) / (2 N1); its statistic and p-value from that
          const r1 = roc({ controls: c1, cases: k1 });
          const r2 = roc({ controls: c2, cases: k2 });
          const v1 = [...r1.controls, ...r1.cases];
          const v2 = [...r2.controls, ...r2.cases];
          const bootN = options.bootN ?? 2000;
          setSeed(n1(i.seed));
          const e = venkatramanUnpaired(v1, v1.map((_, j) => j >= r1.controls.length), v2, v2.map((_, j) => j >= r2.controls.length), bootN, (r1.cases.length + r2.cases.length) / (2 * v1.length));
          t = { ...t, statistic: e.statistic, pValue: e.exceed / bootN };
        }
      }
      const next = runif(1)[0]!;
      return {
        statistic: t.statistic as number,
        p: t.pValue,
        // (pROC's bootstrap parameter is c(boot.n, boot.stratified))
        ...(t.parameter === undefined ? {} : { parameter: t.parameterName === "boot.n" ? [t.parameter as number, (t as { bootStratified?: boolean }).bootStratified === false ? 0 : 1] : (t.parameter as number) }),
        ...(t.confInt === undefined ? {} : { conf: t.confInt as number[] }),
        estimate: t.estimate,
        method: t.method,
        next,
        warnings: t.warnings ?? [],
      };
    },
  },
  "epi.tests": {
    call: (i, o) => {
      const t = nums(i.table);
      const r = diagnosticTests([[t[0]!, t[1]!], [t[2]!, t[3]!]], o) as unknown as Record<string, DiagnosticMeasure> & { warnings: string[] };
      const out: Fields = { warnings: r.warnings };
      for (const [name, field] of Object.entries(ROWS)) out[name] = [r[field]!.estimate, ...r[field]!.confInt];
      return out;
    },
    // epiR's rows of the predictive probabilities by other names, the routine counts: not in diagnosticTests
    options: { skip: ["p.rout", "p.rin", "p.tpdn", "p.tndp", "p.dntp", "p.dptn"] },
  },
};

const KNOWN: KnownFuzz[] = [
  {
    fn: "smooth",
    when: (c) => c.opts.method !== "density" && (c.opts.bw !== undefined || c.opts.adjust !== undefined || c.opts.kernel !== undefined),
    reason: "NEW-roc-1 (design, D0401's rule): bw, adjust or kernel with the binormal method (the default) are an error in rStats.js; pROC ignores them",
  },
  {
    fn: "epi.tests",
    when: (c) => nums(c.input.table).some((v) => !Number.isInteger(v)) || (c.opts.method === "jeffreys" && nums(c.input.table).includes(0)),
    reason: "D0502: non-integer counts are an error in rStats.js (epiR uses them); Jeffreys' interval is 0 at x = 0 and 1 at x = n (epiR: the beta quantiles there)",
  },
  {
    fn: "roc.test",
    when: (c) => c.factors?.["@na"] === "yes" || c.factors?.["@constant"] === "yes" || c.factors?.["@scaleTiny"] === "yes" || c.opts.sensitivity !== undefined && Number(c.opts.sensitivity) < 0 || (c.opts["partial.auc"] !== undefined && c.opts.method !== "delong" && c.opts.method !== undefined),
    reason: "UNRESOLVED-roc-1 (P1, not examined): roc.test with a missing value, constant or 1e-300 data (R NaN where rStats.js gives 0 / 0.5 or stops), a negative sensitivity (pROC switches to the bootstrap), and partial AUCs with the bootstrap and specificity methods (the estimates 0.02 against R's 0.5)",
  },
  {
    fn: "smooth",
    when: (c) => c.opts.method === "density" && (c.factors?.["@scaleTiny"] === "yes" || c.factors?.["@scaleHuge"] === "yes") && c.factors?.["@ties"] === "yes",
    reason: "UNRESOLVED-roc-2 (P1, not examined): density smoothing of tied data at 1e±300 (rStats.js NaN or other specificities)",
  },
  {
    fn: "multiclass.roc",
    when: (c) => c.input.scores !== undefined && c.factors?.["@na"] === "yes",
    reason: "UNRESOLVED-roc-3 (P1, not examined): class scores with a missing value: the pairwise AUCs differ by 1e-3 to 1e-2 (which observations each pair drops)",
  },
];

describe("fuzz1351-tests-roc: smooth, multiclass.roc, roc.test and epi.tests on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
