// netmeta's pairwise() with sm = "RR" where arms have only events, against R (1.34.0, final;
// experiments/check134-final-pairwise-rr.R, experiments/check134-final-log.md): both arms with only events (sizes 5,
// 10 and 20, incr 0.5 and 0.1), one arm with only events, an arm without events.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pairwise } from "../src/meta/netmeta.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const R = JSON.parse(readFileSync(new URL("../experiments/check134-final-pairwise-rr.json", import.meta.url), "utf8")) as Record<string, any>;
const CASES: Record<string, [number[], number[]]> = {
  all20: [[20, 20], [20, 20]], all5: [[5, 5], [5, 5]], all_unequal: [[5, 10], [5, 10]], one_all: [[5, 3], [5, 5]],
  one_all_b: [[3, 5], [5, 5]], zero_one: [[0, 3], [5, 5]], zero_and_all: [[0, 5], [5, 5]],
};

describe("pairwise, risk ratios of arms with only events (R's TE and seTE)", () => {
  for (const [nm, [event, n]] of Object.entries(CASES)) {
    it(nm, () => {
      for (const [k, o] of [["pairwise", {}], ["pairwise_incr01", { incr: 0.1 }]] as const) {
        const p = pairwise({ treat: ["A", "B"], event, n, studlab: ["s", "s"] }, { sm: "RR", ...o });
        expect(p.TE[0]).toBeCloseTo(Number(R[nm][k].TE[0]), 14);
        expect(p.seTE[0]).toBeCloseTo(Number(R[nm][k].seTE[0]), 14);
        // (the default pairwise passes its arguments to meta's metabin: the same values)
        if (k === "pairwise") expect(R[nm].metabin.seTE).toEqual(R[nm].pairwise.seTE);
      }
    });
  }
});
