// The findings C1 to C11 of the review of 2026-12-23 (experiments/review3/cat.md; experiments/fix1492/J4/log.md). The
// expected values are from identities of the models (a change of unit or origin, other names, rows written out) or from R
// (experiments/fix1492/J4/04-ordinal.txt, 05-ordinal2.txt).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  betareg, betaregPredict, clm, clmAnova, clmConfint, clmConvergence, clmPredict, clmSummary, clmVcov, multinom, multinomPredict, polr, polrConfint,
  polrPredict, polrSummary, rlm, rlmSummary, rq, rqAnova, rqPredict,
} from "../src/entries/regression.js";
import type { DataFrame } from "../src/models/modelFrame.js";
import { __clmmLogLikAt, clmm, clmmPredict, clmmSummary, clmmVcov } from "../src/models/clmm.js";

const rng = (s: number) => () => {
  s |= 0; s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const close = (a: number, b: number, rel = 1e-6): void => {
  expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(rel * Math.max(1e-300, Math.abs(b)));
};
const closeAll = (a: readonly number[], b: readonly number[], rel = 1e-6): void => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => close(v, b[i]!, rel));
};

/** The review's data: 15 subjects, 8 times, a random intercept and slope */
function longitudinal(seed: number, subjects = 15) {
  const r = rng(seed);
  const y: string[] = [], t: number[] = [], s: string[] = [];
  for (let i = 0; i < subjects; i++) {
    const a = (r() - 0.5) * 4, b = (r() - 0.5) * 1;
    for (let j = 0; j < 8; j++) {
      const u = r(), e = a + (0.3 + b) * (j - 3.5) + Math.log(u / (1 - u));
      y.push(e < -1 ? "1" : e < 0.7 ? "2" : "3"); t.push(j); s.push(`s${i}`);
    }
  }
  return { y, t, s };
}
const shifted = (d: ReturnType<typeof longitudinal>, c: number, m = 1): DataFrame => ({ ...d, t: d.t.map((v) => c + v * m) });
const rText = (file: string): string => readFileSync(new URL(`../experiments/fix1492/J4/${file}`, import.meta.url), "utf8");
/** The data of the R experiments */
function rData() {
  const data = /^DATA (.*)$/m.exec(rText("04-ordinal.txt"))![1]!.split("|").map((p) => p.trim().split(",").map(Number));
  const [y, g2, z] = data as [number[], number[], number[]];
  const yt = /^DATAT (.*)$/m.exec(rText("05-ordinal2.txt"))![1]!.trim().split(",").map(Number);
  return {
    y: y.map((v) => "abcd"[v - 1]!), yt: yt.map((v) => "abcd"[v - 1]!), g: y.map((_, i) => String((i % 3) + 1)), g2, z,
    t: y.map((_, i) => i % 12), s: y.map((_, i) => `s${String(Math.floor(i / 12)).padStart(2, "0")}`),
  };
}

