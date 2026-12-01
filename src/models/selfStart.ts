// The self-starting models of nls on their own, and getInitial: R's SSlogis, SSasymp, SSasympOff, SSasympOrig,
// SSbiexp, SSfol, SSfpl, SSgompertz, SSmicmen, SSweibull and getInitial (stats).
//
// Written for rStats.js from R's help pages: each model's value and its gradient with respect to the parameters (R's
// "gradient" attribute), by the analytic derivatives of the formulas of the help pages. getInitial returns the
// least-squares estimates of the model, from rStats.js's nls: R's own starting values agree with them to about 1e-7
// for these models (they fit the model in their own steps; experiments/optim131-log.md 5, Decisions 11 of
// oracle/optim131-behaviour.md). Exact (noise-free) data are fitted, where R's starting routines fail (D0532).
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
 * The logistic model Asym / (1 + exp((xmid - input) / scal)) with its gradient. Equivalent to R's `SSlogis()`.
 *
 * @example
 * ```ts
 * SSlogis([4, 5, 6], 10, 5, 1.2).value; // [3.0294, 5, 6.9706]
 * ```
 *
 * @category Regression
 */
export function SSlogis(input: number | readonly number[], Asym: number, xmid: number, scal: number): SelfStartValue {
  const x = vec(input);
  const value: number[] = [], gradient: number[][] = [];
  for (const v of x) {
    const e = Math.exp((xmid - v) / scal), d = 1 + e;
    value.push(Asym / d);
    gradient.push([1 / d, (-Asym * e) / (scal * d * d), (Asym * e * (xmid - v)) / (scal * scal * d * d)]);
  }
  return { value, gradient };
}

/**
 * The four-parameter logistic model A + (B - A) / (1 + exp((xmid - input) / scal)) with its gradient. Equivalent to R's
 * `SSfpl()`.
 *
 * @example
 * ```ts
 * SSfpl([4, 5, 6], 1, 10, 5, 1.2).value; // [3.7265, 5.5, 7.2735]
 * ```
 *
 * @category Regression
 */
export function SSfpl(input: number | readonly number[], A: number, B: number, xmid: number, scal: number): SelfStartValue {
  const x = vec(input);
  const value: number[] = [], gradient: number[][] = [];
  for (const v of x) {
    const e = Math.exp((xmid - v) / scal), d = 1 + e;
    value.push(A + (B - A) / d);
    gradient.push([1 - 1 / d, 1 / d, (-(B - A) * e) / (scal * d * d), ((B - A) * e * (xmid - v)) / (scal * scal * d * d)]);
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
 * @category Regression
 */
export function SSmicmen(input: number | readonly number[], Vm: number, K: number): SelfStartValue {
  const x = vec(input);
  return {
    value: x.map((v) => (Vm * v) / (K + v)),
    gradient: x.map((v) => [v / (K + v), (-Vm * v) / (K + v) ** 2]),
  };
}

/**
 * The asymptotic regression model Asym + (R0 - Asym) exp(-exp(lrc) input) with its gradient. Equivalent to R's
 * `SSasymp()`.
 *
 * @example
 * ```ts
 * SSasymp([0, 1, 10], 3, -2, -1).value; // [-2, -0.46100, 2.8737]
 * ```
 *
 * @category Regression
 */
export function SSasymp(input: number | readonly number[], Asym: number, R0: number, lrc: number): SelfStartValue {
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
 * @example
 * ```ts
 * SSasympOff([1, 2, 10], 8, -0.5, 1).value; // [0, 3.6381, 7.9659]
 * ```
 *
 * @category Regression
 */
export function SSasympOff(input: number | readonly number[], Asym: number, lrc: number, c0: number): SelfStartValue {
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
 * @category Regression
 */
export function SSasympOrig(input: number | readonly number[], Asym: number, lrc: number): SelfStartValue {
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
 * @example
 * ```ts
 * SSbiexp([0, 1, 5], 4, 0, 1.5, -2).value; // [5.5, 2.7817, 0.78941]
 * ```
 *
 * @category Regression
 */
export function SSbiexp(input: number | readonly number[], A1: number, lrc1: number, A2: number, lrc2: number): SelfStartValue {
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
 * @example
 * ```ts
 * SSfol(4, [0.5, 2, 12], -2.5, 0.4, -3).value; // [3.3882, 5.5691, 2.6061]
 * ```
 *
 * @category Regression
 */
export function SSfol(Dose: number | readonly number[], input: number | readonly number[], lKe: number, lKa: number, lCl: number): SelfStartValue {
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
 * @example
 * ```ts
 * SSgompertz([0, 1, 5], 10, 2, 0.7).value; // [1.3534, 2.4660, 7.1452]
 * ```
 *
 * @category Regression
 */
export function SSgompertz(input: number | readonly number[], Asym: number, b2: number, b3: number): SelfStartValue {
  const x = vec(input);
  return {
    value: x.map((v) => Asym * Math.exp(-b2 * b3 ** v)),
    gradient: x.map((v) => {
      const E = Math.exp(-b2 * b3 ** v);
      return [E, -Asym * E * b3 ** v, -Asym * E * b2 * v * b3 ** (v - 1)];
    }),
  };
}

/**
 * The Weibull growth model Asym - Drop exp(-exp(lrc) input^pwr) with its gradient. Equivalent to R's `SSweibull()`.
 *
 * @example
 * ```ts
 * SSweibull([1, 2, 5], 10, 8, -1, 1.5).value; // [4.4624, 7.1738, 9.8691]
 * ```
 *
 * @category Regression
 */
export function SSweibull(input: number | readonly number[], Asym: number, Drop: number, lrc: number, pwr: number): SelfStartValue {
  const x = vec(input), k = Math.exp(lrc);
  return {
    value: x.map((v) => Asym - Drop * Math.exp(-k * v ** pwr)),
    gradient: x.map((v) => {
      const xp = v ** pwr, E = Math.exp(-k * xp);
      return [1, -E, Drop * E * k * xp, v > 0 ? Drop * E * k * xp * Math.log(v) : 0];
    }),
  };
}

/**
 * The starting values of a self-starting nls model: the least-squares estimates of its parameters. Equivalent to R's
 * `getInitial()`. R's starting routines give values that agree with these to about 1e-7 (they fit the model in their
 * own steps); rStats.js also fits exact (noise-free) data, where R's routines fail.
 *
 * @example
 * ```ts
 * const d = { x: [1, 2, 3, 4, 5, 6, 7, 8, 9], y: [0.4, 0.9, 1.9, 3.1, 5.0, 6.8, 8.2, 9.0, 9.6] };
 * getInitial("y ~ SSlogis(x, Asym, xmid, scal)", d); // { Asym: 10.025, xmid: 5.0188, scal: 1.3250 }
 * ```
 *
 * @throws RangeError when the model does not converge or the formula has no self-starting model.
 * @category Regression
 */
export function getInitial(formula: string, data: DataFrame): Record<string, number> {
  if (!/\bSS[A-Za-z]+\s*\(/.test(formula)) throw new RangeError("getInitial: the formula needs a self-starting model (SSlogis, SSmicmen, ...)");
  const fit = nls(formula, data);
  return { ...fit.coefficients };
}
