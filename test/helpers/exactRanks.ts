// Ranks of values computed from data without rounding (1.49.2): the data are taken as the decimal numbers they were
// written as (each double to 15 significant digits: 6.9799999999999995 is 6.98), scaled to integers, and compared exactly. For the rank tests whose
// ties rStats.js finds up to rounding and R as computed (flignerTest, quadeTest, wilcoxTest): independent of
// src/internal/roundingTies.ts.
import { qnorm } from "../../src/distributions/normal.js";

/** The numbers, to 15 significant digits, as integers times one common power of 10 */
export function decimalIntegers(x: readonly number[]): bigint[] {
  const parts = x.map((v) => {
    const [m, e] = v.toExponential(14).split("e") as [string, string];
    const [whole, fraction = ""] = m.replace("-", "").split(".");
    return { digits: BigInt(whole! + fraction) * (v < 0 ? -1n : 1n), exponent: Number(e) - fraction.length };
  });
  const lowest = Math.min(...parts.map((p) => p.exponent));
  return parts.map((p) => p.digits * 10n ** BigInt(p.exponent - lowest));
}

/** Mid-ranks (O(n^2)) of numbers or integers */
export function midRanks<T extends number | bigint>(v: readonly T[]): number[] {
  return v.map((a) => {
    let below = 0;
    let equal = 0;
    for (const b of v) {
      if (b < a) below++;
      else if (b === a) equal++;
    }
    return below + (equal + 1) / 2;
  });
}

const abs = (v: bigint): bigint => (v < 0n ? -v : v);
const sorted = <T extends number | bigint>(v: readonly T[]): T[] => [...v].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

/** The Fligner-Killeen statistic from the ranks of the deviations of the groups, by its definition */
function flignerFromRanks(sizes: readonly number[], r: readonly number[]): number {
  const n = r.length;
  const a = r.map((v) => qnorm((1 + v / (n + 1)) / 2) as number);
  const mean = (v: readonly number[]): number => v.reduce((s, u) => s + u, 0) / v.length;
  const abar = mean(a);
  let pos = 0;
  let between = 0;
  for (const m of sizes) {
    between += m * (mean(a.slice(pos, pos + m)) - abar) ** 2;
    pos += m;
  }
  return between / (a.reduce((s, u) => s + (u - abar) ** 2, 0) / (n - 1));
}

/** The Fligner-Killeen statistic with the deviations ranked exactly, and with them ranked as computed in doubles (R's) */
export function flignerStatistics(groups: readonly (readonly number[])[]): { exact: number; asComputed: number } {
  const all = decimalIntegers(groups.flat());
  const deviations: bigint[] = [];
  const computed: number[] = [];
  let pos = 0;
  for (const g of groups) {
    const d = all.slice(pos, pos + g.length);
    pos += g.length;
    const s = sorted(d);
    const t = sorted(g);
    const h = g.length >> 1;
    // twice the median, so that all stay integers
    const m2 = g.length % 2 === 1 ? 2n * s[h]! : s[h - 1]! + s[h]!;
    const m = g.length % 2 === 1 ? t[h]! : (t[h - 1]! + t[h]!) / 2;
    deviations.push(...d.map((v) => abs(2n * v - m2)));
    computed.push(...g.map((v) => Math.abs(v - m)));
  }
  const sizes = groups.map((g) => g.length);
  return { exact: flignerFromRanks(sizes, midRanks(deviations)), asComputed: flignerFromRanks(sizes, midRanks(computed)) };
}

/**
 * Whether a Fligner-Killeen statistic of rStats.js that differs from R's does so because of ties split by rounding: its
 * value is that of the exact ranks, R's that of the deviations ranked as computed
 */
export function flignerSplitTies(groups: readonly (readonly number[])[], r: number, actual: number): boolean {
  const clean = groups.map((g) => g.filter((v) => !Number.isNaN(v))).filter((g) => g.length > 0);
  if (clean.some((g) => g.some((v) => !Number.isFinite(v)))) return false;
  const { exact, asComputed } = flignerStatistics(clean);
  const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-10 * Math.max(1, Math.abs(b));
  return exact !== asComputed && near(actual, exact) && near(r, asComputed);
}

/** The values of the groups of parallel labels (null, undefined and NaN labels and values left out; numbers to 15 digits, R's labels) */
export function groupsOf(x: readonly number[], g: readonly unknown[]): number[][] {
  const out = new Map<string, number[]>();
  x.forEach((v, i) => {
    const l = g[i];
    if (l === null || l === undefined || l === "NA" || Number.isNaN(l) || Number.isNaN(v)) return;
    const name = typeof l === "number" ? String(Number(l.toPrecision(15))) : String(l);
    out.set(name, [...(out.get(name) ?? []), v]);
  });
  return [...out.values()];
}

export const FLIGNER_TIES = "1.49.2 (J5): absolute deviations from the medians that are equal in the data's decimals tie; R ranks them as computed, split by rounding (both statistics recomputed: test/helpers/exactRanks.ts)";
