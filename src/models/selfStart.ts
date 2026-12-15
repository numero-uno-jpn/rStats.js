// The self-starting models of nls on their own, and getInitial: R's SSlogis, SSasymp, SSasympOff, SSasympOrig,
// SSbiexp, SSfol, SSfpl, SSgompertz, SSmicmen, SSweibull and getInitial (stats).
//
// Written for rStats.js from R's help pages: each model's value and its gradient with respect to the parameters (R's
// "gradient" attribute), by the analytic derivatives of the formulas of the help pages. getInitial returns the
// least-squares estimates of the model, from rStats.js's nls: R's own starting values agree with them to about 1e-7
// for these models (they fit the model in their own steps; experiments/optim131-log.md 5, Decisions 11 of
// oracle/optim131-behaviour.md). Exact (noise-free) data are fitted, where R's starting routines fail (D0532).
// generated: na-normalize.mjs (import)
import { naNumber, naNumbers } from "../internal/missing.js";
import { nls } from "./nls.js";
import type { DataFrame } from "./modelFrame.js";

/**
 * The value and gradient of a self-starting model: one value per input, and per input the derivatives with respect
 * to the parameters in their order.
 *
 * @category Regression
 */
export interface SelfStartValue {
  /** The model's values. */
  value: number[];
  /** The gradient: one row per input, one column per parameter (R's "gradient" attribute). */
  gradient: number[][];
}

const vec = (x: number | readonly number[]): number[] => (typeof x === "number" ? [x] : Array.from(x));

/**
 * The logistic weights of t = (xmid - input) / scal without overflow: s = 1 / (1 + exp(t)) and s (1 - s) =
 * exp(t) / (1 + exp(t))^2 (1.31.0: exp(t) overflowed for t above 709, and the gradient was NaN where its limit is 0)
 */
function logisticParts(t: number): { s: number; s1s: number } {
  if (t > 0) { const e = Math.exp(-t), d = 1 + e; return { s: e / d, s1s: e / (d * d) }; }
  const e = Math.exp(t), d = 1 + e;
  return { s: 1 / d, s1s: e / (d * d) };
}

/**
 * The logistic model Asym / (1 + exp((xmid - input) / scal)) with its gradient. Equivalent to R's `SSlogis()`.
 *
 * @param input Predictor values.
 * @param Asym Upper asymptote of the response.
 * @param xmid Midpoint of the logistic transition.
 * @param scal Scale parameter controlling the transition width.
 *
 * @example
 * ```ts
 * SSlogis([4, 5, 6], 10, 5, 1.2).value; // [3.0294, 5, 6.9706]
 * ```
 *
 * @category Regression
 */
export function SSlogis(input: number | readonly number[], Asym: number, xmid: number, scal: number): SelfStartValue {
  input = naNumbers(naNumber(input)); // generated: na-normalize.mjs
  Asym = naNumber(Asym); // generated: na-normalize.mjs
  xmid = naNumber(xmid); // generated: na-normalize.mjs
  scal = naNumber(scal); // generated: na-normalize.mjs
  const x = vec(input);
  const value: number[] = [], gradient: number[][] = [];
  for (const v of x) {
    const t = (xmid - v) / scal, { s, s1s } = logisticParts(t);
    value.push(Asym * s);
    gradient.push([s, (-Asym * s1s) / scal, s1s === 0 ? 0 : (Asym * s1s * t) / scal]);
  }
  return { value, gradient };
}

/**
 * The four-parameter logistic model A + (B - A) / (1 + exp((xmid - input) / scal)) with its gradient. Equivalent to R's
 * `SSfpl()`.
 *
 * @param input Predictor values.
 * @param A Lower asymptote.
 * @param B Upper asymptote.
 * @param xmid Midpoint of the transition.
 * @param scal Scale parameter controlling the transition width.
 *
 * @example
 * ```ts
 * SSfpl([4, 5, 6], 1, 10, 5, 1.2).value; // [3.7265, 5.5, 7.2735]
 * ```
 *
 * @category Regression
 */
