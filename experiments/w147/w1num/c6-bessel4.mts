import { besselJ, besselY } from "../../../src/entries/special.ts";
for (const x of [0.9997e8, 0.99995e8]) {
  let t0 = performance.now(); const y = besselY(x, 1e8); const ty = performance.now() - t0;
  t0 = performance.now(); const j = besselJ(x, 1e8); const tj = performance.now() - t0;
  console.log(x, "Y", y, ty.toFixed(0), "ms", "J", j, tj.toFixed(0), "ms");
}
