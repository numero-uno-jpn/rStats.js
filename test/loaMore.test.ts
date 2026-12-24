// Regression-based and repeated-measures limits of agreement (1.35.0) against the papers' formulas evaluated with R's
// lm and aov (oracle/loamore.R, fixture loaMore), and their edges by invariance.
import { describe, expect, it } from "vitest";
import { blandAltman, blandAltmanRegression, blandAltmanRepeated } from "../src/index.js";
import { num } from "./helpers/fixture.js";
import { arg, loadHTestFixture } from "./helpers/htest.js";
import { noteTime } from "./helpers/timing.js";

const fixture = loadHTestFixture("loaMore");
const rel = (a: number, b: number, floor = 0): number => (a === b ? 0 : Math.abs(a - b) / Math.max(Math.abs(b), floor));

describe("blandAltmanRegression and blandAltmanRepeated", () => {
  it(`match the papers' formulas with R's lm and aov (${fixture.r_version})`, () => {
    const failures: string[] = [];
    const check = (what: string, got: number, want: number, floor: number): void => {
      const d = rel(got, want, floor);
      if (!(d <= 1e-12)) failures.push(`${what}: R ${want} / TS ${got} (${d.toExponential(2)})`);
    };
    fixture.cases.forEach((c, index) => {
      const a = c.args;
      const e = c.expected as Record<string, string | string[]>;
      const o = {
        ...(a.two === undefined ? {} : { two: arg.num(a.two)! }),
        ...(a.mode === undefined ? {} : { mode: arg.num(a.mode) as 1 | 2 }),
      };
      const x = arg.vec(a.x)!;
      const y = arg.vec(a.y)!;
      if (a.fn === "regression") {
        const r = blandAltmanRegression(x, y, o);
        const scale = Math.max(...r.diffs.map(Math.abs));
        check(`#${index} b0`, r.bias.intercept, num(e.bias![0]!), scale);
        check(`#${index} b1`, r.bias.slope, num(e.bias![1]!), scale / Math.max(...r.means.map(Math.abs)));
        check(`#${index} c0`, r.absResidual.intercept, num(e.absResidual![0]!), scale);
        check(`#${index} c1`, r.absResidual.slope, num(e.absResidual![1]!), scale / Math.max(...r.means.map(Math.abs)));
        (e.lowerLimit as string[]).forEach((v, i) => check(`#${index} lower ${i}`, r.lowerLimit[i]!, num(v), scale));
        (e.upperLimit as string[]).forEach((v, i) => check(`#${index} upper ${i}`, r.upperLimit[i]!, num(v), scale));
        expect(r.n).toBe(num(e.n as string));
        return;
      }
      const subject = arg.vec(a.subject)!;
      const trueValue = arg.str(a.trueValue) as "varying" | "constant" | undefined;
      const r = blandAltmanRepeated(x, y, subject, {
        ...o,
        ...(trueValue === undefined ? {} : { trueValue }),
        ...(a.ySubject === undefined ? {} : { ySubject: arg.vec(a.ySubject)! }),
        ...(a.method === undefined ? {} : { method: arg.str(a.method)! }),
        ...(a.confLevel === undefined ? {} : { confLevel: arg.num(a.confLevel)! }),
      });
      const scale = Math.abs(num(e.sd as string));
      check(`#${index} meanDiff`, r.meanDiff, num(e.meanDiff as string), scale);
      check(`#${index} sd`, r.sd, num(e.sd as string), 0);
      check(`#${index} lower`, r.lowerLimit, num(e.lowerLimit as string), scale);
      check(`#${index} upper`, r.upperLimit, num(e.upperLimit as string), scale);
      // Zou's (2013) MOVER intervals of the limits ("constant", and "varying" with method "zou")
      if (e.lowerCI === undefined) {
        expect(r.lowerLimitConfInt).toBeNull();
        expect(r.upperLimitConfInt).toBeNull();
      } else {
        (e.lowerCI as string[]).forEach((v, i) => check(`#${index} lowerCI ${i}`, r.lowerLimitConfInt![i]!, num(v), scale));
        (e.upperCI as string[]).forEach((v, i) => check(`#${index} upperCI ${i}`, r.upperLimitConfInt![i]!, num(v), scale));
      }
      if (r.method === "zou") {
        check(`#${index} within`, r.components.within!, num(e.within as string), 0);
        expect(r.n).toBe(num(e.n as string));
      } else if (r.trueValue === "varying") {
        const between = num(e.between as string);
        check(`#${index} within`, r.components.within!, num(e.within as string), 0);
        if (between < 0) {
          expect(r.components.between).toBe(0);
          expect(r.warnings).toEqual(["the between-subject variance of the differences is negative: set to 0"]);
        } else check(`#${index} between`, r.components.between!, between, r.components.within!);
        expect(r.n).toBe(num(e.n as string));
      } else {
        check(`#${index} meanDiffs`, r.components.meanDiffs!, num(e.meanDiffs as string), 0);
        check(`#${index} withinX`, r.components.withinX!, num(e.withinX as string), 1e-300);
        check(`#${index} withinY`, r.components.withinY!, num(e.withinY as string), 1e-300);
      }
      expect(r.subjects).toBe(num(e.subjects as string));
    });
    expect(failures, failures.slice(0, 30).join("\n")).toHaveLength(0);
  });

  it("the edges: units, offsets, order, degenerate input", () => {
    const x = [10.2, 12.9, 15.1, 20.4, 22.8, 30.1, 35.5, 41.0, 48.3, 55.2];
    const y = [10.0, 13.5, 14.2, 21.9, 21.0, 32.6, 33.0, 44.8, 44.9, 60.1];
    const base = blandAltmanRegression(x, y);
    for (const c of [2 ** -1000, 2 ** -500, 2 ** 500, 2 ** 1000]) {
      const r = blandAltmanRegression(x.map((v) => v * c), y.map((v) => v * c));
      expect(rel(r.bias.slope, base.bias.slope)).toBeLessThan(1e-15);
      expect(rel(r.upper.intercept, base.upper.intercept * c)).toBeLessThan(1e-15);
    }
    // a common offset of 1e8 moves only the intercepts (double-double sums)
    const off = blandAltmanRegression(x.map((v) => v + 1e8), y.map((v) => v + 1e8));
    expect(rel(off.bias.slope, base.bias.slope)).toBeLessThan(1e-6);
    // a constant difference: slope 0, absolute residuals 0, the limits equal the bias
    const flat = blandAltmanRegression(x, x.map((v) => v - 1));
    expect(flat.bias.slope).toBeCloseTo(0, 14);
    expect(Math.abs(flat.sd.intercept)).toBeLessThan(1e-12);
    expect(() => blandAltmanRegression([1, 2], [1, 2])).toThrow(RangeError);
    expect(() => blandAltmanRegression([1, 1, 1], [2, 2, 2])).toThrow(RangeError);
    expect(() => blandAltmanRegression(x, y.slice(1))).toThrow(TypeError);
    expect(() => blandAltmanRegression(x, y, { two: 0 })).toThrow(RangeError);

    // repeated: one pair per subject is not repeated; with replicates in every subject and the same differences in
    // each, the within variance is 0
    const s = [1, 1, 2, 2, 3, 3];
    const a = [1, 2, 3, 4, 5, 6];
    expect(() => blandAltmanRepeated(a, a.map((v) => v - 1), [1, 2, 3, 4, 5, 6])).toThrow(RangeError);
    const z = blandAltmanRepeated(a, a.map((v) => v - 1), s);
    expect([z.components.within, z.components.between, z.sd]).toEqual([0, 0, 0]);
    // relabelling and reordering the subjects changes nothing
    const subj = [1, 1, 1, 2, 2, 3, 3, 3, 4, 4];
    const xa = [5.2, 5.6, 5.1, 7.9, 8.4, 6.1, 6.5, 6.0, 9.2, 9.0];
    const ya = [5.0, 5.9, 5.4, 7.2, 7.8, 6.3, 6.1, 5.6, 8.8, 9.1];
    const r0 = blandAltmanRepeated(xa, ya, subj);
    const ord = [9, 3, 0, 5, 1, 8, 4, 2, 7, 6];
    const r1 = blandAltmanRepeated(ord.map((i) => xa[i]!), ord.map((i) => ya[i]!), ord.map((i) => `s${10 - subj[i]!}`));
    expect(rel(r1.sd, r0.sd)).toBeLessThan(1e-14);
    expect(rel(r1.meanDiff, r0.meanDiff)).toBeLessThan(1e-14);
    // one replicate per subject with "varying": the ordinary limits (the between variance takes it all) would need a
    // within variance; with exactly one replicate per subject for "constant", only the means' variance counts
    const one = blandAltmanRepeated(xa.slice(0, 4), ya.slice(0, 4), [1, 2, 3, 4], { trueValue: "constant", ySubject: [1, 2, 3, 4] });
    expect(one.sd).toBeCloseTo(blandAltman(xa.slice(0, 4), ya.slice(0, 4)).criticalDiff / 1.96, 14);
    // units
    for (const c of [2 ** -900, 2 ** 900]) {
      const r = blandAltmanRepeated(xa.map((v) => v * c), ya.map((v) => v * c), subj);
      expect(rel(r.sd, r0.sd * c)).toBeLessThan(1e-14);
    }
    expect(() => blandAltmanRepeated(xa, ya, subj.slice(1))).toThrow(TypeError);
    expect(() => blandAltmanRepeated(xa, ya, subj, { trueValue: "x" })).toThrow(RangeError);
    expect(() => blandAltmanRepeated(xa, ya, subj, { ySubject: subj })).toThrow(TypeError);
    // Zou's estimates (1.35.0): equal to the analysis of variance's with the same number of pairs per subject (and a
    // positive between variance); the intervals in units, the mode's mirror, the level's order, invalid options
    const bal = [1, 1, 2, 2, 3, 3, 4, 4];
    const xb = [5.2, 5.6, 7.9, 8.4, 6.1, 6.9, 9.2, 9.0];
    const yb = [4.0, 4.9, 7.6, 8.0, 6.3, 6.1, 8.0, 8.3];
    const an = blandAltmanRepeated(xb, yb, bal);
    const zo = blandAltmanRepeated(xb, yb, bal, { method: "zou" });
    expect(an.components.between).toBeGreaterThan(0);
    expect(rel(zo.meanDiff, an.meanDiff)).toBeLessThan(1e-14);
    expect(rel(zo.sd, an.sd)).toBeLessThan(1e-14);
    expect(an.lowerLimitConfInt).toBeNull();
    const zr = blandAltmanRepeated(xa, ya, subj, { method: "zou" });
    for (const c of [2 ** -900, 2 ** 900]) {
      const r = blandAltmanRepeated(xa.map((v) => v * c), ya.map((v) => v * c), subj, { method: "zou" });
      [0, 1].forEach((i) => {
        expect(rel(r.lowerLimitConfInt![i]!, zr.lowerLimitConfInt![i]! * c)).toBeLessThan(1e-14);
        expect(rel(r.upperLimitConfInt![i]!, zr.upperLimitConfInt![i]! * c)).toBeLessThan(1e-14);
      });
    }
    const zm = blandAltmanRepeated(xa, ya, subj, { method: "zou", mode: 2 });
    expect(rel(zm.lowerLimitConfInt![0]!, -zr.upperLimitConfInt![1]!)).toBeLessThan(1e-14);
    const z9 = blandAltmanRepeated(xa, ya, subj, { method: "zou", confLevel: 0.9 });
    expect(z9.lowerLimitConfInt![0]!).toBeGreaterThan(zr.lowerLimitConfInt![0]!);
    expect(z9.upperLimitConfInt![1]!).toBeLessThan(zr.upperLimitConfInt![1]!);
    expect(zr.lowerLimitConfInt![0]!).toBeLessThan(zr.lowerLimit);
    expect(zr.lowerLimitConfInt![1]!).toBeGreaterThan(zr.lowerLimit);
    expect(() => blandAltmanRepeated(xa, ya, subj, { method: "reml" })).toThrow(RangeError);
    for (const confLevel of [0, 1, -0.5, Number.NaN]) expect(() => blandAltmanRepeated(xa, ya, subj, { confLevel })).toThrow(RangeError);
    // a method without replicates ("constant") leaves its component out of the interval (df 0)
    const c1 = blandAltmanRepeated(xa, ya.slice(0, 4), subj, { trueValue: "constant", ySubject: [1, 2, 3, 4] });
    expect(c1.lowerLimitConfInt!.every(Number.isFinite)).toBe(true);
    // large data
    const n = 20000;
    const sub = Array.from({ length: n }, (_, i) => i % 500);
    const xx = sub.map((g, i) => g + Math.sin(i));
    const yy = sub.map((g, i) => g + Math.cos(i * 1.7));
    const t = performance.now();
    expect(blandAltmanRepeated(xx, yy, sub).subjects).toBe(500);
    expect(blandAltmanRepeated(xx, yy, sub, { trueValue: "constant" }).subjects).toBe(500);
    noteTime(performance.now() - t, 3000);
  });
});
