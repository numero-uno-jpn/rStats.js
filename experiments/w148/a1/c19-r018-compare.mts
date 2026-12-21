// A1 item 7 (R018, from experiments/r018-144/compare.test.ts): compares the conf.level that R-devel r91121 reports (12-r018-rdevel.txt) with rStats.js's and with candidate
// rules, computed by brute force (all subsets / all signs) on the designed data. Run:
//   zsh experiments/w148/a1/run.sh experiments/w148/a1/c19-r018-compare.mts
import { readFileSync, writeFileSync } from "node:fs";
const it = (_name: string, f: () => void, _timeout?: number): void => f();
import { wilcoxTest } from "../../../src/index.js";

const R = (JSON.parse(readFileSync("experiments/w148/a1/12-r018-rdevel.txt", "utf8")).out as any[]).map((r) => ({ ...r, achieved: Number(r.achieved), level: Number(r.level) })) as { kind: string; i: number; alt: string; level: number; ci: (number | string)[]; achieved: number }[];
const cases = JSON.parse(readFileSync("experiments/r018-144/cases.json", "utf8"));
const num = (v: number | string) => (v === "-Inf" ? -Infinity : v === "Inf" ? Infinity : (v as number));

function midranks(v: number[]): number[] {
  return v.map((a) => { let lt = 0, eq = 0; for (const b of v) { if (b < a) lt++; else if (b === a) eq++; } return lt + (eq + 1) / 2; });
}
type Dist = Map<number, number>; // statistic (x4, integer key) -> probability
const key = (s: number) => Math.round(s * 4);
function subsetsDist(scores: number[], m: number, offset: number): Dist {
  const d: Dist = new Map(); let total = 0;
  const rec = (start: number, left: number, sum: number) => {
    if (left === 0) { const k = key(sum - offset); d.set(k, (d.get(k) ?? 0) + 1); total++; return; }
    for (let i = start; i <= scores.length - left; i++) rec(i + 1, left - 1, sum + scores[i]!);
  };
  rec(0, m, 0);
  for (const [k, c] of d) d.set(k, c / total);
  return d;
}
function signsDist(scores: number[]): Dist {
  const d: Dist = new Map(); const n = scores.length; const N = 2 ** n;
  for (let mask = 0; mask < N; mask++) { let s = 0; for (let i = 0; i < n; i++) if (mask & (1 << i)) s += scores[i]!; const k = key(s); d.set(k, (d.get(k) ?? 0) + 1 / N); }
  return d;
}
const upper = (d: Dist, s: number) => { let p = 0; for (const [k, q] of d) if (k >= key(s)) p += q; return p; };
const lower = (d: Dist, s: number) => { let p = 0; for (const [k, q] of d) if (k <= key(s)) p += q; return p; };

/** The statistic and its distribution at shift t */
function two(x: number[], y: number[]) {
  const at = (t: number) => { const e = x.map((v) => v - t); const r = midranks([...e, ...y]); const nx = x.length; const off = (nx * (nx + 1)) / 2; const stat = r.slice(0, nx).reduce((a, b) => a + b, 0) - off; return { stat, dist: subsetsDist(r, nx, off) }; };
  const A = x.flatMap((a) => y.map((b) => a - b)).sort((a, b) => a - b);
  return { at, A, orig: at(0) };
}
function one(x: number[], drop: boolean) {
  const at = (t: number) => { const e = x.map((v) => v - t); const r = midranks(e.map(Math.abs)); let stat = 0; e.forEach((v, i) => { if (v > 0) stat += r[i]!; }); return { stat, dist: signsDist(r) }; };
  const A: number[] = []; for (let i = 0; i < x.length; i++) for (let j = i; j < x.length; j++) A.push((x[i]! + x[j]!) / 2); A.sort((a, b) => a - b);
  const x0 = drop ? x.filter((v) => v !== 0) : x;
  const orig = (() => { const r = midranks(x0.map(Math.abs)); let stat = 0; x0.forEach((v, i) => { if (v > 0) stat += r[i]!; }); return { stat, dist: signsDist(r) }; })();
  return { at, A, orig };
}

