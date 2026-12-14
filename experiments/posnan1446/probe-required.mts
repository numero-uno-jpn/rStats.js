// 1.44.6: NaN given to each numeric positional argument (required or of a mixed type) of the functions found by
// scripts/positional-null-sweep.mjs --numeric; each call in its own worker with a time limit.
//   npx esbuild experiments/posnan1446/probe-required.mts --bundle --format=esm --platform=node --outfile=<tmp>/p.mjs
//   node <tmp>/p.mjs [function]   (one line per call: base or the index set to NaN, then NAN / FINITE / NONUM / ERROR /
//   CRASH / HANG; probe-required-before.out is before the fixes, probe-required.out after)
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
import * as I from "../../src/index.ts";
import * as E0 from "../../src/entries/tests.ts";
import * as E1 from "../../src/entries/multivariate.ts";
import * as E2 from "../../src/entries/special.ts";
import * as E3 from "../../src/entries/timeseries.ts";
import * as E4 from "../../src/entries/regression.ts";
import * as E5 from "../../src/entries/linalg.ts";
import * as E6 from "../../src/entries/descriptive.ts";
import * as E7 from "../../src/entries/distributions.ts";
import * as E8 from "../../src/entries/numerics.ts";
import * as E9 from "../../src/entries/smoothing.ts";
const A: any = Object.assign({}, I, E0, E1, E2, E3, E4, E5, E6, E7, E8, E9);

