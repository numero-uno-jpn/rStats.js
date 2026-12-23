import { describe, expect, it } from "vitest";
import * as regression from "../src/entries/regression.js";
import * as mixed from "../src/entries/mixed.js";
import * as emmeans from "../src/entries/emmeans.js";
import * as plot from "../src/entries/plot.js";
import { apart, CASES, consumers, MOVES, sample } from "./fix1492-q3-origins.shared.js";

// Review 4, round 2, robustord R1, O1 to O5: every consumer of a fit of rq, clm, clmm and polr gives with x + c and
// with 1000 x what it gives with x, after the exact change of coefficients (see the shared file for the list).
const L = { ...regression, ...mixed, ...emmeans, ...plot } as unknown as Record<string, never>;
const data = sample(1, 120, 30);

describe("consumers of rq, clm, clmm and polr fits do not depend on the origin of a covariate (1.49.2)", () => {
  it.each(CASES.map((c) => [`${c.fn} ${c.formula} ${JSON.stringify(c.options ?? {})}`, c] as const))("%s", (_, c) => {
    const base = consumers(L, c, data, { shift: 0, unit: 1 });
    expect(Object.keys(base).length).toBeGreaterThan(5);
    const off: string[] = [];
    for (const move of MOVES) {
      const moved = consumers(L, c, data, move);
      for (const [name, value] of Object.entries(base)) {
        // (the vertices of resampled data that has several solutions; a scale and thresholds for each group are all but
        // one parameter too many, their iterations stop at the limit)
        if (name === "rqSummary boot") continue;
        // the double of x^2 at 45000 keeps about 1e-7 of the range; the covariance of clmm is a numerical Hessian's
        const allowed = c.fn === "clmm" ? 1e-4 : move.shift === 45000 ? 1e-5 : 1e-6;
        const e = apart(value, moved[name] ?? "missing");
        if (!(e <= allowed)) off.push(`${name}, x * ${move.unit} + ${move.shift}: ${e}`);
      }
    }
    expect(off).toEqual([]);
  }, 60000);
});
