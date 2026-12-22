// The deep check of gamma, lgamma and the incomplete gamma (1.48.0 A1, special1b1 of the 1.44.4 review): R's values at
// 694 designed points (experiments/w148/a1/11-special1b1-deep.R: near the poles, the overflow and underflow edges, near 1
// and 2, the incomplete gamma on both sides of its mode for shapes 1e-10 to 1e10, both tails and logs, qgamma at tail
// probabilities) agree with rStats.js to 1e-13 relative but at these 16 points, where mpmath's values (60 digits at the
// arguments' exact doubles, experiments/w148/a1/c15-judge.py and .txt) are rStats.js's to about 1 ulp and R is off by
// hundreds of ulps or more (D1562).
import { describe, expect, it } from "vitest";
import { gamma, lgamma } from "../src/special/gamma.js";
import { pgamma, qgamma } from "../src/distributions/gamma.js";

const ULP = 2 ** -52;
const within = (got: number, truth: number, ulps: number): boolean => Math.abs(got - truth) <= ulps * Math.max(Math.abs(truth) * ULP, 5e-324);

describe("gamma and the incomplete gamma at the points where R is off (mpmath's values)", () => {
  it("gamma near the poles beyond -170 (R 0 for normal values), at 171 and its subnormal results", () => {
    for (const [x, t] of [[-170.0000000001, -1.3780722094211932e-297], [-170.9999999999, -8.0589018177668597e-300], [-171.0000000001, 8.0589018094759496e-300],
      [-170.99999, -8.0583149513816971e-305], [-171.00001, 8.0574858603620228e-305], [-171.5, 1.9316265431711996e-310], [171, 7.257415615307999e306]] as const) {
      expect(within(gamma(x), t, 2), `gamma(${x}) = ${gamma(x)}`).toBe(true);
    }
  });
  it("lgamma near 1 and 2 (R loses the relative digits there)", () => {
    for (const [x, t] of [[1.0000000001, -5.772157125783244e-11], [1.9999999999, -4.2278437004755317e-11], [0.99999999, 5.7721567602657308e-9],
      [2.00000001, 4.227843357536779e-9], [0.999999999999999, 5.7675430921320138e-16], [2.0000000000000009, 3.7550792262172499e-16]] as const) {
      expect(within(lgamma(x), t, 2), `lgamma(${x}) = ${lgamma(x)}`).toBe(true);
    }
  });
  it("pgamma's far upper tail of a shape of 1e10, as a probability and as a log of the lower tail", () => {
    const t = 5.3686897238508392e-198;
    expect(within(pgamma(10003000000, 1e10, { lowerTail: false }) as number, t, 2)).toBe(true);
    expect(within(pgamma(10003000000, 1e10, { logP: true }) as number, -t, 2)).toBe(true);
  });
  it("qgamma of a shape of 1e-10 near p = 1", () => {
    expect(within(qgamma(0.9999999999, 1e-10) as number, 0.26473698191147402, 2)).toBe(true);
    expect(within(qgamma(-1e-10, 1e-10, { logP: true }) as number, 0.26473701047213684, 2)).toBe(true);
  });
});
