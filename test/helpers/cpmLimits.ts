// Cpm's confidence limits as qcc computes them, with the degrees of freedom n (1 + d^2) / (1 + 2 d^2): qcc leaves out the
// square of 1 + d^2 in Boyles's formula (1.49.2, review descriptive D6). The tests check that R's limits are these, then
// put the right ones in their place, so that every other number of R stays compared.
import { qchisq } from "../../src/distributions/chisq.js";

export function cpmLimits(cpm: number, n: number, d: number, conf: number, squared: boolean): [number, number] {
  const nu = (n * (1 + d * d) ** (squared ? 2 : 1)) / (1 + 2 * d * d);
  const at = (p: number): number => (nu > 1e15 ? cpm : cpm * Math.sqrt(qchisq(p, nu) / nu));
  return [at((1 - conf) / 2), at((1 + conf) / 2)];
}

/** R's two limits, replaced by the right ones where they are what qcc's formula gives; else unchanged */
export function rightCpmLimits(r: [number, number], cpm: number, n: number, d: number, conf: number): [number, number] {
  const same = cpmLimits(cpm, n, d, conf, false).every((v, i) => Math.abs(v - r[i]!) <= 1e-7 * Math.abs(r[i]!));
  return same ? cpmLimits(cpm, n, d, conf, true) : r;
}