describe("C1, C6: random slopes of clmm in any unit and from any origin", () => {
  const d = longitudinal(5);
  it("(t | s) is the same model for t and t + c", { timeout: 120000 }, () => {
    const a = clmm("y ~ t + (t | s)", d);
    close(a.logLik, -118.64053, 1e-7);
    const sa = clmmSummary(a), pa = clmmPredict(a, { conditional: true }).values.flat() as number[];
    const Va = clmmVcov(a);
    for (const c of [200, 500, 2015, -4000]) {
      const b = clmm("y ~ t + (t | s)", shifted(d, c));
      expect(b.convergence.code).toBe(0);
      expect(b.warnings).toEqual([]);
      close(b.logLik, a.logLik, 1e-10);
      closeAll(clmmSummary(b).values[2]!, sa.values[2]!, 1e-4);
      close(b.varCorr[0]!.stdDev[1]!, a.varCorr[0]!.stdDev[1]!, 1e-5);
      // the variance of the intercept at t = c - c
      const [[v00, v01], [, v11]] = a.varCorr[0]!.covariance as [[number, number], [number, number]];
      close(b.varCorr[0]!.covariance[0]![0]!, v00 - 2 * c * v01 + c * c * v11, 1e-4);
      closeAll(b.ranef[0]!.values.map((r) => r[1]!), a.ranef[0]!.values.map((r) => r[1]!), 1e-3);
      closeAll(b.ranef[0]!.condVar.map((r) => r[1]!), a.ranef[0]!.condVar.map((r) => r[1]!), 1e-3);
      closeAll(clmmPredict(b, { conditional: true }).values.flat() as number[], pa, 1e-4);
      closeAll(clmmPredict(b, { conditional: true, newdata: shifted(d, c) }).values.flat() as number[], pa, 1e-4);
      expect(b.maxGradient).toBeLessThan(0.05);
      // tau = (l11, l22, l21): l11 l22 (the root of the determinant) does not change with c, nor its delta-method error
      const both = (f: typeof a, V: typeof Va): number[] => {
        const [l11, l22] = f.tau as [number, number], i = V.rows.indexOf("ST1"), j = V.rows.indexOf("ST2");
        return [l11 * l22, l22 * l22 * V.values[i]![i]! + 2 * l11 * l22 * V.values[i]![j]! + l11 * l11 * V.values[j]![j]!];
      };
      closeAll(both(b, clmmVcov(b)), both(a, Va), 1e-3);
    }
  });
  it("(0 + t | s), (t | s) and (0 + t | s) with quadrature are the same model for t and m t", { timeout: 120000 }, () => {
    const forms: [string, number][] = [["y ~ t + (0 + t | s)", 1], ["y ~ t + (0 + t | s)", 7]];
    for (const [f, nAGQ] of forms) {
      const a = clmm(f, d, { nAGQ });
      if (nAGQ === 1) close(a.logLik, -120.43282, 1e-7);
      for (const m of [1e5, 3650, 1e-3]) {
        const b = clmm(f, shifted(d, 0, m), { nAGQ });
        close(b.logLik, a.logLik, 1e-10);
        close(b.stDev[0]! * m, a.stDev[0]!, 1e-5);
        close(b.tau[0]!, Math.log(b.stDev[0]!), 1e-12);
        const i = clmmVcov(a).rows.indexOf("ST1");
        close(clmmVcov(b).values[i]![i]!, clmmVcov(a).values[i]![i]!, 1e-4);
        expect(b.convergence.code).toBe(0);
      }
    }
    for (const [seed, n] of [[5, 15], [8, 10], [4, 10]] as const) {
      const e = longitudinal(seed, n), a = clmm("y ~ t + (t | s)", e);
      for (const m of [0.1, 0.01, 0.001]) {
        const b = clmm("y ~ t + (t | s)", shifted(e, 0, m));
        close(b.logLik, a.logLik, 1e-9);
        close(b.beta.t! * m, a.beta.t!, 1e-4);
      }
    }
  });
  it("agrees with R at a common origin and takes `start` in the units of the data", { timeout: 60000 }, () => {
    const r = rData();
    const f = clmm("yt ~ t + (t | s)", r), g = clmm("yt ~ t + (t | s)", { ...r, t: r.t.map((v) => v + 2015) });
    close(f.logLik, -279.748681, 1e-8);
    close(g.logLik, f.logLik, 1e-10);
    close(g.beta.t!, 0.157129924, 1e-4);
    // the likelihood at the estimates given back as the start
    const at = __clmmLogLikAt("yt ~ t + (t | s)", { ...r, t: r.t.map((v) => v + 2015) }, { start: [...g.coefficients, ...g.tau] });
    close(at.logLik, g.logLik, 1e-9);
  });
  it("a fit whose Hessian is singular says so in `warnings`", () => {
    // cauchit, two random terms and a weight of 1e8 (case 60 of the fuzz data): the Hessian is not positive definite there
    const c = (JSON.parse(readFileSync("experiments/fuzz1351-mixed-clmm.json", "utf8")) as { cases: any[] }).cases[60];
    const data = Object.fromEntries(Object.entries(c.input.data as Record<string, unknown[]>).map(([k, v]) => [k, v.map((x) => (typeof x === "string" && x.trim() !== "" && !Number.isNaN(Number(x)) ? Number(x) : x))]));
    const f = clmm(c.input.formula, data as never, { link: "cauchit", threshold: "symmetric", weights: "w", contrasts: { A: "contr.sum" }, levels: { r: ["c3", "c2", "c1"], A: ["a2", "a1"] } });
    expect(f.convergence.code).toBe(1);
    expect(f.warnings.join()).toMatch(/standard errors cannot be relied on \(convergence code 1/);
  });
});

describe("C3: clmm without an intercept", () => {
  it("is the model with one, as R, clm and polr", () => {
    const r = rData();
    const a = clmm("y ~ g + (1 | s)", r), b = clmm("y ~ 0 + g + (1 | s)", r);
    expect(b.edf).toBe(6);
    expect(b.aic).toBeCloseTo(a.aic, 6);
    // R: 04-ordinal.txt
    closeAll(b.coefficients, [-0.524841248, 0.420808952, 1.688420414, -0.219780175, 0.323998576], 2e-4);
    expect(Object.keys(b.beta)).toEqual(["g1", "g2"]);
    expect(b.warnings.join("\n")).toMatch(/an intercept is needed and assumed[\s\S]*rank deficient so dropping 1 coef$/);
    closeAll(clmmPredict(b, { newdata: { g: ["1", "3"] } }).values.flat() as number[], clmmPredict(a, { newdata: { g: ["1", "3"] } }).values.flat() as number[], 1e-5);
    const x = clmm("y ~ 0 + z + (1 | s)", r);
    expect(x.warnings).toEqual(["an intercept is needed and assumed in 'formula'"]);
    close(x.beta.z!, clmm("y ~ z + (1 | s)", r).beta.z!, 1e-9);
  });
});

/** An ordinal response with a factor g, x and a scale covariate z */
function scaled(seed: number, n = 200) {
  const r = rng(seed), y: string[] = [], x: number[] = [], z: number[] = [], o: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = r() * 4 - 2, b = r() * 10, u = r();
    const e = 0.8 * a + Math.exp(0.05 * (b - 5)) * Math.log(u / (1 - u));
    y.push(e < -1 ? "1" : e < 0.5 ? "2" : e < 2 ? "3" : "4"); x.push(a); z.push(b); o.push(r() - 0.5);
  }
  return { y, x, z, o };
}

