// rStats.js's periodic supsmu matrices on 06-supsmu-periodic.R's designs, compared with R's (max abs difference per n, span)
import { readFileSync } from "node:fs";
import { supsmu } from "../../../src/entries/smoothing.js";
const txt = readFileSync("experiments/w147/w3/06-supsmu-periodic.txt", "utf8").split("\n");
let i = 0;
while (i < txt.length) {
  const m = /^n=(\d+) span=([\d.]+) x (.*)$/.exec(txt[i]!);
  if (!m) { i++; continue; }
  const n = Number(m[1]), sp = Number(m[2]), x = m[3]!.trim().split(" ").map(Number);
  const R = txt.slice(i + 1, i + 1 + n).map((l) => l.trim().split(/\s+/).slice(2).map(Number));
  const rc = txt[i + 1 + n]!.trim().split(/\s+/).slice(1).map(Number);
  const S = Array.from({ length: n }, (_, j) => supsmu(x, x.map((_, k) => (k === j ? 1 : 0)), { span: sp, periodic: true }).y);
  let d = 0; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) d = Math.max(d, Math.abs(S[b]![a]! - R[a]![b]!));
  const rowsum = R.map((r) => r.reduce((s, v) => s + v, 0));
  const c = supsmu(x, x.map(() => 1e8), { span: sp, periodic: true }).y;
  console.log(`n=${n} span=${sp} max|ours - R| ${d.toExponential(2)}  R row sums ${rowsum.map((v) => v.toFixed(4)).join(" ")}  R const ${rc.join(" ")} ours const ${c.join(" ")}`);
  i += n + 2;
}