export function SSfpl(input: number | readonly number[], A: number, B: number, xmid: number, scal: number): SelfStartValue {
  input = naNumbers(naNumber(input)); // generated: na-normalize.mjs
  A = naNumber(A); // generated: na-normalize.mjs
  B = naNumber(B); // generated: na-normalize.mjs
  xmid = naNumber(xmid); // generated: na-normalize.mjs
  scal = naNumber(scal); // generated: na-normalize.mjs
  const x = vec(input);
  const value: number[] = [], gradient: number[][] = [];
  for (const v of x) {
    const t = (xmid - v) / scal, { s, s1s } = logisticParts(t);
    value.push(A + (B - A) * s);
    gradient.push([1 - s, s, (-(B - A) * s1s) / scal, s1s === 0 ? 0 : ((B - A) * s1s * t) / scal]);
  }
  return { value, gradient };
}

/**
 * The Michaelis-Menten model Vm input / (K + input) with its gradient. Equivalent to R's `SSmicmen()`.
 *
 * @example
 * ```ts
 * SSmicmen([0.02, 0.1, 1], 200, 0.06).value; // [50, 125, 188.68]
 * ```
 *
 * @param input Predictor values at which the Michaelis–Menten curve is evaluated.
 * @param Vm Maximum response (asymptote).
 * @param K Michaelis constant.
 * @category Regression
 */
export function SSmicmen(input: number | readonly number[], Vm: number, K: number): SelfStartValue {
  input = naNumbers(naNumber(input)); // generated: na-normalize.mjs
  Vm = naNumber(Vm); // generated: na-normalize.mjs
  K = naNumber(K); // generated: na-normalize.mjs
  const x = vec(input);
  return {
    // r = input / (K + input) first, so that a huge input neither overflows Vm input nor (K + input)^2
    value: x.map((v) => Vm * (v / (K + v))),
    gradient: x.map((v) => { const r = v / (K + v); return [r, (-Vm * r) / (K + v)]; }),
  };
}

/**
 * The asymptotic regression model Asym + (R0 - Asym) exp(-exp(lrc) input) with its gradient. Equivalent to R's
 * `SSasymp()`.
 *
 * @param input Predictor values.
 * @param Asym Horizontal asymptote as the predictor increases.
 * @param R0 Model response at input equal to zero.
 * @param lrc Log rate constant controlling the approach to the asymptote.
 *
 * @example
 * ```ts
 * SSasymp([0, 1, 10], 3, -2, -1).value; // [-2, -0.46100, 2.8737]
 * ```
 *
 * @category Regression
 */
export function SSasymp(input: number | readonly number[], Asym: number, R0: number, lrc: number): SelfStartValue {
  input = naNumbers(naNumber(input)); // generated: na-normalize.mjs
  Asym = naNumber(Asym); // generated: na-normalize.mjs
  R0 = naNumber(R0); // generated: na-normalize.mjs
  lrc = naNumber(lrc); // generated: na-normalize.mjs
  const x = vec(input), k = Math.exp(lrc);
  return {
    value: x.map((v) => Asym + (R0 - Asym) * Math.exp(-k * v)),
    gradient: x.map((v) => {
      const E = Math.exp(-k * v);
      return [1 - E, E, -(R0 - Asym) * E * k * v];
    }),
  };
}

/**
 * The asymptotic regression model with an offset, Asym (1 - exp(-exp(lrc) (input - c0))), with its gradient. Equivalent
 * to R's `SSasympOff()`.
 *
 * @param input Predictor values.
 * @param Asym Horizontal asymptote as the predictor increases.
 * @param lrc Log rate constant controlling the approach to the asymptote.
 * @param c0 Horizontal offset of the predictor.
 *
 * @example
 * ```ts
 * SSasympOff([1, 2, 10], 8, -0.5, 1).value; // [0, 3.6381, 7.9659]
 * ```
 *
 * @category Regression
 */
