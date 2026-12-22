// survfitCoxph on a stratified Cox fit and on counting-process data against R's survfit(coxph(...), newdata)
// (oracle/survfitcoxstrata.R, fixture survfitCoxStrata; 1.48.0 B10b).
import { describe, expect, it } from "vitest";
import { coxph, survfitCoxph } from "../src/index.js";
import { Comparison, dataFrameOf, loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";

const fixture = loadAnovaFixture("survfitCoxStrata");

describe("survfitCoxph strata and counting process", () => {
  it("matches R", () => {
    const cmp = new Comparison([]);
    fixture.cases.forEach((c, index) => {
      const a = c.args, e = c.expected;
      const data = dataFrameOf(a.data, a.dataTypes);
      const first = (v: unknown): unknown => (Array.isArray(v) ? v[0] : v);
      const weights = a.weights === undefined ? undefined : (data[first(a.weights) as string] as number[]);
      let r;
      try {
        const fit = coxph(a.formula as string, data, { ties: (first(a.ties) as "efron" | "breslow") ?? "efron", ...(weights === undefined ? {} : { weights }) });
        r = survfitCoxph(fit, {
          ...(a.newdata === undefined ? {} : { newdata: dataFrameOf(a.newdata, a.newdataTypes) }),
          confType: (first(a["conf.type"]) as "log") ?? "log", confInt: a["conf.int"] === undefined ? 0.95 : num(first(a["conf.int"]) as string),
          ...(a.times === undefined ? {} : { times: (a.times as string[]).map(num) }),
        });
      } catch (error) {
        return cmp.fail(index, "(exception)", "result", (error as Error).message);
      }
      cmp.strings(index, "strata", e.strata, r.strata ?? (e.strata as string[]).map(() => "all"));
      cmp.numbers(index, "time", e.time, r.time);
      cmp.numbers(index, "n.risk", e["n.risk"], r.nRisk);
      cmp.numbers(index, "n.event", e["n.event"], r.nEvent);
      cmp.numbers(index, "n.censor", e["n.censor"], r.nCensor);
      cmp.numbers(index, "surv", e.surv, r.surv);
      cmp.numbers(index, "std.err", e["std.err"], r.stdErr);
      cmp.numbers(index, "lower", e.lower, r.lower);
      cmp.numbers(index, "upper", e.upper, r.upper);
      cmp.numbers(index, "cumhaz", e.cumhaz, r.cumhaz);
      cmp.numbers(index, "median", e.median, r.median);
      const table = (e.table as string[][]).map((row) => row.map(num));
      const mine = r.strataSummary ?? [{ records: r.records, nMax: Math.max(...r.nRisk), nStart: r.nStart, events: r.events }];
      table.forEach((row, k) => {
        const m = mine[k % mine.length]!;
        cmp.numbers(index, `table ${k}`, row.map(String), [m.records, m.nMax, m.nStart, m.events]);
      });
      const at = e.at as Record<string, unknown> | undefined;
      if (at !== undefined) {
        cmp.strings(index, "at.strata", at.strata, r.at!.strata ?? (at.strata as string[]).map(() => "all"));
        // (R's summary leaves time out when there are several curves)
        if ((at.time as unknown[]).length > 0) cmp.numbers(index, "at.time", at.time, r.at!.time);
        cmp.numbers(index, "at.n.risk", at["n.risk"], r.at!.nRisk);
        cmp.numbers(index, "at.n.event", at["n.event"], r.at!.nEvent);
        cmp.numbers(index, "at.surv", at.surv, r.at!.surv);
        // R's summary gives the standard error of the survival (S times that of the cumulative hazard)
        cmp.numbers(index, "at.std.err", at["std.err"], r.at!.stdErr.map((row, c) => row.map((v, k) => v * r.at!.surv[c]![k]!)));
        cmp.numbers(index, "at.lower", at.lower, r.at!.lower);
        cmp.numbers(index, "at.upper", at.upper, r.at!.upper);
      }
    });
    expect(cmp.failures.slice(0, 15)).toEqual([]);
  });
});

describe("survfitCoxph strata and start: the array form and the limits", () => {
  const time = [5, 3, 8, 1, 9, 4, 7, 2, 6, 10, 3, 5], status = [1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0];
  const x = [0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0];
  const g = ["a", "b", "c", "a", "b", "c", "a", "b", "c", "a", "b", "c"];
  it("the array form with strata equals the formula form", () => {
    const fit = coxph("Surv(t, s) ~ x + strata(g)", { t: time, s: status, x, g });
    const a = survfitCoxph(fit, { newdata: { x: [0, 1] } });
    const b = survfitCoxph(time, status, x.map((v) => [v]), { strata: g, newdata: [[0], [1]] });
    expect(b.surv).toEqual(a.surv);
    expect(b.strata).toEqual(["a", "a", "a", "a", "b", "b", "b", "c", "c", "c", "c"]);
    expect(b.strataSummary!.map((s) => s.records)).toEqual([4, 4, 4]);
    expect(b.median.length).toBe(6); // 2 curves times 3 strata
  });
  it("a fit without strata keeps its shape", () => {
    const r = survfitCoxph(time, status, x.map((v) => [v]));
    expect(r.strata).toBeUndefined();
    expect(r.strataSummary).toBeUndefined();
    expect(r.median.length).toBe(1);
  });
  it("newdata that names the strata variable is refused", () => {
    const fit = coxph("Surv(t, s) ~ x + strata(g)", { t: time, s: status, x, g });
    expect(() => survfitCoxph(fit, { newdata: { x: [0, 1], g: ["a", "b"] } })).toThrow(/strata variable/);
  });
  it("the first interval of a stratum may start after 0 (start)", () => {
    const r = survfitCoxph([4, 6, 7, 9], [1, 1, 1, 0], [[0], [1], [0], [1]], { start: [0, 2, 3, 3], strata: ["u", "u", "v", "v"], newdata: [[0]] });
    expect(r.strata).toEqual(["u", "u", "v", "v"]);
    expect(r.nRisk).toEqual([2, 1, 2, 1]);
    expect(r.surv[0]!.every((v) => v >= 0 && v <= 1)).toBe(true);
  });
});
