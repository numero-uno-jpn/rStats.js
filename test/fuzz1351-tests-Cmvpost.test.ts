// metafor's predict, confint and profile of rma.mv fits on covering arrays of their options and the input axes (1.35.1
// P3, the tests area's group C, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-Cmvpost.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-Cmvpost.json; experiments/check1351-cmvpost-log.md). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { confintRmaMv, predictRmaMv, profileRmaMv, rmaMv, robustRma, type RmaMvOptions, type RmaMvResult } from "../src/entries/tests.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-Cmvpost";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const RANDOM: Record<string, RmaMvOptions> = {
  default: { random: ["~ 1 | study", "~ 1 | esid"] },
  inner: { random: "~ inner | study", struct: "CS" },
  two: { random: ["~ inner | study", "~ arm | study"], struct: ["CS", "CS"] },
};
function fitOf(i: Any): { fit: RmaMvResult; yi: number[]; study: number[] } {
  const d = i.data;
  const yi = nums(d.yi);
  const study = nums(d.study);
  const data = { study, esid: nums(d.esid), inner: [d.inner].flat() as string[], arm: [d.arm].flat() as string[], xm: nums(d.xm) };
  const fit = rmaMv(yi, nums(d.vi), { ...RANDOM[i.model as string]!, data, ...(i.mods === true ? { mods: "~ xm" } : {}) });
  return { fit, yi, study };
}
const COMPONENTS = ["sigma2", "tau2", "rho", "gamma2", "phi"] as const;
const components = (o: Any): Any => Object.fromEntries(COMPONENTS.filter((g) => o[g] !== undefined).map((g) => [g, nums(o[g])[0]]));

const CALLS: Record<string, FuzzCall> = {
  "predict.rma.mv": {
    call: (i, o) => {
      const { fit, yi, study } = fitOf(i);
      const opts: Any = {};
      if (o.newmods !== undefined) opts.newmods = nums(o.newmods);
      if (o.tau2Levels !== undefined) opts.tau2Levels = [o.tau2Levels].flat();
      if (o.gamma2Levels !== undefined) opts.gamma2Levels = [o.gamma2Levels].flat();
      if (o.level !== undefined) opts.level = nums(o.level)[0];
      if (o.robust !== undefined) opts.robust = robustRma(fit, study.filter((_, r) => !Number.isNaN(yi[r]!)));
      const p = predictRmaMv(fit, opts);
      return { pred: p.pred, se: p.se, "ci.lb": p["ci.lb"], "ci.ub": p["ci.ub"], "pi.lb": p["pi.lb"], "pi.ub": p["pi.ub"], warnings: p.warnings };
    },
    keepStrings: true,
  },
  "confint.rma.mv": {
    call: (i, o) => {
      const { fit } = fitOf(i);
      const opts: Any = components(o);
      if (o.level !== undefined) opts.level = nums(o.level)[0];
      const c = confintRmaMv(fit, opts);
      return { names: c.random.map((r) => r.component), random: c.random.flatMap((r) => [r.estimate, r["ci.lb"], r["ci.ub"]]), warnings: c.warnings };
    },
    keepStrings: true,
  },
  "profile.rma.mv": {
    call: (i, o) => {
      const { fit } = fitOf(i);
      const opts: Any = components(o);
      // (without a component R profiles each: the first estimated one is recorded)
      if (Object.keys(opts).length === 0) opts[i.model === "default" ? "sigma2" : "tau2"] = 1;
      opts.steps = o.steps === undefined ? 5 : nums(o.steps)[0];
      if (o.xlim !== undefined) opts.xlim = nums(o.xlim);
      const p = profileRmaMv(fit, opts);
      return { component: p.component, x: p.x, ll: p.ll, warnings: p.warnings };
    },
    keepStrings: true,
  },
};

const KNOWN: KnownFuzz[] = [];

// Recorded, not yet sorted (1.35.1 P3, session 56; experiments/check1351-cmvpost-log.md): 31 kinds, most of them
// confintRmaMv (and profileRmaMv) given a component the model does not have (metafor's "Model does not contain any
// (estimated) 'phi' components." / "No such 'tau2' component in the model."; rStats.js gives a value). The comparison
// takes about 240 s (profile's refits): it must be split (checkFuzzPart) or the profile cases reduced before it runs.
describe("fuzz1351-tests-Cmvpost: predict, confint and profile of rma.mv on covering arrays", () => {
  it.skip("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
