// W3 batch 4, reg-6: rStats.js on the 11 cases of 44-gee-pow2.R (x1 as recorded and times 2^20), the same values
import { geeAnova, geeglm, geePredict, geeQIC, geeSummary, geeVcov } from "../../../src/entries/regression.js";
import { cases, nums } from "./fx.mts";
const cs = cases("fuzz1351-regression-gee");
const g = (v: number[]): string => v.map((x) => (Number.isFinite(x) ? x.toPrecision(8) : String(x))).join(" ");
for (const i of [521, 534, 539, 563, 594, 614, 668, 674, 700, 718, 722]) {
  const c = cs[i]!; const inp = c.input as any; const o = c.opts as any;
  for (const k of [0, 20]) {
    const d: any = Object.fromEntries(["y", "x1", "x2", "id", "wave"].map((n) => [n, nums(inp.data[n])]));
    d.x1 = d.x1.map((v: number) => v * 2 ** k);
    const kind = inp.fit as string;
    const fit = (f = "y ~ x1 + x2"): any => geeglm(f, d, { id: "id", family: kind === "pois" ? "poisson" : kind === "binom" ? "binomial" : "gaussian", corstr: kind === "indep" ? "independence" : kind === "pois" ? "ar1" : "exchangeable", epsilon: 1e-10, maxit: 200, ...(kind === "pois" ? { waves: "wave" } : {}) } as any);
    let v: number[] = [], w: string[] = [];
    try {
      if (c.fn === "summary.geeglm") { const s: any = geeSummary(fit()); v = [...s.values.flatMap((r: number[]) => r.slice(0, 2)), s.scale, ...[s.correlation.estimate].flat()]; w = s.warnings; }
      else if (c.fn === "vcov.geeglm") { const r: any = geeVcov(fit(), o.type === undefined ? {} : { type: o.type }); v = r.values.flat(); w = r.warnings; }
      else if (c.fn === "predict.geeglm") { const f = fit(); v = [...f.coefficients, ...(geePredict(f, { type: o.type }) as number[]).slice(0, 4)]; w = f.warnings; }
      else if (c.fn === "anova.geeglm") { const f = fit(); const a: any = inp.pair ? geeAnova(f, fit("y ~ x1")) : geeAnova(f, o.test === undefined ? {} : { test: o.test }); v = [...a.values.map((r: number[]) => r[0]), ...a.values.map((r: number[]) => r[1]), ...a.values.map((r: number[]) => r[2]), ...f.coefficients]; w = a.warnings; }
      else { const f = fit(); const q: any = geeQIC(f); v = [q.QIC, q.QICu, q.Q, q.CIC, q.params, q.QICC, ...f.coefficients]; w = q.warnings; }
      console.log(`#${i} ${c.fn} x1*2^ ${k}`.padEnd(32), g(v), w.length ? `[W: ${w.join("; ")}]` : "");
    } catch (e) { console.log(`#${i} ${c.fn} x1*2^ ${k}`.padEnd(32), "ERROR", (e as Error).message); }
  }
}
