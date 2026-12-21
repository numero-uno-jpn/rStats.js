// The forms of the demo's Sample size and power tab (demo/powerForms.js) against R: for every form and every input of
// its check, the R code the form shows was run in R (oracle/demopower.R, written by scripts/demo-power-forms.mjs;
// R's numbers in test/fixtures/demo-power-forms.json), and the form's run() in rStats.js gives the same numbers.
// Regenerate with `node scripts/demo-power-forms.mjs && npm run oracle -- demopower`.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as lib from "../src/index.js";
// @ts-expect-error a JavaScript module of the demo
import { POWER, formInputs } from "../demo/powerForms.js";
// @ts-expect-error a JavaScript script of the repository
import { caseProgram, cases } from "../scripts/demo-power-forms.mjs";

interface Check {
  inputs: Record<string, unknown>[];
  js: (result: unknown, d: Record<string, unknown>) => number[];
  r: (d: Record<string, unknown>) => string;
  /** The tolerance of the numbers (one for all, or one each): relative, or absolute as { abs }; 1e-8 when absent */
  tol?: (d: Record<string, unknown>) => Tol | Tol[];
  /** Why a tolerance is looser than 1e-8 (required then) */
  tolNote?: string;
}
type Tol = number | { abs: number };
interface Spec {
  id: string;
  fns: string[];
  run: (l: unknown, d: Record<string, unknown>) => unknown;
  check: Check;
}
interface Case {
  key: string;
  spec: Spec;
  d: Record<string, unknown>;
}

const path = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const fixture = JSON.parse(readFileSync(path("test/fixtures/demo-power-forms.json"), "utf8")) as { cases: Record<string, { program: string; values: string[] | string }> };
const parseR = (s: string) => ({ Inf: Infinity, "-Inf": -Infinity, NA: NaN, NaN: NaN })[s] ?? Number(s);

describe("the forms of the demo's Sample size and power tab against R", () => {
  it("oracle/demopower.R is up to date with demo/powerForms.js", () => {
    expect(() => execFileSync("node", [path("scripts/demo-power-forms.mjs"), "--check"], { stdio: "pipe" })).not.toThrow();
  });

  it("15 forms, each with checks of every choice of what to solve for", () => {
    expect((POWER as Spec[]).length).toBe(15);
    for (const spec of POWER as Spec[]) {
      expect(spec.check.inputs.length, spec.id).toBeGreaterThanOrEqual(2);
      // every function the form imports is in the library
      for (const f of spec.fns) expect(typeof (lib as Record<string, unknown>)[f], `${spec.id}: ${f}`).toBe("function");
      const solve = (spec as unknown as { inputs: { key: string; options?: unknown[] }[] }).inputs.find((i) => i.key === "solve");
      if (solve) for (const o of solve.options!) expect(spec.check.inputs.map((c) => formInputs(spec, c).solve), `${spec.id}: solve for ${o}`).toContain(o);
    }
  });

  it("a tolerance looser than 1e-8 has a written reason", () => {
    for (const { key, spec, d } of cases() as Case[]) {
      const tol = spec.check.tol?.(d) ?? 1e-8;
      const loose = (Array.isArray(tol) ? tol : [tol]).some((x) => (typeof x === "number" ? x : x.abs) > 1e-8);
      if (loose) expect(spec.check.tolNote, key).toMatch(/D\d{4}/);
    }
  });

  for (const { key, spec, d } of cases() as Case[]) {
    it(`${key} matches R`, () => {
      const r = fixture.cases[key];
      expect(r, `${key}: no R result (run the oracle)`).toBeDefined();
      // the fixture comes from the code the form shows now
      expect(r!.program).toBe(caseProgram(spec, d));
      expect(Array.isArray(r!.values), `${key}: R failed: ${String(r!.values)}`).toBe(true);
      const expected = (r!.values as string[]).map(parseR);
      const actual = spec.check.js(spec.run(lib, d), d);
      expect(actual.length, key).toBe(expected.length);
      const tol = spec.check.tol?.(d) ?? 1e-8;
      actual.forEach((a, i) => {
        const want = expected[i]!;
        if (!Number.isFinite(want)) return expect(Object.is(a, want) || (Number.isNaN(a) && Number.isNaN(want)), `${key}[${i}]`).toBe(true);
        const t = Array.isArray(tol) ? tol[i]! : tol;
        const err = typeof t !== "number" || want === 0 ? Math.abs(a - want) : Math.abs(a - want) / Math.abs(want);
        expect(err, `${key}[${i}]: ${a} vs R ${want}`).toBeLessThanOrEqual(typeof t === "number" ? t : t.abs);
      });
    });
  }
});
