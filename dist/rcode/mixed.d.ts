import type { RCodeFunction } from "./types.js";
/** lmer(formula, data, options): by lmerTest, whose summary and anova have the degrees of freedom */
export declare const lmerCode: RCodeFunction;
/** glmer(formula, data, options) */
export declare const glmerCode: RCodeFunction;
/** lmerSummary(fit, options) */
export declare const lmerSummaryCode: RCodeFunction;
/** glmerSummary(fit) */
export declare const glmerSummaryCode: RCodeFunction;
/** lmerAnova(fit or fits, options) */
export declare const lmerAnovaCode: RCodeFunction;
/** glmerAnova(fit or fits, options) */
export declare const glmerAnovaCode: RCodeFunction;
/** lmerContest(fit, L, options) */
export declare const lmerContestCode: RCodeFunction;
/** lsMeans(fit, options) */
export declare const lsMeansCode: RCodeFunction;
/** ranova(fit, options) */
export declare const ranovaCode: RCodeFunction;
/** lmerStep(fit, options) */
export declare const lmerStepCode: RCodeFunction;
/** lmerPredict(fit, options) and glmerPredict(fit, options) */
export declare const mixedPredictCode: RCodeFunction;
export declare const confintLmerCode: RCodeFunction;
export declare const confintGlmerCode: RCodeFunction;
