// LIB=<bundle.sh's file> node fuzz-judge.mjs < cases (one line of `fuzz.mjs case loess#n` of rstats-fuzz each): the values that are not those of
// 1.49.1 (which has R's interpolant), beside the exact local fit, and the size of the interpolant there
import { readFileSync } from "node:fs";
const R = "/private/tmp/claude-501/s/026722924481/scratchpad/r14/lib/";
const N = await import(process.env.LIB), O = await import(R + "old.mjs"), P = await import(R + "new.mjs");
for (const m of [N, O, P]) m.setWarningHandler?.(() => {});
for (const line of readFileSync(0, "utf8").trim().split("\n")) {
  const c = JSON.parse(line), { d, nd } = c.frames, { exact, ...o } = c.args, keep = d.x.flatMap((v, i) => (Number.isFinite(v) && Number.isFinite(d.y[i]) && v !== null && d.y[i] !== null ? [i] : []));
  const x = N.merged(keep.map((i) => d.x[i])), y = keep.map((i) => d.y[i]), w = d.w && keep.map((i) => d.w[i]), opt = { ...o, ...(o.weights ? { weights: w } : {}) }, range = Math.max(...y) - Math.min(...y);
  const at = [...x, ...(nd?.x ?? []).map((v) => N.snapped(x, v))], n = x.length;
  const f = [N, P, O].map((m) => m.loess(x, y, opt)), v = f.map((q, k) => [...q.fitted, ...[N, P, O][k].predictLoess(q, at.slice(n)).fit]);
  const e = at.map((a) => N.exactLocal({ x, y, options: { span: 0.75, degree: 2, normalize: true, ...o, weights: x.map((_, i) => (w && o.weights ? w[i] : 1) * f[0].loessState.robust[i]) } }, a));
  const seen = new Set(), rows = at.flatMap((a, i) => (Math.abs(v[0][i] - v[2][i]) > 1e-6 * range && !seen.has(a) && seen.add(a) ? [i] : []));
  console.log(`${c.id} ${JSON.stringify(c.args)} n ${n}, enp ${f.map((q) => q.enp.toPrecision(5)).join(" / ")}; ${rows.length} other values, nearer to the exact fit than 1.49.1: ${rows.filter((i) => Math.abs(v[0][i] - e[i].value) <= Math.abs(v[2][i] - e[i].value)).length}`);
  rows.sort((a, b) => Math.abs(v[0][b] - v[2][b]) - Math.abs(v[0][a] - v[2][a])).slice(0, 4).forEach((i) => console.log(`   ${i < n ? "at x" : "between"} ${at[i]}: now ${v[0][i].toPrecision(7)}, before ${v[1][i].toPrecision(7)}, 1.49.1 ${v[2][i].toPrecision(7)}, exact ${e[i].value.toPrecision(7)} (sum of absolute weights ${e[i].growth.toPrecision(3)})`));
}
