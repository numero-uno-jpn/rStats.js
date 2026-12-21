// 1.34.0: polyroot at multiple and close roots against R (oracle/polyroot134.R, test/fixtures/polyroot134.json;
// experiments/check134-X2-log.md). R's polyroot returns the centre of a double, triple, four-, five- or eight-fold root
// (to 1e-11 for the eight-fold root); rStats.js's eigenvalues spread such a root by about eps^(1/m) and it is now
// returned as m copies of the multiple root. Close but distinct roots stay apart.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { polyroot } from "../src/numerics/polyroot.js";

interface Case {
  name: string;
  coef: string[];
  re: string[];
  im: string[];
  built_re: string[];
  built_im: string[];
  multiple: boolean;
  exact?: { re: string[]; im: string[] };
}
const F = JSON.parse(readFileSync(new URL("./fixtures/polyroot134.json", import.meta.url), "utf8")) as { cases: Case[] };
const nums = (a: readonly string[]): number[] => a.map(Number);
type Roots = { re: number[]; im: number[] };
const rootsOf = (re: readonly string[], im: readonly string[]): Roots => ({ re: nums(re), im: nums(im) });

/** The largest distance from each root of `got` to its own root of `want` (matched greedily), relative to max(1, |root|) */
function setDistance(got: Roots, want: Roots): number {
  if (got.re.length !== want.re.length) return Infinity;
  const used = new Array<boolean>(want.re.length).fill(false);
  let worst = 0;
  got.re.forEach((r, k) => {
    const i = got.im[k]!;
    let best = -1, bd = Infinity;
    want.re.forEach((x, j) => {
      if (used[j]) return;
      const d = Math.hypot(r - x, i - want.im[j]!);
      if (d < bd) { bd = d; best = j; }
    });
    used[best] = true;
    worst = Math.max(worst, bd / Math.max(1, Math.hypot(r, i)));
  });
  return worst;
}

// Where R's roots are not the multiple root's centre (knownDifference): next to other roots R returns a double or
// triple root as roots that are not conjugate, 1e-8 to 1e-7 off (also experiments/check134-fix-log.md, 1c), and it
// splits a complex double or triple root by 7e-9 to 3e-8; rStats.js returns the multiple root (checked against the
// roots the polynomial was built from below)
const R_OFF = new Set([
  "(1 - 0.5z)^2 (1 + 0.3z)", "(1 - 0.9z)^2 (1 - 0.5z)", "(z - 1)^2 (z - 2)^3 (z + 3)", "(z - 1)^3 (z^2 + 1)",
  "(z^2 - 2z + 2)^2", "(z^2 + 0.5z + 1)^2", "(z^2 + 1)^3",
]);

describe("polyroot: multiple roots as R gives them", () => {
  const multiple = F.cases.filter((c) => c.multiple);
  it("has double, triple, eight-fold, complex and neighbouring multiple roots", () => {
    expect(multiple.length).toBeGreaterThanOrEqual(15);
    expect(multiple.some((c) => c.name === "(z + 1)^8") && multiple.some((c) => c.name === "(z^2 - 2z + 2)^2")).toBe(true);
  });
  it.each(multiple.map((c) => [c.name, c] as const))("%s", (_name, c) => {
    const got = polyroot(nums(c.coef));
    const built = rootsOf(c.built_re, c.built_im);
    // the multiple root to the rounding of the coefficients (the built roots are those of the exact factors)
    expect(setDistance(got, built)).toBeLessThan(2e-15);
    const dR = setDistance(got, rootsOf(c.re, c.im));
    if (R_OFF.has(c.name)) {
      // R is off by 1e-8 .. 4e-8 here; rStats.js is closer to the built roots than R
      expect(dR).toBeGreaterThan(1e-9);
      expect(setDistance(rootsOf(c.re, c.im), built)).toBeGreaterThan(1e-9);
    } else expect(dR).toBeLessThan(2e-10);
    // a quadratic with rounded coefficients has two exact roots about sqrt(eps) apart; the double root returned is
    // their centre
    if (c.exact !== undefined) {
      const e = rootsOf(c.exact.re, c.exact.im);
      const cr = (e.re[0]! + e.re[1]!) / 2, ci = (e.im[0]! + e.im[1]!) / 2;
      got.re.forEach((r, k) => expect(Math.hypot(r - cr, got.im[k]! - ci)).toBeLessThan(4e-16 * Math.hypot(cr, ci)));
    }
  });
  it("a multiple root is returned as equal copies (also its conjugate)", () => {
    const d = polyroot([1, -1.8, 0.81]);
    expect(d.re[0]).toBe(d.re[1]);
    expect(d.im).toEqual([0, 0]);
    const c = polyroot([4, -8, 8, -4, 1]);
    expect(c.re.every((v) => v === c.re[0])).toBe(true);
    expect(c.im[0]).toBe(c.im[1]);
    expect(c.im[2]).toBe(-c.im[0]!);
    expect(c.im[3]).toBe(c.im[2]);
  });
});

describe("polyroot: close but distinct roots", () => {
  const close = F.cases.filter((c) => !c.multiple);
  it.each(close.map((c) => [c.name, c] as const))("%s", (_name, c) => {
    const got = polyroot(nums(c.coef));
    const R = rootsOf(c.re, c.im);
    if (c.exact !== undefined) {
      const e = rootsOf(c.exact.re, c.exact.im);
      const size = Math.hypot(e.re[0]!, e.im[0]!);
      const gap = Math.hypot(e.re[0]! - e.re[1]!, e.im[0]! - e.im[1]!) / size;
      if (got.re[0] === got.re[1] && got.im[0] === got.im[1]) {
        // closer than about 2e-7 (relative): a double root of a polynomial within rounding, returned at the centre
        // of the exact roots, as R merges them (0.9 and 0.9000001)
        expect(gap).toBeLessThan(2.5e-7);
        expect(Math.hypot(got.re[0]! - (e.re[0]! + e.re[1]!) / 2, got.im[0]! - (e.im[0]! + e.im[1]!) / 2)).toBeLessThan(4e-16 * size);
        expect(setDistance(got, R)).toBeLessThan(1e-10);
      } else {
        // resolved: a root's error is about eps over the relative gap, as R's (R: 2.4e-9 at 1e-6, 3e-13 at 1e-4)
        expect(gap).toBeGreaterThan(1.5e-7);
        expect(setDistance(got, e)).toBeLessThanOrEqual(Math.max(16 * Number.EPSILON / gap, 1e-15));
      }
    } else {
      // the roots of the rounded coefficients move by about eps over the products of the gaps: 1e-8 here
      const built = rootsOf(c.built_re, c.built_im);
      const mine = setDistance(got, built), theirs = setDistance(R, built);
      expect(mine).toBeLessThan(1e-8);
      // R is close to rStats.js, or farther from the built roots (the cubic with roots 1e-6 apart: R 5.6e-8 off)
      if (setDistance(got, R) > 1e-8) expect(theirs).toBeGreaterThan(10 * mine);
    }
  });
  it("the merge is at about 2e-7: roots 1e-7 apart are one double root, 1e-6 apart two", () => {
    const one = polyroot([0.9 * 0.9000001, -(0.9 + 0.9000001), 1]);
    expect(one.re[0]).toBe(one.re[1]);
    const two = polyroot([0.9 * 0.900001, -(0.9 + 0.900001), 1]);
    expect(Math.abs(two.re[1]! - two.re[0]! - 1e-6)).toBeLessThan(1e-9);
  });
});
