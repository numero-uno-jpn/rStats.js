// 1.43.0 stage 2: a scratch check of single fits with naAction (bundled with esbuild, Node 24).
import * as R from "../src/api-reference.js";

R.setWarningHandler(() => undefined);
const A = R as unknown as Record<string, (...a: unknown[]) => any>;
const data = {
  x: [0.5, 1.1, 1.9, 2.4, 3.2, NaN, 4.1, 5.0, 5.6, 6.3, 7.1, 7.7, 2.8, 6.6],
  y: [1.2, 2.0, NaN, 3.3, 4.9, 5.2, 6.1, 6.4, 8.0, 8.3, 9.9, 10.1, 3.6, 9.0],
  p: [0.1, 0.15, NaN, 0.3, 0.35, 0.4, 0.5, 0.55, 0.6, 0.7, 0.8, 0.85, 0.25, 0.75],
  g: ["a", "b", "a", "b", "a", "b", "a", "b", "a", "b", "a", "b", "a", "b"],
};
const t = A.tobit!("y ~ x", data, { naAction: "exclude" });
console.log("tobit", JSON.stringify(t.naAction), t.rows?.length, t.linearPredictors?.length);
const m = A.manova!("cbind(y, p) ~ g", data, { naAction: "exclude" });
console.log("manova", JSON.stringify(m.naAction), Object.keys(m).filter((k) => /resid/i.test(k)));
const pt = A.pairwiseTTest!([3.1, 4.7, 2.2, 5.9, 4.1, 6.3, 7.5, 5.8, 6.9], ["a", "a", null, "b", "b", "b", "c", "c", "c"]);
console.log("pairwiseT", JSON.stringify(pt.pValue));
const tk = A.TukeyHSD!([3.1, 4.7, 2.2, 5.9, 4.1, 6.3, 7.5, 5.8, 6.9], ["a", "a", "a", "b", "b", "b", "c", "c", "c"]);
console.log("tukey", Object.keys(tk));
const ow = A.onewayTest!([3.1, 4.7, 2.2, 5.9, 4.1, 6.3, 7.5, 5.8, 6.9], ["a", "a", "a", "b", "b", "b", "c", "c", "c"]);
console.log("oneway", JSON.stringify(ow.parameter));
