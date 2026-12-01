// The examples of the analysis guide's third chapter (docs/guide/03-ordinal-responses.md and its Japanese version,
// 1.25.0) against R (test/fixtures/guide03.json from oracle/guide03.R): every number the chapter shows.
//
// Tolerances: clm's values to 1e-7 or better; clmm's where R's optimiser and its inner Newton stop, 1e-6 to 5e-5 off
// (observed), compared to 1e-5 to 2e-4.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { DataFrame } from "../src/index.js";
import { clm, clmAnova, clmConfint, clmNominalTest, clmPredict, clmScaleTest, clmSummary } from "../src/entries/regression.js";
import { clmm, clmmSummary } from "../src/entries/mixed.js";
import { emmeans, emmSummary, pairs } from "../src/entries/emmeans.js";
import { ordinalProbData } from "../src/entries/plot.js";

const r = JSON.parse(readFileSync(new URL("./fixtures/guide03.json", import.meta.url), "utf8")) as Record<string, any>;
/** R's data frame (written by rows) as columns */
const wine = Object.fromEntries(Object.keys(r.wine[0]).map((k) => [k, r.wine.map((x: Record<string, unknown>) => x[k])])) as DataFrame;
const levels = { rating: ["1", "2", "3", "4", "5"] };
const num = (v: unknown): number => (v === "NA" ? NaN : v === "Inf" ? Infinity : Number(v));
const close = (a: readonly number[], b: readonly unknown[], tol: number): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => {
    const e = num(b[i]);
    if (Number.isNaN(e)) expect(v).toBeNaN();
    else expect(Math.abs(v - e) / Math.max(1, Math.abs(e)), `[${i}] ${v} vs ${e}`).toBeLessThan(tol);
  });
};
const tableRows = (t: Record<string, unknown[]>, cols: string[]): unknown[] => t[cols[0]!]!.flatMap((_, i) => cols.map((c) => t[c]![i]));

describe("analysis guide 3: ordinal responses", () => {
  const fit = clm("rating ~ temp + contact", wine, { levels });
  it("1. the proportional odds model", () => {
    expect(fit.coefNames).toEqual(r.names);
    close(fit.coefficients, r.coef, 1e-12);
    close(clmSummary(fit).values.flat(), r.summary.flat(), 1e-11);
    expect(Math.abs(fit.logLik - r.logLik)).toBeLessThan(1e-11);
    close(Object.values(fit.beta).map(Math.exp), r.oddsRatios, 1e-12);
    close(clmConfint(fit).values.flat(), r.confint.flat(), 3e-5);
  });
  it("2. the proportional odds assumption", () => {
    const cols = ["Df", "logLik", "AIC", "LRT", "Pr(>Chi)"];
    close(clmNominalTest(fit).values.flat(), tableRows(r.nominalTest, cols), 1e-7);
    close(clmScaleTest(fit).values.flat(), tableRows(r.scaleTest, cols), 1e-7);
    const nom = clm("rating ~ temp", wine, { levels, nominal: "~ contact" });
    close(nom.Theta.values.flat(), r.nomTheta.flat(), 1e-11);
    close(clmAnova(fit, nom).values.flat(), tableRows(r.anovaNom, ["no.par", "AIC", "logLik", "LR.stat", "df", "Pr(>Chisq)"]), 1e-9);
  });
  it("3. the probabilities of the categories", () => {
    close((clmPredict(fit, { newdata: { temp: ["cold", "warm"], contact: ["no", "no"] } }).fit as number[][]).flat(), r.prob.flat(), 1e-11);
    const same = (s: ReturnType<typeof emmSummary>, rows: Record<string, unknown>[]): void => {
      for (const c of Object.keys(rows[0]!)) {
        rows.forEach((row, i) => {
          const e = row[c];
          if (typeof e === "number") expect(Math.abs(Number(s.data[c]![i]) - e) / Math.max(1, Math.abs(e)), `${c}[${i}]`).toBeLessThan(1e-10);
          else if (e === "Inf") expect(s.data[c]![i]).toBe(Infinity);
          else expect(String(s.data[c]![i])).toBe(String(e));
        });
      }
    };
    same(emmSummary(emmeans(fit, "rating", { by: "temp", mode: "prob" })), r.emmProb);
    same(emmSummary(emmeans(fit, "temp", { mode: "mean.class" })), r.emmMean);
    same(emmSummary(emmeans(fit, "temp", { mode: "exc.prob", at: { cut: ["3|4"] } })), r.exc);
    same(emmSummary(pairs(emmeans(fit, "temp"))), r.pairsLatent);
    const d = ordinalProbData(fit, "temp");
    expect(d.layers.curves.length).toBe(10);
    close(d.layers.curves.slice(0, 5).map((x) => x.prob), r.prob[0], 1e-11);
  });
  it("4. judges as random effects (R's clmm stops near 1e-5)", () => {
    const mm = clmm("rating ~ temp + contact + (1 | judge)", wine, { levels });
    close(mm.coefficients, r.mmCoef, 2e-5);
    expect(Math.abs(mm.stDev[0]! - r.mmSd)).toBeLessThan(1e-5);
    // (R's default logLik is 3.5e-6 too high: its inner Newton stops at |g| < 1e-4, log 8.1)
    expect(Math.abs(mm.logLik - r.mmLogLik)).toBeLessThan(1e-5);
    close(clmmSummary(mm).values.flat(), r.mmSummary.flat(), 2e-4);
    const a = clmAnova(clm("rating ~ temp + contact", wine, { levels }), mm);
    close(a.values[1]!.slice(3), [r.anovaMixed["LR.stat"][1], 1, r.anovaMixed["Pr(>Chisq)"][1]], 1e-5);
    close(mm.ranef[0]!.values.flat(), r.mmRanef.flat(), 2e-5);
    const e = emmSummary(emmeans(mm, "temp", { mode: "mean.class" }));
    close(e.data["mean.class"]!.map(Number), r.mmEmm.map((x: any) => x["mean.class"]), 2e-5);
  });
});
