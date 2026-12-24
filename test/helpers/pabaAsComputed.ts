// mcr's Passing-Bablok as it computes (1.49.2, oracle/methodcomparison-behaviour.md 2.4, 2.5, 2.7): the angle of every
// pair compared with ∓π/4 in doubles, the slopes of -1 kept in the list, the lower position from 2E + 1. rStats.js leaves
// out the slopes that are -1 up to the rounding of the data; where the two differ, R's values are checked against these
import { qnorm } from "../../src/distributions/normal.js";
import { decimalIntegers } from "./exactRanks.js";

const diff = (a: number, b: number): number => (Math.abs(a - b) < (1e-12 * (Math.abs(a) + Math.abs(b))) / 2 ? 0 : a - b);
const median = (v: number[]): number => {
  const s = [...v].sort((a, b) => a - b);
  const h = s.length >> 1;
  return s.length % 2 === 1 ? s[h]! : (s[h - 1]! + s[h]!) / 2;
};

/** The pairs whose slope is -1 (sign 1) or +1 (sign -1) in the decimals of the data, and those the doubles see */
function unitPairs(x: readonly number[], y: readonly number[]): { exact: number; seen: number } {
  const all = decimalIntegers([...x, ...y]);
  const n = x.length;
  let tau = 0;
  for (let j = 0; j < n; j++) for (let k = j + 1; k < n; k++) tau += Math.sign(x[k]! - x[j]!) * Math.sign(y[k]! - y[j]!);
  const sign = tau >= 0 ? 1 : -1;
  let [exact, seen] = [0, 0];
  for (let j = 0; j < n; j++) {
    for (let k = j + 1; k < n; k++) {
      const dx = all[k]! - all[j]!;
      const dy = all[n + k]! - all[n + j]!;
      if (dx !== 0n && dy === BigInt(-sign) * dx) exact++;
      if (Math.atan(diff(y[k]!, y[j]!) / diff(x[k]!, x[j]!)) === (-sign * Math.PI) / 4) seen++;
    }
  }
  return { exact, seen };
}

/** Whether rounding hides a slope of -1 (+1 with a negative correlation) */
export const hiddenUnitSlope = (x: readonly number[], y: readonly number[]): boolean => {
  const { exact, seen } = unitPairs(x, y);
  return exact !== seen;
};
/** Whether the data have a slope of -1 (+1 with a negative correlation) */
export const hasUnitSlope = (x: readonly number[], y: readonly number[]): boolean => unitPairs(x, y).exact > 0;

/** mcr's estimates and rank interval; nBins: the binned method's classes */
export function pabaAsComputed(x: readonly number[], y: readonly number[], tangent: boolean, confLevel = 0.95, nBins?: number): { intercept: [number, number, number]; slope: [number, number, number] } {
  const n = x.length;
  let tau = 0;
  for (let j = 0; j < n; j++) for (let k = j + 1; k < n; k++) tau += Math.sign(x[k]! - x[j]!) * Math.sign(y[k]! - y[j]!);
  const sign = tau >= 0 ? 1 : -1;
  const t: number[] = [];
  let [e, kk] = [0, 0];
  for (let j = 0; j < n; j++) {
    for (let k = j + 1; k < n; k++) {
      const dx = diff(x[k]!, x[j]!);
      const dy = diff(y[k]!, y[j]!);
      if (dx === 0 && dy === 0) continue;
      const a = dx === 0 ? (sign * Math.PI) / 2 : Math.atan(dy / dx);
      if (a === (-sign * Math.PI) / 4) e++;
      else if (sign > 0 ? a < -Math.PI / 4 : a > Math.PI / 4) kk++;
      t.push(nBins === undefined ? a : (Math.floor(0.5 + (nBins * (a + Math.PI / 2)) / Math.PI) * Math.PI) / nBins - Math.PI / 2);
    }
  }
  t.sort((a, b) => a - b);
  const M = t.length;
  const O = sign * (2 * kk + e);
  const tan = (a: number): number => (Math.abs(a) === Math.PI / 2 && nBins !== undefined ? Math.sign(a) * Infinity : Math.tan(a));
  const at = (j: number, even: boolean): number => {
    if (j < 1 || j + (even ? 1 : 0) > M) return NaN;
    if (!even) return tan(t[j - 1]!);
    return tangent ? (tan(t[j - 1]!) + tan(t[j]!)) / 2 : tan((t[j - 1]! + t[j]!) / 2);
  };
  const c = Math.round(qnorm((1 + confLevel) / 2) * Math.sqrt((n * (n - 1) * (2 * n + 5)) / 18));
  const [l, u, m] = [M - c + O, M + c + O, M + O];
  const position = (v: number): number => Math.trunc((v + 1) / 2);
  let lo = position(l) < 2 * e + 1 ? NaN : at(position(l), l % 2 === 0);
  let hi = at(position(u), u % 2 === 0);
  if (Number.isNaN(lo) || Number.isNaN(hi)) [lo, hi] = [-Infinity, Infinity];
  const slope = at(position(m), m % 2 === 0);
  const intercept = (b: number): number => (Number.isFinite(b) ? median(x.map((v, i) => diff(y[i]!, b * v))) : -b);
  return { slope: [slope, lo, hi], intercept: [intercept(slope), intercept(hi), intercept(lo)] };
}

/** mcr's CUSUM statistic of the line b0 + b1 x, the signs and the order of the computed values */
export function cusumAsComputed(x: readonly number[], y: readonly number[], b0: number, b1: number): [nPos: number, nNeg: number, max: number] {
  const r = x.map((v, i) => y[i]! - b0 - b1 * v);
  const l = r.filter((v) => v > 0).length;
  const L = r.filter((v) => v < 0).length;
  const d = x.map((v, i) => (y[i]! + v / b1 - b0) / Math.sqrt(1 + 1 / (b1 * b1)));
  let [s, max] = [0, 0];
  for (const i of r.map((_, k) => k).sort((a, b) => d[a]! - d[b]! || a - b)) {
    s += r[i]! > 0 ? Math.sqrt(L / l) : r[i]! < 0 ? -Math.sqrt(l / L) : 0;
    max = Math.max(max, Math.abs(s));
  }
  return [l, L, max];
}
