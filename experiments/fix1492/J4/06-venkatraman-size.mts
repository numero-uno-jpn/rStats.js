// The size of Venkatraman's permutation tests with ties (htest3 item 1): the rejection rate at the levels 0.05 and 0.10
// under the null hypothesis, for the ties' treatment of 1.49.2 (blocks) and, with OLD=1 (rocVenkatraman.ts of the base
// commit), for the ranks in the order of the rows. Bundle: npx esbuild --bundle --platform=node --format=esm.
import { roc } from "../../../src/htest/roc.js";
import { rocTest } from "../../../src/htest/rocTest.js";
import { setSeed, runif, rnorm } from "../../../src/entries/distributions.js";
const reps = Number(process.env.REPS ?? 400), bootN = Number(process.env.BOOT ?? 199);
// (SHIFT: the mean of marker 2 in the cases, 1 for the null hypothesis)
const shift = Number(process.env.SHIFT ?? 1), only = process.env.ONLY ?? "", seed = Number(process.env.SEED ?? 20261223);
const cut = (x: number[], k: number): number[] => (k === 0 ? x : x.map((v) => Math.max(0, Math.min(k - 1, Math.floor((v + 1.5) / (3.5 / k))))));
const norm = (n: number): number[] => rnorm(n) as number[];
for (const [n0, n1] of [[40, 40], [60, 20]]) for (const paired of [true, false]) for (const [k1, k2] of [[0, 0], [4, 4], [6, 6], [10, 10], [4, 0], [10, 0]]) for (const shuffled of [false, true]) {
  if (only !== "" && only !== (paired ? "paired" : "unpaired")) continue;
  setSeed(seed);
  let r5 = 0, r10 = 0;
  for (let b = 0; b < reps; b++) {
    const one = (d: number): number[] => [...norm(n0), ...norm(n1).map((v) => v + d)];
    const common = norm(n0 + n1);
    const mk = (k: number, d: number): number[] => { const e = one(d); return cut(paired ? e.map((v, i) => { const m = i < n0 ? 0 : d; return m + 0.6 * common[i]! + 0.8 * (v - m); }) : e, k); };
    const y = [...new Array(n0).fill(0), ...new Array(n1).fill(1)] as number[];
    let x1 = mk(k1!, 1), x2 = mk(k2!, shift), yy = y;
    if (shuffled) { const u = runif(n0 + n1) as number[], o = u.map((_, i) => i).sort((a, c) => u[a]! - u[c]!); x1 = o.map((i) => x1[i]!); x2 = o.map((i) => x2[i]!); yy = o.map((i) => y[i]!); }
    const o = { direction: "<" } as const;
    const p = rocTest(roc(yy, x1, o), roc(yy, x2, o), { method: "venkatraman", bootN, paired }).pValue as number;
    if (p <= 0.05) r5++;
    if (p <= 0.1) r10++;
  }
  console.log(`${n0}+${n1} ${paired ? "paired  " : "unpaired"} levels ${k1 || "inf"}/${k2 || "inf"} ${shuffled ? "rows shuffled " : "controls first"}: ${(100 * r5 / reps).toFixed(1)} % at 0.05, ${(100 * r10 / reps).toFixed(1)} % at 0.10`);
}
