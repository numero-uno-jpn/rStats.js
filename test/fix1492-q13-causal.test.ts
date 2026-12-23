// 1.49.2, round 4 O2, O6, O7: two spellings of one space of functions have the same answer or the same refusal. Expected
// values: the change of the prediction for one unit, by predict on changed data. A mediator or predictor that is an
// expression is a column of the data (round 6): the other terms are held, also those that read the same variables
import { describe, expect, it } from "vitest";
import { lm, predict, setSeed, type DataFrame } from "../src/index.js";
import { mediationMonteCarlo, moderatedMediation, johnsonNeyman, simSlopes, sobelTest } from "../src/entries/causal.js";

let s = 17;
const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
const n = 72;
const col = (f: (i: number) => number): number[] => Array.from({ length: n }, (_, i) => f(i));
const X = col((i) => i % 2), C = col(() => 3 + 2 * u()), W = col(() => 2 * u()), pre = col(() => 2 + 2 * u());
const M = col((i) => 1 + 0.6 * X[i]! + 0.3 * C[i]! + 0.5 * pre[i]! + u()), h = col(() => 1.5 + 0.4 * u()), w0 = col(() => 60 + 9 * u());
const w = col((i) => w0[i]! + 3 * X[i]! + 6 * u()), G = X.map((_, i) => "abc"[(i >> 1) % 3]!);
const Y = col((i) => X[i]! + 0.7 * M[i]! - 0.4 * pre[i]! + 0.2 * C[i]! * W[i]! + 0.1 * w[i]! / h[i]! ** 2 + (G[i] === "b" ? 1 : 0) + u());
const data = { X, C, W, pre, M, h, w0, w, G, Y } as unknown as DataFrame;

const attempt = (f: () => number[]): number[] | string => {
  try {
    return f();
  } catch (e) {
    return (e as Error).message;
  }
};
const sobel = (m: string, rest: string) => attempt(() => {
  const r = sobelTest(lm(`${m} ~ X`, data), lm(`Y ~ X + ${m} + ${rest}`, data), { treat: "X", mediator: m });
  return [r.b, r.sb, r.ab, r.p];
});
const carlo = (m: string, rest: string) => attempt(() => {
  setSeed(1);
  const r = mediationMonteCarlo(lm(`${m} ~ X`, data), lm(`Y ~ X + ${m} + ${rest}`, data), { treat: "X", mediator: m, nmc: 50 });
  return [r.indirect.estimate, r.direct.estimate, ...r.indirect.ci, ...r.direct.ci];
});
const moderated = (m: string, rest: string) => attempt(() => {
  const r = moderatedMediation(lm(`${m} ~ X * W`, data), lm(`Y ~ X * W + ${m} + ${rest}`, data), data, { treat: "X", mediator: m, moderator: "W", method: "monteCarlo", nmc: 20 });
  return [r.indirectLow, r.indirectHigh, r.directLow, r.directHigh, r.index].map((e) => e.estimate);
});
const same = (a: number[] | string, b: number[] | string, at: string): void => {
  expect(typeof a, `${at}: ${String(a)} | ${String(b)}`).toBe(typeof b);
  if (typeof a === "string" || typeof b === "string") return;
  a.forEach((v, i) => expect(Math.abs(v - b[i]!), `${at}: ${String(a)} | ${String(b)}`).toBeLessThan(1e-7 * Math.max(1, Math.abs(b[i]!))));
};

const D = "I(M - pre)", B = "I(w/h^2)";
// [the mediator, spellings of one space beside it (with X), an answer (true), one of sobelTest alone (it does not take the
// effect of X, which X:M makes none), or a refusal]
const PAIRS: readonly (readonly [string, readonly string[], boolean | "sobelTest"])[] = [
  [D, ["pre * G", "G + G:pre", "pre + G + G:pre", "G + pre:G + pre", "G + I(pre * (G == \"b\")) + I(pre * (G == \"c\")) + pre"], true],
  [D, ["C + pre", "I(C - pre) + C", "I(C - pre) + pre", "C + I(2 * pre + C)", "pre + C + I(C - pre)", "I(C - pre) + C + pre"], true],
  // (with M held instead of pre it is another effect: test/fix1492-q17-causal.test.ts, item 1)
  [D, ["pre", "scale(pre)", "pre + M"], true],
  [D, ["M", "scale(M)", "M + pre"], true],
  [D, ["C + I(pre * C)", "C + C:pre", "I(pre * C) + C + I(3 * C)"], true],
  [D, ["G", "I(M - pre) + G", "factor(G)"], true],
  [D, ["M:G + G", "G + G:M", "G * M", "I(M * (G == \"b\")) + I(M * (G == \"c\")) + G + M"], true],
  [D, ["M:G", "G:M"], true],
  [D, ["C + I(M * C)", "C + C:M"], true],
  [D, ["X:M", "I(X * M)"], "sobelTest"],
  [D, ["pre + X:M", "pre + I(X * M)"], "sobelTest"],
  ["M", ["C", "I(C - M)", "I(M + C)", "I(C - M) + C", "C + I(C - M)"], true],
  ["M", ["C * pre", "C + pre + I(C * pre)", "I(C - M) + pre + C:pre"], true],
  ["M", ["C + M:C", "C + I(M * C)", "I(C - M) + I(M * C)"], false],
  ["M", ["I(M/C)", "M:I(1/C)"], false],
  [B, ["C + h:C", "I(h * C) + C"], true],
  [B, ["w0 + h:w0", "I(h * w0) + w0"], true],
  [B, ["h + I(w0/h^2)", "I(w0/h^2) + h"], true],
  [B, ["X:w", "I(X * w)"], "sobelTest"],
  [B, ["w + h", "h + w"], true],
];

