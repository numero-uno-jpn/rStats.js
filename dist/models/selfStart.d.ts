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
export declare function SSlogis(input: number | readonly number[], Asym: number, xmid: number, scal: number): SelfStartValue;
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
export declare function SSfpl(input: number | readonly number[], A: number, B: number, xmid: number, scal: number): SelfStartValue;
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
export declare function SSmicmen(input: number | readonly number[], Vm: number, K: number): SelfStartValue;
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
export declare function SSasymp(input: number | readonly number[], Asym: number, R0: number, lrc: number): SelfStartValue;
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
export declare function SSasympOff(input: number | readonly number[], Asym: number, lrc: number, c0: number): SelfStartValue;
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
export declare function SSasympOrig(input: number | readonly number[], Asym: number, lrc: number): SelfStartValue;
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
export declare function SSbiexp(input: number | readonly number[], A1: number, lrc1: number, A2: number, lrc2: number): SelfStartValue;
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
export declare function SSfol(Dose: number | readonly number[], input: number | readonly number[], lKe: number, lKa: number, lCl: number): SelfStartValue;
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
export declare function SSgompertz(input: number | readonly number[], Asym: number, b2: number, b3: number): SelfStartValue;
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
export declare function SSweibull(input: number | readonly number[], Asym: number, Drop: number, lrc: number, pwr: number): SelfStartValue;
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
export declare function getInitial(formula: string, data: DataFrame): Record<string, number>;
