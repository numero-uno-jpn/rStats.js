// lmer and glmer with `subset` and poly(), ns(), bs() or scale(): the bases are those of all the rows, as in R (1.51.0).
// The values of R are in test/rCode.test.ts (the cases mixed-*-subset-basis-*) and experiments/subset-basis.

import { describe, expect, it } from "vitest";
import { emmeans, emmSummary, emtrends } from "../src/entries/emmeans.js";
import { lmer, lmerPredict, ranova } from "../src/entries/mixed.js";
import { mixedCases } from "./helpers/rCodeMixedCases.js";

const n = 60;
const x = Array.from({ length: n }, (_, i) => ((i * 37) % 60) / 10);
const g = x.map((_, i) => `g${i % 6}`);
const y = x.map((v, i) => 1 + 0.5 * v - 0.05 * v * v + [0.6, -0.4, 0.2, -0.5, 0.3, -0.1][i % 6]! + (((i * 23) % 17) - 8) / 12);
const subset = x.map((v) => v > 1 && v < 5);
const kept = <T>(a: readonly T[]): T[] => a.filter((_, i) => subset[i]);
const close = (a: readonly number[], b: readonly number[], tolerance = 1e-7): void => a.forEach((v, i) => expect(Math.abs(v - b[i]!)).toBeLessThan(tolerance));

describe("subset and the bases of all the rows", () => {
  it("scale(x): the coefficients of x, on the scale of all the rows", () => {
    const mean = x.reduce((a, b) => a + b, 0) / n;
    const sd = Math.sqrt(x.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
    const plain = lmer("y ~ x + (1 | g)", { x, y, g }, { subset });
    const scaled = lmer("y ~ scale(x) + (1 | g)", { x, y, g }, { subset });
    close(scaled.fixef, [plain.fixef[0]! + mean * plain.fixef[1]!, sd * plain.fixef[1]!]);
  });

  it("poly(x, 2): another basis than that of the rows alone, the same fitted values", () => {
    const whole = lmer("y ~ poly(x, 2) + (1 | g)", { x, y, g }, { subset });
    const rows = lmer("y ~ poly(x, 2) + (1 | g)", { x: kept(x), y: kept(y), g: kept(g) });
    expect(Math.abs(whole.fixef[1]! - rows.fixef[1]!)).toBeGreaterThan(0.1);
    close(lmerPredict(whole).fit, lmerPredict(rows).fit, 1e-6);
    const newdata = { x: [2, 3.3], g: ["g1", "g2"] };
    close(lmerPredict(whole, { newdata }).fit, lmerPredict(rows, { newdata }).fit, 1e-6);
  });

  it("a missing value outside the subset: an error for poly(), as in R; left out by scale() and ns()", () => {
    const holes = x.map((v, i) => (i === subset.indexOf(false) ? NaN : v));
    expect(() => lmer("y ~ poly(x, 2) + (1 | g)", { x: holes, y, g }, { subset })).toThrow("missing values are not allowed in 'poly'");
    for (const term of ["scale(x)", "ns(x, 3)"]) expect(lmer(`y ~ ${term} + (1 | g)`, { x: holes, y, g }, { subset }).rows.length).toBe(kept(x).length);
  });

  // R 4.6.2, emmeans 2.0.4: experiments/subset-basis/emmeans.R (emmean and SE at x = 1.5, the slopes of x there or at the mean)
  it.each([
    ["y", "scale(x)", true, [5.607443826, 6.589264030, 5.306676571, 0.584625258, 0.642401395, 0.588983461], [0.111099031, 0.111099031, 0.111099031]],
    ["y", "ns(x, 3)", true, [5.471370503, 6.395319522, 5.089924233, 0.623846937, 0.711828339, 0.665131892], [0.606036835, 0.606036835, 0.606036835]],
    ["ym", "scale(x)", false, [5.669836512, 6.275705665, 5.309182863, 0.463107122, 0.468497507, 0.477569821], [0.281400792, 0.281400792, 0.281400792]],
    ["ym", "ns(x, 3)", false, [5.583709639, 6.156331450, 5.196347824, 0.511363161, 0.547711869, 0.532856961], [0.488544547, 0.488544547, 0.488544547]],
  ] as const)("the marginal means and trends of R: %s ~ A + %s, subset: %s", (response, term, some, means, slopes) => {
    const d = mixedCases()[0]!.frames!.d!;
    const fit = lmer(`${response} ~ A + ${term} + (1 | g) + (1 | h)`, d, some ? { subset: d.x!.map((v, i) => i > 2 && (v as number) > 0.8 && (v as number) < 3.4) } : {});
    const table = emmSummary(emmeans(fit, "A", { lmerDf: "satterthwaite", at: { x: [1.5] } })).data as Record<string, number[]>;
    close([...table.emmean!, ...table.SE!], means, 1e-6);
    close((emmSummary(emtrends(fit, "A", { var: "x", lmerDf: "satterthwaite" })).data as Record<string, number[]>)["x.trend"]!, slopes, 1e-6);
  });

  it("a refit has the bases of the fit, also when the data were changed in between; factors keep the levels of the subset", () => {
    const data = { x: x.slice(), y, g, f: x.map((v) => (v < 1 ? "low" : v < 3 ? "mid" : "top")) };
    const fit = lmer("y ~ f + ns(x, 2) + (1 | g)", data, { subset });
    expect(fit.fixefNames).toEqual(["(Intercept)", "ftop", "ns(x, 2)1", "ns(x, 2)2"]);
    const before = ranova(fit).LRT;
    data.x[subset.indexOf(false)] = 100;
    expect(ranova(fit).LRT).toEqual(before);
    expect(lmer("y ~ f + ns(x, 2) + (1 | g)", data, { subset }).fixef[2]).not.toBeCloseTo(fit.fixef[2]!, 3);
  });
});
