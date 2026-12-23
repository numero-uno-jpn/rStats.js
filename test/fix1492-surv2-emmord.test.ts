import { describe, expect, it } from "vitest";
import { clm } from "../src/models/clm.js";
import { emmeans, emmSummary } from "../src/models/emmeans.js";

const n = 60;
const g = Array.from({ length: n }, (_, i) => (i % 2 ? "u" : "v"));
const o = Array.from({ length: n }, (_, i) => 0.3 * (i % 4) - 0.2);
const y = g.map((_, i) => ["a", "b", "c"][(i * 7 + (i % 5)) % 3]!);

// An offset in the location and a constant offset in the scale: eta = (theta - x beta - o) / exp(ls)
describe("emmeans on clm with offsets and no scale coefficients", () => {
  const ls = 0.7, s = Math.exp(ls);
  const fit = clm("y ~ g + offset(o)", { y, g, o, so: g.map(() => ls) }, { scale: "~ offset(so)", levels: { y: ["a", "b", "c"] } });
  const beta = fit.beta.gv!;
  const meanO = o.reduce((a, v) => a + v, 0) / n;
  const run = (mode: string, specs: string[]) =>
    emmSummary(emmeans(fit, specs, { mode } as never)).data as unknown as { cut: string[]; g: string[]; emmean: number[] };
  it("linear.predictor divides the offset by the scale", () => {
    const t = run("linear.predictor", ["cut", "g"]);
    t.emmean.forEach((v, i) => expect(v).toBeCloseTo((fit.alpha[t.cut[i]!]! - (t.g[i] === "v" ? beta : 0) - meanO) / s, 8));
  });
  it("latent takes the scale offset too", () => {
    const t = run("latent", ["g"]);
    const thetaBar = (fit.alpha["a|b"]! + fit.alpha["b|c"]!) / 2;
    t.emmean.forEach((v, i) => expect(v).toBeCloseTo(((t.g[i] === "v" ? beta : 0) + meanO - thetaBar) / s, 8));
  });
});
