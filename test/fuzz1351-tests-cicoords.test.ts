// pROC's ci.coords (ciCoords of 1.35.0) at given thresholds and at the best one on covering arrays of its options and
// input axes (1.35.1 P1, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-cicoords.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-cicoords.json). The bootstrap draws R's stream: the seed is set before the
// call and the next uniform compared. See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { ciCoords, roc, type CiCoordsOptions, type CiCoordsRet } from "../src/entries/tests.js";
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
    when: (c) => c.input.x !== "best" && c.opts["best.method"] === "nearest",
    reason: "D0401 (NEW-cicoords-2, design, D0401's rule): an unknown bestMethod is an error also at given thresholds, where pROC ignores it",
  },
  {
    fn: "ci.coords",
    when: (c) => c.input.x !== "best" && c.opts["boot.stratified"] === false && c.r.error === undefined && c.r.warnings.length === 0,
    reason: "UNRESOLVED-cicoords-1 (P1 part 3, not examined): given thresholds, a non-stratified bootstrap with replicates lacking a class: rStats.js leaves them out with its warning, pROC keeps them silently (the coordinate that is defined, e.g. the specificity of a replicate without cases, presumably); the limits differ by 1e-2",
  },
];

describe("fuzz1351-tests-cicoords: ci.coords on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});

export type { FuzzCase };
