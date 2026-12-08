// The inputs of test/summaryBits.test.ts (1.37.1): vectors on the axes length, scale, sign, offset (cancellation),
// extreme values and subnormals, from a fixed generator. scripts/summary-bits.mjs recorded the bits of mean, variance,
// sd, cov, cor and the internal double-double results for them with the implementation before 1.37.1
// (test/fixtures/summary-bits.json); the test checks that every one is still the same.

let seed = 137_1;
const unif = (): number => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
// (a sum of 12 uniforms minus 6: arithmetic only, so that every platform has the same inputs; Math.log and Math.cos
// differ in the last bit between macOS and Linux)
const normal = (): number => {
  let s = -6;
  for (let i = 0; i < 12; i++) s += unif();
  return s;
};

export interface BitsCase {
  name: string;
  x: number[];
  y: number[];
}

export function summaryBitsInputs(): BitsCase[] {
  seed = 137_1;
  const cases: BitsCase[] = [];
  const lengths = [2, 3, 5, 17, 100, 1000, 20000];
  const scales = [1e-310, 1e-300, 1e-20, 1, 3.7, 1e20, 1e300];
  const offsets = [0, 1, 1e8, 1e15];
  for (const n of lengths) {
    for (const s of scales) {
      for (const o of offsets) {
        const x = Array.from({ length: n }, () => (o + normal()) * s);
        const y = x.map((v) => v * (unif() < 0.5 ? -0.7 : 1.3) + normal() * s);
        cases.push({ name: `n${n} s${s} o${o}`, x, y });
      }
    }
  }
  const special: [string, number[], number[]][] = [
    ["constant", [5, 5, 5, 5], [1, 2, 3, 4]],
    ["integers", Array.from({ length: 50 }, (_, i) => i * 3 - 70), Array.from({ length: 50 }, (_, i) => (i * 7) % 11)],
    ["near overflow", [1.7e308, -1.7e308, 1.6e308, 1e308, -1e308], [1, 2, 3, 4, 5]],
    ["bands", [1e308, 1e100, 1, -1e308, -1e100], [1e20, 1e3, 1e-10, -1e20, -1e3]],
    ["bands2", [1e20, 1e3, 1e-10, -1e20, -1e3], [3, 1, 4, 1, 5]],
    ["subnormals", [5e-324, 1e-323, 2e-323, 0, 4e-323], [1e-320, 3e-321, 7e-322, 9e-320, 2e-322]],
    ["mixed", [1e-300, 1e300, -5, 0, 7e10], [2, -3, 5e5, 1e-200, 4]],
    ["zeros", [0, 0, 0, 0], [0, -0, 0, 0]],
    ["two", [1, 1 + 2 ** -52], [3, 3 - 2 ** -51]],
    ["ill", Array.from({ length: 1000 }, (_, i) => 1e10 + (i % 7) * 2 ** -20), Array.from({ length: 1000 }, (_, i) => (i % 13) - 6)],
  ];
  for (const [name, x, y] of special) cases.push({ name, x, y });
  return cases;
}

/**
 * The bits of a double as 16 hex digits (so that -0 counts); "NaN" for every NaN, whose sign and payload JavaScript does
 * not fix (optimised and unoptimised code may give different ones; Object.is cannot tell them apart)
 */
export function bits(v: number): string {
  if (Number.isNaN(v)) return "NaN";
  const b = new DataView(new ArrayBuffer(8));
  b.setFloat64(0, v);
  return b.getBigUint64(0).toString(16).padStart(16, "0");
}
