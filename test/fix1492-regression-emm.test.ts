// 1.49.2, block C1: emmeans (experiments/review2/stage2/models-emm.md and again/models-emm.md)
import { describe, expect, it } from "vitest";
import { contrast, emmeans, emmSummary, emmTest, emtrends, pairs } from "../src/models/emmeans.js";
import { refGrid } from "../src/models/emmGrid.js";
import { lm } from "../src/models/lm.js";
import { glm } from "../src/models/glm.js";
import { coxph } from "../src/models/coxph.js";
import { clm } from "../src/models/clm.js";
import { polr } from "../src/models/polr.js";

const col = (g: unknown, name: string): number[] => (emmSummary(g as never).data as unknown as Record<string, number[]>)[name]!;
const near = (a: readonly number[], b: readonly number[], tol = 1e-7) => {
  expect(a.length).toBe(b.length);
  a.forEach((v, i) => (Number.isNaN(b[i]!) ? expect(v).toBeNaN() : expect(Math.abs(v - b[i]!)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b[i]!)))));
};

describe("rows of weight 0 are not data for estimability", () => {
  const d = { y: [5, 7, 6, 9, 11, 10, 8, 12, 13], g: ["a", "a", "a", "b", "b", "b", "c", "c", "c"] };
  const w = [1, 1, 1, 1, 1, 1, 0, 0, 0];
  it.each([["lm", (x: typeof d) => lm("y ~ g", x, { weights: w })], ["glm", (x: typeof d) => glm("y ~ g", x, { weights: w })]] as const)("%s: a level whose rows all have weight 0", (_, fit) => {
    const e = emmeans(fit(d), "g");
    near(col(e, "emmean"), [6, 10, NaN]);
    near(col(pairs(e), "estimate"), [-4, NaN, NaN]);
  });
  it("an empty cell of two factors, by weights as by removal", () => {
    const A: string[] = [], B: string[] = [], y: number[] = [];
    for (const a of ["a1", "a2"]) for (const b of ["b1", "b2", "b3"]) for (let k = 0; k < 3; k++) { A.push(a); B.push(b); y.push(A.length % 7 + (a === "a2" ? 2 : 0) + k); }
    const keep = y.map((_, i) => !(A[i] === "a2" && B[i] === "b3"));
    const pick = <T>(v: T[]) => v.filter((_, i) => keep[i]);
    const a = emmeans(lm("y ~ A*B", { y, A, B }, { weights: keep.map(Number) }), "A");
    const b = emmeans(lm("y ~ A*B", { y: pick(y), A: pick(A), B: pick(B) }), "A");
    near(col(a, "emmean"), col(b, "emmean"));
  });
});

describe("coxph with aliased columns", () => {
  const rows = Array.from({ length: 24 }, (_, i) => i);
  const cell = rows.map((i) => Math.floor(i / 8));
  const d = { t: rows.map((i) => 1 + ((i * 11) % 23)), e: rows.map((i) => (i % 6 ? 1 : 0)), A: cell.map((c) => ["a1", "a2", "a2"][c]!), B: cell.map((c) => ["b2", "b1", "b2"][c]!) };
  it("the empty cell is not estimable and the observed ones are", () => {
    const e = emmeans(coxph("Surv(t,e) ~ A*B", d), ["A", "B"]);
    const emm = col(e, "emmean");
    expect(emm[0]).toBeNaN();
    for (const i of [1, 2, 3]) expect(Number.isFinite(emm[i]!)).toBe(true);
    // as the fit of one factor for the three cells
    const one = emmeans(coxph("Surv(t,e) ~ c", { ...d, c: cell.map((c) => ["a1b2", "a2b1", "a2b2"][c]!) }), "c");
    near([emm[2]! - emm[1]!, emm[3]! - emm[1]!], [col(one, "emmean")[0]! - col(one, "emmean")[1]!, col(one, "emmean")[2]! - col(one, "emmean")[1]!]);
  });
  it("a covariate that is another plus a constant", () => {
    const x = rows.map((i) => (i * 7) % 5);
    const two = { ...d, g: cell.map((c) => ["p", "q", "r"][c]!), x1: x, x2: x.map((v) => v + 5) };
    const a = emmeans(coxph("Surv(t,e) ~ g + x1 + x2", two), "g");
    const b = emmeans(coxph("Surv(t,e) ~ g + x1", two), "g");
    near(col(a, "emmean"), col(b, "emmean"));
    near(col(pairs(a), "SE"), col(pairs(b), "SE"));
  });
});

describe("case weights of clm, polr and coxph are the data repeated", () => {
  const n = [8, 4, 3, 11, 2, 5, 6, 1, 3, 4, 2, 7];
  const ag = { y: n.map((_, i) => ["low", "mid", "top"][i % 3]!), A: n.map((_, i) => (Math.floor(i / 3) % 2 ? "a2" : "a1")), B: n.map((_, i) => (i < 6 ? "b1" : "b2")), t: n.map((_, i) => 1 + ((i * 5) % 12)), e: n.map((_, i) => (i % 4 ? 1 : 0)), n };
  const long = Object.fromEntries(Object.entries(ag).map(([k, v]) => [k, (v as unknown[]).flatMap((x, i) => new Array(n[i]).fill(x))])) as typeof ag;
  const levels = { y: ["low", "mid", "top"] };
  const fits = {
    clm: (x: typeof ag, w: object) => clm("y ~ A + B", x, { ...w, levels }),
    polr: (x: typeof ag, w: object) => polr("y ~ A + B", x, { ...w, levels }),
    coxph: (x: typeof ag, w: object) => coxph("Surv(t,e) ~ A + B", x, { ...w, ties: "breslow" }),
    glm: (x: typeof ag, w: object) => glm("t ~ A + B", x, w),
    lm: (x: typeof ag, w: object) => lm("t ~ A + B", x, w),
  };
  it.each(Object.entries(fits))("%s", (_, fit) => {
    for (const weights of ["proportional", "cells", "outer"] as const) {
      const a = emmeans(fit(ag, { weights: "n" }), "A", { weights });
      const b = emmeans(fit(long, {}), "A", { weights });
      near(col(a, "emmean"), col(b, "emmean"), 1e-4);
    }
    near([...refGrid(fit(ag, { weights: "n" })).weights], [...refGrid(fit(long, {})).weights]);
  });
});