describe("C4: a scale covariate far from 0", () => {
  it("gives the fit of the covariate from its own origin", { timeout: 60000 }, () => {
    for (const seed of [1, 2]) {
      const d = scaled(seed), a = clm("y ~ x", d, { scale: "~ z" });
      const sa = clmSummary(a), ca = clmConfint(a);
      const zeta = sa.rows.length - 1;
      for (const c of [300, 1000, 2000, -5000]) {
        const e = { ...d, z: d.z.map((v) => v + c) };
        const b = clm("y ~ x", e, { scale: "~ z" });
        expect([b.convergence.code, b.warnings]).toEqual([0, []]);
        close(b.logLik, a.logLik, 1e-11);
        closeAll(clmSummary(b).values[zeta]!, sa.values[zeta]!, 1e-7);
        close(b.beta.x!, a.beta.x! * Math.exp(c * a.zeta.z!), 1e-6);
        closeAll(clmConfint(b, { parm: "sca.z" }).values[0]!, ca.values[1]!, 1e-6);
        const pa = clmPredict(a, { newdata: { x: [0.5, -1], z: [3, 8] }, seFit: true }), pb = clmPredict(b, { newdata: { x: [0.5, -1], z: [3 + c, 8 + c] }, seFit: true });
        closeAll((pb.fit as number[][]).flat(), (pa.fit as number[][]).flat(), 1e-7);
        closeAll((pb.seFit as number[][]).flat(), (pa.seFit as number[][]).flat(), 1e-6);
        closeAll(b.fittedValues, a.fittedValues, 1e-7);
      }
    }
  });
  it("has the covariance, profile limits and offset of the same model written otherwise", { timeout: 60000 }, () => {
    const d = scaled(3), c = 100;
    // (with an offset the model is not the same for another origin of z: compared with the likelihood written out)
    const b = clm("y ~ x + offset(o)", { ...d, z: d.z.map((v) => v + c) }, { scale: "~ z" });
    expect(b.convergence.code).toBe(0);
    const nll = (p: readonly number[]): number => -d.y.reduce((s, v, i) => {
      const k = Number(v) - 1, sg = Math.exp(p[4]! * (d.z[i]! + c)), F = (q: number): number => 1 / (1 + Math.exp(-q)), at = (j: number): number => F((p[j]! - p[3]! * d.x[i]! - d.o[i]!) / sg);
      return s + Math.log((k === 3 ? 1 : at(k)) - (k === 0 ? 0 : at(k - 1)));
    }, 0);
    close(nll(b.coefficients), -b.logLik, 1e-10);
    const V = clmVcov(b).values;
    // the observed information by differences of the likelihood written out above, in q = p exp(-105 zeta) (zeta itself
    // unchanged), whose covariance follows by the delta method: in p itself the estimates are too correlated for differences
    const p0 = b.coefficients, f0 = Math.exp(-105 * p0[4]!), toQ = p0.map((v, i) => (i < 4 ? v * f0 : v));
    const D = p0.map((_, i) => p0.map((_, j) => (i < 4 ? (i === j ? f0 : j === 4 ? -105 * toQ[i]! : 0) : i === j ? 1 : 0)));
    const W = D.map((r) => D.map((s) => r.reduce((x, v, i) => x + v * V[i]!.reduce((w, u, j) => w + u * s[j]!, 0), 0)));
    const se = W.map((r, i) => Math.sqrt(r[i]!)), h = 0.01;
    const H = W.map((_, i) => W.map((_, j) => {
      const at = (x: number, e: number): number => { const q = toQ.slice(); q[i]! += x * h * se[i]!; q[j]! += e * h * se[j]!; return nll(q.map((v, k) => (k < 4 ? v * Math.exp(105 * q[4]!) : v))); };
      return (at(1, 1) - at(1, -1) - at(-1, 1) + at(-1, -1)) / (4 * h * h);
    }));
    H.forEach((r, i) => W.forEach((_, j) => {
      const v = r.reduce((s, x, k) => s + (x * W[k]![j]!) / (se[k]! * se[j]!), 0);
      expect(Math.abs(v - (i === j ? 1 : 0))).toBeLessThan(2e-3);
    }));
    // the profile limits: refits with the coefficient held as an offset
    const ci = clmConfint(b, { parm: "x" }).values[0]!;
    for (const lim of ci) {
      const f = clm("y ~ 1 + offset(oo)", { ...d, z: d.z.map((v) => v + c), oo: d.o.map((v, i) => v + lim * d.x[i]!) }, { scale: "~ z" });
      close(2 * (b.logLik - f.logLik), 3.841458820694124, 1e-6);
    }
  });
});