export function SSasympOff(input: number | readonly number[], Asym: number, lrc: number, c0: number): SelfStartValue {
  input = naNumbers(naNumber(input)); // generated: na-normalize.mjs
  Asym = naNumber(Asym); // generated: na-normalize.mjs
  lrc = naNumber(lrc); // generated: na-normalize.mjs
  c0 = naNumber(c0); // generated: na-normalize.mjs
  const x = vec(input), k = Math.exp(lrc);
  return {
    value: x.map((v) => Asym * (1 - Math.exp(-k * (v - c0)))),
    gradient: x.map((v) => {
      const E = Math.exp(-k * (v - c0));
      return [1 - E, Asym * E * k * (v - c0), -Asym * E * k];
    }),
  };
}

/**
 * The asymptotic regression model through the origin, Asym (1 - exp(-exp(lrc) input)), with its gradient. Equivalent to
 * R's `SSasympOrig()`.
 *
 * @example
 * ```ts
 * SSasympOrig([0, 1, 10], 6, -1).value; // [0, 1.8468, 5.8485]
 * ```
 *
 * @param input Predictor values at which the original asymptotic curve is evaluated.
 * @param Asym Horizontal asymptote.
 * @param lrc Natural logarithm of the rate constant.
 * @category Regression
 */
export function SSasympOrig(input: number | readonly number[], Asym: number, lrc: number): SelfStartValue {
  input = naNumbers(naNumber(input)); // generated: na-normalize.mjs
  Asym = naNumber(Asym); // generated: na-normalize.mjs
  lrc = naNumber(lrc); // generated: na-normalize.mjs
  const x = vec(input), k = Math.exp(lrc);
  return {
    value: x.map((v) => Asym * (1 - Math.exp(-k * v))),
    gradient: x.map((v) => {
      const E = Math.exp(-k * v);
      return [1 - E, Asym * E * k * v];
    }),
  };
}

/**
 * The biexponential model A1 exp(-exp(lrc1) input) + A2 exp(-exp(lrc2) input) with its gradient. Equivalent to R's
 * `SSbiexp()`.
 *
 * @param input Predictor values, typically time.
 * @param A1 Amplitude of the first exponential component.
 * @param lrc1 Log rate constant of the first exponential component.
 * @param A2 Amplitude of the second exponential component.
 * @param lrc2 Log rate constant of the second exponential component.
 *
 * @example
 * ```ts
 * SSbiexp([0, 1, 5], 4, 0, 1.5, -2).value; // [5.5, 2.7817, 0.78941]
 * ```
 *
 * @category Regression
 */
export function SSbiexp(input: number | readonly number[], A1: number, lrc1: number, A2: number, lrc2: number): SelfStartValue {
  input = naNumbers(naNumber(input)); // generated: na-normalize.mjs
  A1 = naNumber(A1); // generated: na-normalize.mjs
  lrc1 = naNumber(lrc1); // generated: na-normalize.mjs
  A2 = naNumber(A2); // generated: na-normalize.mjs
  lrc2 = naNumber(lrc2); // generated: na-normalize.mjs
  const x = vec(input), k1 = Math.exp(lrc1), k2 = Math.exp(lrc2);
  return {
    value: x.map((v) => A1 * Math.exp(-k1 * v) + A2 * Math.exp(-k2 * v)),
    gradient: x.map((v) => {
      const E1 = Math.exp(-k1 * v), E2 = Math.exp(-k2 * v);
      return [E1, -A1 * E1 * k1 * v, E2, -A2 * E2 * k2 * v];
    }),
  };
}

