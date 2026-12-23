// coxphResiduals: the martingale, deviance, Schoenfeld, scaled Schoenfeld and partial residuals (1.48.0) against R's
// residuals.coxph (oracle/coxphresid2.R): every entry within 1e-9 relative to the largest absolute value of its column.
import { describe, expect, it } from "vitest";
import { coxph, coxphResiduals, type CoxphResidualsOptions } from "../src/index.js";
import { dataFrameOf, loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";

const fixture = loadAnovaFixture("coxphResid2");
const TOL = 1e-9;

describe("coxphResiduals (martingale, deviance, schoenfeld, scaledsch, partial) against R", () => {
  fixture.cases.forEach((c, index) => {
    const a = c.args as Record<string, unknown>;
    it(`#${index} ${a.formula as string} ${a.type as string}${a.weighted === undefined ? "" : " weighted"}${a.ties ? " " + (a.ties as string) : ""}`, () => {
      const data = dataFrameOf(a.data, a.dataTypes);
      const fit = coxph(a.formula as string, data, {
        ...(a.weights === undefined ? {} : { weights: a.weights as string }),
        ...(a.ties === undefined ? {} : { ties: a.ties as "efron" | "breslow" }),
      });
      const options: CoxphResidualsOptions = {
        type: a.type as CoxphResidualsOptions["type"],
        ...(a.weighted === undefined ? {} : { weighted: a.weighted as boolean }),
      };
      const e = c.expected as { error?: string; residuals?: string[][] };
      if (e.error !== undefined) {
        expect(() => coxphResiduals(fit, options)).toThrow();
        return;
      }
      const actual = coxphResiduals(fit, options);
      if (a.type === "deviance" && a.weighted === true && a.weights !== undefined) {
        // not as R (1.49.2): sqrt(w) d. R puts w m into the deviance formula in place of m (NaN for an event with
        // w m > 1). The unweighted residuals d are compared with R's in the other cases
        // (the weights of the rows used: those without a missing value in a variable of the model)
        const cols = ["time", "status", "age", "sex", "ph.ecog", a.weights as string].map((k) => data[k] as ArrayLike<unknown>);
        const w = Array.from(data[a.weights as string] as ArrayLike<number>).filter((_, i) => cols.every((c) => c[i] !== null && !Number.isNaN(c[i])));
        expect(w.length).toBe(actual.length);
        coxphResiduals(fit, { type: "deviance" }).forEach((row, i) => expect(actual[i]![0]).toBeCloseTo(Math.sqrt(w[i]!) * row[0]!, 12));
        return;
      }
      const expected = e.residuals!.map((row) => row.map(num));
      expect(actual.length).toBe(expected.length);
      const p = expected[0]?.length ?? 0; // (no events: no Schoenfeld rows)
      for (let j = 0; j < p; j++) {
        const scale = Math.max(...expected.map((row) => (Number.isFinite(row[j]!) ? Math.abs(row[j]!) : 0)), 1e-300);
        expected.forEach((row, i) => {
          const x = actual[i]![j]!;
          const y = row[j]!;
          // (R's NaN for a deviance residual of a row with no hazard is rounding noise: its martingale residual is -1e-22 in R)
          if (Number.isNaN(y) && a.type === "deviance" && Math.abs(x) < 1e-9) return;
          if (Number.isNaN(y)) expect(x, `[${i}][${j}]`).toBeNaN();
          else expect(Math.abs(x - y), `[${i}][${j}] ${x} vs R ${y}`).toBeLessThanOrEqual(TOL * scale);
        });
      }
    });
  });
});
