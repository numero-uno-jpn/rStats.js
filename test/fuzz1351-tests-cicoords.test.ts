// pROC's ci.coords (ciCoords of 1.35.0) at given thresholds and at the best one on covering arrays of its options and
// input axes (1.35.1 P1, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-cicoords.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-cicoords.json). The bootstrap draws R's stream: the seed is set before the
// call and the next uniform compared. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { ciCoords, coords, roc, type CiCoordsOptions, type CiCoordsRet } from "../src/entries/tests.js";
import { quantile } from "../src/index.js";
import { drawIndices, observations } from "../src/htest/rocTest.js";
import { runif, setSeed } from "../src/entries/distributions.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-tests-cicoords";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;
const retName = (r: string): CiCoordsRet => (r === "closest.topleft" ? "closestTopleft" : (r as CiCoordsRet));
const rName = (r: string): string => (r === "closestTopleft" ? "closest.topleft" : r);
const strs = (v: unknown): string[] => [v].flat() as string[];

const CALLS: Record<string, FuzzCall> = {
  "ci.coords": {
    call: (i, o) => {
      const { ret, bestWeights, ...rest } = o as Opts;
      const options: CiCoordsOptions = {
        ...rest,
        // (the recorded strings of ret are read as numbers by camelOptions: the input has them)
        ...(ret === undefined ? {} : { ret: strs(i.ret).map(retName) }),
        ...(bestWeights === undefined ? {} : { bestWeights: nums(bestWeights) }),
      };
      const r = roc({ controls: nums(i.controls), cases: nums(i.cases) });
      setSeed(nums(i.seed)[0]!);
      const t = ciCoords(r, i.x === "best" ? "best" : nums(i.x), options);
      const next = runif(1)[0]!;
      const out: Fields = { ret: t.ret.map(rName), next, warnings: t.warnings };
      for (const k of t.ret) out[`ci.${rName(k)}`] = (t.ci[k] ?? []).flat();
      return out;
    },
  },
};

const finiteCount = (v: unknown): number => nums(v).filter((x) => !Number.isNaN(x)).length;
/**
 * R's limits of the specificity or sensitivity as the non-stratified bootstrap gives them with the replicates lacking
 * the cases kept, the coordinate from the class present (D1516): the replicates drawn as rStats.js draws them
 */
function keptOneClass(c: FuzzCase): boolean {
  const ret = strs(c.input.ret ?? []);
  if (ret.length === 0 || !ret.every((r) => r === "specificity" || r === "sensitivity")) return false;
  const controls = nums(c.input.controls).filter((v) => !Number.isNaN(v)), cases = nums(c.input.cases).filter((v) => !Number.isNaN(v));
  const curve = roc({ controls, cases }, {});
  const xs = nums(c.input.x);
  const { values, isCase } = observations(curve);
  setSeed(nums(c.input.seed)[0]!);
  const n = Number(c.opts["boot.n"]);
  const out: Record<string, number[][]> = Object.fromEntries(ret.map((r) => [r, xs.map(() => [] as number[])]));
  const below = (v: number, t: number): boolean => (curve.direction === "<" ? v < t : v > t);
  for (let b = 0; b < n; b++) {
    const idx = drawIndices(values.length);
    const co = idx.filter((i) => !isCase[i]).map((i) => values[i]!), ca = idx.filter((i) => isCase[i]).map((i) => values[i]!);
    if (co.length === 0) return false;
    xs.forEach((t, k) => {
      if (ca.length === 0) {
        out.specificity?.[k]!.push(co.filter((v) => below(v, t)).length / co.length);
        return;
      }
      const cc = coords(roc({ controls: co, cases: ca }, { direction: curve.direction }), [t], {});
      for (const r of ret) out[r]![k]!.push((cc[r as "specificity"] as number[])[0]!);
    });
  }
  return ret.every((r) => {
    const want = nums((c.r.value as Fields)[`ci.${r}`]);
    return xs.every((_, k) => quantile(out[r]![k]!.filter((v) => !Number.isNaN(v)), [0.025, 0.5, 0.975]).every((v, j) => Math.abs(v - want[3 * k + j]!) <= 1e-12));
  });
}
const KNOWN: KnownFuzz[] = [
  {
    fn: "ci.coords",
    when: (c) => c.r.error === "missing value where TRUE/FALSE needed" && c.opts["boot.stratified"] === false,
    reason: "D0501: a non-stratified resample without controls or cases: pROC stops, rStats.js leaves the replicate out with the warning \"NA value(s) produced during bootstrap were ignored.\"",
  },
  {
    fn: "ci.coords",
    when: (c) => c.r.error === undefined && c.opts["boot.stratified"] !== false && (finiteCount(c.input.controls) < 2 || finiteCount(c.input.cases) < 2),
    reason: "D0501: a stratified bootstrap needs at least two controls and two cases in rStats.js (pROC resamples a single value x >= 1 from 1, ..., x)",
  },
  {
    fn: "ci.coords",
    when: (c) => c.input.x === "best" && c.opts["best.policy"] === "omit" && c.r.warnings.includes("'drop' argument will be ignored"),
    reason: "D1068: with best.policy \"omit\" pROC misaligns the replicates (its warning \"'drop' argument will be ignored\"); rStats.js leaves the replicate out",
  },
  {
    fn: "ci.coords",
    when: (c) => c.input.x === "best" && (c.opts["best.policy"] === "random" || (c.r.error === undefined && (c.opts["best.policy"] ?? "stop") === "stop")),
    reason: "D1068: the ties of the best threshold are found exactly (pROC compares rounded criteria and can miss a tie), so \"random\" can draw another threshold and \"stop\" can stop where pROC sees one best threshold",
  },
  {
    fn: "ci.coords",
    when: (c) => c.input.x === "best" && c.opts["best.policy"] === "omit" && c.opts["best.weights"] !== undefined && c.r.error === undefined && c.r.warnings.length === 0,
    reason: "D0138, D1068: with best.weights c(2, 0.8), r = 1/8, a replicate has two best thresholds, left out with the warning; pROC's rounded criterion misses the tie (1.52.2: the weights are read as decimals)",
  },
  {
    fn: "ci.coords",
    when: (c) => c.input.x !== "best" && c.opts["best.method"] === "nearest",
    reason: "D0401 (NEW-cicoords-2, design, D0401's rule): an unknown bestMethod is an error also at given thresholds, where pROC ignores it",
  },
  {
    fn: "ci.coords",
    when: (c) => c.input.x !== "best" && c.opts["boot.stratified"] === false && c.r.error === undefined && c.r.warnings.length === 0 && keptOneClass(c),
    reason: "D1516 (design-choice; was UNRESOLVED-cicoords-1): given thresholds, a non-stratified bootstrap with replicates lacking the cases: pROC keeps them silently with the coordinates the controls define (and stops on a replicate lacking the controls: experiments/w147/w3/15-cicoords-oneclass.R); rStats.js's replicates are ROC curves of both classes, the others left out with its warning (checked: R's limits are those of the replicates with the specificity of the controls alone kept)",
  },
];

describe("fuzz1351-tests-cicoords: ci.coords on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