describe("C7: a numeric nominal covariate far from 0", () => {
  it("is not an invalid fit where the rows' own thresholds are in order", () => {
    const r = rData();
    const a = clm("y ~ g", r, { nominal: "~ z" });
    close(a.logLik, -317.870672, 1e-8);
    for (const c of [-50, 2000]) {
      const b = clm("y ~ g", { ...r, z: r.z.map((v) => v + c) }, { nominal: "~ z" });
      close(b.logLik, a.logLik, 1e-10);
      expect([b.convergence.code, b.warnings]).toEqual([0, []]);
      closeAll(b.fittedValues, a.fittedValues, 1e-7);
      expect(clmConvergence(b).convergence.code).toBe(0);
    }
  });
});

describe("C2: a level of a factor and a variable of one name", () => {
  const r = rData();
  const same: DataFrame = { ...r }, other: DataFrame = { ...r, h: r.g, x: r.g2 };
  const nd = { g: ["1", "2", "3"], g2: [0.3, -1, 2] }, no = { h: nd.g, x: nd.g2 };
  const u = r.z.map((v, i) => v + 0.5 * r.g2[i]! + (r.g[i] === "2" ? 1 : 0)), frac = u.map((v) => 1 / (1 + Math.exp(-v / 3)));
  const A: DataFrame = { ...same, u, frac }, B: DataFrame = { ...other, u, frac };
  const names = ["g2", "g3", "g2.1"], warned = /2 columns of the model matrix have the name 'g2'.*'g2\.1'/;
  it("polr", () => {
    const a = polr("y ~ g + g2", A), b = polr("y ~ h + x", B);
    expect(Object.keys(a.coefficients)).toEqual(names);
    expect(a.warnings.join()).toMatch(warned);
    // R: 04-ordinal.txt
    closeAll(Object.values(a.coefficients), [0.401267045, 0.302272426, 0.615170903], 1e-4);
    expect(Object.values(a.coefficients)).toEqual(Object.values(b.coefficients));
    expect(polrPredict(a, { newdata: nd, type: "probs" }).valueOf()).toMatchObject({ values: (polrPredict(b, { newdata: no, type: "probs" }) as { values: number[][] }).values });
    expect(polrSummary(a).values).toEqual(polrSummary(b).values);
    expect(polrConfint(a).values).toEqual(polrConfint(b).values);
  });
  it("clm and clmm", () => {
    const a = clm("y ~ g + g2", A, { nominal: "~ z" }), b = clm("y ~ h + x", B, { nominal: "~ z" });
    expect(Object.keys(a.beta)).toEqual(names);
    expect(a.warnings.join()).toMatch(warned);
    expect(clmAnova(a).values).toEqual(clmAnova(b).values);
    expect(clmConfint(a).values).toEqual(clmConfint(b).values);
    const z = { z: [0, 0, 1] };
    expect(clmPredict(a, { newdata: { ...nd, ...z } }).fit).toEqual(clmPredict(b, { newdata: { ...no, ...z } }).fit);
    const c = clmm("y ~ g + g2 + (1 | s)", A), e = clmm("y ~ h + x + (1 | s)", B);
    expect(c.beta).toEqual({ g2: e.beta.h2, g3: e.beta.h3, "g2.1": e.beta.x });
    expect(clmmPredict(c, { newdata: nd }).values).toEqual(clmmPredict(e, { newdata: no }).values);
    // (an aliased column before the kept one of its name)
    const k = clmm("y ~ h + g + g2 + (1 | s)", { ...A, h: r.g });
    closeAll(clmmPredict(k, { newdata: { ...nd, h: nd.g } }).values.flat() as number[], clmmPredict(e, { newdata: no }).values.flat() as number[], 1e-8);
  });
  it("multinom, betareg, rlm and rq", () => {
    expect(multinomPredict(multinom("y ~ g + g2", A), { newdata: nd, type: "probs" })).toEqual(multinomPredict(multinom("y ~ h + x", B), { newdata: no, type: "probs" }));
    const a = betareg("frac ~ g + g2 | g + g2", A), b = betareg("frac ~ h + x | h + x", B);
    expect(betaregPredict(a, { newdata: nd })).toEqual(betaregPredict(b, { newdata: no }));
    expect(betaregPredict(a, { newdata: nd, type: "precision" })).toEqual(betaregPredict(b, { newdata: no, type: "precision" }));
    const c = rlm("u ~ g + g2", A), e = rlm("u ~ h + x", B);
    expect(Object.keys(c.coefficients)).toEqual(["(Intercept)", ...names]);
    expect(rlmSummary(c).values).toEqual(rlmSummary(e).values);
    const f = rq("u ~ g + g2", A), h = rq("u ~ h + x", B);
    expect(f.warnings.join()).toMatch(warned);
    expect(rqPredict(f, nd)).toEqual(rqPredict(h, no));
    const small = rqAnova(f, rq("u ~ g2", A)), right = rqAnova(h, rq("u ~ x", B));
    expect(small).toMatchObject({ statistic: (right as { statistic: number }).statistic, df: 2 });
  });
});

