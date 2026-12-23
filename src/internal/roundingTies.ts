// Ties between values computed from the data (1.49.2). The rank tests rank differences, deviations, ranges and ratios:
// 36.5 - 36.3 and 36.8 - 36.6 are both 0.2 in the data's decimals, but not in binary, so that the ranks and the p-value
// changed with the unit (the same data times 10 as integers tie). Here every computed value carries a bound of its
// rounding error, and values whose error intervals share a point are ties. The bound follows the operands, not the
// result: 36.5 - 36.3 has the rounding of 36.5.
//
// An operand given as data counts one unit in its last place: half a unit for the decimal number read into binary, and
// as much again for data scaled once before the call (363 * 0.1). Integers and short binary fractions (0.5) are exact.
// Data rounded more often (v / 10 - 20) or to single precision (a Float32Array) can lie further from their decimals,
// and their ties are then missed: the values are ranked as the doubles they are.
// Subtractions add their exact rounding error. Two values then tie within about 2 to 5 units in the last place of the
// largest operand, so that data with up to 15 significant digits, whose neighbours lie at least 4.5 units apart, mostly
// stay distinct.

const bits = new DataView(new ArrayBuffer(8));

/** The unit in the last place of v; 0 for 0, infinite, NaN and subnormal values (their sums and differences are exact) */
export function ulpOf(v: number): number {
  bits.setFloat64(0, v);
  const e = (bits.getUint16(0) >> 4) & 0x7ff;
  return e === 0 || e === 0x7ff ? 0 : 2 ** (e - 1075);
}

/**
 * The error bound of a value given as data: 0 for integers and for multiples of 1/1024 (0.5, 0.25) below 2^32, else one
 * unit in the last place. (From about 1e12 the doubles of decimals are multiples of 1/1024 too: 5000000000000.3)
 */
export function dataError(v: number): number {
  return Number.isSafeInteger(v) || (Math.abs(v) < 2 ** 32 && Number.isInteger(v * 1024)) ? 0 : ulpOf(v);
}

/** The rounding error of the computed a - b (0 where it is not finite) */
export function subtractionError(a: number, b: number): number {
  const d = a - b;
  if (!Number.isFinite(d)) return 0;
  const bb = d - a;
  const e = Math.abs(a - (d - bb) - (b + bb));
  return Number.isFinite(e) ? e : 0;
}

/** Values with the bounds of their rounding errors */
export interface Rounded {
  value: number[];
  error: number[];
}

/** Data with the bounds of {@link dataError} */
export const roundedData = (x: readonly number[]): Rounded => ({ value: [...x], error: x.map(dataError) });

/** The differences a_i - b, each with its error bound */
export function minus({ value, error }: Rounded, b: number, bError = dataError(b)): Rounded {
  return { value: value.map((v) => v - b), error: value.map((v, i) => error[i]! + bError + subtractionError(v, b)) };
}

/** The differences a_i - b_i of paired data, each with its error bound (0 for two equal numbers) */
export function minusPaired(a: readonly number[], b: readonly number[]): Rounded {
  return {
    value: a.map((v, i) => v - b[i]!),
    error: a.map((v, i) => (v === b[i] ? 0 : dataError(v) + dataError(b[i]!) + subtractionError(v, b[i]!))),
  };
}

/** The absolute deviations of data x from its median (as computed: `centre`), each with its error bound */
export function medianDeviations(x: readonly number[], centre: number): Rounded {
  const s = [...x].sort((a, b) => a - b);
  const h = s.length >> 1;
  const odd = s.length % 2 === 1;
  // the mean of the two middle values: the mean of their errors and the rounding of the result
  const centreError = odd ? dataError(centre) : (dataError(s[h - 1]!) + dataError(s[h]!)) / 2 + dataError(centre) / 2;
  return {
    value: x.map((v) => Math.abs(v - centre)),
    error: x.map((v) => (odd && v === centre ? 0 : dataError(v) + centreError + subtractionError(v, centre))),
  };
}

/**
 * The values with every group of ties set to the smallest of the group, so that comparisons for equality find the ties.
 * In ascending order a value joins the group while the error intervals [v - e, v + e] of all its members share a point:
 * a chain of near values does not grow beyond the errors, and a value with a large error does not tie its neighbours to
 * each other. Infinite values tie only with themselves. No NaN
 */