describe("the mediator beside spellings of one space (O2, O6)", () => {
  for (const [m, spellings, answered] of PAIRS) {
    it(`${m}: ${spellings[0]!}`, () => {
      for (const [name, f] of [["sobelTest", sobel], ["mediationMonteCarlo", carlo], ["moderatedMediation", moderated]] as const) {
        const first = f(m, spellings[0]!);
        expect(typeof first, `${name}: ${String(first)}`).toBe(answered === true || answered === name ? "object" : "string");
        for (const rest of spellings.slice(1)) same(f(m, rest), first, `${name} ${rest}`);
      }
    });
  }
  it("the effect is the change of the prediction with the other columns held", () => {
    for (const [m, spellings, answered] of PAIRS) {
      // (with M held too the effect of I(M - pre) is no change of the prediction for a change of M)
      if (answered !== true || m === B || (m === D && spellings[0]!.includes("M"))) continue;
      for (const rest of spellings) {
        const fit = lm(`Y ~ X + ${m} + ${rest}`, data);
        const [p, q] = [data, { ...data, M: M.map((v) => v + 1) } as DataFrame].map((d) => (predict(fit, d) as { fit: number[] }).fit);
        const b = (sobel(m, rest) as number[])[0]!;
        p!.forEach((v, i) => expect(q![i]! - v, rest).toBeCloseTo(b, 7));
      }
    }
  });
  it("the treatment, and the product with the moderator as a call", () => {
    const y = lm("Y ~ X + M", data), t = { treat: "X", mediator: "M" };
    const a = (f: string): number[] | string => attempt(() => { const r = sobelTest(lm(f, data), y, t); return [r.a, r.sa]; });
    same(a("M ~ X + I(C - X)"), a("M ~ X + C"), "treatment");
    expect(a("M ~ X + C + I(X * C)")).toMatch("use mediate");
    const run = (fm: string, fy: string): number[] => {
      const r = moderatedMediation(lm(fm, data), lm(fy, data), data, { ...t, moderator: "W", nmc: 20 });
      return [r.indirectLow, r.indirectHigh, r.directLow, r.directHigh].map((e) => e.estimate);
    };
    same(run("M ~ X + W + I(X * W)", "Y ~ X * W + M + I(M * W)"), run("M ~ X * W", "Y ~ X * W + M * W"), "I(X * W)");
  });
});

describe("the slope of a predictor in any order of the terms (O7)", () => {
  // [the predictor, the terms, the column of the data changed by one unit]
  const SLOPES: readonly (readonly [string, readonly string[]])[] = [
    ["I(M - C)", ["I(M - C) * W + C", "I(M - C) * W + C + M", "C + I(M - C) * W"]],
    ["I(M - W)", ["I(M - W) * W", "I(M - W) * W + M"]],
    ["I(M - W)", ["I(M - W) * W + I(W^2)", "I(W^2) + I(M - W) * W"]],
    ["M", ["M * W + C", "M * W + I(C - M)", "M * W + C + I(C - M)", "I(C - M) + C + M * W"]],
  ];
  for (const [pred, spellings] of SLOPES) {
    it(spellings.join(", "), () => {
      const at = (f: string): number[] => {
        const fit = lm(`Y ~ ${f}`, data), o = { pred, modx: "W" };
        const r = simSlopes(fit, data, { ...o, modxValues: [0.2, 1, 1.7] });
        return [...r.estimate, ...r.se, ...johnsonNeyman(fit, data, o).bounds];
      };
      const first = at(spellings[0]!);
      for (const f of spellings) {
        same(at(f), first, f);
        const fit = lm(`Y ~ ${f}`, data);
        [0.2, 1, 1.7].forEach((v, i) => {
          const [p, q] = [0, 1].map((d) => (predict(fit, { ...data, W: W.map(() => v), M: M.map((z) => z + d) } as DataFrame) as { fit: number[] }).fit[0]!);
          expect(q! - p!, f).toBeCloseTo(first[i]!, 7);
        });
      }
    });
  }
  it("beside another term that reads the predictor's variable, in any order: the slope of the column", () => {
    const more = { ...data, L: M.map(Math.log) } as DataFrame;
    for (const f of ["@ * W + M", "M + @ * W"]) {
      const [a, b] = ["log(M)", "L"].map((pred) => simSlopes(lm(`Y ~ ${f.replace("@", pred)}`, more), more, { pred, modx: "W" }).estimate);
      same(a!, b!, f);
    }
  });
});
