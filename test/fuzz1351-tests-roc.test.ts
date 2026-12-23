// pROC's smooth, multiclass.roc, roc.test (Venkatraman's tests of 1.35.0 and the other methods) and
// epiR's epi.tests on covering arrays of their options and input axes (1.35.1 P1, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-tests-roc.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-tests-roc.json). The bootstraps and
// permutations draw R's stream: the seed is set before the call and the next uniform compared. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { diagnosticTests, multiclassRoc, roc, rocTest, smoothRoc, type DiagnosticMeasure } from "../src/entries/tests.js";
import { runif, setSeed } from "../src/entries/distributions.js";
import { venkatramanUnpaired } from "../src/htest/rocVenkatraman.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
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
        // (Venkatraman's parameter is boot.n alone: 1.35.1 P1 part 3, the cases that reached it)
        ...(t.parameter === undefined ? {} : { parameter: t.parameterName === "boot.n" && !t.method.startsWith("Venkatraman") ? [t.parameter as number, (t as { bootStratified?: boolean }).bootStratified === false ? 0 : 1] : (t.parameter as number) }),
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

/** Whether the case's rStats.js call throws with a message matching `re` */
function rocTestThrows(c: FuzzCase, re: RegExp): boolean {
  try {
    CALLS["roc.test"]!.call(c.input, camelOptions(c.opts));
    return false;
  } catch (e) {
    return re.test((e as Error).message);
  }
}
/** The case's rStats.js result passes `test` (false when it throws) */
function rocTestThrowsOr(c: FuzzCase, test: (t: Fields) => boolean): boolean {
  try {
    return test(CALLS["roc.test"]!.call(c.input, camelOptions(c.opts)));
  } catch {
    return false;
  }
}

