import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { geeglm } from "../src/models/gee.js";
import type { GeeCorrelation, GeeOptions } from "../src/models/gee.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures/w148b7gee.json", import.meta.url), "utf8"));
const cases: Record<string, [string, string, GeeCorrelation, Partial<GeeOptions>]> = {
  a: ["y ~ x", "gaussian", "exchangeable", {}], b: ["y ~ x", "gaussian", "independence", {}],
  c: ["y ~ x", "gaussian", "ar1", {}], d: ["y ~ x", "gaussian", "unstructured", {}],
  e: ["b ~ x", "binomial", "exchangeable", {}], f: ["cnt ~ x", "poisson", "exchangeable", {}],
  g: ["y ~ x", "gaussian", "exchangeable", {}], h: ["cnt ~ x", "poisson", "independence", {}],
  i: ["y ~ x", "gaussian", "exchangeable", { weights: "w" }], j: ["cnt ~ x", "poisson", "ar1", {}],
};
const frame = (rows: Record<string, number>[]) => Object.fromEntries(Object.keys(rows[0]!).map((k) => [k, rows.map((r) => r[k]!)]));

describe("geeglm std.err jack, j1s and fij (1.48.0 B7)", () => {
  for (const [key, [formula, family, corstr, extra]] of Object.entries(cases)) {
    const ref = fx[key];
    const data = frame(ref.data);
    for (const se of ["jack", "j1s", "fij"] as const) {
      it(`case ${key} ${se}`, () => {
        const fit = geeglm(formula, data, { id: "id", family: family as "gaussian", corstr, "std.err": se, epsilon: 1e-10, maxit: 100, ...extra });
        const r = ref[se].vcov as number[][];
        for (let a = 0; a < r.length; a++) for (let b = 0; b < r.length; b++) {
          expect(Math.abs(fit.covariance[a]![b]! / r[a]![b]! - 1)).toBeLessThan(1e-7);
        }
      });
    }
  }
  it("default control", () => {
    const data = frame(fx.a.data);
    const f = geeglm("y ~ x", data, { id: "id", corstr: "exchangeable", "std.err": "fij" });
    const j = geeglm("y ~ x", data, { id: "id", corstr: "exchangeable", "std.err": "jack" });
    for (const [fit, ref] of [[f, fx.defaultControl], [j, fx.defaultControlJack]] as const)
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++)
        expect(Math.abs(fit.covariance[a]![b]! / ref.vcov[a][b] - 1)).toBeLessThan(1e-3);
  });
  it("jackknife with a fixed scale is refused (not checked against R)", () => {
    expect(() => geeglm("y ~ x", frame(fx.a.data), { id: "id", "std.err": "jack", "scale.fix": true })).toThrow(RangeError);
  });
  it("rejects an unknown method", () => {
    expect(() => geeglm("y ~ x", frame(fx.a.data), { id: "id", "std.err": "boot" as "jack" })).toThrow(RangeError);
  });
});