describe("emtrends", () => {
  const x = [1, 2, 3, 4, 5, 6, 1, 2, 3, 4, 5, 6];
  const g = x.map((_, i) => (i < 6 ? "u" : "v"));
  const y = x.map((v, i) => 1 + v * v * 0.3 + (i > 5 ? v : 0) + Math.sin(i) * 0.2);
  it.each([1, 2, 3, 4])("maxDegree %s reports the points asked for", (maxDegree) => {
    const t = emtrends(lm("y ~ g*poly(x,2)", { x, g, y }), ["g", "x"], { var: "x", maxDegree, at: { x: [3, 5] }, deltaVar: 0.5 });
    expect(t.grid.x!.slice(0, 4)).toEqual([3, 3, 5, 5]);
  });
  it("y linear in log(x) has no quadratic trend in log(x)", () => {
    const u = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15];
    const t = emtrends(lm("y ~ log(x)", { x: u, y: u.map((v) => 2 + 3 * Math.log(v)) }), "~1", { var: "log(x)", maxDegree: 2, at: { x: [2, 5, 10] } });
    const s = col(t, "log(x).trend");
    near([s[0]!], [3], 1e-6);
    expect(Math.abs(s[1]!)).toBeLessThan(1e-6);
  });
  it.each(["y ~ g + factor(x)", "y ~ g + x"])("a factor has no trend (%s)", (f) => {
    const fit = lm(f, { x, g, y }, f.endsWith("+ x") ? { levels: { x: [1, 2, 3, 4, 5, 6] } } : {});
    expect(() => emtrends(fit, "g", { var: "x" })).toThrow(/factor/);
  });
  it("on the response scale with an empty cell", () => {
    const cells = [["a1", "b1"], ["a1", "b2"], ["a2", "b1"]] as const;
    const D = { A: x.map((_, i) => cells[i % 3]![0]), B: x.map((_, i) => cells[i % 3]![1]), x, y: x.map((v, i) => Math.round(v + (i % 3) * 2 + 1)) };
    const fit = glm("y ~ A*B + x", D, { family: "poisson" });
    const t = col(emtrends(fit, ["A", "B"], { var: "x", regrid: "response" }), "x.trend");
    expect(t[3]).toBeNaN();
    // the derivative of exp(eta) is its mean times the slope
    const mu = col(emmeans(fit, ["A", "B"], { type: "response" }), "response") ?? col(emmeans(fit, ["A", "B"], { type: "response" }), "rate");
    const slope = fit.coefficients[fit.model.columnNames.indexOf("x")]!;
    near(t.slice(0, 3), mu.slice(0, 3).map((m) => m * slope), 5e-3);
  });
});

describe("contrasts", () => {
  it("nests of different sizes", () => {
    const drug = ["a", "b", "c", "d", "e"].flatMap((v) => [v, v, v]);
    const route = drug.map((v) => (v < "c" ? "oral" : "iv"));
    const y = drug.map((v, i) => ({ a: 1, b: 6, c: 2, d: 4, e: 13 })[v as "a"]! + (i % 3));
    for (const levels of [undefined, { route: ["oral", "iv"] }]) {
      const p = pairs(emmeans(lm("y ~ route + route:drug", { y, drug, route }, levels ? { levels } : {}), "drug", { by: "route" }));
      const m = emmeans(p, "route");
      const by = Object.fromEntries(m.grid.route!.map((r, i) => [String(r), col(m, "estimate")[i]!]));
      near([by.oral!, by.iv!], [-5, (-2 - 11 - 9) / 3]);
    }
  });
  it.each([8, 30, 50])("polynomial contrasts of %s equal means are 0", (k) => {
    const g = Array.from({ length: 2 * k }, (_, i) => `g${String(Math.floor(i / 2)).padStart(2, "0")}`);
    const c = contrast(emmeans(lm("y ~ g", { g, y: g.map((_, i) => 100 + (i % 2 ? 1 : -1)) }), "g"), "poly");
    const se = col(c, "SE");
    col(c, "estimate").forEach((v, i) => expect(Math.abs(v)).toBeLessThan(1e-9 * se[i]!));
  });
  it("joint test of contrasts where a constant offset cancels but for rounding", () => {
    const g = ["a", "a", "a", "b", "b", "b", "b", "b", "c", "c", "c", "c"];
    const h = g.map((_, i) => (i % 2 ? "u" : "v"));
    const y = g.map((_, i) => Math.sin(i * 3) + i / 4);
    const test = (o: number) => (emmTest(pairs(emmeans(lm("y ~ g + h + offset(o)", { g, h, y, o: g.map(() => o) }), "g", { weights: "cells" })), { joint: true }) as unknown as { data: Record<string, number[]> }).data["F.ratio"]![0]!;
    for (const o of [0.9, 7.7]) expect(Math.abs(test(o) / test(0) - 1)).toBeLessThan(1e-8);
  });
});
