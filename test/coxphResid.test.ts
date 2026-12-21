// coxphResiduals (the score, dfbeta and dfbetas residuals, 1.35.0) against R's residuals.coxph (oracle/coxphresid.R,
// oracle/coxph2-behaviour.md section "1.35.0"): every entry within 1e-10 relative to the largest absolute value of its
// column in R (entries can be near 0 by cancellation, where R's own rounding is of the order of the column's size; a
// row not at risk at any event time is 0 exactly here and R's is 1e-17), NaN matching NaN, the collapsed rows in R's
// order, R's error for a collapsing vector of the wrong length.
import { describe, expect, it } from "vitest";
import { coxph, coxphResiduals, type CoxphResidualsOptions } from "../src/index.js";
import { dataFrameOf, loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";

const fixture = loadAnovaFixture("coxphResid");
const TOL = 1e-10;

const labelOf = (v: string | null): string | number | null => (v === null || v === "NA" ? null : /^-?[0-9.e+-]+$/.test(v) ? Number(v) : v);

describe("coxphResiduals against R's residuals.coxph", () => {
  fixture.cases.forEach((c, index) => {
    const a = c.args as Record<string, unknown>;
    it(`#${index} ${a.formula as string} ${a.type as string}`, () => {
      const data = dataFrameOf(a.data, a.dataTypes);
      const fit = coxph(a.formula as string, data, {
        ...(a.weights === undefined ? {} : { weights: a.weights as string }),
        ...(a.ties === undefined ? {} : { ties: a.ties as "efron" | "breslow" }),
        ...(a.robust === undefined ? {} : { robust: a.robust as boolean }),
        ...(a.init === undefined ? {} : { init: (a.init as string[]).map(num) }),
        ...(a.iterMax === undefined ? {} : { control: { iterMax: num(a.iterMax as string) } }),
      });
      const options: CoxphResidualsOptions = {
        type: a.type as CoxphResidualsOptions["type"],
        ...(a.weighted === undefined ? {} : { weighted: a.weighted as boolean }),
        ...(a.collapse === undefined ? {} : { collapse: a.collapse === true ? true : (a.collapse as (string | null)[]).map(labelOf) as (string | number)[] }),
      };
      const e = c.expected as { error?: string; residuals?: string[][]; rowNames?: string[] };
      if (e.error !== undefined) {
        // R's collapsing vector must have one label per row used; rStats.js also takes one per row of the data
        expect(a.collapseAll).toBe(true);
        const rows = coxphResiduals(fit, options);
        const reference = coxphResiduals(fit, { ...options, collapse: (fit.rows.map((r) => (options.collapse as (string | number)[])[r]!)) });
        expect(rows).toEqual(reference);
        expect(() => coxphResiduals(fit, { ...options, collapse: (options.collapse as unknown[]).slice(0, 5) as string[] })).toThrow("Wrong length for 'collapse'");
        return;
      }
      const actual = coxphResiduals(fit, options);
      const expected = e.residuals!.map((row) => row.map(num));
      expect(actual.length).toBe(expected.length);
      const p = expected[0]!.length;
      for (let j = 0; j < p; j++) {
        const scale = Math.max(...expected.map((row) => (Number.isFinite(row[j]!) ? Math.abs(row[j]!) : 0)));
        expected.forEach((row, i) => {
          const x = actual[i]![j]!;
          const y = row[j]!;
          if (Number.isNaN(y)) expect(x, `[${i}][${j}]`).toBeNaN();
          else expect(Math.abs(x - y), `[${i}][${j}] ${x} vs R ${y}`).toBeLessThanOrEqual(TOL * scale);
        });
      }
    });
  });
});
