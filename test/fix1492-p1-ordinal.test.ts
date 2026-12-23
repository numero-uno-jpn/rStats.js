import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { emmeans, emmSummary, jointTests } from "../src/entries/emmeans.js";
import { clmm, clmmPredict, clmmSummary, glmer, lmer } from "../src/entries/mixed.js";
import { clm, clmConfint, clmConvergence, clmPredict, clmSlice, clmSummary, polr, polrConfint, polrPredict, polrSummary } from "../src/entries/regression.js";
import { setWarningHandler } from "../src/index.js";

// Findings O1 to O7 of experiments/review4/ordinal.md. The origin of a covariate and a constant in an offset are not in the
// likelihood of these models: the expected values are those of the same call with the covariate at the origin.
const rng = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function sample(seed: number, n: number) {
  const r = rng(seed), z = () => Math.sqrt(-2 * Math.log(r() + 1e-300)) * Math.cos(2 * Math.PI * r());
  const d = { x: [] as number[], z: [] as number[], g: [] as string[], h: [] as string[], o: [] as number[], s: [] as string[], y: [] as string[] };
  for (let i = 0; i < n; i++) {
    const x = z(), t = Math.round(r() * 200) / 10, g = "abc"[Math.floor(r() * 3)]!, h = "uv"[Math.floor(r() * 2)]!, o = z() * 0.5, s = Math.floor(r() * 12), u = r();
    const l = 0.8 * x + 0.05 * t + (g === "b" ? 0.7 : g === "c" ? -0.4 : 0) + o + Math.log(u / (1 - u)) * Math.exp(0.06 * t - 0.5) + (s - 6) * 0.15;
    d.x.push(x); d.z.push(t); d.g.push(g); d.h.push(h); d.o.push(o); d.s.push(`s${s}`);
    d.y.push(l < -1 ? "1" : l < 0.6 ? "2" : l < 2 ? "3" : "4");
  }
  return d;
}
const d = sample(8, 150);
const moved = (c: number, off = 0) => ({ ...d, z: d.z.map((v) => v + c), o: d.o.map((v) => v + off) });
const relative = (a: number, b: number): number => Math.abs(a / b - 1);

beforeAll(() => setWarningHandler(() => {}));
afterAll(() => setWarningHandler(null));

describe("O1: clm, an offset with a scale covariate far from 0", () => {
  const model = (c: number, off: number) => clm("y ~ x + offset(o)", moved(c, off), { scale: "~ z" });
  it.each([2000, 6000, 45000])("a constant in the offset changes nothing at z + %d", (c) => {
    const base = model(c, 0), se = clmSummary(base).values.map((r) => r[1]!), ci = clmConfint(base).values.at(-1)!;
    expect(base.convergence.code).toBe(0);
    for (const off of [3, 5, 8, 1000]) {
      const fit = model(c, off);
      expect(fit.convergence.code).toBe(0);
      expect(fit.logLik).toBeCloseTo(base.logLik, 8);
      expect(relative(clmSummary(fit).values.at(-1)![1]!, se.at(-1)!)).toBeLessThan(1e-8);
      clmConfint(fit).values.at(-1)!.forEach((v, i) => expect(relative(v, ci[i]!)).toBeLessThan(1e-6));
      fit.fittedValues.forEach((v, i) => expect(v).toBeCloseTo(base.fittedValues[i]!, 9));
    }
  });
  it("an offset spread far beyond the latent scale", () => {
    // (the scale can grow with the offset: the log-likelihood tends to a limit as the offset is multiplied)
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const e = sample(seed, 150);
      const at = (k: number) => clm("y ~ 1 + offset(q)", { ...e, z: e.z.map((v) => v + 100), q: e.x.map((v) => k * v) }, { scale: "~ z" });
      const near = at(1000);
      for (const k of [10000, 50000]) {
        const fit = at(k);
        expect(fit.convergence.code).toBe(0);
        expect(Math.abs(fit.logLik - near.logLik)).toBeLessThan(10);
      }
    }
  });
  it("the thresholds take it, for each function", () => {
    const a = clm("y ~ x + offset(o)", moved(0, 0)), b = clm("y ~ x + offset(o)", moved(0, 1000));
    Object.values(b.alpha).forEach((v, i) => expect(v - 1000).toBeCloseTo(Object.values(a.alpha)[i]!, 8));
    const newdata = (off: number) => ({ x: [0.2, 1], o: [0.1 + off, off] });
    const p = (f: typeof a, off: number) => clmPredict(f, { newdata: newdata(off), seFit: true });
    expect((p(b, 1000).seFit as number[][]).flat()[1]!).toBeCloseTo((p(a, 0).seFit as number[][]).flat()[1]!, 9);
    const p1 = polr("y ~ x + offset(o)", moved(0, 0)), p2 = polr("y ~ x + offset(o)", moved(0, 1000));
    expect(p2.logLik).toBeCloseTo(p1.logLik, 8);
    expect(polrConfint(p2).values[0]![0]!).toBeCloseTo(polrConfint(p1).values[0]![0]!, 7);
  });
});

