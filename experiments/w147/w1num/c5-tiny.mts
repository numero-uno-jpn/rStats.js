import { lmer } from "../../../src/models/lmer.ts";
const S = ["a","a","a","b","b","b","c","c","c","d","d","d"];
const y = [1.2, 1.9, 1.4, 2.8, 3.1, 2.5, 0.7, 1.1, 0.4, 2.2, 2.6, 1.8];
for (const c of [1, 1e-300, 4e-306, 2 ** -1000]) {
  try { const f = lmer("y ~ x + (x | S)", { y, x: S.map(() => c), S }); console.log(c, f.theta, f.coefficients ?? "", f.deviance, f.warnings); }
  catch (e) { console.log(c, "ERR", (e as Error).message.slice(0, 120)); }
}