const x = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8, 4];
const xm = x.map((v, i) => [v, (i * 7) % 11]);
const l = [0.9, 0.8, 0.7, 0.6];
const covmat = l.map((a, i) => l.map((b, j) => (i === j ? 1 : a * b)));
const T = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const delta = [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1];
const marker = [5, 2, 6, 4, 1, 5, 3, 2, 4, 3, 1, 2];
const kmod = { T: [[1]], Z: [1], h: 0.5, V: [[0.3]], a: [1.2], P: [[2]], Pn: [[2]] };
const lazy: Record<string, () => unknown> = {
  roc: () => A.roc([0, 0, 0, 0, 1, 1, 1, 1, 0, 1], [0.1, 0.3, 0.2, 0.6, 0.5, 0.9, 0.7, 0.8, 0.4, 0.35]),
  glmnet: () => A.glmnet(xm.map(([a, b]) => [a, b, a * b % 5]), x.map((v, i) => v + i / 3)),
  kern: () => A.kernel("daniell", { m: 2 }),
  tab: () => ({ counts: [1, 2, 3, 4], dim: [2, 2] }),
};
const obj = (k: string) => ({ __lazy: k });
type C = [string, unknown[], number[]];
const cases: C[] = [
  ["quantile", [x, 0.3], [1]],
  ["cut", [x, 3], [1]],
  ["propTable", [obj("tab"), 1], [1]],
  ["marginTable", [obj("tab"), 1], [1]],
  ["ppoints", [5], [0]],
  ["shewhartRules", [[1, 2, 3, 4, 5], 3, { lcl: [0, 0, 0, 0, 0], ucl: [6, 6, 6, 6, 6] }], [1]],
  ["shewhartRules", [[4, 4, 4, 4, 4, 4, 4, 4, 9], 3, { lcl: Array(9).fill(0), ucl: Array(9).fill(6) }], [1]],
  ["kmeans", [xm, 2], [1]],
  ["ckmeans", [x, 2], [1]],
  ["integrate", [(t: number) => t * t, 0, 1], [1, 2]],
  ["optimize", [(t: number) => (t - 1) ** 2, 0, 3], [1, 2]],
  ["uniroot", [(t: number) => t - 1, 0, 3], [1, 2]],
  ["glmnetCoef", [obj("glmnet"), 0.1], [1]],
  ["SSlogis", [2, 10, 3, 1], [1, 2, 3]],
  ["SSfpl", [2, 1, 10, 3, 1], [1, 2, 3, 4]],
  ["SSmicmen", [2, 10, 1], [1, 2]],
  ["SSasymp", [2, 10, 1, -1], [1, 2, 3]],
  ["SSasympOff", [2, 10, -1, 0.5], [1, 2, 3]],
  ["SSasympOrig", [2, 10, -1], [1, 2]],
  ["SSbiexp", [2, 3, 1, 0.6, -1], [1, 2, 3, 4]],
  ["SSfol", [4, 2, -2.5, 0.5, -3], [2, 3, 4]],
  ["SSgompertz", [2, 10, 2, 0.5], [1, 2, 3]],
  ["SSweibull", [2, 10, 8, -1, 2], [1, 2, 3, 4]],
  ["negativeBinomial", [2], [0]],
  ["thetaMd", [[1, 3, 2, 5, 4, 6, 8, 7, 2, 9], Array(10).fill(4.7), 9], [2]],
  ["thetaMm", [[1, 3, 2, 5, 4, 6, 8, 7, 2, 9], Array(10).fill(4.7), 9], [2]],
  ["runmed", [x, 5], [1]],
  ["nknotsSmspl", [100], [0]],
  ["binomTest", [7, 20], [0, 1]],
  ["poissonTest", [10], [0]],
  ["propTest", [15, 30], [0, 1]],
  ["binomCI", [7, 20], [0, 1]],
  ["binomDiffCI", [7, 20, 10, 20], [0, 1, 2, 3]],
  ["binomRatioCI", [7, 20, 10, 20], [0, 1, 2, 3]],
  ["binomDiffEquivalenceTest", [7, 20, 10, 20, { margin: 0.2 }], [0, 1, 2, 3]],
  ["esH", [0.5, 0.3], [0, 1]],
  ["partialR", [covmat, 1, 2], [1, 2]],
  ["coords", [obj("roc"), 0.5], [1]],
  ["ciCoords", [obj("roc"), 0.5], [1]],
  ["seSpPPVNPV", [3, T, delta, marker, { times: [5] }], [0]],
  ["factanal", [null, 1, { covmat }], [1]],
  ["epiSsequb", [0.8, 0.8, 0.2, { power: 0.8 }], [0, 1, 2]],
  ["epiSsequc", [5, 5, 2, 1, { power: 0.8 }], [0, 1, 2, 3]],
  ["epiSsninfb", [0.8, 0.8, 0.1, { power: 0.8 }], [0, 1, 2]],
  ["epiSsninfc", [5, 5, 2, 1, { power: 0.8 }], [0, 1, 2, 3]],
  ["epiSssupb", [0.8, 0.6, 0.05, { power: 0.8 }], [0, 1, 2]],
  ["epiSssupc", [6, 5, 2, 0.2, { power: 0.8 }], [0, 1, 2, 3]],
  ["powerPaired2x2", [0.1, 0.2, 100], [0, 1, 2]],
  ["ssizeCT", [0.8, 1, 0.3, 0.2, 2], [0, 1, 2, 3, 4]],
  ["powerCT", [100, 100, 0.3, 0.2, 2], [0, 1, 2, 3, 4]],
  ["ssizeEpi", [0.8, 2, 0.4, 0.6, 0.1], [0, 1, 2, 3, 4]],
  ["powerEpi", [100, 2, 0.4, 0.6, 0.1], [0, 1, 2, 3, 4]],
  ["numDEpi", [0.8, 2, 0.4, 0.1], [0, 1, 2, 3]],
  ["ph2simon", [0.2, 0.4, 0.05, 0.2], [0, 1, 2, 3]],
  ["ph2single", [0.2, 0.4, 0.05, 0.2], [0, 1, 2, 3]],
  ["powerEpiInt", [184, 3, 139 / 184, { p: 0.61, G: 4.79177, rho2: 0.015 ** 2 }], [0, 1, 2]],
  ["ssizeEpiInt", [0.8, 3, 139 / 184, { p: 0.61, G: 4.79177, rho2: 0.015 ** 2 }], [0, 1, 2]],
  ["powerStratify", [146, 1.25, [0.5, 0.5], [0.5, 0.5], 1 / 1.91, [2.303, 1.139]], [0, 1, 4]],
  ["ssizeStratify", [0.8, 1.25, [0.5, 0.5], [0.5, 0.5], 1 / 1.91, [2.303, 1.139]], [0, 1, 4]],
  ["ssizePaired2x2", [0.1, 0.2, 0.8], [0, 1, 2]],
  ["epiSssimpleestb", [0.3, 0.1], [0, 1]],
  ["epiSssimpleestc", [10, 2, 0.1], [0, 1, 2]],
  ["twoSampleProportionEquality", [0.05, 0.2, 0.75, 0.5, 1], [0, 1, 2, 3, 4]],
  ["twoSampleProportionEquivalence", [0.05, 0.2, 0.75, 0.8, 1, 0.05, 0.2], [0, 1, 2, 3, 4, 5, 6]],
  ["twoSampleProportionNis", [0.05, 0.2, 0.65, 0.85, 1, 0.2, -0.1], [0, 1, 2, 3, 4, 5, 6]],
  ["twoSampleMeanEquality", [0.05, 0.2, 1, 1, 0.5], [0, 1, 2, 3, 4]],
  ["twoSampleMeanEquivalence", [0.05, 0.2, 0.1, 1, 0.05, 0.2], [0, 1, 2, 3, 4, 5]],
  ["twoSampleMeanNis", [0.05, 0.2, 1, 1, 0.05, -0.2], [0, 1, 2, 3, 4, 5]],
  ["twoSampleSurvivalEquality", [0.05, 0.2, 2, 1, 1, 3, 1, 0.00001], [0, 1, 2, 3, 4, 5, 6, 7]],
  ["twoSampleSurvivalEquivalence", [0.05, 0.2, 2, 2, 1, 3, 1, 0.00001, 0.5], [0, 1, 2, 3, 4, 5, 6, 7, 8]],
  ["twoSampleSurvivalNis", [0.05, 0.2, 2, 1, 1, 3, 1, 0.00001, -0.2], [0, 1, 2, 3, 4, 5, 6, 7, 8]],
  ["coxEquality", [0.05, 0.2, 0.4, 0.5, 0.8], [0, 1, 2, 3, 4]],
  ["coxEquivalence", [0.05, 0.2, 0.05, 0.5, 0.8, 0.5], [0, 1, 2, 3, 4, 5]],
  ["coxNis", [0.05, 0.2, 0.5, 0.5, 0.8, 0.3], [0, 1, 2, 3, 4, 5]],
  ["mcnemarSampleSize", [0.05, 0.2, 0.2, 0.2], [0, 1, 2, 3]],
  ["gsdesignBinomial", [[0.5, 1], 0.3, 0.5], [1, 2]],
  ["gsdesignNormal", [[0.5, 1], 0.3], [1]],
  ["gsdesignSurvival", [[0.5, 1], 1.5], [1]],
  ["pgrubbs", [2, 10], [1]],
  ["qgrubbs", [0.5, 10], [1]],
  ["heterogeneityIntervals", [20, 10, 0.95], [0, 1, 2]],
  ["pWeightedChisq", [3, [1, 0.5]], [0]],
  ["genqInterval", [[0.1, 0.3, -0.2, 0.5], [0.04, 0.05, 0.03, 0.06], [25, 20, 33, 17], 0.95], [3]],
  ["rfree1way", [5], [0]],
  ["powerFree1wayTest", [20, { delta: [0.5] }], [0]],
  ["boxCox", [x, 0.5], [1]],
  ["invBoxCox", [x, 0.5], [1]],
  ["kpssStatistic", [x, "level", 2], [2]],
  ["kpssPValue", [0.3, "level"], [0]],
  ["ocsbCritical", [12], [0]],
  ["ma", [x, 3], [1]],
  ["easterSunday", [2020], [0]],
  ["nextn", [7], [0]],
  ["kernelValue", [obj("kern"), 1], [1]],
  ["armaToMa", [[0.5], [0.3], 5], [2]],
  ["arimaSim", [{ ar: [0.5] }, 20], [1]],
  ["kalmanForecast", [3, kmod], [0]],
  ...["rbeta", "rbinom", "runif", "rnorm", "rexp", "rlnorm", "rlogis", "rcauchy", "rweibull", "rinvgamma", "rkumar", "rpareto", "rtriang", "rlaplace", "rarcsine", "rgamma", "rchisq", "rt", "rf", "rpois", "rgeom", "rhyper", "rsignrank"].map((f): C => [f, [5], [0]]),
  ["rnbinom", [5, 3, { prob: 0.5 }], [0, 1]],
  ["rwilcox", [5, 3, 4], [0, 1, 2]],
  ["rmultinom", [5, 3, [0.2, 0.8]], [0, 1]],
];