describe("O2: emmeans of clmm without an intercept", () => {
  it.each([["y ~ 0 + g + (1|s)", "y ~ g + (1|s)", ["g"]], ["y ~ 0 + g + x + (1|s)", "y ~ g + x + (1|s)", ["g"]], ["y ~ 0 + g*h + (1|s)", "y ~ g*h + (1|s)", ["g", "h"]]] as const)(
    "%s is %s", (without, withOne, specs) => {
      const read = (f: string) => {
        const fit = clmm(f, d);
        return { means: emmSummary(emmeans(fit, [...specs])).data.emmean as number[], tests: jointTests(fit).data["p.value"] as number[] };
      };
      const a = read(without), b = read(withOne);
      expect(a.means).toHaveLength(b.means.length);
      a.means.forEach((v, i) => expect(v).toBeCloseTo(b.means[i]!, 5));
      expect(a.tests).toHaveLength(b.tests.length);
      a.tests.forEach((v, i) => expect(v).toBeCloseTo(b.tests[i]!, 5));
    });
});

describe("O3: clmm, a product or square with a covariate away from 0", () => {
  it.each(["y ~ z*g + (1|s)", "y ~ x*z + (1|s)", "y ~ z + I(z^2) + (1|s)"])("%s: the last standard error at every origin", (f) => {
    const last = (c: number) => clmmSummary(clmm(f, moved(c))).values.at(-1)!;
    const base = last(-10);
    for (const c of [100, 2000, 5000, 9000]) {
      const at = last(c);
      expect(Math.abs(at[0]! - base[0]!) / base[1]!).toBeLessThan(1e-4);
      expect(relative(at[1]!, base[1]!)).toBeLessThan(1e-4);
    }
  });
  it("a constant in the offset", () => {
    const a = clmm("y ~ x + offset(o) + (1|s)", moved(0, 0)), b = clmm("y ~ x + offset(o) + (1|s)", moved(0, 1000));
    expect(b.logLik).toBeCloseTo(a.logLik, 7);
    const p = (f: typeof a, off: number) => clmmPredict(f, { newdata: { x: [0.3], o: [0.2 + off] } }).values[0]! as number[];
    p(b, 1000).forEach((v, i) => expect(v).toBeCloseTo(p(a, 0)[i]!, 6));
  });
});

