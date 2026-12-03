// ciCoords (bootstrap intervals of coordinates, 1.35.0) against pROC's ci.coords with input "threshold"
// (oracle/cicoords.R, oracle/roc-behaviour.md section "1.35.0"): every limit and median within 1e-13 of R's (the
// coordinates are exact ratios of counts here, R's are rounded from proportions), the random stream after the call
// (next), R's warnings and the "best" policy's error.
import { describe, expect, it } from "vitest";
import { ciCoords, roc, runif, setSeed, type CiCoordsOptions, type CiCoordsRet } from "../src/index.js";
import { loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";

const fixture = loadAnovaFixture("ciCoords");
const nums = (v: unknown): number[] => (Array.isArray(v) ? v.map((x) => num(x as string)) : [num(v as string)]);
const retName = (r: string): CiCoordsRet => (r === "closest.topleft" ? "closestTopleft" : (r as CiCoordsRet));

export function ciCoordsCase(a: Record<string, unknown>): { run: () => ReturnType<typeof ciCoords>; next: () => number } {
  const r = roc({ controls: nums(a.controls), cases: nums(a.cases) });
  const options: CiCoordsOptions = {
    ...(a.ret === undefined ? {} : { ret: (Array.isArray(a.ret) ? (a.ret as string[]) : [a.ret as string]).map(retName) }),
    ...(a.bestMethod === undefined ? {} : { bestMethod: a.bestMethod as string }),
    ...(a.bestWeights === undefined ? {} : { bestWeights: nums(a.bestWeights) }),
    ...(a.bestPolicy === undefined ? {} : { bestPolicy: a.bestPolicy as string }),
    ...(a.confLevel === undefined ? {} : { confLevel: num(a.confLevel as string) }),
    ...(a.bootN === undefined ? {} : { bootN: num(a.bootN as string) }),
    ...(a.bootStratified === undefined ? {} : { bootStratified: a.bootStratified as boolean }),
  };
  const x = a.x === "best" ? "best" : nums(a.x);
  return {
    run: () => {
      setSeed(num(a.seed as string));
      return ciCoords(r, x, options);
    },
    next: () => runif(1)[0]!,
  };
}

describe("ciCoords against R's ci.coords", () => {
  fixture.cases.forEach((c, index) => {
    const a = c.args as Record<string, unknown>;
    it(`#${index}`, () => {
      const e = c.expected as { error?: string; ret: string[]; ci: Record<string, string[][]>; next: string; warnings: string[] };
      const ref = c.reference as { ci?: Record<string, string[][]>; refCheck?: string } | undefined;
      const k = ciCoordsCase(a);
      if (e.error === "missing value where TRUE/FALSE needed") {
        // a non-stratified replicate without controls or cases: pROC stops, rStats.js leaves it out (as ciAuc)
        expect(k.run().warnings).toEqual(["NA value(s) produced during bootstrap were ignored."]);
        return;
      }
      if (e.error !== undefined) {
        expect(k.run).toThrow(e.error);
        return;
      }
      const t = k.run();
      expect(k.next()).toBe(num(e.next));
      expect(t.ret).toEqual(e.ret.map(retName));
      // the ties of the best threshold found exactly, and "omit" leaving the replicate out (NEW-diag-3): the reference
      // (the same bootstrap in R with exact counts, which reproduces pROC where pROC finds the same ties: refCheck 0)
      const source = ref?.ci ?? e.ci;
      if (ref?.ci !== undefined) {
        expect(num(ref.refCheck!)).toBe(0);
        expect(t.warnings.every((m) => m === "NA value(s) produced during bootstrap were ignored.")).toBe(true);
      } else expect(t.warnings).toEqual(e.warnings);
      for (const r of e.ret) {
        const got = t.ci[retName(r)]!;
        const want = source[r]!.map(nums);
        expect(got.length).toBe(want.length);
        got.forEach((row, i) => row.forEach((v, j) => expect(Math.abs(v - want[i]![j]!), `${r}[${i}][${j}] ${v} vs ${want[i]![j]}`).toBeLessThanOrEqual(1e-13 * Math.max(1, Math.abs(want[i]![j]!)))));
      }
    });
  });
});
