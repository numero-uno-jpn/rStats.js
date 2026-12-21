// The independent review of the mixed models' data path (1.44.3, experiments/review1443-mixed.md): each failed before.
// The values marked "R" are lme4's on R 4.6.2 (the review's probes).
import { describe, expect, it } from "vitest";
import { confintLmer, glmer, glmerPredict, lmer, lmerPredict, simulateLmer } from "../src/entries/mixed.js";
import { kenwardRoger } from "../src/entries/emmeans.js";
import { lmerAnova } from "../src/entries/mixed.js";
import { clm, clmAnova } from "../src/entries/regression.js";
import fixtureJson from "./fixtures/m1443-containment.json" with { type: "json" };

type ContainmentCase = { formula: string; model: "lmer" | "clm"; II: Record<string, number>; III: Record<string, number> };
const fixture = fixtureJson as unknown as { sets: { source: string; data: Record<string, (string | number)[]>; cases: ContainmentCase[] }[] };

const nine = { y: [9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4], x: [1, 2, 3, 1, 2, 3, 1, 2, 3], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"] };
const close = (a: readonly number[], b: readonly number[], tol: number) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, tol));

describe("mixed models: the review of 1.44.3", () => {
  it("M1: simulate with useU (or reForm null) and newparams without theta centres on the fitted values (R)", () => {
    const fit = lmer("y ~ 1 + (1 | g)", { y: nine.y, g: nine.g });
    for (const o of [{ useU: true }, { reForm: null }] as const) {
      const sim = simulateLmer(fit, { seed: 1, ...o, newparams: { sigma: 1e-8 } })[0]!;
      close(sim as number[], [10.101, 10.101, 10.101, 12.376, 12.376, 12.376, 8.056, 8.056, 8.056], 3);
    }
  });
  it("M2: simulate's reForm selects the columns it names, not those whose name it contains", () => {
    const n = 48;
    const g = Array.from({ length: n }, (_, i) => `g${Math.floor(i / 6)}`);
    const x = Array.from({ length: n }, (_, i) => ((i * 37) % 11) / 3);
    const x2 = Array.from({ length: n }, (_, i) => ((i * 53) % 13) / 4);
    const y = x.map((v, i) => 1 + v + 0.5 * x2[i]! + Math.floor(i / 6) * 0.7 * (1 + x2[i]! / 3) + ((i * 29) % 7) / 5);
    const f1 = lmer("y ~ x + x2 + (x + x2 || g)", { y, x, x2, g });
    const f2 = lmer("y ~ u + x2 + (u + x2 || g)", { y, u: x, x2, g });
    expect(simulateLmer(f1, { seed: 1, reForm: "~(0+x2|g)" })[0]).toEqual(simulateLmer(f2, { seed: 1, reForm: "~(0+x2|g)" })[0]);
  });
  it("M3: glmer with a missing weight forms scale(x) on every row, as for a missing response (R)", () => {
    const y = [3, 3, 4, 1, 2, 2, 1, 2, 3, 1, 3, 5, 0, 3, 3, 4, 5, 2, 1, 0, 3, 3, 2, 3, 1, 4, 3, 4, 4, 3, 0, 3, 2, 3, 2, 5];
    const x = y.map((_, i) => (i === 0 ? 100 : (i % 6) + ((i * 7919) % 97) / 100));
    const g = y.map((_, i) => `g${Math.floor(i / 6)}`);
    const w = y.map((_, i) => (i === 0 ? NaN : 1));
    const a = glmer("y ~ scale(x) + (1 | g)", { y, x, g }, { family: "poisson", weights: w });
    const b = glmer("y ~ scale(x) + (1 | g)", { y: y.map((v, i) => (i === 0 ? null : v)), x, g }, { family: "poisson" });
    close(a.fixef as number[], b.fixef as number[], 8);
    close(glmerPredict(a, { reForm: false }).fit as number[], (glmerPredict(b, { reForm: false }).fit as number[]), 8);
  });
  it("M4: newoffset has one value per row used, whatever newdata's first column", () => {
    const d = { y: [2, 3, 6, 7, 8, 1, 0, 3, 2, 5, 4, 6, 9, 8, 13, 0, 2, 1, 4, 3], x: [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5], g: ["a", "a", "a", "a", "a", "b", "b", "b", "b", "b", "c", "c", "c", "c", "c", "d", "d", "d", "d", "d"] };
    const fit = glmer("y ~ x + (1 | g)", d, { family: "poisson", offset: new Array(20).fill(0) });
    const ok = glmerPredict(fit, { newdata: { x: [1, 2], g: ["a", "b"] }, newoffset: [0, 1] }).fit;
    expect(glmerPredict(fit, { newdata: { id: ["only"], x: [1, 2], g: ["a", "b"] }, newoffset: [0, 1] }).fit).toEqual(ok);
    expect(() => glmerPredict(fit, { newdata: { id: [1, 2, 3], x: [1, 2], g: ["a", "b"] }, newoffset: [0, 1, 2] })).toThrow("newoffset must have one value per row");
  });
  it("M5: simulate takes reForm \"~ 0\" (R) and a factor's columns, as predict does", () => {
    const fit = lmer("y ~ x + (1 | g)", nine);
    expect(simulateLmer(fit, { seed: 1, reForm: "~ 0" })[0]).toEqual(simulateLmer(fit, { seed: 1, reForm: "~0" })[0]);
    const A = nine.y.map((_, i) => (i % 2 === 0 ? "p" : "q"));
    const h = nine.y.map((_, i) => `h${i % 3}`);
    const f = lmer("y ~ A + (0 + A | g) + (1 | h)", { y: nine.y, A, g: nine.g, h });
    expect(() => simulateLmer(f, { seed: 1, reForm: "~(0 + A | g)" })).not.toThrow();
  });
  it("M6: undefined in newdata is missing, as in the fit", () => {
    const fit = lmer("y ~ x + (1 | g)", nine);
    // (a missing row's prediction is NaN, as with null)
    expect(lmerPredict(fit, { newdata: { x: [1, undefined as unknown as number], g: ["a", "b"] } }).fit[1]).toBeNaN();
    const withNull = lmerPredict(fit, { newdata: { x: [1, 2], g: ["a", null] }, allowNewLevels: true }).fit;
    expect(lmerPredict(fit, { newdata: { x: [1, 2], g: ["a", undefined as unknown as string] }, allowNewLevels: true }).fit).toEqual(withNull);
  });
});

