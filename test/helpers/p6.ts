/** What the tests of block P6 (meta-analysis) share */
export { escalc, metacum, metagen, metainf, metapropGlmm, metareg, predictRma, predictRmaMv, rma, rmaGlmm, rmaMv, robustRma } from "../../src/entries/tests.js";

/** A seeded generator: uniform, normal and integer draws */
export function rng(seed: number): { u: () => number; n: () => number; int: (a: number, b: number) => number } {
  let a = seed >>> 0;
  const u = (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { u, n: () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()), int: (lo, hi) => lo + Math.floor(u() * (hi - lo + 1)) };
}
