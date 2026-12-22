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
function one(x00: number[], drop: boolean) {
  const x = x00;
  const at = (t: number) => { const e = x.map((v) => v - t); const r = midranks(e.map(Math.abs)); let stat = 0; e.forEach((v, i) => { if (v > 0) stat += r[i]!; }); return { stat, dist: signsDist(r) }; };
  const A: number[] = []; for (let i = 0; i < x.length; i++) for (let j = i; j < x.length; j++) A.push((x[i]! + x[j]!) / 2); A.sort((a, b) => a - b);
  const x0 = drop ? x.filter((v) => v !== 0) : x;
  const orig = (() => {
    if (drop) { const r = midranks(x0.map(Math.abs)); let stat = 0; x0.forEach((v, i) => { if (v > 0) stat += r[i]!; }); return { stat, dist: signsDist(r) }; }
    // keep the zeros' ranks but they never flip (the reader's account): the signs run over the non-zero scores only
    const r = midranks(x.map(Math.abs)); const sc = r.filter((_, i) => x[i] !== 0); let stat = 0; x.forEach((v, i) => { if (v > 0) stat += r[i]!; });
    return { stat, dist: signsDist(sc) };
  })();
  return { at, A, orig };
}


it("compare", () => {
  const rows: string[] = [];
  const tally: Record<string, number> = {};
  const near = (p: number, q: number) => Math.abs(p - q) < 1e-9;
  for (const r of R) {
    const x = r.kind === "two" ? cases.two[r.i - 1][0] : cases.one[r.i - 1];
    const y = r.kind === "two" ? cases.two[r.i - 1][1] : undefined;
    const variants = y ? [["two", two(x, y)]] as const : [["one0", one(x, false)], ["oneDrop", one(x, true)]] as const;
    const a = r.alt === "two.sided" ? (1 - r.level) / 2 : 1 - r.level; const a2 = a + 10 * Number.EPSILON;
    const rc = r.ci.map(num);
    const marks: string[] = [];
    for (const [name, m] of variants) {
      const { at, A } = m; const K = A.length; const mid = (k: number) => (A[k - 1]! + A[k]!) / 2;
      for (const dm of ["shift", "orig"] as const) {
        // dist used for the tail probability in the search: the shifted data's own, or the original data's null distribution
        const P = (t: number, up: boolean) => { const s = at(t); const d = dm === "shift" ? s.dist : m.orig.dist; return up ? upper(d, s.stat) : lower(d, s.stat); };
        let lo = -Infinity, hi = Infinity, tl = 0, th = 0, el = false, eh = false;
        if (r.alt !== "less") {
          if (!(P(A[0]! - 1, true) > a2)) {
            let prev = P(A[0]! - 1, true), k = 1;
            for (; k <= K - 1; k++) { const p = P(mid(k), true); if (p > a2) break; prev = p; }
            lo = A[k - 1]!; tl = prev; if (k === 1) el = true;
          }
        }
        if (r.alt !== "greater") {
          if (!(P(A[K - 1]! + 1, false) > a2)) {
            let prev = P(A[K - 1]! + 1, false), k = K - 1;
            for (; k >= 1; k--) { const p = P(mid(k), false); if (p > a2) break; prev = p; }
            hi = A[k]!; th = prev; if (k === K - 1) eh = true;
          }
        }
        const ciOk = lo === rc[0] && hi === rc[1];
        const lv = [1 - tl - th, 1 - (el ? 0 : tl) - (eh ? 0 : th)];
        const tag = `${name}.${dm}`;
        if (ciOk) { marks.push(tag + ".CI"); tally[tag + ".CI"] = (tally[tag + ".CI"] ?? 0) + 1; }
        lv.forEach((v, j) => { if (ciOk && near(v, r.achieved)) { const t2 = tag + (j ? ".e0" : ".lv"); marks.push(t2); tally[t2] = (tally[t2] ?? 0) + 1; } });
        if (!ciOk) marks.push(`${tag}=[${lo},${hi}]`);
      }
    }
    rows.push(`${r.kind}${r.i} ${r.alt} ${r.level}  R=[${rc}] ${r.achieved.toFixed(6)}  ${marks.join(" ")}`);
  }
  rows.push(`tally of ${R.length}: ${JSON.stringify(tally)}`);
  writeFileSync("experiments/w148/b10a/c01-out.txt", rows.join("\n") + "\n");
}, 120_000);
