import { lmer } from "../../../src/models/lmer.ts";
const S = ["a","a","a","b","b","b","c","c","c","d","d","d"];
const y = [1.2, 1.9, 1.4, 2.8, 3.1, 2.5, 0.7, 1.1, 0.4, 2.2, 2.6, 1.8];
const x0 = [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3].map((v, i) => v + 0.1 * (i % 5));
for (const c of [1, 2 ** -1000]) {
  for (const REML of [true, false]) {
    const f = lmer("y ~ 1 + (x | S)", { y, x: x0.map((v) => v * c), S }, { REML });
    const g = lmer("y ~ 1 + (1 | S)", { y, x: S.map(() => c), S }, { REML });
    const h = lmer("y ~ 1 + (x | S)", { y, x: S.map(() => c), S }, { REML });
    console.log(c, REML, "varying", f.theta, f.deviance, "| const", h.theta, h.deviance, "| int only", g.theta, g.deviance);
  }
}