const ENGINE = /Cannot read propert|Cannot set propert|is not a function|is not iterable|Invalid array length|Maximum call stack|Cannot convert|of undefined|of null|Reduce of empty array|is not a constructor/;
function scan(v: unknown, seen = new Set<unknown>()): { nan: boolean; num: boolean } {
  const r = { nan: false, num: false };
  const go = (u: unknown): void => {
    if (typeof u === "number") (Number.isNaN(u) ? (r.nan = true) : (r.num = true));
    else if (u && typeof u === "object" && !seen.has(u)) {
      seen.add(u);
      for (const w of Array.isArray(u) || ArrayBuffer.isView(u) ? Array.from(u as ArrayLike<unknown>) : Object.values(u)) go(w);
    }
  };
  go(v);
  return r;
}
function call(ci: number, j: number): string {
  const [f, args0] = cases[ci]!;
  const args = args0.map((a) => (a && typeof a === "object" && "__lazy" in (a as object) ? lazy[(a as { __lazy: string }).__lazy]!() : a));
  if (j >= 0) args[j] = NaN;
  if (typeof A[f] !== "function") return "NOFN";
  A.setSeed?.(1);
  try {
    const v = A[f](...args);
    const s = scan(v);
    const text = JSON.stringify(v, (_k, w) => (typeof w === "number" && !Number.isFinite(w) ? String(w) : typeof w === "function" ? "fn" : w))?.slice(0, 110);
    return `${s.nan ? "NAN" : s.num ? "FINITE" : "NONUM"} ${text}`;
  } catch (e) {
    const m = String((e as Error)?.message ?? e).slice(0, 110);
    return `${ENGINE.test(m) ? "CRASH" : "ERROR"} ${m}`;
  }
}

