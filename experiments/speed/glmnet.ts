// glmnet by naive and covariance updates against OLD (the file before): the coefficients, deviances and times
import { glmnet as now } from "../../src/models/glmnet.js";
import { glmnet as old } from "OLD";
import { rnorm, runif, setSeed } from "../../src/index.js";
setSeed(Number(process.argv[2] ?? 1));
const u = (): number => runif(1)[0]!, end = Date.now() + 40000, t = [0, 0]; let n = 0, worst = 0, dev = 0, errors = 0, warned = [0, 0], most = "";
while (Date.now() < end) {
  const N = [30, 60, 150][Math.floor(u() * 3)]!, p = [2, 4, 8, 12][Math.floor(u() * 4)]!, family = (["gaussian", "gaussian", "binomial", "poisson"] as const)[Math.floor(u() * 4)]!, rho = u() < 0.3 ? 0.9 : 0.3;
  const x = Array.from({ length: N }, () => { const c = rnorm(1)[0]!; return Array.from(rnorm(p), (z) => Math.sqrt(rho) * c + Math.sqrt(1 - rho) * z); });
  const y = x.map((r) => { const e = 0.8 * r[0]! - 0.5 * r[1]!; return family === "gaussian" ? e + rnorm(1)[0]! : family === "binomial" ? (u() < 1 / (1 + Math.exp(-e)) ? 1 : 0) : Math.floor(Math.exp(0.5 * e) + 2 * u()); });
  const o = { family, alpha: [1, 0.5, 0][Math.floor(u() * 3)]!, nlambda: 20 };
  const run = (f: any, i: number): any => { const a = performance.now(); try { return f(x, y, o); } catch { return undefined; } finally { t[i]! += performance.now() - a; } };
  const a = run(now, 0), b = run(old, 1); n++; if (!a !== !b) errors++; if (!a || !b) continue;
  const flat = (v: any): number[] => v.beta.flat(); const fa = flat(a), fb = flat(b), d = Math.max(...fa.map((v, i) => Math.abs(v - fb[i]!))); if (d > worst) { worst = d; most = `${JSON.stringify(o)} n ${N} p ${p} rho ${rho}`; }
  dev = Math.max(dev, ...a.devRatio.map((v: number, i: number) => Math.abs(v - b.devRatio[i])));
}
console.log(n, "paths; ms", t.map((v) => (v / n).toFixed(1)).join(" before "), "; largest difference: a coefficient", worst.toExponential(1), most, "; devRatio", dev.toExponential(1), "; error in one", errors);
