import type { Draft, RCodeFunction } from "./types.js";
/** The fit, which only an R expression can stand for */
export declare const fitCode: (fit: unknown, draft: Draft) => string | undefined;
/** glmSummary(fit, options) */
export declare const glmSummaryCode: RCodeFunction;
/** glmAnova(fit or fits, options) */
export declare const glmAnovaCode: RCodeFunction;
/** glmPredict(fit, options): R gives the standard errors only with se.fit = TRUE */
export declare const glmPredictCode: RCodeFunction;
/** glmResiduals(fit, type) or glmResiduals(fit, { type }) */
export declare const glmResidualsCode: RCodeFunction;
/** glmConfint: never the same values (R interpolates the profile, rStats.js solves for the limits) */
export declare const glmConfintCode: RCodeFunction;
/** The covariance matrix of coeftest and coefci: a matrix, or the result of vcovHC or vcovCL as an R expression */
export declare function vcovOption({ vcov }: Record<string, unknown>, draft: Draft): string | undefined;
/** coefci(fit, options): the Wald intervals */
export declare const coefciCode: RCodeFunction;
