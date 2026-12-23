import { describe, expect, it } from "vitest";
import { lm } from "../src/index.js";
import { johnsonNeyman, mediationMonteCarlo, moderatedMediation, simSlopes, sobelTest } from "../src/entries/causal.js";

let s = 11;
const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
const n = 60;
const col = (f: (i: number) => number): number[] => Array.from({ length: n }, (_, i) => f(i));
const X = col((i) => i % 2), C = col(() => 2 + u()), G = col(() => 1 + u()), W = col(() => u());
const M = col((i) => 1 + X[i]! + C[i]! + u()), h = col(() => 1.5 + 0.2 * u());
const w = col((i) => h[i]! ** 2 * (20 + 2 * X[i]! + u())), w0 = col((i) => h[i]! ** 2 * (20 + u()));
const dose = col((i) => 5 + X[i]! + u()), wt = col(() => 50 + 10 * u());
const Y = col((i) => X[i]! + 0.5 * M[i]! + 0.3 * w[i]! / h[i]! ** 2 + G[i]! + u());
const data = { X, C, G, W, M, h, w, w0, dose, wt, Y };

// [the mediator, the covariates of both models, further terms of the outcome model that are one case, an error or not (an
// expression is a column of the data: other terms that read its variables are held; X:M leaves X no single effect)]
const TABLE: readonly (readonly [string, string, readonly string[], boolean | "of X"])[] = [
  ["M", "C", ["X:M", "I(X * M)", "X:log(M)", "X:scale(M)"], true],
  ["M", "C + G", ["M:G", "I(M * G)", "log(M):G"], true],
  ["M", "C + G", ["C:G", "I(C * G)", "I(M^2)"], false],
  ["I(M - C)", "C", ["X:I(M - C)", "I(X * (M - C))"], true],
  ["I(M - C)", "C", ["X:M", "I(X * M)", "X:log(M)"], "of X"],
  ["I(M - C)", "G", ["X:I(M - C)", "I(X * (M - C))"], true],
  ["I(M - C)", "G", ["X:M", "I(X * M)"], "of X"],
  ["I(M - C)", "C + G", ["I(M - C):G", "I((M - C) * G)"], true],
  ["I(M - C)", "C + G", ["M:G", "I(M * G)"], false],
  ["I(M - C)", "G", ["I(M - C):G"], true],
  ["I(M - C)", "G", ["M:G", "I(M * G)"], false],
  ["I(M - C)", "C + G", ["C:G", "I(C * G)"], false],
  ["I(w/h^2)", "I(w0/h^2)", ["w"], false],
  ["I(w/h^2)", "h", ["w0:h", "I(w0 * h)"], false],
  ["I(w/h^2)", "I(w0/h^2) + G", ["G:I(w0/h^2)", "I(G * w0/h^2)"], false],
  ["I(w/h^2)", "h", ["X:w", "I(X * w)"], "of X"],
  ["I(w/h^2)", "I(w0/h^2)", ["X:w", "I(X * w)"], "of X"],
];

describe("terms of the mediator and the treatment (O3)", () => {
  for (const [mediator, covariates, terms, error] of TABLE) {
    it(`${terms.join(", ")} beside ${mediator} with ${covariates}: ${error ? "an error" : "accepted"}`, () => {
      const m = lm(`${mediator} ~ X + ${covariates}`, data);
      for (const term of terms) {
        const y = lm(`Y ~ X + ${mediator} + ${covariates} + ${term}`, data);
        const calls = {
          sobelTest: () => sobelTest(m, y, { treat: "X", mediator }),
          mediationMonteCarlo: () => mediationMonteCarlo(m, y, { treat: "X", mediator, nmc: 20 }),
          moderatedMediation: () => moderatedMediation(m, y, data, { treat: "X", mediator, moderator: "W", nmc: 20, method: "monteCarlo" }),
        };
        for (const [name, call] of Object.entries(calls)) {
          if (error === true || (error && name !== "sobelTest")) expect(call, `${name}: ${term}`).toThrow(/use (method "mediate"|mediate)/);
          // (moderatedMediation takes no second term of the mediator at all)
          else if (term !== "I(M^2)" || name !== "moderatedMediation") expect(call, `${name}: ${term}`).not.toThrow();
        }
      }
    });
  }
  it("the treatment as a call of several columns", () => {
    const t = { treat: "I(dose/wt)", mediator: "M" };
    for (const term of ["I(dose/wt):G", "I((dose/wt) * G)"]) {
      for (const f of [sobelTest, mediationMonteCarlo]) expect(() => f(lm(`M ~ I(dose/wt) + wt + G + ${term}`, data), lm("Y ~ I(dose/wt) + wt + M", data), t)).toThrow("use mediate");
    }
  });
});

describe("an aliased term does not read the predictor (O9)", () => {
  const d = { x: [1, 2, 3, 4, 5, 6, 7], z: [1, 0, 2, 1, 3, 2, 5], y: [3, 1, 4, 1, 5, 9, 2] };
  const o = { pred: "I(x - z)", modx: "z" };
  it("simSlopes and johnsonNeyman give the values without it", () => {
    const [full, less] = [lm("y ~ I(x - z) * z + x", d), lm("y ~ I(x - z) * z", d)];
    simSlopes(less, d, o).estimate.forEach((v, i) => expect(simSlopes(full, d, o).estimate[i]).toBeCloseTo(v, 10));
    johnsonNeyman(less, d, o).bounds.forEach((v, i) => expect(johnsonNeyman(full, d, o).bounds[i]).toBeCloseTo(v, 8));
  });
});
