// netmeta's pairwise on covering arrays of sm, incr, the form of the data and the input axes (1.35.1 P3n, the tests
// area's group A, briefs/check-1.35.1.ja.md; experiments/fuzz1351-tests-htestApw.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-tests-htestApw.json). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { pairwise } from "../src/meta/netmeta.js";
import { checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";

const EXP = "fuzz1351-tests-htestApw";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const CALLS: Record<string, FuzzCall> = {
  pairwise: {
    call: (i, o) => {
      const data: Any = { treat: [i.treat].flat(), studlab: [i.studlab].flat(), n: nums(i.n) };
      for (const k of ["event", "mean", "sd"]) if (i[k] !== undefined) data[k] = nums(i[k]);
      const p = pairwise(data, o as Any);
      return { TE: p.TE, seTE: p.seTE, treat1: p.treat1, treat2: p.treat2, studlab: p.studlab };
    },
    keepStrings: true,
  },
};

const KNOWN: KnownFuzz[] = [];

describe("fuzz1351-tests-htestApw: netmeta's pairwise on covering arrays", () => {
  it("matches R except the known differences", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
