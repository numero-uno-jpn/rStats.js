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
 * Code whose result would differ is not given: `call` is null and `unsupported` says why, also for a function that has
 * no R code here yet. Differences that depend on the data, which the code does not show, are in `notes`. Functions with
 * R code: `glm` (with a formula), and with a fit given as `ref("fit")` `glmSummary`, `glmAnova`, `glmPredict`,
 * `glmResiduals` and `coefci`; the effect sizes of contingency tables `binomCI`, `binomDiffCI`, `binomRatioCI`,
 * `oddsRatio` (`method: "wald"`), `diagnosticTests`, `goodmanKruskalGamma`, `kappa2`, `kappamFleiss`, `polychor` (the
 * two-step estimate), `esH` and `esW2`; the meta-analyses `escalc`, `rma`, `confintRma`, `predictRma`, `regtest`,
 * `ranktest`, `rmaMh`, `rmaPeto`, `metagen`, `metabin`, `metacont`, `metainc`, `metacor`, `metamean`, `metarate`,
 * `metaprop`, `metainf`, `metacum`, `metabias`, `metareg` and `baujat` (with a `control` for an exact tau^2; the limits of
 * tau^2 of the package meta differ, as a note says); the estimated marginal means `refGrid`, `emmeans`, `contrast`,
 * `pairs`, `emmSummary`, `emmConfint`, `emmTest`, `emtrends`, `jointTests` and `regrid`; the mixed models `lmer` and `glmer` (with a `control` that takes lme4 to
 * the optimum), `lmerSummary`, `glmerSummary`, `lmerAnova`, `glmerAnova`, `lmerContest`, `lsMeans`, `ranova`, `lmerStep`,
 * `lmerPredict`, `glmerPredict`, `confintLmer` and `confintGlmer` (`"Wald"` and `"boot"`). `glmConfint` has none: R's limits
 * of the profile are interpolated; nor have the methods whose limits R finds by a coarse search, such as `"midp"`, and
 * the adjustment `"dunnettx"` of comparisons with a control, which R approximates.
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
