// The exact power of powerPaired2x2's non-strict two-sided or one-sided test by enumeration, rejecting in a given tail:
// for the recorded difference of 1.49.2 (exact2x2 takes the tail from pb >= pc whatever the null odds ratio)
import { lchoose } from "../../src/special/choose.js";

const mass = (n: number, p: number): number[] =>
  p === 0 || p === 1
    ? Array.from({ length: n + 1 }, (_, k) => (k === p * n ? 1 : 0))
    : Array.from({ length: n + 1 }, (_, k) => Math.exp(lchoose(n, k) + k * Math.log(p) + (n - k) * Math.log1p(-p)));

/** The power with the rejection in the upper (`up`) or lower tail of the discordant pairs, at the tail level `level` */
export function directedPower(pb: number, pc: number, npairs: number, nullOddsRatio: number, level: number, up: boolean): number {
  const q = pb + pc;
  const outer = mass(npairs, q);
  let power = 0;
  for (let m = 0; m <= npairs; m++) {
    if (outer[m]! < 1e-12) continue;
    const alt = mass(m, q === 0 ? 0.5 : pb / q), nul = mass(m, nullOddsRatio / (1 + nullOddsRatio));
    let tail = 0;
    for (let k = 0; k <= m; k++) {
      const x = up ? m - k : k;
      tail += nul[x]!;
      if (tail > level) break;
      power += outer[m]! * alt[x]!;
    }
  }
  return power;
}