/**
 * The first-order compartment model Dose exp(lKe + lKa - lCl) (exp(-exp(lKe) input) - exp(-exp(lKa) input)) /
 * (exp(lKa) - exp(lKe)) with its gradient with respect to lKe, lKa and lCl. Equivalent to R's `SSfol()`.
 *
 * @param Dose Administered dose, as a scalar or one value per observation.
 * @param input Time since dose for each observation.
 * @param lKe Log elimination rate constant.
 * @param lKa Log absorption rate constant.
 * @param lCl Log clearance parameter.
 *
 * @example
 * ```ts
 * SSfol(4, [0.5, 2, 12], -2.5, 0.4, -3).value; // [3.3882, 5.5691, 2.6061]
 * ```
 *
 * @category Regression
 */
export function SSfol(Dose: number | readonly number[], input: number | readonly number[], lKe: number, lKa: number, lCl: number): SelfStartValue {
  Dose = naNumbers(naNumber(Dose)); // generated: na-normalize.mjs
  input = naNumbers(naNumber(input)); // generated: na-normalize.mjs
  lKe = naNumber(lKe); // generated: na-normalize.mjs
  lKa = naNumber(lKa); // generated: na-normalize.mjs
  lCl = naNumber(lCl); // generated: na-normalize.mjs
  const t = vec(input);
  const D = typeof Dose === "number" ? t.map(() => Dose) : Array.from(Dose);
  const ke = Math.exp(lKe), ka = Math.exp(lKa), cl = Math.exp(lCl), dk = ka - ke;
  const value: number[] = [], gradient: number[][] = [];
  t.forEach((v, i) => {
    const E1 = Math.exp(-ke * v), E2 = Math.exp(-ka * v), d = D[i]!;
    const val = ((d * ke * ka) / (cl * dk)) * (E1 - E2);
    const dKe = ((d * ka) / cl) * ((ka / (dk * dk)) * (E1 - E2) - (ke * v * E1) / dk);
    const dKa = ((d * ke) / cl) * ((-ke / (dk * dk)) * (E1 - E2) + (ka * v * E2) / dk);
    value.push(val);
    gradient.push([ke * dKe, ka * dKa, -val]);
  });
  return { value, gradient };
}

/**
 * The Gompertz model Asym exp(-b2 b3^input) with its gradient. Equivalent to R's `SSgompertz()`.
 *
 * @param input Predictor values.
 * @param Asym Upper asymptote of the response.
 * @param b2 Scale parameter inside the outer exponential.
 * @param b3 Base parameter raised to the predictor; controls the growth shape.
 *
 * @example
 * ```ts
 * SSgompertz([0, 1, 5], 10, 2, 0.7).value; // [1.3534, 2.4660, 7.1452]
 * ```
 *
 * @category Regression
 */
export function SSgompertz(input: number | readonly number[], Asym: number, b2: number, b3: number): SelfStartValue {
  input = naNumbers(naNumber(input)); // generated: na-normalize.mjs
  Asym = naNumber(Asym); // generated: na-normalize.mjs
  b2 = naNumber(b2); // generated: na-normalize.mjs
  b3 = naNumber(b3); // generated: na-normalize.mjs
  const x = vec(input);
  return {
    value: x.map((v) => Asym * Math.exp(-b2 * b3 ** v)),
    gradient: x.map((v) => {
      const E = Math.exp(-b2 * b3 ** v), t = b3 ** (v - 1);
      // b3^(input - 1) is 0 where input is far out: the product is 0 (Asym b2 input alone overflowed, 0 * Infinity;
      // 1.35.1 P3b, experiments/fuzz1351-regression-nls.R)
      return [E, -Asym * E * b3 ** v, t === 0 ? 0 : -Asym * E * b2 * v * t];
    }),
  };
}

