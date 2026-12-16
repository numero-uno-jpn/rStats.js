// The examples of the analysis guide's fourteenth chapter (docs/guide/14-missing-values.md and its Japanese version,
// 1.43.0) against R (test/fixtures/guide14.json from oracle/guide14.R): every number the chapter shows.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { DataFrame } from "../src/index.js";
import { kruskalTest, lm, lmRstandard, mean, naResid, tTest } from "../src/index.js";
import { format, localeJa } from "../src/entries/format.js";

const r = JSON.parse(readFileSync(new URL("./fixtures/guide14.json", import.meta.url), "utf8")) as Record<string, any>;
const num = (v: unknown): number => (v === "NA" ? NaN : v === "Inf" ? Infinity : Number(v));
/** R's data frame (written by rows; NA as "NA") as columns of numbers, NaN for a missing value */
const aq = Object.fromEntries(Object.keys(r.airquality[0]).map((k) => [k, r.airquality.map((x: Record<string, unknown>) => num(x[k] ?? "NA"))])) as Record<string, number[]>;
const close = (a: readonly number[], b: readonly unknown[], tol = 1e-10): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => {
    const e = num(b[i]);
    if (Number.isNaN(e)) expect(v, `[${i}]`).toBeNaN();
    else expect(Math.abs(v - e) / Math.max(1, Math.abs(e)), `[${i}] ${v} vs ${e}`).toBeLessThan(tol);
  });
};
const F = "Ozone ~ Solar.R + Wind + Temp";

describe("analysis guide 14: missing values and naAction", () => {
  it("1. a statistic of a vector with missing values", () => {
    expect(mean(aq.Ozone!)).toBeNaN();
    close([mean(aq.Ozone!, { naRm: true })], [r.meanRm]);
    expect(aq.Ozone!.filter(Number.isNaN)).toHaveLength(r.nMissingOzone);
  });
  it("2. a test drops the missing values of its samples", () => {
    const by = (m: number) => aq.Ozone!.filter((_, i) => aq.Month![i] === m);
    const t = tTest(by(5), by(8));
    close([t.statistic, t.parameter!, t.pValue], [r.tTest.statistic, r.tTest.df, r.tTest.p]);
  });
  it("3. a missing group label drops its observation", () => {
    const month = aq.Month!.map((m, i) => ([0, 39, 79].includes(i) ? NaN : m));
    const k = kruskalTest(aq.Temp!, month);
    close([k.statistic, k.parameter!, k.pValue], [r.kruskal.statistic, r.kruskal.df, r.kruskal.p]);
    // (null, as data parsed from JSON may have, is outside the type and taken as NaN at run time)
    const fromJson = JSON.parse(JSON.stringify(month)) as number[];
    const j = kruskalTest(aq.Temp!, fromJson);
    close([j.statistic, j.parameter!], [r.kruskal.statistic, r.kruskal.df]);
  });
  it("4. a model drops the incomplete rows; exclude pads the per-row outputs", () => {
    const fo = lm(F, aq as DataFrame);
    expect(fo.coefNames).toEqual(r.names);
    close(fo.coefficients, r.coef);
    expect(fo.naAction!.omitted.map((i) => i + 1)).toEqual(r.omitted);
    expect(fo.residuals).toHaveLength(r.lenResidOmit);
    // (1.46.0: the line of dataUsage, in place of R's naprint line "(42 observations deleted due to missingness)")
    expect(format(fo)).toContain(`n = ${aq.Ozone!.length - r.omitted.length} (${r.omitted.length} rows left out for missing values: `);
    expect(format(fo)).not.toContain("observations deleted");
    const fe = lm(F, aq as DataFrame, { naAction: "exclude" });
    close(fe.coefficients, r.coefExclude);
    const res = naResid(fe, fe.residuals) as number[];
    expect(res).toHaveLength(r.lenResidExclude);
    close(res.slice(0, 8), r.residExclude);
    close(lmRstandard(fe).slice(0, 8), r.rstandardExclude, 1e-9);
    close((naResid(fe, fe.fittedValues) as number[]).slice(0, 8), r.predictExclude);
  });
  it("5. fail", () => {
    expect(() => lm(F, aq as DataFrame, { naAction: "fail" })).toThrow(r.failMessage);
  });
  it("7. dataUsage: the rows used (R's nobs) and those left out by reason and variable (1.46.0)", () => {
    const fit = lm(F, aq as DataFrame);
    const u = fit.dataUsage!;
    expect(u).toMatchObject({ unit: "row", nInput: aq.Ozone!.length, nUsed: r.lenResidOmit });
    // the rows missing in both variables, in Solar.R only and in Ozone only, counted from the data
    const oz = (i: number): boolean => Number.isNaN(aq.Ozone![i]!), sr = (i: number): boolean => Number.isNaN(aq["Solar.R"]![i]!);
    const rows = (f: (i: number) => boolean): number[] => aq.Ozone!.flatMap((_, i) => (f(i) ? [i] : []));
    expect(u.dropped).toEqual([
      { reason: "missing", variable: "Ozone", variables: ["Ozone", "Solar.R"], count: 2, rows: rows((i) => oz(i) && sr(i)) },
      { reason: "missing", variable: "Solar.R", count: 5, rows: rows((i) => sr(i) && !oz(i)) },
      { reason: "missing", variable: "Ozone", count: 35, rows: rows((i) => oz(i) && !sr(i)) },
    ]);
    expect(u.dropped.flatMap((d) => d.rows).sort((a, b) => a - b).map((i) => i + 1)).toEqual(r.omitted);
    expect(format(fit).trimEnd().split("\n").at(-1)).toBe("n = 111 (42 rows left out for missing values: 2 rows in Ozone and Solar.R, 5 rows in Solar.R, 35 rows in Ozone)");
    expect(format(fit, { locale: localeJa() }).trimEnd().split("\n").at(-1)).toBe("n = 111 (欠測で 42 行を除外: Ozone・Solar.R 2 行、Solar.R 5 行、Ozone 35 行)");
    const by = (m: number) => aq.Ozone!.filter((_, i) => aq.Month![i] === m);
    const t = tTest(by(5), by(8)).dataUsage!;
    expect(t).toMatchObject({ unit: "row", nInput: 62, nUsed: 52 });
    expect(t.dropped.map((d) => [d.variable, d.count])).toEqual([["x", by(5).filter(Number.isNaN).length], ["y", by(8).filter(Number.isNaN).length]]);
    expect(Object.keys(t.parts!)).toEqual(["x", "y"]);
    const month = aq.Month!.map((m, i) => ([0, 39, 79].includes(i) ? NaN : m));
    const k = kruskalTest(aq.Temp!, month).dataUsage!;
    expect(k).toMatchObject({ nInput: 153, nUsed: 150 });
    expect(k.dropped).toEqual([{ reason: "missingLabel", variable: "g", count: 3, rows: [0, 39, 79] }]);
  });
  it("6. the formula form of a test", () => {
    const rows = aq.Month!.flatMap((m, i) => (m === 5 || m === 8 ? [i] : []));
    const d6 = { Ozone: rows.map((i) => aq.Ozone![i]!), Month: rows.map((i) => String(aq.Month![i])) };
    const t = tTest("Ozone ~ Month", d6);
    close([t.statistic, t.parameter!, t.pValue], [r.tFormula.statistic, r.tFormula.df, r.tFormula.p]);
    expect(() => tTest("Ozone ~ Month", d6, { naAction: "fail" })).toThrow(r.tFormulaFail);
  });
});
