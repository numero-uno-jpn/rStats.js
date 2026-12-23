import { describe, expect, it } from "vitest";
import { clmm } from "../src/entries/mixed.js";

// Review 4, round 3, robustord R8: (x | id) is the same model for every origin of x, so that the maximum is the same
const random = (seed: number) => {
  let s = (seed * 7919) % 2147483647;
  const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) u();
  return { u, int: (a: number, b: number) => a + Math.floor(u() * (b - a + 1)), z: () => Math.sqrt(-2 * Math.log(u())) * Math.cos(6.283185307179586 * u()) };
};
const sample = (seed: number) => {
  const r = random(seed + 700), groups = r.int(8, 20), per = r.int(5, 10);
  const id = Array.from({ length: groups * per }, (_, i) => `s${100 + (i % groups)}`), b0 = Array.from({ length: groups }, () => r.z()), b1 = b0.map(() => r.z() * 0.5);
  const x = id.map(() => r.int(0, 30) / 10), z = x.map(() => r.z()), b = x.map(() => r.int(0, 2) === 1);
  x.forEach(() => r.u());
  const y = x.map((v, i) => {
    const u = r.u(), e = 1.2 * v - 0.2 * v * v + 0.4 * z[i]! + b0[i % groups]! + b1[i % groups]! * (v - 1.5) + (b[i] ? 0.5 : 0) + Math.log(u / (1 - u));
    return `L${1 + [0, 1.3].filter((c) => e > c).length}`;
  });
  return { x, y, id };
};

describe("clmm with a random slope finds the highest maximum whatever the origin of the covariate (R8)", () => {
  // (before: 53 gave -91.02946 at 0 and -90.93022 at -1.5; 31 and 32 were lower at 0, too)
  it.each([
    [53, "y ~ 0 + x + (x | id)", { link: "probit" }, -90.93022],
    [31, "y ~ x + (x | id)", { link: "probit", threshold: "equidistant" }, -51.400387],
    [32, "y ~ x + I(x^2) + (x | id)", { link: "probit" }, -70.658913],
  ] as const)("data %d, %s", (seed, formula, options, logLik) => {
    const { x, y, id } = sample(seed);
    for (const origin of [0, -1.5, -3, 1990]) expect(Math.abs(clmm(formula, { x: x.map((v) => origin + v), y, id }, options).logLik - logLik)).toBeLessThan(2e-5);
  }, 120000);
});