/**
 * The Weibull growth model Asym - Drop exp(-exp(lrc) input^pwr) with its gradient. Equivalent to R's `SSweibull()`.
 *
 * @param input Predictor values, typically time or dose.
 * @param Asym Upper asymptote of the response.
 * @param Drop Difference between the upper asymptote and the lower starting level.
 * @param lrc Log rate parameter in the exponential term.
 * @param pwr Power applied to the predictor.
 *
 * @example
 * ```ts
 * SSweibull([1, 2, 5], 10, 8, -1, 1.5).value; // [4.4624, 7.1738, 9.8691]
 * ```
 *
 * @category Regression
 */
export function SSweibull(input: number | readonly number[], Asym: number, Drop: number, lrc: number, pwr: number): SelfStartValue {
  input = naNumbers(naNumber(input)); // generated: na-normalize.mjs
  Asym = naNumber(Asym); // generated: na-normalize.mjs
  Drop = naNumber(Drop); // generated: na-normalize.mjs
  lrc = naNumber(lrc); // generated: na-normalize.mjs
  pwr = naNumber(pwr); // generated: na-normalize.mjs
  const x = vec(input), k = Math.exp(lrc);
  return {
    value: x.map((v) => Asym - Drop * Math.exp(-k * v ** pwr)),
    gradient: x.map((v) => {
      const xp = v ** pwr, E = Math.exp(-k * xp);
      // E falls faster than k input^pwr grows: the products are 0 where E is (not 0 * Infinity)
      if (E === 0) return [1, 0, 0, 0];
      // a missing input (NaN) gives NaN, as R's NA (1.35.1 P3b)
      return [1, -E, Drop * E * k * xp, v > 0 ? Drop * E * k * xp * Math.log(v) : Number.isNaN(xp) ? Number.NaN : 0];
    }),
  };
}

/**
 * The starting values of a self-starting nls model: the least-squares estimates of its parameters. Equivalent to R's
 * `getInitial()`. R's starting routines give values that agree with these to about 1e-7 (they fit the model in their
 * own steps) where x has no ties; with ties R's routines work on the mean of y at each distinct x, and their values
 * move away from the least squares fit of the rows given here. rStats.js also fits exact (noise-free) data, where R's
 * routines fail.
 *
 * @example
 * ```ts
 * const d = { x: [1, 2, 3, 4, 5, 6, 7, 8, 9], y: [0.4, 0.9, 1.9, 3.1, 5.0, 6.8, 8.2, 9.0, 9.6] };
 * getInitial("y ~ SSlogis(x, Asym, xmid, scal)", d); // { Asym: 10.025, xmid: 5.0188, scal: 1.3250 }
 * ```
 *
 * @throws RangeError when the model does not converge or the formula has no self-starting model.
 * @param formula Nonlinear-model formula containing a self-starting model.
 * @param data Data frame supplying the variables used by the formula.
 * @category Regression
 */
