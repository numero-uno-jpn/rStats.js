import { lmer } from "../../../src/models/lmer.ts";
const S = ["a","a","a","b","b","b","c","c","c","d","d","d"];
const y = [1.2, 1.9, 1.4, 2.8, 3.1, 2.5, 0.7, 1.1, 0.4, 2.2, 2.6, 1.8];
const x0 = [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3].map((v, i) => v + 0.1 * (i % 5));
for (const c of [4e-306, 1e-300, 2 ** -1000, 1e300]) {
  for (const f of ["y ~ 1 + (x | S)", "y ~ x + (x | S)"]) {
    try { const r = lmer(f, { y, x: x0.map((v) => v * c), S }); console.log(c, f, r.theta, r.REMLcrit); }
    catch (e) { console.log(c, f, "ERR", (e as Error).message.slice(0, 80)); }
  }
}
