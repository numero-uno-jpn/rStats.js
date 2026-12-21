// Numbers as a double-double mantissa and a separate exponent, for closed forms whose intermediate products would
// overflow or underflow although the result is a double: products and quotients only round the mantissas (in
// double-double), so a formula evaluated with them is correctly rounded in almost every case, and where the plain
// formula stays in range it gives the same double or a closer one.
//
// Written for rStats.js in the clean-room rewrite of 2026-12 (experiments/precleanroom-log.md). The double-double steps
// are those of src/special/dd.ts (Dekker 1971, Knuth TAOCP 4.2.2).

import { ddAdd, ddDiv, ddDivNum, ddLog, ddMul, ddMulNum, ddNeg, ddSub, twoProd, twoSum, type DD } from "../special/dd.js";
import { ddExp } from "./ddexp.js";

/** (h + l) 2^e: a double-double mantissa h + l with 1 <= |h| < 2 (or h = 0, or h not finite with e = 0) */
export interface Sc {
  h: number;
  l: number;
  e: number;
}

const view = new DataView(new ArrayBuffer(8));

/** The exponent of a finite nonzero double (exact, subnormals included) */
export function exponent(x: number): number {
  let v = Math.abs(x);
  let shift = 0;
  if (v < 2 ** -1000) {
    v *= 2 ** 200;
    shift = -200;
  }
  view.setFloat64(0, v);
  return ((view.getUint16(0) >> 4) & 0x7ff) - 1023 + shift;
}

/** 2^k for an integer k in [-1074, 1023] */
export const pow2 = (k: number): number => (k >= -1022 ? 2 ** k : 2 ** (k + 100) * 2 ** -100);

/** x 2^k for |k| up to 2100, in two steps where 2^k itself is not a double (exact where the result is normal) */
export const scale = (x: number, k: number): number => (k > 1023 ? x * 2 ** (k - 600) * 2 ** 600 : k < -1022 ? x * 2 ** (k + 600) * 2 ** -600 : x * 2 ** k);

/** The double-double hi + lo times 2^e, renormalised so that 1 <= |hi| < 2 */
export function norm(hi: number, lo: number, e: number): Sc {
  if (hi === 0 || !Number.isFinite(hi)) return { h: hi, l: 0, e: 0 };
  const k = exponent(hi);
  return { h: scale(hi, -k), l: scale(lo, -k), e: e + k };
}

export function sc(x: number): Sc {
  return norm(x, 0, 0);
}

/** The double nearest to s, rounded once (also where it is subnormal) */
export function num(s: Sc): number {
  const { h, l, e } = s;
  if (h === 0 || !Number.isFinite(h)) return h;
  if (e > 1023) return h * Infinity;
  if (e >= -1022) return (h + l) * 2 ** e;
  if (e < -1080) return h * 0;
  // a subnormal result: the nearest multiple of 2^-1074, ties to even
  const v = h * 2 ** (e + 1074);
  const w = l * 2 ** (e + 1074);
  const f = Math.floor(v);
  const r = v - f + w;
  const n = r > 0.5 || (r === 0.5 && f % 2 !== 0) ? f + 1 : r < -0.5 ? f - 1 : f;
  return n * 2 ** -1074;
}

export const asSc = (x: Sc | number): Sc => (typeof x === "number" ? sc(x) : x);
const dd = (x: Sc): DD => [x.h, x.l];

/** The product of the factors, left to right */
export function mul(...xs: (Sc | number)[]): Sc {
  let r = asSc(xs[0]!);
  for (let i = 1; i < xs.length; i++) {
    const b = asSc(xs[i]!);
    if (!Number.isFinite(r.h) || !Number.isFinite(b.h) || r.h === 0 || b.h === 0) {
      r = sc(r.h * b.h);
      continue;
    }
    const p = ddMul(dd(r), dd(b));
    r = norm(p[0], p[1], r.e + b.e);
  }
  return r;
}

export function div(a: Sc | number, b: Sc | number): Sc {
  const x = asSc(a);
  const y = asSc(b);
  if (!Number.isFinite(x.h) || !Number.isFinite(y.h) || x.h === 0 || y.h === 0) return sc(x.h / y.h);
  const q = ddDiv(dd(x), dd(y));
  return norm(q[0], q[1], x.e - y.e);
}

export function add(a: Sc | number, b: Sc | number): Sc {
  const x = asSc(a);
  const y = asSc(b);
  if (!Number.isFinite(x.h) || !Number.isFinite(y.h)) return sc(x.h + y.h);
  if (x.h === 0) return y;
  if (y.h === 0) return x;
  const e = Math.max(x.e, y.e);
  const fx = pow2(Math.max(x.e - e, -1074));
  const fy = pow2(Math.max(y.e - e, -1074));
  const r = ddAdd([x.h * fx, x.l * fx], [y.h * fy, y.l * fy]);
  return norm(r[0], r[1], e);
}