export function tieRounded({ value, error }: Rounded): number[] {
  const n = value.length;
  let widest = 0;
  for (let i = 0; i < n; i++) if (error[i]! > widest) widest = error[i]!;
  if (widest === 0) return value;
  // the distinct values within reach of a neighbour; most data have none
  const sorted = Float64Array.from(value).sort();
  const reach = 2 * widest;
  const errorOf = new Map<number, number>();
  for (let i = 1; i < n; i++) {
    const a = sorted[i - 1]!;
    const b = sorted[i]!;
    if (b > a && b - a <= reach) {
      errorOf.set(a, Infinity);
      errorOf.set(b, Infinity);
    }
  }
  if (errorOf.size === 0) return value;
  // equal values are one value, with the smallest of their errors
  for (let i = 0; i < n; i++) {
    const e = errorOf.get(value[i]!);
    if (e !== undefined && error[i]! < e) errorOf.set(value[i]!, error[i]!);
  }
  const group = new Map<number, number>();
  // the group's smallest value; the common part of its error intervals as offsets from that value (small differences of
  // near values, so that they do not round)
  let first = NaN;
  let low = 0;
  let high = 0;
  // (the map holds the values in ascending order)
  for (const [v, e] of errorOf) {
    const d = v - first;
    if (Math.max(low, d - e) <= Math.min(high, d + e)) {
      group.set(v, first);
      low = Math.max(low, d - e);
      high = Math.min(high, d + e);
    } else {
      first = v;
      low = -e;
      high = e;
    }
  }
  return group.size === 0 ? value : value.map((v) => group.get(v) ?? v);
}

/**
 * Signed values for the ranking of their magnitudes: 0 where the value is 0 within its error, and the ties of the
 * magnitudes set to one magnitude (the signs stay)
 */
export function tieMagnitudes({ value, error }: Rounded): number[] {
  const n = value.length;
  const size = new Array<number>(n);
  const sizeError = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const v = Math.abs(value[i]!);
    const zero = v <= error[i]!;
    size[i] = zero ? 0 : v;
    sizeError[i] = zero ? 0 : error[i]!;
  }
  const tied = tieRounded({ value: size, error: sizeError });
  return tied.map((v, i) => (value[i]! < 0 && size[i] !== 0 ? -v : v));
}

/** Whether the paired differences a_i - b_i are all equal up to the rounding of the data (36.7 - 36.5, 37 - 36.8, ...) */
export function constantDifferences(a: readonly number[], b: readonly number[]): boolean {
  const d = a.map((v, i) => v - b[i]!);
  if (!d.every(Number.isFinite)) return false;
  // (the largest double error of a difference is below 4 units in the last place of its operands)
  if (d.some((v, i) => Math.abs(v - d[0]!) > 8 * Number.EPSILON * (Math.abs(a[i]!) + Math.abs(b[i]!) + Math.abs(a[0]!) + Math.abs(b[0]!)))) return false;
  const t = tieRounded(minusPaired(a, b));
  return t.every((v) => v === t[0]);
}

/**
 * The degrees of freedom of a studentized range, which starts at 2: a computed value (Welch's, Satterthwaite's,
 * Kenward-Roger's) that is 2 in exact arithmetic often rounds to 1.999999999999997, where ptukey and qtukey are NaN.
 * The distribution moves by less than about 1e-6 over the range taken as 2
 */
export const studentizedDf = (df: number): number => (df < 2 && df > 2 - 1e-6 ? 2 : df);

/**
 * The factor s by which data that are fractions become whole numbers, up to their rounding (the error bounds): the
 * smallest power of 2 to 2^10 for binary fractions (v / 16), else the smallest power of 10 to 10^12 for decimals. 1 for
 * whole numbers and for data that are neither (thirds, measurements with all their digits). The whole numbers stay
 * below 2^40, so that they are told from their neighbours
 */
export function wholeFactor(value: readonly number[], error: readonly number[]): number {
  const whole = (s: number, slack: boolean): boolean =>
    value.every((v, i) => {
      const w = v * s;
      return Math.abs(w) < 2 ** 40 && Math.abs(w - Math.round(w)) <= (slack ? s * error[i]! + 2 * ulpOf(w) : 0);
    });
  if (whole(1, true)) return 1;
  for (let s = 2; s <= 1024; s *= 2) if (whole(s, false)) return s;
  for (let k = 1; k <= 12; k++) if (whole(10 ** k, true)) return 10 ** k;
  return 1;
}

/**
 * The value at an end of a root search: as computed (R's, which the steps of the search follow), unless its sign is not
 * that with the ties up to rounding, which decides whether the root lies inside
 */
export const startValue = (computed: number, tied: number): number => (Math.sign(computed) === Math.sign(tied) ? computed : tied);
