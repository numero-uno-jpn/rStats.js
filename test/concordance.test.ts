// concordance (1.48.0) against R's survival::concordance (oracle/concordance.R): the counts, the concordance and its
// variance, for a score with reverse, weights and strata, and for a Cox fit.
import { describe, expect, it } from "vitest";
import { coxph, concordance } from "../src/index.js";
import { dataFrameOf, loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";

const fixture = loadAnovaFixture("concordance");
const close = (a: number, b: number, what: string): void => {
  expect(Math.abs(a - b), `${what}: ${a} vs R ${b}`).toBeLessThanOrEqual(1e-9 * Math.max(1e-3, Math.abs(b)));
};

describe("concordance against R", () => {
  fixture.cases.forEach((c, index) => {
    const a = c.args as Record<string, unknown>;
    const e = c.expected as { count: string[]; concordance: string[]; var: string[] };
    it(`#${index} ${(a.formula ?? a.rhs) as string}`, () => {
      const data = dataFrameOf(a.data, a.dataTypes) as Record<string, number[]>;
      let r;
      if (a.kind === "fit") {
        const fit = coxph(a.formula as string, data, {
          ...(a.weights === undefined ? {} : { weights: a.weights as string }),
          ...(a.ties === undefined ? {} : { ties: a.ties as "breslow" }),
        });
        r = concordance(fit);
      } else {
        const yt = (a.yt as string | undefined) ?? "t";
        const st = a.yt === undefined ? "s" : "status";
        const rhs = a.rhs as string;
        const strata = /strata\((\w+)\)/.exec(rhs)?.[1];
        const score = rhs.split("+")[0]!.trim();
        r = concordance(data[yt]!, data[st]!, data[score]!, {
          ...(a.reverse === undefined ? {} : { reverse: a.reverse as boolean }),
          ...(a.weights === undefined ? {} : { weights: data[a.weights as string]! }),
          ...(strata === undefined ? {} : { strata: data[strata]! }),
        });
      }
      const k = r.count;
      // (with strata R's count is a matrix, one row per stratum, written column by column: the sum of a column)
      const rows = e.count.length / 5;
      [k.concordant, k.discordant, k.tiedX, k.tiedY, k.tiedXY].forEach((v, i) => {
        let sum = 0;
        for (let q = 0; q < rows; q++) sum += num(e.count[i * rows + q]!);
        close(v, sum, `count ${i}`);
      });
      close(r.concordance, num(e.concordance[0]!), "concordance");
      close(r.var, num(e.var[0]!), "var");
    });
  });
});

describe("concordance: null is a missing value (1.48.0, the lines of na-normalize.mjs put by hand)", () => {
  it("a null score, time or weight leaves its row out, as NaN does", () => {
    const status = [1, 1, 0, 1];
    const withNaN = concordance([1, 2, 3, 4], status, [1, NaN, 3, 4]);
    expect(withNaN.n).toBe(3);
    const nullScore = concordance([1, 2, 3, 4], status, [1, null as unknown as number, 3, 4]);
    expect(nullScore).toEqual(withNaN);
    const nullTime = concordance([1, null as unknown as number, 3, 4], status, [1, 2, 3, 4]);
    expect(nullTime).toEqual(concordance([1, NaN, 3, 4], status, [1, 2, 3, 4]));
  });
});