/** Whether a marker of the case has two equal values */
const tiedMarker = (c: FuzzCase): boolean => {
  const i = c.input, markers = i.response !== undefined ? [nums(i.predictor1), nums(i.predictor2)] : [[...nums(i.controls1), ...nums(i.cases1)], [...nums(i.controls2), ...nums(i.cases2)]];
  return markers.some((v) => new Set(v).size < v.length);
};
const KNOWN: KnownFuzz[] = [
  {
    fn: "smooth",
    when: (c) => c.opts.method !== "density" && (c.opts.bw !== undefined || c.opts.adjust !== undefined || c.opts.kernel !== undefined),
    reason: "D0401 (NEW-roc-1, design, D0401's rule): bw, adjust or kernel with the binormal method (the default) are an error in rStats.js; pROC ignores them",
  },
  {
    fn: "epi.tests",
    when: (c) => nums(c.input.table).some((v) => !Number.isInteger(v)) || (c.opts.method === "jeffreys" && nums(c.input.table).includes(0)),
    reason: "D0502: non-integer counts are an error in rStats.js (epiR uses them); Jeffreys' interval is 0 at x = 0 and 1 at x = n (epiR: the beta quantiles there)",
  },
  // UNRESOLVED-roc-1 of P1 part 2 (missing values, constant or 1e-300 data, a negative sensitivity, partial AUCs with the
  // bootstrap and specificity methods), narrowed in part 3 to these four:
  {
    fn: "roc.test",
    when: (c) => c.r.error === undefined && nums((c.r.value as Fields).p)[0] !== nums((c.r.value as Fields).p)[0] && (c.opts.paired === false || c.input.response === undefined) && rocTestThrowsOr(c, (t) => t.statistic === 0),
    reason: "D0501: the unpaired DeLong test of two curves whose variances are both 0 (constant data, data of 1e-300 swamped by the offset) gives D = 0 and p-value 1 (one-sided 0.5); pROC NaN",
  },
  {
    fn: "roc.test",
    when: (c) => c.r.error === undefined && rocTestThrows(c, /needs at least 2 controls and 2 cases/),
    reason: "D0501: DeLong's test and the stratified bootstrap need at least two controls and two cases (here after a missing value of a small sample); pROC NA or NaN",
  },
  {
    fn: "roc.test",
    when: (c) => c.input.response === undefined && c.opts["partial.auc"] !== undefined,
    reason: "D1354 (NEW-roc-4, design): rocTest of two curves applies partialAuc (and refuses it with DeLong's test); pROC's roc.test of two roc objects re-uses each curve's own AUC (its reuse.auc = TRUE, the default: the curves were made without a partial AUC), so it tests the full AUCs (estimates 0.5 and 0.645 where the partial AUCs are 0.02 and 0.054; DeLong's test runs)",
  },
  {
    fn: "roc.test",
    when: (c) => c.r.error === undefined && rocTestThrows(c, /Partial AUC correction not defined/),
    reason: "D0501: McClish's correction of a partial AUC below the diagonal is an error (pROC: NA with its warning)",
  },
  {
    fn: "roc.test",
    when: (c) => c.opts.method === undefined && c.opts["partial.auc"] === undefined && String((c.r.value as Fields | undefined)?.method ?? "").startsWith("Bootstrap"),
    reason: "D0501: pROC switches to the bootstrap silently for curves of different directions (direction auto); rStats.js uses DeLong's test unless method is given",
  },
  {
    fn: "roc.test",
    when: (c) => c.input.response === undefined && / paired ROC/.test(String((c.r.value as Fields | undefined)?.method ?? "")),
    reason: "D0501: a curve of the { controls, cases } form is never paired with another (pROC pairs two curves of identical constant data and runs the paired Venkatraman test)",
  },
  {
    fn: "roc.test",
    // (case 185, the other one, agrees from 1.47.0: rStats.js counts its exact tie as pROC did)
    when: (c) => c.opts.method === "venkatraman" && rocTestThrowsOr(c, (t) => Math.abs((t.p as number) - nums((c.r.value as Opts).p)[0]! - 1 / Number(c.opts["boot.n"])) < 1e-12),
    reason: "D1523 (r-inaccurate; was UNRESOLVED-roc-5): Venkatraman's permutations whose E ties the observed one exactly (heavily tied data: values 0, 2e300, 4e300): rStats.js counts every such tie as at least as extreme, pROC's sums put them a bit either side (case 222: two exact ties, pROC counted one: p 0.50 for 0.52; experiments/w147/w3/c28-venk-mp.mts)",
  },
  {
    fn: "smooth",
    when: (c) => c.opts.method === "density" && (c.factors?.["@scaleTiny"] === "yes" || c.factors?.["@scaleHuge"] === "yes") && c.factors?.["@ties"] === "yes",
    reason: "D1524 (r-inaccurate; was UNRESOLVED-roc-2): density smoothing at the ends of the double range: at 1e-306 R's densities are off (its sensitivities on the data times 2^k are rStats.js's to all digits, cases 34 and 65); with values 1e8 beside 1e294 to 1e296 and n 20 the grid is coarser than the kernel and the densities there are the transform's round-off in both (case 63; experiments/w147/w3/25-smooth-density-scaled.R, 25b-density-case63.R)",
  },
  // (UNRESOLVED-roc-3, class scores with a missing value, was resolved in 1.44.3 (W3): a missing score drops its row only
  // from the curves of its column, as pROC)
  // (last, so that the entries above keep their cases)
  {
    fn: "roc.test",
    when: (c) => c.opts.method === "venkatraman" && c.r.error === undefined && tiedMarker(c),
    reason: "1.49.2 (design): Venkatraman's test with tied values: pROC ranks them in the order of the rows, so that E and p depend on that order; rStats.js cuts between the distinct values only (experiments/fix1492/J4/06-venkatraman-size.txt, test/fix1492-review-roc.test.ts)",
  },
];

describe("fuzz1351-tests-roc: smooth, multiclass.roc, roc.test and epi.tests on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
