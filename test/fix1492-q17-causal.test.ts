// 1.49.2, round 5 O1, O2, O5, O6. The mediator is a quantity of its own: a call gives the results of a column of the data
// with the same numbers, and with the same covariates in two least-squares models a b + c is the coefficient of the
// treatment without the mediator (an identity of least squares)
import { describe, expect, it } from "vitest";
import { glm, lm, setSeed, type DataFrame } from "../src/index.js";
import { johnsonNeyman, mediationMonteCarlo, moderatedMediation, simSlopes, sobelTest } from "../src/entries/causal.js";

let s = 23;
const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
const n = 80;
const col = (f: (i: number) => number): number[] => Array.from({ length: n }, (_, i) => f(i));
const X = col((i) => i % 2), C = col(() => 3 + 2 * u()), W = col(() => 1 + 2 * u()), pre = col(() => 2 + 2 * u());
const M = col((i) => 1 + 0.6 * X[i]! + 0.3 * C[i]! + 0.5 * pre[i]! + u()), h = col(() => 1.5 + 0.4 * u());
const w = col((i) => 65 + 3 * X[i]! + 12 * u()), G = X.map((_, i) => "abc"[(i >> 1) % 3]!);
const Y = col((i) => X[i]! + 0.7 * M[i]! - 0.4 * pre[i]! + 0.2 * C[i]! * W[i]! + 0.1 * w[i]! / h[i]! ** 2 + (G[i] === "b" ? 1 : 0) + u());
const CALLS: Readonly<Record<string, number[]>> = {
  "I(M - pre)": col((i) => M[i]! - pre[i]!), "I(pre - M)": col((i) => pre[i]! - M[i]!), "I(M + pre)": col((i) => M[i]! + pre[i]!),
  "I(pre + M)": col((i) => pre[i]! + M[i]!), "I(M/pre)": col((i) => M[i]! / pre[i]!), "I(pre/M)": col((i) => pre[i]! / M[i]!),
  "I(log(pre) - log(M))": col((i) => Math.log(pre[i]!) - Math.log(M[i]!)), "I(w/h^2)": col((i) => w[i]! / h[i]! ** 2),
  "I(M + C)": col((i) => M[i]! + C[i]!), "I(C + M)": col((i) => C[i]! + M[i]!), "I(-M)": col((i) => -M[i]!), "log(M)": col((i) => Math.log(M[i]!)),
};
const data = { X, C, W, pre, M, h, w, G, Y } as unknown as DataFrame;
const near = (a: ArrayLike<number>, b: ArrayLike<number>, at: string, tolerance = 1e-8): void => {
  expect(a.length, at).toBe(b.length);
  Array.from(a).forEach((v, i) => expect(Math.abs(v - b[i]!), `${at}: ${v} | ${b[i]}`).toBeLessThan(tolerance * Math.max(1, Math.abs(b[i]!))));
};
const COVARIATES = ["pre", "C", "w", "h", "G", "log(pre)", "I(pre^2)", "I(1/pre)", "I(C^2)", "pre:G", "I(h^2)", "C:pre", "h:w", "I(C - pre)"];
const pick = (): string => [...new Set([0, 1, 2].slice(0, 1 + Math.floor(3 * u())).map(() => COVARIATES[Math.floor(u() * COVARIATES.length)]!))].join(" + ");

