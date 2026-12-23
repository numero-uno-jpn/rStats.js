import { describe, expect, it } from "vitest";
import { clm, clmNominalTest } from "../src/models/clm.js";

const n = 60;
const x = Array.from({ length: n }, (_, i) => 1 + (i % 7));
const k = Array.from({ length: n }, (_, i) => 1 + (i % 3));
const y = x.map((v, i) => ["a", "b", "c"][(Math.floor(v / 3) + (i % 5 > 2 ? 1 : 0) + (i % 11 === 0 ? 2 : 0)) % 3]!);
const d = { y, x, k, z: x.map((v, i) => v + (i % 2)), lx: x.map(Math.log), fk: k.map(String), z2: x.map((v, i) => 2 * (v + (i % 2))) };

describe("clm with a call in nominal", () => {
  // the same model with the call's values as a column of their own
  for (const [call, column] of [["~ log(x)", "~ lx"], ["~ factor(k)", "~ fk"], ["~ I(z*2)", "~ z2"], ["~ factor(k) + log(x)", "~ fk + lx"]] as const) {
    it(call, () => {
      const a = clm("y ~ 1", d, { nominal: call, levels: { y: ["a", "b", "c"] } });
      const b = clm("y ~ 1", d, { nominal: column, levels: { y: ["a", "b", "c"] } });
      expect(a.logLik).toBeCloseTo(b.logLik, 9);
      expect(a.Theta.values.length).toBe(b.Theta.values.length);
      a.Theta.values.forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(b.Theta.values[i]![j]!, 7)));
    });
  }
  it("clmNominalTest of a term with a call", () => {
    const t = clmNominalTest(clm("y ~ x + log(z)", d, { levels: { y: ["a", "b", "c"] } }));
    expect(JSON.stringify(t.warnings ?? [])).not.toContain("not found");
  });
});
