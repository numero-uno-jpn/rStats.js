// 1.42.2 survey, probe 3 (rStats.js only): isolating two findings of probe 2 — rma with a missing yi or vi, and
// null versus NaN as a group label of the vector forms (kruskalTest, aov, pairwiseTTest, oneway-like functions).
// Bundled with esbuild and run under Node 24 (as probe 1).
import * as R from "../src/api-reference.js";

R.setWarningHandler(() => undefined);
const A = R as Record<string, (...a: unknown[]) => any>;
function pr(label: string, f: () => unknown): void {
  let s: string;
  try {
    s = JSON.stringify(f(), (_k, v) => (typeof v === "number" ? Number(v.toPrecision(7)) : v)).slice(0, 160);
  } catch (e) {
    s = `ERROR: ${(e as Error).message.slice(0, 100)}`;
  }
  console.log(`${label} : ${s}`);
}
const yi = [0.1, 0.3, 0.4, 0.5, 0.2], vi = [0.02, 0.03, 0.01, 0.04, 0.02];
const pick = (r: any) => [r.beta ?? r.b, r.tau2, r.k];
pr("a1 rma no NA", () => pick(A.rma(yi, vi)));
pr("a2 rma yi NaN REML", () => pick(A.rma([0.1, 0.3, NaN, 0.5, 0.2], vi)));
pr("a3 rma yi NaN FE", () => pick(A.rma([0.1, 0.3, NaN, 0.5, 0.2], vi, { method: "FE" })));
pr("a4 rma yi NaN DL", () => pick(A.rma([0.1, 0.3, NaN, 0.5, 0.2], vi, { method: "DL" })));
pr("a5 rma vi NaN FE", () => pick(A.rma(yi, [0.02, NaN, 0.01, 0.04, 0.02], { method: "FE" })));
pr("a6 rma yi NaN with mods", () => pick(A.rma([0.1, 0.3, NaN, 0.5, 0.2], vi, { mods: [1, 2, 3, 4, 5] })));
const x = [1.2, 2.5, 3.1, 4.8, 5.0, 6.3, 7.7, 8.1];
const gNull = ["a", null, "b", "b", "c", "c", "a", "b"] as unknown as string[];
const gNaN = [1, NaN, 2, 2, 3, 3, 1, 2];
const gUndef = ["a", undefined, "b", "b", "c", "c", "a", "b"] as unknown as string[];
for (const fn of ["kruskalTest", "aov", "pairwiseTTest", "pairwiseWilcoxTest", "oneway", "fligner", "flignerTest", "bartlettTest", "leveneTest", "medianTest", "oneWay", "welchAnova"]) {
  if (typeof A[fn] !== "function") continue;
  for (const [nm, gg] of [["null", gNull], ["NaN", gNaN], ["undefined", gUndef]] as const) {
    pr(`b ${fn} g ${nm}`, () => {
      const r = A[fn]!(x, gg);
      return r.parameter ?? r.statistic ?? r.pValue ?? r.coefficients?.length;
    });
  }
}
