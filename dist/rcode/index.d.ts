import { type RCodeFunction, type RCodeResult } from "./types.js";
/** The functions with R code (for the tests; rCode reads it) */
export declare const R_CODE_FUNCTIONS: Readonly<Record<string, RCodeFunction & {
    arity: number;
}>>;
/**
 * The R code of a call of rStats.js: the code that computes the same in R. The arguments are those of the call, in the
 * same places; {@link ref} puts an R expression in the place of any of them, so that the code reads `data = data`
 * instead of holding all the values.
 *
 * It knows every public function of rStats.js. Code whose result would differ is not given: `call` is null and
 * `unsupported` says why. That is so for settings with which R computes something else or stops, for the few functions
 * whose R counterpart gives other results (`glmConfint`, whose limits R interpolates, `trimfill`, `ppr`, `bootTTOST`,
 * `powerStratify`), and for what R does not have (`"not-in-r"`: the data of plots, readable output, `sobelTest` and
 * others). Differences that depend on the data, which the code does not show, are in `notes`.
 *
 * What takes an earlier result, such as a fit, needs its name in R: `ref("fit")`. So do functions of JavaScript
 * (`optim`, `integrate`), which have no R code, and the bytes of a file, for which R needs the name:
 * `rCode("readSav", [ref('"survey.sav"')])`. The code sets R's convergence limits where its defaults stop too early, and
 * leaves the seed of random numbers to you (note `"random"`).
 * Not an R function.
 *
 * @param name The name of the function of rStats.js.
 * @param args The arguments of the call, the options object among them.
 *
 * @example
 * ```ts
 * const code = rCode("glm", ["y ~ age", ref("data"), { family: "binomial", levels: { y: ["No", "Yes"] } }]);
 * code.setup; // ['data$y <- factor(data$y, levels = c("No", "Yes"))']
 * code.call; // "glm(y ~ age, data = data, family = binomial())"
 * rCode("glmPredict", [ref("fit"), { type: "response" }]).call; // 'predict(fit, type = "response", se.fit = TRUE)'
 * ```
 *
 * @category R code
 */
export declare function rCode(name: string, args: readonly unknown[]): RCodeResult;