export function getInitial(formula: string, data: DataFrame): Record<string, number> {
  if (!/\bSS[A-Za-z]+\s*\(/.test(formula)) throw new RangeError("getInitial: the formula needs a self-starting model (SSlogis, SSmicmen, ...)");
  // a constant response: the shape of the curve is not identified (R's SSlogis stops: "0 (non-NA) cases"; the fit
  // here returned an arbitrary midpoint, -674); an error (design rule 1; 1.34.0, experiments/check134-X3b-log.md)
  const lhs = /^\s*([A-Za-z.][A-Za-z0-9._]*)\s*~/.exec(formula)?.[1];
  const yv = lhs === undefined ? undefined : (data[lhs] as readonly unknown[] | undefined);
  if (yv !== undefined && yv.length > 1 && yv.every((v) => v === yv[0])) throw new RangeError("getInitial: the response is constant: the parameters of the curve are not identified");
  const scaled = unitScale(formula, data);
  if (scaled !== undefined) {
    const fit = nls(formula, scaled.data);
    return scaled.back({ ...fit.coefficients });
  }
  const fit = nls(formula, data);
  return { ...fit.coefficients };
}

/**
 * x and y divided by powers of two near their largest absolute values (exact), and the map of the parameters fitted to
 * them back to the data's units, for a formula `y ~ SSmodel(x, p1, p2, ...)` with plain column names: the fit is then
 * the same whatever the units of x and y (1.31.0: x or y scaled by 1e+-100 or more overflowed the model's derivatives;
 * R's own starting routines handle such scales). undefined for any other formula (fitted as given).
 */
function unitScale(formula: string, data: DataFrame): { data: DataFrame; back: (p: Record<string, number>) => Record<string, number> } | undefined {
  const m = /^\s*([A-Za-z.][A-Za-z0-9._]*)\s*~\s*(SS[A-Za-z]+)\s*\(([^()]*)\)\s*$/.exec(formula);
  if (m === null) return undefined;
  const [, yName, model, argText] = m;
  const args = argText!.split(",").map((a) => a.trim());
  const nInputs = model === "SSfol" ? 2 : 1;
  const xName = args[nInputs - 1]!;
  const names = args.slice(nInputs);
  const name = /^[A-Za-z.][A-Za-z0-9._]*$/;
  if (!args.every((a) => name.test(a)) || !(yName! in data) || !(xName in data)) return undefined;
  // null is a missing value, as NaN (experiments/debug144-log.md null)
  const col = (c: string): number[] => Array.from(naNumbers(data[c]) as ArrayLike<number>, Number);
  const power = (v: number[]): number => {
    let mx = 0;
    for (const a of v) if (Number.isFinite(a) && Math.abs(a) > mx) mx = Math.abs(a);
    return mx > 0 ? 2 ** Math.round(Math.log2(mx)) : 1;
  };
  const xv = col(xName), yv = col(yName!);
  const sx = power(xv), sy = power(yv);
  if (sx === 1 && sy === 1) return undefined;
  const lx = Math.log(sx), ly = Math.log(sy);
  // the parameters by their position in the model's call
  const P = (k: number): string => names[k]!;
  const rules: Record<string, (p: Record<string, number>) => void> = {
    SSlogis: (p) => { p[P(0)]! *= sy; p[P(1)]! *= sx; p[P(2)]! *= sx; },
    SSfpl: (p) => { p[P(0)]! *= sy; p[P(1)]! *= sy; p[P(2)]! *= sx; p[P(3)]! *= sx; },
    SSmicmen: (p) => { p[P(0)]! *= sy; p[P(1)]! *= sx; },
    SSasymp: (p) => { p[P(0)]! *= sy; p[P(1)]! *= sy; p[P(2)]! -= lx; },
    SSasympOff: (p) => { p[P(0)]! *= sy; p[P(1)]! -= lx; p[P(2)]! *= sx; },
    SSasympOrig: (p) => { p[P(0)]! *= sy; p[P(1)]! -= lx; },
    SSbiexp: (p) => { p[P(0)]! *= sy; p[P(1)]! -= lx; p[P(2)]! *= sy; p[P(3)]! -= lx; },
    SSgompertz: (p) => { p[P(0)]! *= sy; p[P(2)] = p[P(2)]! ** (1 / sx); },
    SSweibull: (p) => { p[P(0)]! *= sy; p[P(1)]! *= sy; p[P(2)]! -= p[P(3)]! * lx; },
    // y = Dose exp(lKe + lKa - lCl) / (exp(lKa) - exp(lKe)) (exp(-exp(lKe) t) - exp(-exp(lKa) t)): Dose as given
    SSfol: (p) => { p[P(0)]! -= lx; p[P(1)]! -= lx; p[P(2)]! -= lx + ly; },
  };
  const rule = rules[model!];
  if (rule === undefined || names.length < 2) return undefined;
  const scaled: DataFrame = { ...data, [xName]: xv.map((v) => v / sx), [yName!]: yv.map((v) => v / sy) };
  return { data: scaled, back: (p) => { rule(p); return p; } };
}
