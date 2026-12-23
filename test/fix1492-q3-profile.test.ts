import { describe, expect, it } from "vitest";
import { clmm } from "../src/entries/mixed.js";
import { clm, clmConfint, polr } from "../src/entries/regression.js";
import { sample } from "./fix1492-q3-origins.shared.js";

// Review 4, round 2, robustord O1, O2, O5. A profile limit b of the coefficient of x^2 satisfies
// 2 (logLik(fit) - logLik(coefficient held at b)) = qchisq(.95, 1); holding is exact with an offset b x^2 about the origin
// 0 of x, where the fits are well conditioned.
const QCHISQ = 3.841458820694124;
const data = sample(3, 100, 30);
const moved = (c: number): Record<string, unknown[]> => ({ ...data, x: data.x.map((v) => v + c) });

describe("profile limits of clm far from the origin (O1, O2)", () => {
  const links = ["logit", "probit", "cloglog", "loglog", "cauchit"] as const;
  it.each(links.flatMap((link) => [undefined, "~ g", "~ x"].flatMap((scale) => [60, 100, 1000, 1990, 45000].map((c) => [link, scale, c] as const))))("link %s, scale %s, x + %d", (link, scale, c) => {
    const o = { link, ...(scale === undefined ? {} : { scale }) };
    const fit = clm("y ~ x + I(x^2)", moved(c) as never, o);
    // (with x in the scale the coefficients are in the units of the scale at x = 0: those of the other origin differ by a
    // factor exp(c zeta) that is not known; the limits of the scale's coefficient are compared instead)
    if (scale === "~ x") {
      const at = (d: unknown, f = clm("y ~ x + I(x^2)", d as never, o)): number[] => clmConfint(f, { parm: "sca.x" }).values[0]!;
      const want = at(data), got = at(moved(c));
      got.forEach((v, i) => expect(Math.abs(v / want[i]! - 1)).toBeLessThan(1e-5));
      return;
    }
    const limits = clmConfint(fit, { parm: "I(x^2)" }).values[0]!;
    for (const b of limits) {
      const held = clm("y ~ x + offset(o)", { ...data, o: data.x.map((v) => b * v * v) } as never, o);
      expect(Math.abs(2 * (fit.logLik - held.logLik) - QCHISQ)).toBeLessThan(2e-4);
    }
  }, 30000);
});

describe("columns that only the origin makes nearly parallel (O5)", () => {
  // 60 dates within 20 days about 45000: x^2 is 1e-9 of its size away from a line, which its doubles hold exactly
  const d = sample(5, 100, 20), days = { ...d, x: d.x.map((v) => v + 45000) };
  it("clm and polr keep x^2 of dates, with the coefficient and the likelihood of the days counted from 0", () => {
    for (const fit of [clm, polr] as ((f: string, d: never) => { logLik: number })[]) {
      const near = fit("y ~ x + I(x^2)", d as never), far = fit("y ~ x + I(x^2)", days as never);
      expect(Math.abs(far.logLik - near.logLik)).toBeLessThan(1e-7);
    }
    const near = clm("y ~ x + I(x^2)", d as never), far = clm("y ~ x + I(x^2)", days as never);
    expect(Math.abs(far.beta["I(x^2)"]! / near.beta["I(x^2)"]! - 1)).toBeLessThan(1e-5);
  });
  it("clmm keeps it", () => {
    const near = clmm("y ~ x + I(x^2) + (1|s)", d as never), far = clmm("y ~ x + I(x^2) + (1|s)", days as never);
    expect(Math.abs(far.beta["I(x^2)"]! / near.beta["I(x^2)"]! - 1)).toBeLessThan(1e-4);
  });
  it("a column too near the rounding of its doubles is dropped with a warning", () => {
    // (what x^2 adds to a line is 3e-13 of the size of x^2 there)
    const lost = { ...d, x: d.x.map((v) => v + 1e7) };
    expect(clm("y ~ x + I(x^2)", lost as never).warnings).toContain("design is column rank deficient so dropping 1 coef");
  });
});
