// The numbers of docs/guide/16-levels.md (and docs/ja/guide/16-levels.md): R 4.6.2's, from
// experiments/levels146/01-survival.txt and 03-order.txt. Change both chapters when changing one.
import { describe, expect, it } from "vitest";
import { coxph, dunnettTest, survfit, TukeyHSD } from "../src/index.js";

const round = (x: number, digits: number): number => Number(x.toPrecision(digits));
const time = [5, 8, 12, 12, 15, 20, 22, 25, 30, 31, 35, 40, 42, 45, 50, 60, 7, 18, 27, 33];
const status = ["dead", "alive", "dead", "dead", "alive", "dead", "dead", "alive", "dead", "alive",
  "dead", "dead", "alive", "dead", "alive", "alive", "dead", "alive", "dead", "dead"];
const x = [0.5, 1.2, -0.3, 0.8, 1.5, -1, 0.2, 0.9, -0.5, 1.1, 0.3, -0.8, 1.4, 0, -0.2, 0.6, 0.7, -0.4, 1, 0.1];
const g = Array.from({ length: 20 }, (_, i) => ["b", "a", "c", "a", "b"][i % 5]!);

describe("guide 16: levels", () => {
  it("1. the event of survival data given by its labels", () => {
    const fit = survfit(time, status, { group: g, levels: { status: ["alive", "dead"], group: ["c", "a", "b"] } });
    expect(fit.table.rowNames).toEqual(["group=c", "group=a", "group=b"]);
    expect(fit.surv.slice(0, 5).map((v) => round(v, 5))).toEqual([0.75, 0.75, 0.75, 0.75, 0.875]);
    const d = { time, status, x, g };
    const c = coxph("Surv(time, status) ~ x + g", d, { levels: { status: ["alive", "dead"], g: ["c", "a", "b"] } });
    expect(c.coefficients.map((v) => round(v, 5))).toEqual([-0.14602, 0.97163, 0.20381]);
    expect(c.coefNames).toEqual(["x", "ga", "gb"]);
  });
  it("2. the control group of a many-to-one test", () => {
    const y = [5.2, 4.8, 6.1, 5.9, 7.2, 6.8, 4.1, 4.5, 6.6, 7.9, 5.5, 3.9, 6.3, 7.1, 4.4, 5.1, 6.9, 7.4, 3.8, 5.0];
    const grp = Array.from({ length: 20 }, (_, i) => ["lo", "mid", "hi", "ctl"][i % 4]!);
    const L = { g: ["ctl", "lo", "mid", "hi"] };
    expect(dunnettTest(y, grp, { levels: L }).statistic.map((r) => round(r[0]!, 5))).toEqual([2.6305, 3.2375, -0.16862]);
    expect(TukeyHSD(y, grp, { levels: L }).names).toEqual(["lo-ctl", "mid-ctl", "hi-ctl", "mid-lo", "hi-lo", "hi-mid"]);
  });
});