describe("O4: clm and polr, products with a covariate far from 0", () => {
  const cases: [string, Parameters<typeof clm>[2]][] = [
    ["y ~ z*g", {}], ["y ~ x*z", { link: "probit" }], ["y ~ x + g", { scale: "~ z*h" }], ["y ~ x", { nominal: "~ z*h" }], ["y ~ z*g", { scale: "~ z", nominal: "~ h" }],
  ];
  it.each(cases)("clm %s %j", (f, options) => {
    const read = (c: number) => {
      const fit = clm(f, moved(c), options);
      return { fit, last: clmSummary(fit).values.at(-1)!, p: clmPredict(fit, { newdata: { x: [0.4], z: [7 + c], g: ["b"], h: ["v"] }, seFit: true }) };
    };
    const base = read(0);
    for (const c of [2000, 45000, 2.46e6]) {
      const at = read(c);
      expect(at.fit.convergence.code).toBe(0);
      expect(at.fit.logLik).toBeCloseTo(base.fit.logLik, 7);
      expect(relative(at.last[1]!, base.last[1]!)).toBeLessThan(1e-8);
      (at.p.seFit as number[][])[0]!.forEach((v, i) => expect(v).toBeCloseTo((base.p.seFit as number[][])[0]![i]!, 9));
      const row = (fit: typeof at.fit) => clmConfint(fit).values.at(-1)!;
      if (options?.nominal !== "~ z*h") row(at.fit).forEach((v, i) => expect(v).toBeCloseTo(row(base.fit)[i]!, 6));
    }
    expect(base.fit.convergence.code).toBe(0);
  });
  it("clm: slices, convergence and the main effect's limits on the basis", () => {
    const at = clm("y ~ z*g", moved(45000)), base = clm("y ~ z*g", moved(0));
    const c = clmConvergence(at);
    expect(c.eigenValues.every((v) => v > 0)).toBe(true);
    expect(relative(c.coefficients.stdErr.at(-1)!, clmConvergence(base).coefficients.stdErr.at(-1)!)).toBeLessThan(1e-8);
    expect(clmSlice(at, { parm: "z", grid: 3 }).slices[0]!.logLik[0]!).toBeLessThan(0);
    // gb at 45000 is gb0 - 45000 z:gb: held limits are those of the likelihood, checked by the ratio at the limit
    const [lo] = clmConfint(at, { parm: ["gb"] }).values[0]!;
    const held = clm("y ~ z + z:g + I(g == 'c') + offset(q)", { ...moved(45000), q: d.g.map((g) => (g === "b" ? lo! : 0)) });
    expect(2 * (at.logLik - held.logLik)).toBeCloseTo(3.841459, 3);
  });
  it.each(["y ~ z*g", "y ~ x*z"])("polr %s", (f) => {
    const read = (c: number) => {
      const fit = polr(f, moved(c)), name = Object.keys(fit.coefficients).at(-1)!, s = polrSummary(fit);
      return { fit, se: s.values[Object.keys(fit.coefficients).length - 1]![1]!, ci: polrConfint(fit, { parm: name }).values[0]!, p: polrPredict(fit, { newdata: { x: [0.4], z: [7 + c], g: ["b"] }, type: "probs" }) as { values: number[][] } };
    };
    const base = read(0);
    for (const c of [2000, 45000, 2.46e6]) {
      const at = read(c);
      expect(at.fit.logLik).toBeCloseTo(base.fit.logLik, 7);
      expect(relative(at.se, base.se)).toBeLessThan(1e-7);
      at.ci.forEach((v, i) => expect(v).toBeCloseTo(base.ci[i]!, 7));
      at.p.values[0]!.forEach((v, i) => expect(v).toBeCloseTo(base.p.values[0]![i]!, 8));
    }
  });
  it("emmeans at a far origin", () => {
    const read = (c: number, f: string, options = {}) => emmSummary(emmeans(clm(f, moved(c), options), "g", { at: { z: [7 + c] } })).data as unknown as { emmean: number[]; SE: number[] };
    for (const [f, options] of [["y ~ z*g", {}], ["y ~ g + x", { scale: "~ z*h" }], ["y ~ z*g", { scale: "~ z" }]] as const) {
      const base = read(0, f, options);
      for (const c of [2000, 45000, 2.46e6]) {
        const at = read(c, f, options);
        at.emmean.forEach((v, i) => expect(v).toBeCloseTo(base.emmean[i]!, 7));
        at.SE.forEach((v, i) => expect(v).toBeCloseTo(base.SE[i]!, 7));
      }
    }
  });
});

describe("O5: lmer and glmer with a cell of weight 0 only", () => {
  const p = d.x.map((v, i) => v + (d.g[i] === "b" ? 1 : 0) + (i % 4) * 0.3), b = d.x.map((v) => (v > 0 ? 1 : 0));
  const w = d.g.map((g, i) => (g === "b" && d.h[i] === "v" ? 0 : 1));
  const all: Record<string, unknown[]> = { ...d, p, b };
  const rest = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.filter((_, i) => w[i] === 1)])) as never;
  it("the means are those without the rows", () => {
    const means = (fit: Parameters<typeof emmeans>[0]) => {
      const s = emmSummary(emmeans(fit, ["g", "h"], { lmerDf: "asymptotic" })).data as unknown as Record<string, number[]>;
      return s.emmean ?? s.prob!;
    };
    for (const fit of [
      (data: never, o: object) => lmer("p ~ g*h + (1|s)", data, o),
      (data: never, o: object) => glmer("b ~ g*h + (1|s)", data, { family: "binomial", ...o }),
    ]) {
      const a = means(fit(all as never, { weights: w })), c = means(fit(rest, {}));
      expect(a.filter(Number.isNaN)).toHaveLength(1);
      a.forEach((v, i) => (Number.isNaN(c[i]!) ? expect(v).toBeNaN() : expect(v).toBeCloseTo(c[i]!, 5)));
    }
  });
});

describe("O6: a scale covariate far from 0 and a numeric nominal variable", () => {
  it("the code is that at the origin", () => {
    let crossed = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const e = sample(seed * 7 + 1, 120);
      const code = (c: number) => clm("y ~ g", { ...e, z: e.z.map((v) => v + c) }, { scale: "~ z", nominal: "~ x" }).convergence.code;
      const base = code(0);
      if (base === 0) crossed++;
      expect([20000, 45000].map(code)).toEqual([base, base]);
    }
    expect(crossed).toBeGreaterThan(5);
  });
});
