// 1.42.2 survey, probe 4, rStats.js's side of experiments/na1422-probe4.R (same labels). Bundled with esbuild and
// run under Node 24 (as probe 1).
import * as R from "../src/api-reference.js";

R.setWarningHandler(() => undefined);
const A = R as Record<string, (...a: unknown[]) => any>;
const SHOW = ["statistic", "acf", "fit"];
function pr(label: string, f: () => unknown): void {
  let s: string;
  try {
    let v = f();
    if (v instanceof Float64Array) v = [...v];
    if (v && typeof v === "object" && !Array.isArray(v)) v = Object.fromEntries(SHOW.filter((k) => k in (v as object)).map((k) => [k, (v as Record<string, unknown>)[k]]));
    s = JSON.stringify(v, (_k, n) => (typeof n === "number" ? (Number.isFinite(n) ? Number(n.toPrecision(7)) : String(n)) : n)).slice(0, 160);
  } catch (e) {
    s = `ERROR: ${(e as Error).message.slice(0, 100)}`;
  }
  console.log(`${label} : ${s}`);
}
const x = [1.2, 2.5, 3.1, 4.8, 5.0, 6.3, 7.7, 8.1];
const y = [2.1, 3.9, 6.2, 8.1, 9.8, 12.5, 13.9, 16.4];
const g = ["a", "a", "b", "b", "c", "c", "a", "b"];
const xall = x.map(() => NaN);
const xtwo = xall.map((v, i) => (i === 1 ? 1 : i === 4 ? 3 : v));
const only2 = (v: number) => xall.map((e, i) => (i === 1 ? v : e));
pr("z1 bartlett no NA", () => A.bartlettTest(x, g));
pr("z2 bartlett x NA", () => A.bartlettTest(x.map((v, i) => (i === 2 ? NaN : v)), g));
pr("z3 median all NA na.rm", () => A.median(xall, { naRm: true }));
pr("z4 cor one complete pair", () => A.cor(only2(1), only2(5), { use: "complete.obs" }));
pr("z5 wilcox all NA", () => A.wilcoxTest(xall));
pr("z6 kruskal all NA", () => A.kruskalTest(xall, g));
pr("z7 shapiro two values", () => A.shapiroTest(xtwo));
pr("z8 table all NA", () => A.table(xall).counts?.length);
pr("z9 acf all NA pass", () => A.acf(xall, { naAction: "pass" }));
pr("z10 var two values", () => A.variance(xtwo, { naRm: true }));
pr("z11 cumsum all NA", () => [...A.cumsum(xall)].slice(0, 2));
pr("z12 lm predict factor NA", () => A.predict(A.lm("y ~ g", { x, y, g }), { g: ["a", null] }));