if (!isMainThread) {
  parentPort!.postMessage(call(workerData.ci, workerData.j));
} else {
  const only = process.argv[2];
  const run = (ci: number, j: number) =>
    new Promise<string>((res) => {
      const w = new Worker(new URL(import.meta.url), { workerData: { ci, j } });
      const t = setTimeout(() => { void w.terminate(); res("HANG (10 s)"); }, 10000);
      w.once("message", (m) => { clearTimeout(t); void w.terminate(); res(m as string); });
      w.once("error", (e) => { clearTimeout(t); res(`WERR ${e.message.slice(0, 100)}`); });
    });
  const jobs: Promise<void>[] = [];
  const lines: string[] = [];
  let k = 0;
  for (let ci = 0; ci < cases.length; ci++) {
    const [f, args, idx] = cases[ci]!;
    if (only && f !== only) continue;
    const ord = k++;
    jobs.push((async () => {
      const base = await run(ci, -1);
      const out: string[] = [`${f}\tbase\t${base}`];
      if (/^(NAN|FINITE|NONUM)/.test(base)) for (const j of idx) out.push(`${f}\t${j}\t${await run(ci, j)}`);
      lines[ord] = out.join("\n");
    })());
    if (jobs.length >= 6) await Promise.all(jobs.splice(0));
  }
  await Promise.all(jobs);
  console.log(lines.filter(Boolean).join("\n"));
}
