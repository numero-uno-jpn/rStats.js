// The rank limits of R in experiments/fix1492/P5 (01 to 03) against those of a bundle, in the order given, reversed and mixed.
// node rank-r.mjs <bundle>...
import { readFileSync } from "node:fs";
const dir = new URL("../P5/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8");
const num = (v) => { const x = +v; return Math.abs(x) > 1e300 ? Math.sign(x) * Infinity : x; };
const frame = (line) => Object.fromEntries([...line.matchAll(/([xyzw])=c\(([^)]*)\)/g)].map((m) => [m[1], m[2].split(",").map(Number)]));
const same = (a, b) => a === b || Math.abs(a - b) <= 1e-6 * (1 + Math.abs(b));
const cases = [];
for (const [r, o] of [["01-rank-limits.R", "01-rank-limits.txt"], ["02-rank-path.R", "02-rank-path.txt"], ["03-rank-path-grouped.R", "03-rank-path-grouped.txt"]]) {
  const out = Object.fromEntries(read(o).trim().split("\n").map((l) => [l.trim().split(/\s+/)[0], l]));
  let d; for (const l of read(r).split("\n")) {
    if (l.startsWith("d <-")) { d = frame(l); const w = /d\$w <- c\(([^)]*)\)/.exec(l); if (w) d.w = w[1].split(",").map(Number); }
    const c = /^try\(f\((.*)\)\)/.exec(l); if (!c) continue;
    const a = c[1].split(",").map((s) => s.trim()), id = a[0], line = out[id];
    if (line === undefined) continue;
    if (r[1] === "1") cases.push({ set: r.slice(0, 2), d, f: a[1], tau: +a[3], level: +a[4], w: d.w, want: [[+a[6] - 1, +a[7] - 1, num(/limit R (\S+)/.exec(line)[1])]] });
    else if (r[1] === "2") cases.push({ set: "02", d, f: "y~x+z", tau: +a[2], level: 0.9, want: [[+a[3] - 1, +a[4] - 1, num(/ R (\S+)/.exec(line)[1])]] });
    else cases.push({ set: "03", d, f: "y~x+z", tau: +a[2], level: 0.9, want: line.trim().split(/\s+/).slice(1, 7).map((v, i) => [i >> 1, i & 1, num(v)]) });
  }
}
for (const b of process.argv.slice(2)) { const L = await import(b); L.setWarningHandler?.(() => {}); const c = {};
  const count = (k) => (c[k] = (c[k] ?? 0) + 1);
  for (const e of cases) { const n = e.d.x.length; const orders = { given: e.d.x.map((_, i) => i) }; orders.reversed = [...orders.given].reverse(); orders.mixed = orders.given.map((i) => (i * 7 + 3) % n); if (new Set(orders.mixed).size < n) orders.mixed = [...orders.given.slice(n >> 1), ...orders.given.slice(0, n >> 1)];
    let first; for (const [o, p] of Object.entries(orders)) { const q = (v) => p.map((i) => v[i]); let s;
      try { const fit = L.rq(e.f, Object.fromEntries(Object.entries(e.d).map(([k, v]) => [k, q(v)])), { tau: e.tau, ...(e.w ? { weights: q(e.w) } : {}) }); s = L.rqSummary(fit, { se: "rank", level: e.level }).coefficients; } catch (x) { count(`${e.set} ${o}: error ${x.message}`); continue; }
      for (const [j, k, v] of e.want) { const mine = k ? s[j].upper : s[j].lower; count(`${e.set} ${o}: ${same(mine, v) ? "as R" : "other"}`); }
      const all = s.flatMap((r) => [r.lower, r.upper]); if (first === undefined) first = all; else if (!all.every((v, i) => same(v, first[i]))) count(`${e.set} moves with the order of the rows`); } }
  console.log(b.split("/").at(-1), c); }
