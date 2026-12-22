// clmSlice and clmConvergence (1.48.0 B5, D0862): R's slice() and convergence() of an ordinal::clm fit.
// R's values: experiments/w148/b5/10-clm-slice-values.R (.txt); the wine data of ordinal.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clm, clmConvergence, clmSlice } from "../src/entries/regression.js";

const TXT = (JSON.parse(readFileSync("test/fixtures/w148b5clm.json", "utf8")) as { lines: string[] }).lines; // fixtures/w148b5clm.json: the output of experiments/w148/b5/10-clm-slice-values.R
const wine = JSON.parse(TXT.find((l) => l.startsWith("wine: "))!.slice(6)) as Record<string, string[]>;
const levels = { rating: ["1", "2", "3", "4", "5"] };
type Slice = { name: string; value: number[]; logLik: number[]; quad?: number[] };
const R = new Map<string, Slice[]>();
let cur: Slice[] | undefined;
let sl: Slice | undefined;
for (const line of TXT) {
  const h = /^---- (.*?)\s*$/.exec(line);
  if (h !== null) R.set(h[1]!, (cur = []));
  const nm = /^name: (.*?)\s*$/.exec(line);
  if (nm !== null && cur !== undefined) cur.push((sl = { name: nm[1]!, value: [], logLik: [] }));
  const f = /^(value|logLik|quad): (\[.*\])\s*$/.exec(line);
  if (f !== null && sl !== undefined) (sl as Record<string, unknown>)[f[1]!] = JSON.parse(f[2]!);
}
const close = (a: readonly number[], b: readonly number[], d = 6): void => {
  expect(a).toHaveLength(b.length);
  b.forEach((v, i) => expect(a[i]!).toBeCloseTo(v, d));
};
function like(label: string, fit: ReturnType<typeof clm>, opts: Parameters<typeof clmSlice>[1]): void {
  const got = clmSlice(fit, opts).slices;
  const want = R.get(label)!;
  expect(got.map((s) => s.name)).toEqual(want.map((s) => s.name));
  got.forEach((s, i) => {
    close(s.value, want[i]!.value);
    close(s.logLik, want[i]!.logLik, 6);
    if (want[i]!.quad === undefined) expect(s.quad).toBeUndefined();
    else close(s.quad!, want[i]!.quad!, 9);
  });
}
describe("clmSlice", () => {
  const fm = clm("rating ~ temp + contact", wine, { levels });
  it("all the coefficients", () => like("logit", fm, { lambda: 2, grid: 5 }));
  it("a coefficient, without the quadratic approximation", () => like("parm-nquad", fm, { parm: "tempwarm", lambda: 3, grid: 7, quadApprox: false }));
  it("by position", () => expect(clmSlice(fm, { parm: 5, lambda: 1, grid: 3 }).slices[0]!.name).toBe("tempwarm"));
  it("grid 1 is the lower end, as R's seq(lo, hi, length.out = 1) (1.48.0's review S3; R: experiments/w148/p9/01-review-s1-s3.txt)", () => {
    const v = clmSlice(fm, { parm: 1, grid: 1 }).slices[0]!.value;
    expect(v.length).toBe(1);
    expect(Math.abs(v[0]! - -2.7489462502643907)).toBeLessThan(1e-5);
  });
  it("scale and nominal effects with the probit link", () => like("scale-nominal-probit", clm("rating ~ temp", wine, { levels, scale: "~ contact", nominal: "~ contact", link: "probit" }), { lambda: 1.5, grid: 5 }));
  it("symmetric thresholds", () => like("symmetric", clm("rating ~ temp + contact", wine, { levels, threshold: "symmetric" }), { lambda: 2, grid: 5 }));
  it("checks its arguments", () => {
    expect(() => clmSlice(fm, { lambda: 0 })).toThrow(/lambda/);
    expect(() => clmSlice(fm, { parm: "zz" })).toThrow(/parm/);
  });
});
describe("clmConvergence", () => {
  const blocks = TXT.join("\n").split("---- convergence\n")[1]!.split("\n");
  const val = (k: string): string[] => blocks.filter((l) => l.startsWith(`${k}: `)).map((l) => l.slice(k.length + 2));
  const fits = [
    clm("rating ~ temp + contact", wine, { levels }),
    clm("rating ~ temp", wine, { levels, scale: "~ contact", nominal: "~ contact", link: "probit" }),
    clm("rating ~ temp + contact", wine, { levels, threshold: "symmetric" }),
  ];
  it("the condition number, the eigenvalues of the Hessian, the estimates and standard errors", () => {
    fits.forEach((f, i) => {
      const cv = clmConvergence(f);
      const ev = JSON.parse(val("eigen")[i]!) as number[];
      expect(cv.info.condH).toBeCloseTo(ev[0]! / ev[ev.length - 1]!, 5);
      close(cv.eigenValues, JSON.parse(val("eigen")[i]!), 5);
      close(cv.coefficients.estimate, JSON.parse(val("estimate")[i]!), 6);
      close(cv.coefficients.stdErr, JSON.parse(val("stderr")[i]!), 6);
      expect(cv.coefficients.gradient.every((g) => Math.abs(g) < 1e-6)).toBe(true);
      expect(cv.coefficients.error.every((g) => Math.abs(g) < 1e-6)).toBe(true);
      expect(cv.convergence.code).toBe(0);
    });
  });
});
