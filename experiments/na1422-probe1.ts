// 1.42.2 survey, probe 1, rStats.js's side of experiments/na1422-probe1.R (same labels; NA is NaN, or null in a data
// frame or group). Bundled with esbuild and run under Node 24:
//   npx esbuild experiments/na1422-probe1.ts --bundle --platform=node --format=esm --outfile=/tmp/na1422-probe1.mjs
//   node /tmp/na1422-probe1.mjs > experiments/na1422-probe1-js.txt
import * as R from "../src/api-reference.js";

const warnings: string[] = [];
R.setWarningHandler((w: unknown) => void warnings.push(String((w as { message?: string }).message ?? w).slice(0, 60)));
const SHOW = ["statistic", "parameter", "pValue", "estimate", "coefficients", "df", "y", "sdev", "acf", "size", "fixef", "beta", "fit", "nobs", "dfResidual", "fValue", "F", "counts"];
const round = (_k: string, v: unknown) => (typeof v === "number" ? (Number.isFinite(v) ? Number(v.toPrecision(7)) : String(v)) : v);
function show(v: unknown): string {
  if (v !== null && typeof v === "object" && !Array.isArray(v) && !(v instanceof Float64Array)) {
    const o = v as Record<string, unknown>;
    const picked = Object.fromEntries(SHOW.filter((k) => k in o).map((k) => [k, o[k]]));
    if (Object.keys(picked).length > 0) v = picked;
  }
  if (v instanceof Float64Array) v = [...v];
  return (JSON.stringify(v, round) ?? String(v)).slice(0, 200);
}
function pr(label: string, f: () => unknown): void {
  warnings.length = 0;
  let s: string;
  try {
    s = show(f());
  } catch (e) {
    s = `ERROR: ${(e as Error).message.slice(0, 120)}`;
  }
  if (warnings.length) s += `  [warn: ${warnings.join(" | ")}]`;
  console.log(`${label} : ${s}`);
}
const rep = (v: number, n: number) => Array.from({ length: n }, () => v);
const replace = <T>(a: readonly T[], idx: number[], v: T | T[]) => a.map((e, i) => (idx.includes(i + 1) ? (Array.isArray(v) ? v[idx.indexOf(i + 1)]! : v) : e));
const x = [1.2, 2.5, 3.1, 4.8, 5.0, 6.3, 7.7, 8.1];
const y = [2.1, 3.9, 6.2, 8.1, 9.8, 12.5, 13.9, 16.4];
const g = ["a", "a", "b", "b", "c", "c", "a", "b"];
const x1 = replace(x, [3], NaN), y1 = replace(y, [5], NaN), x2 = replace(x, [2, 6, 7], NaN);
const xall = rep(NaN, 8), xone = replace(xall, [4], 2);
const A = R as Record<string, (...a: unknown[]) => any>;

