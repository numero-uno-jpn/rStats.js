// Symmetric tables with large counts: the opposite table is exactly as likely, so the two-sided p-value is twice the
// one-sided one. node experiments/exact-ties-1521/large.mjs [seconds] [part]
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
const out = join(tmpdir(), `large-${process.pid}.mjs`);
await build({ stdin: { contents: `export { fisherTest, twoSidedPValueUnimodal } from "./src/htest/fisherTest.ts"; export * from "./src/htest/mantelhaenTest.ts"; export * from "./src/htest/binomTest.ts"; export { phyper } from "./src/entries/distributions.ts";`, resolveDir: resolve(import.meta.dirname, "../.."), loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error" });
const M = await import(pathToFileURL(out).href), secs = Number(process.argv[2] ?? 40);
let part = 0; const only = process.argv[3];
const run = (name, from, to, f) => {
  if (only !== undefined && Number(only) !== part++) return;
  let n = 0, missed = 0, worst = 0, at = ""; const end = Date.now() + (1000 * secs) / 4;
  while (Date.now() < end) {
    const m = Math.round(Math.exp(Math.log(from) + Math.random() * Math.log(to / from))), z = 0.3 + 5 * Math.random();
    const r = f(m, z); if (r === undefined) continue;
    const [p, one, what] = r; if (!(one > 1e-300) || one > 0.45) continue;
    const d = Math.abs(p / (2 * one) - 1); n++; if (d > 1e-6) missed++; if (d > worst) { worst = d; at = `${what} ${p} ${2 * one}`; }
  }
  console.log(`${name}: ${n} tables, ${missed} with a tie missed, largest difference ${worst.toExponential(2)} ${at}`);
};
const fisher = (m, z) => { const a = Math.floor(m / 2 - z * Math.sqrt(m / 8)), t = [[a, m - a], [m - a, a]]; return a < 0 ? undefined : [M.fisherTest(t, { confInt: false }).pValue, M.fisherTest(t, { alternative: "less", confInt: false }).pValue, JSON.stringify(t)]; };
run("fisherTest, column totals 1e3 to 1e6", 1e3, 1e6, fisher);
run("fisherTest, column totals 1e6 to 1.6e7", 1e6, 1.6e7, fisher);
// (without the array of the support; the p-value beside the odds ratio)
run("oddsRatio, column totals 1e3 to 1e9", 1e3, 1e9, (m, z) => { const a = Math.floor(m / 2 - z * Math.sqrt(m / 8)), t = [[a, m - a], [m - a, a]]; return [M.twoSidedPValueUnimodal(a, m, m, m), M.phyper(a, m, m, m), JSON.stringify(t)]; });
run("mantelhaenTest exact, column totals 1e3 to 1e5", 1e3, 1e5, (m, z) => { const a = Math.floor(m / 2 - z * Math.sqrt(m / 16)), t = [[[a, m - a], [m - a, a]], [[a, m - a], [m - a, a]]]; return [M.mantelhaenTest(t, { exact: true }).pValue, M.mantelhaenTest(t, { exact: true, alternative: "less" }).pValue, JSON.stringify(t)]; });
run("binomTest, n 1e3 to 1e9", 1e3, 1e9, (n, z) => { const x = Math.floor(n / 2 - (z * Math.sqrt(n)) / 2); return [M.binomTest(x, n).pValue, M.binomTest(x, n, { alternative: "less" }).pValue, `${x}/${n}`]; });
