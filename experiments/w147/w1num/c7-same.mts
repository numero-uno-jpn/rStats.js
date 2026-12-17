import { createHash } from "node:crypto";
import { lm } from "../../../src/models/lm.ts";
import { anova } from "../../../src/models/anovaSequential.ts";
// the fits of lm (and anova) on several data sets, hashed, to compare the decompositions before and after
let s = 987654321;
const r = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
const out: unknown[] = [];
for (const [n, L, scale, off] of [[3000, 300, 1, 0], [200, 7, 1e8, 1e8], [50, 3, 1e-150, 0], [40, 4, 1e150, 0], [500, 20, 1, 1e12]]) {
  const f: string[] = [], g: string[] = [], x: number[] = [], y: number[] = [], w: number[] = [];
  for (let i = 0; i < n; i++) { f.push("L" + (i % L)); g.push("g" + (i % 3)); x.push(off + scale * r()); y.push(scale * (r() + (i % L) * 0.1)); w.push(0.5 + r()); }
  const a = lm("y ~ f + x", { y, f, x });
  const b = lm("y ~ f * g + x", { y, f, g, x }, { weights: w });
  out.push(a.coefficients, a.residuals, a.effects, b.coefficients, b.residuals, (anova as any)(b));
}
console.log(createHash("sha256").update(JSON.stringify(out)).digest("hex"));