export const neg = (a: Sc | number): Sc => {
  const x = asSc(a);
  return { h: -x.h, l: -x.l, e: x.e };
};
export const sub = (a: Sc | number, b: Sc | number): Sc => add(a, neg(b));

export function sqrt(a: Sc | number): Sc {
  const x = asSc(a);
  if (x.h === 0 || !Number.isFinite(x.h) || x.h < 0) return sc(Math.sqrt(x.h));
  // an even exponent, then one Newton step in double-double from the double square root
  const odd = x.e % 2 !== 0;
  const m: DD = odd ? [2 * x.h, 2 * x.l] : [x.h, x.l];
  const r = Math.sqrt(m[0]);
  const d = ddSub(m, twoProd(r, r));
  const c = (d[0] + d[1]) / (2 * r);
  const t = twoSum(r, c);
  return norm(t[0], t[1], (odd ? x.e - 1 : x.e) / 2);
}

/** a^p for an integer p >= 1 */
export const pow = (a: Sc | number, p: number): Sc => mul(...Array.from({ length: p }, () => a));

/** exp(x) as a scaled number: a product of exponentials of parts of x where exp(x) leaves the double range */
export function scExp(x: number): Sc {
  if (Math.abs(x) < 700 || !Number.isFinite(x)) return sc(Math.exp(x));
  // beyond any product with doubles that comes back into the range
  if (Math.abs(x) > 1e5) return sc(x > 0 ? Infinity : 0);
  const n = Math.ceil(Math.abs(x) / 700);
  let r = sc(1);
  for (let i = 0; i < n; i++) r = mul(r, Math.exp(x / n));
  return r;
}

// ---------------------------------------------------------------------------------------------------------------
// exp and log in double-double over the whole range (through the scaled numbers)

/** log 2 as a double-double */
export const LN2_DD: DD = [0.6931471805599453, 2.3190468138462996e-17];

const ddOf = (x: number): DD => [x, 0];

/** exp(x) of a double-double as a scaled number: x = n log 2 + r with |r| <= log 2 / 2, exp(r) in double-double */
export function expSc(x: DD): Sc {
  if (Number.isNaN(x[0])) return sc(NaN);
  if (x[0] === Infinity) return sc(Infinity);
  if (x[0] === -Infinity) return sc(0);
  // (beyond any product with doubles that comes back into the range)
  if (Math.abs(x[0]) > 1e6) return sc(x[0] > 0 ? Infinity : 0);
  const n = Math.round(x[0] / LN2_DD[0]);
  const r = ddSub(x, ddMulNum(LN2_DD, n));
  const e = ddExp(r);
  return norm(e[0], e[1], n);
}

/** log of a scaled number in double-double */
export function logSc(s: Sc | number): DD {
  const x = asSc(s);
  if (!(x.h > 0) || !Number.isFinite(x.h)) return ddOf(Math.log(x.h));
  return ddAdd(ddLog([x.h, x.l]), ddMulNum(LN2_DD, x.e));
}

/** log(1 + y) in double-double for a double-double y > -1 (a series for small y, where log of 1 + y would lose y) */
export function ddLog1p(y: DD): DD {
  // (compared as a double-double: y = -1 + a tiny positive low part is above -1)
  if (Number.isNaN(y[0]) || y[0] < -1 || (y[0] === -1 && y[1] < 0)) return ddOf(NaN);
  if (y[0] === -1 && y[1] === 0) return ddOf(-Infinity);
  if (Math.abs(y[0]) < 1e-4) {
    // y - y^2/2 + y^3/3 - ... to y^8 (the next term is below 1e-32 relative)
    let term: DD = y;
    let sum: DD = y;
    for (let k = 2; k <= 9; k++) {
      term = ddMul(term, y);
      sum = ddAdd(sum, ddDivNum(term, k % 2 === 0 ? -k : k));
    }
    return sum;
  }
  return ddLog(ddAdd([1, 0], y));
}

/** exp(x) - 1 in double-double (a series for tiny x, where exp(x) - 1 would lose x) */
export function ddExpm1(x: DD): DD {
  if (Number.isNaN(x[0])) return ddOf(NaN);
  if (x[0] === -Infinity) return ddOf(-1);
  if (Math.abs(x[0]) < 1e-12) return ddMul(x, ddAdd([1, 0], ddMul(x, ddAdd([0.5, 0], ddDivNum(x, 6)))));
  return ddSub(ddExp(x), [1, 0]);
}

/** log(1 - e^x) in double-double for x <= 0 (the two forms of log1mexp) */
export function ddLog1mExp(x: DD): DD {
  if (Number.isNaN(x[0]) || x[0] > 0) return ddOf(NaN);
  if (x[0] === 0) return ddOf(-Infinity);
  return x[0] > -Math.LN2 ? ddLog(ddNeg(ddExpm1(x))) : ddLog1p(ddNeg(ddExp(x)));
}

/** The double nearest to a double-double */
export const ddNum = (x: DD): number => x[0] + x[1];