describe("mixed models, the inference side: the review of 1.44.3 (experiments/review1443-mixed2.md)", () => {
  const d = { y: nine.y.concat([9.1, 12.5, 7.9]), x: nine.x.concat([2, 2, 2]), g: nine.g.concat(["a", "b", "c"]) };
  it("M5: confint's rows in the order given (an index out of range is skipped, M2 kept: R is not uniform there)", () => {
    const fit = lmer("y ~ x + (1 | g)", d);
    expect(confintLmer(fit, { method: "Wald", parm: [4, 1] }).names).toEqual(["x", ".sig01"]);
  });
  it("M3: a level that is not a number is an error", () => {
    const fit = lmer("y ~ x + (1 | g)", d);
    expect(() => confintLmer(fit, { method: "Wald", level: "0.9" as unknown as number })).toThrow("'level' must be a number");
  });
  it("M4, M6: kenwardRoger's ddf checks L's width; the result is a copy", () => {
    const fit = lmer("y ~ x + (1 | g)", d);
    const kr = kenwardRoger(fit);
    expect(() => kr.ddf([[1, 0, 0]])).toThrow("non-conformable arguments");
    const before = kr.vcovAdj[1]![1];
    kr.vcovAdj[1]![1] = 1e9;
    expect(kenwardRoger(fit).vcovAdj[1]![1]).toBe(before);
  });
});

// M1: lmerTest's containment in Types II and III counts only the variables coded by contrasts (R's code 1), so `x` is
// not contained in `f:x` without `f`, and `h:x:f` (all code 2) is contained in `h`. R's values: 52 designed formulas
// of lmerTest and 6 of ordinal's clm (experiments/m1443-containment-probe*.R, test/fixtures/m1443-containment.json).
describe("mixed models: lmerTest's containment (1.44.3 M1)", () => {
  const levels = { f: ["lo", "mid", "hi"], h: ["a", "b"], k: ["p", "q"], o: ["A", "B", "C", "D"] };
  for (const set of fixture.sets) {
    for (const c of set.cases) {
      it(`${c.model} ${c.formula} (${set.source.replace("experiments/", "")})`, () => {
        for (const type of ["II", "III"] as const) {
          let terms: string[], stat: number[];
          if (c.model === "clm") {
            const r = clmAnova(clm(c.formula, set.data, { levels }), { type });
            terms = r.rows;
            stat = r.values.map((v) => v[1]!);
          } else {
            const a = lmerAnova(lmer(`${c.formula} + (1 | g)`, set.data, { levels }), { type });
            terms = a.terms;
            stat = a.F;
          }
          const expected = c[type];
          expect(terms.filter((t) => t in expected)).toEqual(Object.keys(expected));
          for (const [term, value] of Object.entries(expected)) expect(stat[terms.indexOf(term)]! / value - 1, `${type} ${term}`).toBeCloseTo(0, 5);
        }
      });
    }
  }
});