describe("C5: polrConfint with a covariate in a large or small unit", () => {
  it("gives the other slopes the limits of any other unit", { timeout: 60000 }, () => {
    const d = scaled(7, 150), g = d.x.map((_, i) => "abc"[i % 3]!);
    const a = polrConfint(polr("y ~ x + z + g", { ...d, g })).values;
    for (const m of [1e6, 1e7, 1e-7]) {
      const c = polrConfint(polr("y ~ x + z + g", { ...d, g, z: d.z.map((v) => v * m) }));
      expect(c.warnings).toEqual([]);
      c.values.forEach((row, i) => closeAll(row.map((v) => (i === 1 ? v * m : v)), a[i]!, 1e-6));
    }
  });
});

describe("C8: multinom and an outlying row", () => {
  it("converges where the maximum exists and still reports separated data", () => {
    const r = rng(21), x: number[] = [], y: string[] = [];
    for (let i = 0; i < 200; i++) { const v = r() * 4 - 2, u = r(); x.push(v); y.push(u < 0.25 ? "a" : u < 0.45 + 0.1 * v ? "b" : u < 0.7 ? "c" : "d"); }
    for (let i = 0; i < 200; i++) if (y[i] === "a" && x[i]! > 0.5) y[i] = "d";
    x[0] = 60; y[0] = "d";
    const f = multinom("y ~ x", { x, y });
    expect([f.converged, f.warnings]).toEqual([true, []]);
    // the score at the coefficients, written out: 0
    const p = x.map((v) => { const e = [1, ...f.coefficients.map(([a, b]) => Math.exp(a! + b! * v))], s = e.reduce((q, w) => q + w, 0); return e.map((w) => w / s); });
    for (let k = 1; k < 4; k++) expect(Math.abs(x.reduce((s, v, i) => s + v * ((f.levels[k] === y[i] ? 1 : 0) - p[i]![k]!), 0))).toBeLessThan(1e-6);
    const s = multinom("y ~ x", { x: [1, 2, 3, 4, 5, 6, 7, 8], y: ["a", "a", "a", "b", "b", "c", "c", "c"] });
    expect(s.converged).toBe(false);
    expect(s.warnings.join()).toMatch(/separated data/);
  });
});

describe("C10, C11: new data", () => {
  it("undefined in a factor is a missing value", () => {
    const r = rData(), nd = { g: ["2", undefined, null] } as unknown as DataFrame;
    const p = polrPredict(polr("y ~ g", r), { newdata: nd, type: "probs" }) as { values: (number | null)[][] };
    expect(p.values[1]).toEqual(p.values[2]);
    expect(p.values[0]!.every((v) => typeof v === "number")).toBe(true);
    const m = multinomPredict(multinom("y ~ g", r), { newdata: nd, type: "probs" }) as number[][];
    expect(m[1]!.every(Number.isNaN) && m[0]!.every(Number.isFinite)).toBe(true);
  });
  it("conditional predictions need the grouping factor", () => {
    const r = rData(), f = clmm("y ~ z + (1 | s)", r);
    expect(() => clmmPredict(f, { newdata: { z: [0, 1] }, conditional: true })).toThrow(/grouping factor 's' in newdata/);
    expect(clmmPredict(f, { newdata: { z: [0, 1] } }).rows).toBe(2);
    expect(clmmPredict(f, { newdata: { z: [0], s: ["new"] }, conditional: true }).values).toEqual(clmmPredict(f, { newdata: { z: [0] } }).values);
  });
});
