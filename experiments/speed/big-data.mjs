// The data of the comparison on larger data (big.ts, big.R): node big-data.mjs <dir>. A fixed stream of random numbers
import { writeFileSync } from "node:fs";
let s = 20261228; const u = () => (s = (s * 48271) % 2147483647) / 2147483647, z = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()), f = (v) => Number(v.toPrecision(7));
const dir = process.argv[2], write = (name, cols) => { const k = Object.keys(cols); writeFileSync(`${dir}/${name}.csv`, [k.join(), ...cols[k[0]].map((_, i) => k.map((c) => cols[c][i]).join())].join("\n") + "\n"); };
const n = 2000, x1 = [], x2 = [], x3 = [], g = [], h = [], sub = [], y = [], bin = [], cnt = [], ord = [], time = [], status = [], grp = [], G = Array.from({ length: 50 }, z), H = Array.from({ length: 20 }, z);
for (let i = 0; i < n; i++) {
  const a = z(), b = z(), c = u() < 0.5 ? "a" : u() < 0.5 ? "b" : "c", gi = Math.floor(u() * 50), hi = Math.floor(u() * 20), eta = 0.5 * a - 0.3 * b + (c === "b" ? 0.4 : 0) + 0.7 * G[gi] + 0.4 * H[hi];
  x1.push(f(a)); x2.push(f(b)); x3.push(c); g.push(`g${gi}`); h.push(`h${hi}`); sub.push(i % 400); y.push(f(eta + z())); bin.push(u() < 1 / (1 + Math.exp(-eta)) ? 1 : 0);
  let k = 0, p = Math.exp(-Math.exp(0.5 + 0.5 * eta)), q = u(), w = p; while (q > w && k < 60) { k++; p *= Math.exp(0.5 + 0.5 * eta) / k; w += p; } cnt.push(k);
  const l = eta + Math.log(1 / u() - 1); ord.push(l < -1 ? 1 : l < 0.5 ? 2 : l < 1.5 ? 3 : 4); const t = -Math.log(u()) * Math.exp(-eta), cens = 3 * u(); time.push(f(Math.min(t, cens) + 0.001)); status.push(t < cens ? 1 : 0); grp.push(i % 5);
}
write("d", { y, x1, x2, x3, g, h, sub, bin, cnt, ord, time, status, grp });
const m = 240, ts = []; let e = 0; for (let i = 0; i < m; i++) { e = 0.6 * e + z(); ts.push(f(100 + 0.2 * i + 12 * Math.sin((2 * Math.PI * i) / 12) + 3 * e)); } write("ts", { v: ts });
const F = Array.from({ length: 400 }, () => [z(), z(), z()]), cols = {}; for (let j = 0; j < 20; j++) cols[`v${j + 1}`] = F.map((r) => f(0.7 * r[j % 3] + z())); write("m", cols);
const k = 60, yi = [], vi = [], study = [], es = []; for (let i = 0; i < k; i++) { const v = 0.02 + 0.1 * u(); vi.push(f(v)); yi.push(f(0.3 + 0.3 * z() + Math.sqrt(v) * z())); study.push(Math.floor(i / 3)); es.push(i); } write("meta", { yi, vi, study, es });
