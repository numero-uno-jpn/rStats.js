// emmeans of a multivariate lm with fewer residual degrees of freedom than responses (1.48.0 B5, D1111): manova's
// option singularResiduals fits as R's lm(cbind()) does. R's values: experiments/w148/b5/13-mlm-rank.R (.txt).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrast, emmeans, emmSummary, pairs } from "../src/entries/emmeans.js";
import { manova } from "../src/entries/multivariate.js";

const TXT = readFileSync("experiments/w148/b5/13-mlm-rank.txt", "utf8").split("\n");
const arr = (k: string): number[] => JSON.parse(TXT.find((l) => l.startsWith(`${k}: `))!.slice(k.length + 2));
const rows = JSON.parse(TXT.find((l) => l.startsWith("d: "))!.slice(3)) as Record<string, number | string>[];
const d: Record<string, (string | number)[]> = Object.fromEntries(["A", "x", "y1", "y2", "y3"].map((k) => [k, rows.map((r) => r[k]!)]));
const close = (a: readonly number[], b: readonly number[]): void => b.forEach((v, i) => expect(a[i]!).toBeCloseTo(v, 9));
describe("manova singularResiduals", () => {
  it("stops by default, as R's manova", () => {
    expect(() => manova("cbind(y1, y2, y3) ~ A", d)).toThrow(/residuals have rank/);
  });
  it("the means, standard errors and pairwise differences of R's lm(cbind())", () => {
    const fit = manova("cbind(y1, y2, y3) ~ A", d, { singularResiduals: true });
    const e = emmeans(fit, "~ A | rep.meas");
    const s = emmSummary(e).data;
    close(s.emmean as number[], arr("emmean"));
    close(s.SE as number[], arr("SE"));
    close(s.df as number[], arr("df"));
    const p = emmSummary(pairs(e)).data;
    close(p.estimate as number[], arr("pairs"));
    close(p.SE as number[], arr("pairsSE"));
    const s2 = emmSummary(emmeans(fit, "~ rep.meas")).data;
    close(s2.emmean as number[], arr("m2"));
    close(s2.SE as number[], arr("m2SE"));
    void contrast;
  });
});
