// smoothRoc (binormal and density smoothing, 1.35.0) against pROC's smooth (oracle/smoothroc.R,
// oracle/roc-behaviour.md sections 8 and "1.35.0"): every point within 1e-13 (absolute, the values are in [0, 1];
// R's lm and density sum in other orders), the AUC and the binormal coefficients within 1e-13 relative, pROC's error.
import { describe, expect, it } from "vitest";
import { roc, smoothRoc } from "../src/index.js";
import { loadAnovaFixture } from "./helpers/anova.js";
import { num } from "./helpers/fixture.js";

const fixture = loadAnovaFixture("smoothRoc");
const nums = (v: unknown): number[] => (Array.isArray(v) ? v.map((x) => num(x as string)) : [num(v as string)]);

describe("smoothRoc against R's smooth", () => {
  fixture.cases.forEach((c, index) => {
    const a = c.args as Record<string, unknown>;
    it(`#${index} ${a.method as string}`, () => {
      const r = roc({ controls: nums(a.controls), cases: nums(a.cases) }, a.direction === undefined ? {} : { direction: a.direction as ">" });
      const options = {
        method: a.method as string,
        ...(a.n === undefined ? {} : { n: num(a.n as string) }),
        ...(a.bw === undefined ? {} : { bw: /^[a-z]/.test(a.bw as string) ? (a.bw as string) : num(a.bw as string) }),
        ...(a.adjust === undefined ? {} : { adjust: num(a.adjust as string) }),
        ...(a.kernel === undefined ? {} : { kernel: a.kernel as string }),
      };
      const e = c.expected as Record<string, unknown>;
      if (e.error !== undefined) {
        expect(() => smoothRoc(r, options)).toThrow(e.error as string);
        return;
      }
      const s = smoothRoc(r, options);
      const se = nums(e.sensitivities);
      const sp = nums(e.specificities);
      expect(s.sensitivities.length).toBe(se.length);
      s.sensitivities.forEach((v, i) => expect(Math.abs(v - se[i]!), `se[${i}] ${v} vs ${se[i]}`).toBeLessThanOrEqual(1e-13));
      s.specificities.forEach((v, i) => expect(Math.abs(v - sp[i]!), `sp[${i}] ${v} vs ${sp[i]}`).toBeLessThanOrEqual(1e-13));
      expect(Math.abs(s.auc - num(e.auc as string))).toBeLessThanOrEqual(1e-13 * num(e.auc as string));
      expect(s.direction).toBe(e.direction);
      if (e.coefficients !== undefined) nums(e.coefficients).forEach((v, k) => expect(Math.abs(s.coefficients![k]! - v)).toBeLessThanOrEqual(1e-13 * Math.abs(v)));
      expect(s.warnings).toEqual(e.warnings);
    });
  });
});
