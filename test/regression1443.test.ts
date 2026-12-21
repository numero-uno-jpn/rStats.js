// The independent review of the regression models, first half (1.44.3, experiments/review1443-regression1.md): each
// failed before. The values marked "R" are R 4.6.2's (the review's probes: stats::nls, nnet::multinom).
import { describe, expect, it } from "vitest";
import { getInitial, multinom, multinomPredict, multinomSummary, nls, nlsPredict } from "../src/entries/regression.js";

const close = (got: Record<string, number>, want: Record<string, number>, rel = 1e-5) => {
  expect(Object.keys(got)).toEqual(Object.keys(want));
  for (const [k, v] of Object.entries(want)) expect(Math.abs(got[k]! / v - 1), k).toBeLessThan(rel);
};

describe("regression: the review of 1.44.3 (first half)", () => {
  const logis = { x: [1, 2, 3, 4, 5, 6, 7, 8, 9], y: [0.4, 0.9, 1.9, 3.1, 5.0, 6.8, 8.2, 9.0, 9.6] };
  const micmen = { conc: [0.02, 0.06, 0.11, 0.22, 0.56, 1.1, 0.02, 0.06], rate: [76, 97, 123, 159, 191, 207, 70, 100] };

  it("G1: a self-starting model starts by the position of its parameters, not their names", () => {
    const d2 = { x: logis.x.map((v) => v * 1000), y: logis.y.map((v) => v * 1000) };
    close(nls("y ~ SSlogis(x, a, m, s)", d2).coefficients, { a: 10025.433, m: 5018.804, s: 1324.961 }); // R
    close(nls("rate ~ SSmicmen(conc, V, Km)", micmen).coefficients, { V: 207.28134, Km: 0.05677579 }); // R
    close(nls("rate ~ SSmicmen(conc, K, Vm)", micmen).coefficients, { K: 207.28134, Vm: 0.05677579 }); // R
    const ad = { t: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], y: [2.9, 4.6, 5.9, 6.8, 7.5, 8.0, 8.4, 8.7, 8.9, 9.05] };
    close(nls("y ~ SSasymp(t, a, b, c)", ad).coefficients, { a: 9.4997314, b: 0.6043398, c: -1.2075911 }); // R
    close(nls("y ~ SSfpl(x, lo, hi, m, s)", logis).coefficients, { lo: -0.0911, hi: 10.0783, m: 5.0045, s: 1.3595 }, 1e-3); // R (4 digits)
  });

  it("G2: SSfol takes its time (the second input) as x, and lCl follows the units of Dose", () => {
    const Time = [0, 0.25, 0.57, 1.12, 2.02, 3.82, 5.1, 7.03, 9.05, 12.12, 24.37];
    const conc = [0.74, 2.84, 6.57, 10.5, 9.66, 8.58, 8.36, 7.47, 6.89, 5.94, 3.28];
    const f = "conc ~ SSfol(Dose, Time, lKe, lKa, lCl)";
    close(nls(f, { Dose: Time.map(() => 0.402), Time, conc }).coefficients, { lKe: -2.9196142, lKa: 0.5751612, lCl: -6.2184417 }); // R
    close(nls(f, { Dose: Time.map(() => 402), Time, conc }).coefficients, { lKe: -2.9196142, lKa: 0.5751612, lCl: 0.6893136 }); // R
    close(nls(f, { Dose: Time.map(() => 4.02), Time: Time.map((t) => t * 60), conc }).coefficients, { lKe: -7.013959, lKa: -3.519183, lCl: -8.010201 }); // R
    close(getInitial(f, { Dose: Time.map(() => 4.02), Time: Time.map((t) => t * 60), conc }), { lKe: -7.013959, lKa: -3.519183, lCl: -8.010201 });
  });

  it("G3: a missing weight drops its row (R's na.omit); a negative one is still an error", () => {
    const start = { Vm: 200, K: 0.05 };
    const want = { Vm: 212.98268, K: 0.06685264 }; // R, weights c(NA, 1, ...)
    close(nls("rate ~ Vm * conc / (K + conc)", micmen, { start, weights: [NaN, 1, 1, 1, 1, 1, 1, 1] }).coefficients, want);
    close(nls("rate ~ Vm * conc / (K + conc)", micmen, { start, weights: [null, 1, 1, 1, 1, 1, 1, 1] as unknown as number[] }).coefficients, want);
    expect(() => nls("rate ~ Vm * conc / (K + conc)", micmen, { start, weights: [-1, 1, 1, 1, 1, 1, 1, 1] })).toThrow(/non-negative/);
  });

  it("G4: multinomPredict with newdata after a factor made in the formula", () => {
    const y = ["u", "v", "u", "v", "v", "u", "u", "v", "v", "u", "v", "u"], g = [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3];
    const p = multinomPredict(multinom("y ~ factor(g)", { y, g }), { newdata: { g: [1, 2] }, type: "probs" }) as number[][];
    // R (nnet): P(v) 0.2517081 and 0.9998666 (nnet stops early; the maximum is 1/4 and 1)
    expect(p[0]![1]!).toBeCloseTo(0.25, 2);
    expect(p[1]![1]!).toBeGreaterThan(0.9998);
    expect(() => multinomPredict(multinom("y ~ factor(g)", { y, g }), { newdata: { g: [1, 4] } })).toThrow(/new level/);
  });

  it("G5: a response level with only rows of weight 0 is kept with a warning", () => {
    const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], y = ["d", "b", "c", "a", "b", "c", "c", "b", "a", "c", "b", "c"];
    const f = multinom("y ~ x", { y, x }, { weights: [0, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1] });
    expect(f.warnings).toContain("group ‘d’ has only rows of weight 0: its coefficients are not identified");
  });

  it("G6: nlsPredict with newdata without a variable of the model is an error", () => {
    const fit = nls("rate ~ Vm * conc / (K + conc)", micmen, { start: { Vm: 200, K: 0.05 } });
    expect(() => nlsPredict(fit, { newdata: { x: [0.1, 0.5] } })).toThrow(/object 'conc' not found/);
    expect(nlsPredict(fit, { newdata: { conc: [0.1, NaN] } })[1]).toBeNaN();
  });

  it("G8: the pseudo R² counts the rows of positive weight only", () => {
    const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], y = ["a", "b", "c", "a", "b", "c", "c", "b", "a", "c", "b", "c"];
    const w = [0, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1];
    const s0 = multinomSummary(multinom("y ~ x", { y, x }, { weights: w }));
    const s1 = multinomSummary(multinom("y ~ x", { y: y.slice(1), x: x.slice(1) }, { weights: w.slice(1) }));
    expect(s0.coxSnell).toBeCloseTo(s1.coxSnell, 6);
    expect(s0.nagelkerke).toBeCloseTo(s1.nagelkerke, 6);
  });
});
