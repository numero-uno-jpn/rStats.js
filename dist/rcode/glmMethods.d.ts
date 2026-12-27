import type { RCodeFunction } from "./types.js";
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
/** coefci(fit, options): the Wald intervals */
export declare const coefciCode: RCodeFunction;