describe("a mediator that is a call is a quantity of its own (O1, O2)", () => {
  for (const [call, D] of Object.entries(CALLS)) {
    it(`${call}: the results of the column, and a b + c is the total`, () => {
      const more = { ...data, D } as DataFrame;
      for (let k = 0; k < 25; k++) {
        const treat = k % 5 === 4 ? "pre" : "X", rest = k % 5 === 4 ? pick().split(" + ").filter((v) => !v.includes("pre")).join(" + ") || "C" : pick();
        const at = `${call} ~ ${treat} + ${rest}`;
        const run = (m: string): number[] => {
          const a = lm(`${m} ~ ${treat} + ${rest}`, more), b = lm(`Y ~ ${treat} + ${m} + ${rest}`, more), o = { treat, mediator: m };
          const r = sobelTest(a, b, o);
          setSeed(2);
          const c = mediationMonteCarlo(a, b, { ...o, nmc: 20 });
          return [r.a, r.b, r.sb, r.p, c.direct.estimate, c.total.estimate];
        };
        const [one, two] = [run(call), run("D")];
        near(one, two, at, 1e-7);
        near([one.at(-1)!], [lm(`Y ~ ${treat} + ${rest}`, more).coefficients[1]!], `${at}, total`, 1e-7);
      }
    });
  }
  it("with other terms in the outcome model: the value of the column, or an error that says why not", () => {
    let answered = 0;
    const run = (f: () => number[]): number[] | string => { try { return f(); } catch (e) { return (e as Error).message; } };
    for (const [call, D] of Object.entries(CALLS)) for (let k = 0; k < 25; k++) {
      if (call === "I(-M)" || call === "log(M)") continue;
      const more = { ...data, D } as DataFrame, cm = pick(), cy = [pick(), ["M", "C + M:C", "I(2 * M)", "w:G"][k % 4]!].join(" + ");
      const value = (m: string) => run(() => {
        const r = sobelTest(lm(`${m} ~ X + ${cm}`, more), lm(`Y ~ X + ${m} + ${cy}`, more), { treat: "X", mediator: m });
        return [r.a, r.b, r.sb];
      });
      const [one, two] = [value(call), value("D")];
      if (typeof one === "string") expect(one).toMatch(/cannot change while|besides|has no coefficient/);
      else {
        answered++;
        near(one, two as number[], `${call} ~ ${cm} | ${cy}`, 1e-7);
      }
    }
    expect(answered).toBeGreaterThan(100);
  });
  it("M held in one model and pre in the other: the results of the column", () => {
    const m = "I(M - pre)", more = { ...data, D: CALLS[m]! } as DataFrame;
    const [one, two] = [m, "D"].map((v) => sobelTest(lm(`${v} ~ X + pre`, more), lm(`Y ~ X + ${v} + M`, more), { treat: "X", mediator: v }));
    near([one!.a, one!.b, one!.sb], [two!.a, two!.b, two!.sb], m);
  });
  it("rows that only one model uses", () => {
    const z = col((i) => (i % 9 === 0 ? NaN : u()));
    const more = { ...data, z, D: CALLS["I(pre - M)"]! } as DataFrame;
    const run = (m: string): number => sobelTest(lm(`${m} ~ X + pre + z`, more), lm(`Y ~ X + ${m} + pre`, more), { treat: "X", mediator: m }).b;
    near([run("I(pre - M)")], [run("D")], "missing values of a covariate");
  });
  it("moderatedMediation: the column's results, also with the treatment in the mediator", () => {
    for (const [call, D] of Object.entries(CALLS)) for (const treat of ["X", "pre"]) for (const rest of ["C", "C + log(W)"]) {
      const more = { ...data, D } as DataFrame;
      const run = (m: string): number[] => {
        setSeed(3);
        const o = { treat, mediator: m, moderator: "W", nmc: 20 };
        const r = moderatedMediation(lm(`${m} ~ ${treat} * W + ${rest}`, more), lm(`Y ~ ${treat} * W + ${m} * W + ${rest}`, more), more, o);
        return [r.indirectLow, r.indirectHigh, r.directLow, r.directHigh, r.totalLow, r.totalHigh].map((e) => e.estimate);
      };
      near(run(call), run("D"), `${call}, ${treat}`, 1e-7);
    }
  });
  it("simSlopes and johnsonNeyman: the column's slopes, whatever unrelated terms the model has (O1, O5)", () => {
    for (const [call, D] of Object.entries(CALLS)) for (const rest of ["pre", "C", "log(W)", "I(1/W) + pre", "pre + log(W)", "h + w", "M + log(W)"]) {
      if ((rest === "h + w" && call === "I(w/h^2)") || (rest.startsWith("M") && ["I(-M)", "log(M)"].includes(call))) continue;
      const more = { ...data, D } as DataFrame;
      const run = (m: string): number[] => {
        const fit = lm(`Y ~ ${m} * W + ${rest}`, more), r = simSlopes(fit, more, { pred: m, modx: "W", modxValues: [1, 2, 2.5] });
        return [...r.estimate, ...r.se, ...johnsonNeyman(fit, more, { pred: m, modx: "W" }).bounds];
      };
      near(run(call), run("D"), `${call}, ${rest}`, 1e-6);
    }
  });
});

describe("an effect through other terms", () => {
  const t = { treat: "X", mediator: "M" };
  it("an offset that contains the mediator or the treatment counts (O6)", () => {
    const b = (f: string): number[] => {
      const r = sobelTest(lm("M ~ X + pre", data), lm(f, data), t);
      setSeed(1);
      return [r.b, r.sb, mediationMonteCarlo(lm("M ~ X + pre", data), lm(f, data), { ...t, nmc: 20 }).total.estimate];
    };
    const without = b("Y ~ X + M + pre");
    for (const f of ["offset(0.3 * M)", "offset(M/4)", "offset(0.3 * M - C)", "offset(0.2 * X)", "offset(M) + offset(X)"]) {
      near(b(`Y ~ X + M + pre + ${f}`).slice(0, 1), f.endsWith("- C)") ? [sobelTest(lm("M ~ X + pre", data), lm("Y1 ~ X + M + pre", { ...data, Y1: col((i) => Y[i]! + C[i]!) } as DataFrame), t).b] : without.slice(0, 1), f);
      if (!f.endsWith("- C)")) near(b(`Y ~ X + M + pre + ${f}`), without, f);
    }
    near([sobelTest(lm("M ~ X + pre", data), glm("Y ~ X + M + pre", data, { family: "gaussian", offset: "M" }), t).b], without.slice(0, 1), "the option offset");
    expect(() => b("Y ~ X + M + pre + offset(M * pre)")).toThrow("use mediate");
    expect(() => b("Y ~ X + M + pre + offset(M^2)")).toThrow("use mediate");
    const run = (f: string): number[] => {
      const r = moderatedMediation(lm("M ~ X * W", data), lm(f, data), data, { ...t, moderator: "W", nmc: 20 });
      return [r.indirectLow, r.indirectHigh, r.directLow, r.directHigh].map((e) => e.estimate);
    };
    near(run("Y ~ X * W + M * W + offset(0.3 * M)"), run("Y ~ X * W + M * W"), "moderatedMediation");
  });
  it("a term of the moderator alone does not count (O5)", () => {
    const run = (fm: string, fy: string): number[] => {
      setSeed(1);
      const r = moderatedMediation(lm(fm, data), lm(fy, data), data, { ...t, moderator: "W", nmc: 20 });
      return [r.indirectLow, r.indirectHigh, r.directLow, r.directHigh].map((e) => e.estimate);
    };
    for (const f of ["log(W)", "I(1/W)"]) near(run(`M ~ X + W + I(X * W) + ${f}`, `Y ~ X + M * W + ${f}`), run(`M ~ X * W + ${f}`, `Y ~ X + M * W + ${f}`), f);
    const slopes = (f: string): number[] => simSlopes(lm(f, data), data, { pred: "M", modx: "W" }).estimate;
    near(slopes("Y ~ I(M - pre) + pre + M * W + log(W)"), slopes("Y ~ pre + M * W + log(W)"), "aliased");
  });
});