pr("t1 tTest x1", () => A.tTest(x1));
pr("t2 tTest paired x,y1", () => A.tTest(x, y1, { paired: true }));
pr("t3 tTest welch x2,y1", () => A.tTest(x2, y1));
pr("t4 tTest xall", () => A.tTest(xall));
pr("t5 tTest xone", () => A.tTest(xone));
pr("t6 wilcox x1,y", () => A.wilcoxTest(x1, y));
pr("t7 corTest x1,y", () => A.corTest(x1, y));
pr("t8 shapiro x1", () => A.shapiroTest(x1));
pr("t9 kruskal g NA", () => A.kruskalTest(x, replace(g, [2], null as unknown as string)));
pr("t10 kruskal x1", () => A.kruskalTest(x1, g));
pr("s1 mean x1", () => A.mean(x1));
pr("s2 mean x1 na.rm", () => A.mean(x1, { naRm: true }));
pr("s3 mean xall na.rm", () => A.mean(xall, { naRm: true }));
pr("s4 quantile x1", () => A.quantile(x1, [0, 0.25, 0.5, 0.75, 1]));
pr("s5 quantile x1 na.rm", () => A.quantile(x1, [0, 0.25, 0.5, 0.75, 1], { naRm: true }));
pr("s6 median x1", () => A.median(x1));
pr("s7 sd xone na.rm", () => A.sd(xone, { naRm: true }));
pr("s8 weighted.mean w NA", () => A.weightedMean(x, replace(rep(1, 8), [2], NaN)));
pr("p1 cumsum x1", () => A.cumsum(x1));
pr("p2 cor x1,y", () => A.cor(x1, y));
pr("p3 cor x1,y complete", () => A.cor(x1, y, { use: "complete.obs" }));
pr("p4 table x1 counts", () => A.table(x1));
pr("p5 rank x1", () => A.rank(x1));
pr("p6 fivenum x1", () => A.fivenum(x1));
pr("p7 sort x1 length", () => A.sort?.(x1)?.length ?? "no sort export");
pr("p8 scale col NA", () => A.scale(x1.map((v, i) => [v, y[i]!])));
pr("e1 smooth.spline y1", () => A.smoothSpline(x, y1));
pr("e2 approx x1", () => A.approx(x1, y, { xout: [2, 3.5] }));
pr("e3 prcomp NA", () => A.prcomp(x1.map((v, i) => [v, y[i]!])));
pr("e4 acf x1", () => A.acf(x1));
pr("e5 acf x1 pass", () => A.acf(x1, { naAction: "pass" }));
pr("e6 kmeans NA", () => A.kmeans(x1.map((v, i) => [v, y[i]!]), 2));
const d = { x, y, g };
pr("m1 lm y NA", () => A.lm("y ~ x", { ...d, y: y1 }));
pr("m2 lm weight NA", () => A.lm("y ~ x", d, { weights: replace(rep(1, 8), [2], NaN) }));
pr("m3 lm factor NA", () => A.lm("y ~ g", { ...d, g: replace(g, [1], null as unknown as string) }));
pr("m4 lm all y NA", () => A.lm("y ~ x", { ...d, y: xall }));
pr("m5 lm one row", () => A.lm("y ~ x", { ...d, y: xone }));
pr("m6 lm two rows", () => A.lm("y ~ x", { ...d, y: replace(xall, [2, 5], [1, 3]) }));
pr("m7 predict newdata NA", () => A.predict(A.lm("y ~ x", d), { x: [2, NaN, 4] }));
pr("m8 lm resid length", () => A.lm("y ~ x", { ...d, y: y1 }).residuals.length);
pr("m9 glm offset NA", () => A.glm("y ~ x", d, { family: "poisson", offset: replace(rep(0, 8), [3], NaN) }));
pr("m10 glm x NA", () => A.glm("y ~ x", { ...d, x: x1, y: y.map(Math.round) }, { family: "poisson" }));
pr("m11 aov g NA", () => A.aov("y ~ g", { ...d, g: replace(g, [1], null as unknown as string) }));
const dl = { y: [...y, ...y.map((v) => v + 1), ...y.map((v) => v - 1)], x: [...x, ...x, ...x], s: Array.from({ length: 24 }, (_, i) => "pqrs"[i % 4]!) };
pr("m12 lmer group NA", () => A.lmer("y ~ x + (1 | s)", { ...dl, s: replace(dl.s, [2], null as unknown as string) }));
pr("m13 lmer y NA nobs", () => A.lmer("y ~ x + (1 | s)", { ...dl, y: replace(dl.y, [1, 9], NaN) }).nobs ?? "no nobs field");
pr("n4 unique NA NaN", () => A.unique([1, NaN, NaN, NaN]).length);
pr("n5 table useNA", () => A.table([1, NaN, NaN, NaN], { useNA: "ifany" }));
pr("n13 rank NaN NA keep", () => A.rank([2, NaN, 1, NaN], { naLast: "keep" }));
