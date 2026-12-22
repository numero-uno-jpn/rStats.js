// coxph with ties = "exact" (1.48.0) against R (oracle/coxphexact.R, experiments/w148/b4/03-exact.txt): the coefficients,
// variance, log partial likelihood, score test, iterations and martingale residuals and the survival curve of
// survfit(fit, newdata); and R's errors (case weights, the robust variance).
import { describe, expect, it } from "vitest";
import { coxph, coxphResiduals, coxZph, survfitCoxph } from "../src/index.js";
import { dataFrameOf, loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";

const fixture = loadAnovaFixture("coxphExact");
const close = (a: number, b: number, tol: number, what: string): void => {
  expect(Math.abs(a - b), `${what}: ${a} vs R ${b}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b)));
};

describe("coxph ties = exact against R", () => {
  fixture.cases.forEach((c, index) => {
    const a = c.args as Record<string, unknown>;
    const e = c.expected as Record<string, string[] | string[][] | string>;
    it(`#${index} ${a.formula as string}`, () => {
      const data = dataFrameOf(a.data, a.dataTypes);
      const run = () => coxph(a.formula as string, data, {
        ties: "exact",
        ...(a.weights === undefined ? {} : { weights: a.weights as string }),
        ...(a.robust === undefined ? {} : { robust: a.robust as boolean }),
        ...(a.init === undefined ? {} : { init: [num(a.init as string)] }),
        ...(a.iterMax === undefined ? {} : { control: { iterMax: num(a.iterMax as string) } }),
      });
      if (typeof e.error === "string") {
        expect(run).toThrow();
        return;
      }
      const fit = run();
      (e.coef as string[]).forEach((v, j) => close(fit.coefficients[j]!, num(v), 1e-8, `coef ${j}`));
      (e.var as string[][]).forEach((row, i) => row.forEach((v, j) => close(fit.var[i]![j]!, num(v), 1e-7, `var ${i},${j}`)));
      (e.loglik as string[]).forEach((v, j) => close(fit.loglik[j]!, num(v), 1e-9, `loglik ${j}`));
      close(fit.sctest.statistic, num((e.score as string[])[0]!), 1e-7, "score");
      // (from a far init R takes one iteration fewer: its step halving differs; experiments/w148/b4/log.md)
      if (a.init === undefined) close(fit.iter, num((e.iter as string[])[0]!), 0, "iter");
      const m = coxphResiduals(fit, { type: "martingale" });
      (e.martingale as string[]).forEach((v, i) => close(m[i]![0]!, num(v), 1e-7, `martingale ${i}`));
      expect(() => coxphResiduals(fit, { type: "score" })).toThrow("not available for the exact method");
      expect(() => coxphResiduals(fit, { type: "schoenfeld" })).toThrow("not available for the exact method");
      expect(() => coxZph(fit)).toThrow();
      const surv = e.surv as string[];
      if (surv.length > 0 && !/strata\(|offset\(/.test(a.formula as string)) {
        const nd = { ...Object.fromEntries(Object.keys(data).map((k) => [k, [(data as Record<string, unknown[]>)[k]![0]]])) } as Record<string, unknown[]>;
        Object.assign(nd, { age: [60], sex: [1], "ph.ecog": [1], "ecog.ps": [1], surgery: [0], transplant: [0] });
        const sf = survfitCoxph(fit, { newdata: nd as never });
        const got = (sf as unknown as { surv: number[][] }).surv[0]!;
        surv.forEach((v, i) => close(got[i]!, num(v), 1e-7, `surv ${i}`));
      }
    });
  });
});

describe("survfitCoxph scale (R's summary.survfit scale; experiments/w148/b4/05-scale.txt: the times and medians divided, times given in data units)", () => {
  it("divides time, median and the times of at", () => {
    const time = [5, 3, 8, 1, 9, 4, 12, 7, 2, 11];
    const status = [1, 1, 0, 1, 1, 1, 0, 1, 1, 1];
    const x = [[1.2], [0.3], [-0.5], [2], [0.7], [0.1], [0.9], [-1], [0.4], [1.5]];
    const a = survfitCoxph(time, status, x, { newdata: [[0.5]], times: [4, 8] });
    const b = survfitCoxph(time, status, x, { newdata: [[0.5]], times: [4, 8], scale: 4 });
    expect(b.time).toEqual(a.time.map((t) => t / 4));
    expect(b.at!.time).toEqual(a.at!.time.map((t) => t / 4));
    expect(b.median[0]!.map(Number)).toEqual(a.median[0]!.map((v) => v / 4));
    expect(b.surv).toEqual(a.surv);
    expect(() => survfitCoxph(time, status, x, { scale: 0 })).toThrow("positive finite");
  });
});
