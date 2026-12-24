// A tt() fit is computed on the data split at the event times. Its subjects are the rows of the input: the robust
// variance sums over them (as with a cluster() term naming them), and n in rsq is their number (R's summary,
// experiments/fix1492/C2/02-tt.txt: 0.222556 and 0.2594927 on these data).
import { describe, expect, it } from "vitest";
import { coxph } from "../src/index.js";

const d = {"time": [18.654, 4.047, 1.467, 17.307, 0.895, 6.669, 10.744, 15.116, 13.143, 1.565, 7.451, 12.433, 6.738, 15.903, 10.822, 7.966, 14.453, 44.919, 17.034, 6.204, 3.565, 6.889, 8.326, 3.345, 15.901, 0.798, 5.51, 10.895, 0.039, 6.208], "status": [1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1], "x": [-0.384, -1.959, -0.842, 1.904, 0.622, 1.991, -0.305, -0.091, -0.184, -1.199, -0.838, 2.066, -0.562, 1.276, -1.048, -1.966, -0.323, 0.936, 1.139, 1.672, -1.788, 2.031, -0.703, 0.158, 0.506, -0.82, -1.999, -0.479, 0.084, -0.895], "id": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30], "w": [1.5, 2.0, 1.0, 1.5, 2.0, 1.0, 1.5, 2.0, 1.0, 1.5, 2.0, 1.0, 1.5, 2.0, 1.0, 1.5, 2.0, 1.0, 1.5, 2.0, 1.0, 1.5, 2.0, 1.0, 1.5, 2.0, 1.0, 1.5, 2.0, 1.0]};
const tt = (x: readonly number[], t: readonly number[]) => x.map((v, i) => v * Math.log(t[i]! + 1));

describe("coxph tt(): the subjects are the input rows", () => {
  for (const [name, weights] of [["unweighted", undefined], ["weighted", d.w]] as const) {
    const w = weights === undefined ? {} : { weights };
    it(`robust variance by subject (${name})`, () => {
      const by = coxph("Surv(time,status) ~ x + tt(x) + cluster(id)", d, { tt, ...w });
      const f = coxph("Surv(time,status) ~ x + tt(x)", d, { tt, ...w, robust: true });
      f.var.forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(by.var[i]![j]!, 12)));
      if (weights !== undefined) {
        // (the default with weights that are not integers)
        const g = coxph("Surv(time,status) ~ x + tt(x)", d, { tt, weights });
        g.var.forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(by.var[i]![j]!, 12)));
      }
    });
    it(`rsq uses the number of subjects (${name})`, () => {
      const f = coxph("Surv(time,status) ~ x + tt(x)", d, { tt, ...w });
      expect(f.n).toBe(30);
      expect(f.rsq.rsq).toBeCloseTo(weights === undefined ? 0.222556 : 0.2594927, 6);
      expect(f.rsq.maxrsq).toBeCloseTo(weights === undefined ? 0.9834095 : 0.9993533, 6);
    });
  }
  it("integer weights keep the model-based variance", () => {
    expect(coxph("Surv(time,status) ~ x + tt(x)", d, { tt }).usedRobust).toBe(false);
  });
});
