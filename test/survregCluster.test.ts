// survreg with cluster() and robust (1.48.0) against R (oracle/survregcluster.R): the robust variance and the table.
import { describe, expect, it } from "vitest";
import { survreg } from "../src/index.js";
import { dataFrameOf, loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";

const fixture = loadAnovaFixture("survregCluster");
const close = (a: number, b: number, what: string): void => {
  expect(Math.abs(a - b), `${what}: ${a} vs R ${b}`).toBeLessThanOrEqual(1e-7 * Math.max(Math.abs(b), 1e-8));
};

describe("survreg cluster and robust against R", () => {
  fixture.cases.forEach((c, index) => {
    const a = c.args as Record<string, unknown>;
    const e = c.expected as { var: string[][]; hasNaive: boolean[]; table: string[][]; loglik: string[] };
    it(`#${index} ${a.formula as string}${a.robust === undefined ? "" : " robust=" + String(a.robust)}`, () => {
      const data = dataFrameOf(a.data, a.dataTypes);
      const fit = survreg(a.formula as string, data, {
        ...(a.weights === undefined ? {} : { weights: a.weights as string }),
        ...(a.robust === undefined ? {} : { robust: a.robust as boolean }),
        ...(a.dist === undefined ? {} : { dist: a.dist as "weibull" }),
        ...(a.scale === undefined ? {} : { scale: num(a.scale as string) }),
      });
      expect(fit.usedRobust === true).toBe(e.hasNaive[0]);
      e.var.forEach((row, i) => row.forEach((v, j) => close(fit.var[i]![j]!, num(v), `var ${i},${j}`)));
      e.table.forEach((row, i) => {
        close(fit.table.value[i]!, num(row[0]!), `value ${i}`);
        close(fit.table.se[i]!, num(row[1]!), `se ${i}`);
        // (a robust fit's table has a (Naive SE) column after the Std. Error)
        const o = row.length - 4;
        close(fit.table.z[i]!, num(row[2 + o]!), `z ${i}`);
        close(fit.table.p[i]!, num(row[3 + o]!), `p ${i}`);
      });
    });
  });
  it("the matrix form with cluster gives the formula form's fit", () => {
    const time = [5, 3, 8, 1, 9, 4, 12, 7, 2, 11, 6, 10];
    const event = [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1];
    const x = [[1.2], [0.3], [-0.5], [2], [0.7], [0.1], [0.9], [-1], [0.4], [1.5], [0], [0.8]];
    const cluster = ["a", "a", "b", "b", "c", "c", "d", "d", "e", "e", "f", "f"];
    const a = survreg(time, event, x, { cluster });
    const b = survreg("Surv(time, event) ~ x + cluster(g)", { time, event, x: x.map((r) => r[0]!), g: cluster } as never);
    expect(a.usedRobust).toBe(true);
    expect(a.nCluster).toBe(6);
    a.var.forEach((row, i) => row.forEach((v, j) => expect(Math.abs(v - b.var[i]![j]!)).toBeLessThan(1e-12)));
  });
});
