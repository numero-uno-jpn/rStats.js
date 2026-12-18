import { lmer } from "../../../src/models/lmer.ts";
const S = ["a","a","a","b","b","b","c","c","c","d","d","d"];
const y = [1.2, 1.9, 1.4, 2.8, 3.1, 2.5, 0.7, 1.1, 0.4, 2.2, 2.6, 1.8];
const x0 = [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3].map((v, i) => v + 0.1 * (i % 5));
for (const c of [1, 2 ** -1000]) {
  const f = lmer("y ~ 1 + (x | S)", { y, x: x0.map((v) => v * c), S });
  console.log(c, JSON.stringify(f.varCorr), f.ranef[0]!.values.slice(0, 2), f.fitted.slice(0, 3), f.REMLcrit, f.coefTable);
}
