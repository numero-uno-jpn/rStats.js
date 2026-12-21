// The fixes of 1.35.1 P3 in model selection (the tests area's group B, fuzz1351-tests-Bsel), against R's values in
// experiments/check1351-bsel-probe{1,2,3}.json (the .R files beside them, x86_64 R by standard input). See
// experiments/check1351-bsel-log.md.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { glm } from "../src/models/glm.js";
import { lm } from "../src/models/lm.js";
import { add1, drop1, extractAIC, step, stepAIC } from "../src/entries/tests.js";
import { nums } from "./helpers/fuzz.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const probe = (n: number): Any => JSON.parse(readFileSync(`experiments/check1351-bsel-probe${n}.json`, "utf8"));
const p1 = probe(1);
const p2 = probe(2);
const p3 = probe(3);
const close = (a: readonly number[], e: readonly number[], digits = 9): void => {
  expect(a.length).toBe(e.length);
  a.forEach((v, i) => (Number.isNaN(e[i]!) ? expect(v).toBeNaN() : expect(v).toBeCloseTo(e[i]!, digits)));
};
const col = (v: Any): number[] => nums(v);

const d = {
  cnt: [2, 5, 1, 7, 4, 3, 6, 9, 2, 5, 8, 6, 1, 3, 7, 10],
  x1: [0.3, 1.2, -0.5, 2.1, 0.8, -0.2, 1.5, 2.4, -1.1, 0.9, 1.7, 1.1, -0.7, 0.1, 1.9, 2.6],
  x2: [1.4, -0.3, 0.6, 0.2, -1.2, 0.9, 0.4, -0.8, 1.1, -0.1, 0.7, -0.6, 0.3, 1.6, -0.9, 0.5],
  x3: [-0.4, 0.8, 1.3, -1.0, 0.2, 0.5, -0.7, 1.1, 0.0, -0.3, 0.9, 1.4, -1.2, 0.6, 0.4, -0.2],
};

describe("check1351 model-selection fixes", () => {
  it("drop1 and add1 of a glm use a given scale for the AIC column and the Chisq test, as R (they ignored it)", () => {
    const fp = glm("cnt ~ x1 + x2", d, { family: "poisson" });
    const add = glm("cnt ~ x1", d, { family: "poisson" });
    for (const s of [2, 0.5]) {
      const r = p1[`drop_p_${s}_Chisq`].value;
      const t = drop1(fp, d, { scale: s, test: "Chisq" });
      close(t.aic, col(r.AIC));
      close(t.statistic!, col(r["scaled dev."]));
      close(t.pValue!, col(r["Pr(>Chi)"]));
      expect(t.statisticName).toBe("scaled dev.");
      const ra = p1[`add_p_${s}_Chisq`].value;
      const ta = add1(add, d, { scope: "~ x1 + x2 + x3", scale: s, test: "Chisq" });
      close(ta.aic, col(ra.AIC));
      close(ta.statistic!, col(ra["scaled dev."]));
    }
    // gaussian and Gamma: the change of deviance over the scale too (probe 2)
    const fg = glm("cnt ~ x1 + x2", d, { family: "gaussian" });
    const fG = glm("cnt ~ x1 + x2", d, { family: "Gamma" });
    close(drop1(fg, d, { scale: 2, test: "Chisq" }).statistic!, col(p2.drop_g_2_Chisq.value["scaled dev."]));
    close(drop1(fG, d, { scale: 2 }).aic, col(p2.drop_G_2_none.value.AIC));
    close(add1(glm("cnt ~ x1", d, { family: "Gamma" }), d, { scope: "~ x1 + x2 + x3", scale: 2, test: "Chisq" }).aic, col(p2.add_G_2_Chisq.value.AIC));
    // the Chisq test of lm uses the scale in place of the residual variance; extractAIC of a glm ignores it
    close(drop1(lm("cnt ~ x1 + x2", d), d, { scale: 2, test: "Chisq" }).pValue!, col(p2.drop_l_2_Chisq.value["Pr(>Chi)"]));
    expect(extractAIC(glm("cnt ~ x1 + x2", d, { family: "poisson" }), { scale: 2 })[1]).toBeCloseTo(nums(p1.dev_p)[3]!, 9);
  });

  it("the F test of a binomial or poisson glm carries R's warning", () => {
    const fp = glm("cnt ~ x1 + x2", d, { family: "poisson" });
    expect(drop1(fp, d, { test: "F" }).warnings).toEqual(p1.drop_p_0_F.warnings);
    expect(add1(glm("cnt ~ x1", d, { family: "poisson" }), d, { scope: "~ x1 + x2 + x3", test: "F" }).warnings).toEqual(p1.add_p_0_F.warnings);
    close(drop1(fp, d, { test: "F", scale: 2 }).statistic!, col(p1.drop_p_2_F.value["F value"]));
  });

  it("step removes an aliased term first only when moving backward is allowed and the term is not in the lower scope", () => {
    const e = {
      y: [2.1, 5.3, 1.2, 7.4, 4.1, 3.3, 6.2, 9.1, 2.4, 5.5, 8.3, 6.1],
      x1: Array(12).fill(3),
      x2: [1.4, -0.3, 0.6, 0.2, -1.2, 0.9, 0.4, -0.8, 1.1, -0.1, 0.7, -0.6],
      x3: [-0.4, 0.8, 1.3, -1.0, 0.2, 0.5, -0.7, 1.1, 0.0, -0.3, 0.9, 1.4],
    };
    const f0 = lm("y ~ x1 + x2", e);
    const cases: [string, Any, Any][] = [
      ["fwd", f0, { direction: "forward" }],
      ["fwd_upper", f0, { direction: "forward", scope: "~ x1 + x2 + x3" }],
      ["both", f0, {}],
      ["both_lower", f0, { scope: { lower: "~ x1", upper: "~ x1 + x2 + x3" } }],
      ["back_lower", f0, { direction: "backward", scope: { lower: "~ x1" } }],
      ["back_inter", lm("y ~ x1 * x2", e), { direction: "backward" }],
      ["back_steps0", f0, { direction: "backward", steps: 0 }],
      ["back_steps1", lm("y ~ x1 + x2 + x3", e), { direction: "backward", steps: 1 }],
    ];
    for (const [name, fit, o] of cases)
      for (const g of [step, stepAIC]) {
        const r = p3[`${g === step ? "step" : "stepAIC"}_${name}`].value;
        const s = g(fit, e, o);
        expect(s.anova.step, name).toEqual([r.Step].flat());
        close(s.anova.aic, col(r.AIC));
      }
  });

  it("drop1's Chisq test keeps R's 0 for a term of no columns (its p-value NA)", () => {
    // fuzz1351-tests-Bsel case 119 (R: scaled dev. 0, Pr(>Chi) NA for the aliased x1)
    const e = { y: [3, 1, 4, 1, 5, 9, 2, 6, 5, 3], x1: Array(10).fill(2), x2: [0.5, 1.2, 0.3, 2.2, 1.7, 0.9, 1.1, 2.5, 0.2, 1.4], f: ["a", "b", "c", "a", "b", "c", "a", "b", "c", "a"] };
    const t = drop1(glm("y ~ x1 + x2 + f", e, { family: "poisson" }), e, { test: "Chisq" });
    expect(t.df[1]).toBe(0);
    expect(t.statistic![1]).toBe(0);
    expect(t.pValue![1]).toBeNaN();
  });
});