it("compare", () => {
  const rows: string[] = [];
  const tally: Record<string, number> = {};
  for (const r of R) {
    const x = r.kind === "two" ? cases.two[r.i - 1][0] : cases.one[r.i - 1];
    const y = r.kind === "two" ? cases.two[r.i - 1][1] : undefined;
    const js = y ? wilcoxTest(x, y, { confInt: true, exact: true, alternative: r.alt as never, confLevel: r.level }) : wilcoxTest(x, { confInt: true, exact: true, alternative: r.alt as never, confLevel: r.level });
    const variants = y ? [["two", two(x, y)]] as const : [["one0", one(x, false)], ["oneDrop", one(x, true)]] as const;
    const a = r.alt === "two.sided" ? (1 - r.level) / 2 : 1 - r.level; const a2 = a + 10 * Number.EPSILON;
    const out: Record<string, number> = {};
    for (const [name, m] of variants) {
      const { at, A } = m; const K = A.length; const mid = (k: number) => (A[k - 1]! + A[k]!) / 2;
      let edgeLo = false, edgeHi = false; let lo = -Infinity, hi = Infinity, tailShiftLo = 0, tailShiftHi = 0, tailOrigLo = 0, tailOrigHi = 0;
      if (r.alt !== "less") {
        const s0 = at(A[0]! - 1);
        if (!(upper(s0.dist, s0.stat) > a2)) {
          let prev = s0, k = 1;
          for (; k <= K - 1; k++) { const s = at(mid(k)); if (upper(s.dist, s.stat) > a2) break; prev = s; }
          lo = A[k - 1]!; tailShiftLo = upper(prev.dist, prev.stat); tailOrigLo = upper(m.orig.dist, prev.stat); if (k === 1) edgeLo = true;
        }
      }
      if (r.alt !== "greater") {
        const s0 = at(A[K - 1]! + 1);
        if (!(lower(s0.dist, s0.stat) > a2)) {
          let prev = s0, k = K - 1;
          for (; k >= 1; k--) { const s = at(mid(k)); if (lower(s.dist, s.stat) > a2) break; prev = s; }
          hi = A[k]!; tailShiftHi = lower(prev.dist, prev.stat); tailOrigHi = lower(m.orig.dist, prev.stat); if (k === K - 1) edgeHi = true;
        }
      }
      out[`${name}.lo`] = lo; out[`${name}.hi`] = hi;
      out[`${name}.shift`] = 1 - tailShiftLo - tailShiftHi;
      out[`${name}.orig`] = 1 - tailOrigLo - tailOrigHi;
      // (R 4.6.2's rule as found: the tail of an end at the first or last average taken as 0)
      out[`${name}.shift0`] = 1 - (edgeLo ? 0 : tailShiftLo) - (edgeHi ? 0 : tailShiftHi);
    }
    const near = (p: number, q: number) => Math.abs(p - q) < 1e-9;
    const rc = r.ci.map(num);
    const marks: string[] = [];
    if (!(rc[0] === js.confInt![0] && rc[1] === js.confInt![1])) marks.push("CI≠js");
    for (const k of Object.keys(out).filter((k) => /\.(shift|orig|shift0)$/.test(k))) if (near(out[k]!, r.achieved)) { marks.push(k); tally[k] = (tally[k] ?? 0) + 1; }
    if (near((js as any).confInt.confLevel ?? (js as any).confLevel ?? NaN, r.achieved)) { marks.push("js"); tally.js = (tally.js ?? 0) + 1; }
    rows.push(`${r.kind}${r.i} ${r.alt} ${r.level}  R=[${rc}] ${r.achieved.toFixed(6)}  js=[${js.confInt}] ${JSON.stringify(Object.fromEntries(Object.entries(out).filter(([k]) => /shift|orig/.test(k)).map(([k, v]) => [k, +v.toFixed(6)])))}  ${marks.join(",")}`);
  }
  rows.push(`tally of ${R.length}: ${JSON.stringify(tally)}`);
  writeFileSync("experiments/w148/a1/c19-r018-compare-out.txt", rows.join("\n") + "\n");
}, 120_000);
