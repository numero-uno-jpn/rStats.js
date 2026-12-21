// A1 item 4 (special1b1 deep): rStats.js's gamma, lgamma, pgamma and qgamma at R's points (11-special1b1-deep.txt); the
// cases where rStats.js and R differ by more than 1e-13 relative (1e-300 absolute) written for the mpmath judge
// (/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/a1/special-diff.json)
import { readFileSync, writeFileSync } from "node:fs";
import { gamma, lgamma } from "../../../src/special/gamma.js";
import { pgamma, qgamma } from "../../../src/distributions/gamma.js";
const R = JSON.parse(readFileSync("experiments/w148/a1/11-special1b1-deep.txt", "utf8"));
const num = (s: string): number => (s === "NaN" || s === "NA" ? NaN : s === "Inf" ? Infinity : s === "-Inf" ? -Infinity : Number(s));
const diff: unknown[] = []; let n = 0;
const cmp = (fn: string, args: Record<string, unknown>, mine: number, r: number): void => {
  n++;
  if (Object.is(mine, r) || (Number.isNaN(mine) && Number.isNaN(r))) return;
  const rel = Math.abs(mine - r) / Math.max(Math.abs(r), 1e-300);
  if (rel > 1e-13 || Number.isNaN(mine) !== Number.isNaN(r)) diff.push({ fn, ...args, mine: String(mine), r: String(r), rel });
};
for (const c of R.gamma) cmp("gamma", { x: c.x }, gamma(num(c.x)), num(c.v));
for (const c of R.lgamma) cmp("lgamma", { x: c.x }, lgamma(num(c.x)), num(c.v));
for (const c of R.pgamma) cmp("pgamma", { a: c.a, x: c.x, lower: c.lower, log: c.log }, pgamma(num(c.x), num(c.a), { lowerTail: c.lower, logP: c.log }) as number, num(c.v));
for (const c of R.qgamma) cmp("qgamma", { a: c.a, p: c.p, lower: c.lower, log: c.log }, qgamma(num(c.p), num(c.a), { lowerTail: c.lower, logP: c.log }) as number, num(c.v));
writeFileSync("/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/a1/special-diff.json", JSON.stringify(diff, null, 1));
console.log(`${n} points, ${diff.length} differ by more than 1e-13 relative`);
for (const d of diff as any[]) console.log(JSON.stringify(d).slice(0, 220));
