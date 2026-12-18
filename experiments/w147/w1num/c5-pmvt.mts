import { pmvt } from "../../../src/distributions/mvt.ts";
const cases: [number[], number[], number, number[][], number | undefined, number][] = [
  [[7.923, 7.412], [Infinity, Infinity], 21, [[1, 0], [0, 1]], 0, 3.939768810575743e-11],
  [[6.679, 7.655], [Infinity, Infinity], 30, [[1, 0.999], [0.999, 1]], 1, 7.7122089225245833e-09],
  [[5.5, 7.0], [Infinity, Infinity], 1, [[1, 0.999], [0.999, 1]], 100, NaN],
  [[5.658, 6.889], [Infinity, Infinity], 89651, [[1, 0.5], [0.5, 1]], 0.5, 3.5377484989092245e-14],
  [[7.948, 6.833], [Infinity, Infinity], 5, [[1, 0], [0, 1]], undefined, 1.9513066417616877e-05],
  [[6.971, 6.724], [Infinity, Infinity], 3, [[1, 0], [0, 1]], undefined, 0.00038593264372331626],
  [[-2, -2], [2, 2], 10, [[1, 0.5], [0.5, 1]], undefined, NaN],
  [[5.6, 6.6], [Infinity, Infinity], 21, [[1, -0.8], [-0.8, 1]], 0, NaN],
];
for (const [l, u, df, corr, maxpts, r] of cases) {
  const t0 = performance.now();
  const v = pmvt(l, u, df, { corr, ...(maxpts === undefined ? {} : { maxpts }) });
  console.log(l, df, corr[0]![1], v.value, v.error, "R", r, "rel", Math.abs(v.value / r - 1), (performance.now() - t0).toFixed(1) + "ms");
}
