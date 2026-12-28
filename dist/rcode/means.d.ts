import type { Draft, RCodeFunction } from "./types.js";
/** `alternative` where it is given, in full */
export declare function alternativeOption(options: Record<string, unknown>, draft: Draft): string | undefined;
/** tTest(x, y, options), tTest(x, options) and tTest(formula, data, options) */
export declare const tTestCode: RCodeFunction;
/** onewayTest(groups, options), onewayTest(x, g, options) and onewayTest(formula, data, options) */
export declare const onewayTestCode: RCodeFunction;
/** The data frame of a sample x and its labels g */
export declare function labelledFrame(x: unknown, g: unknown, draft: Draft): string | undefined;
/** The same of an array of samples, its groups numbered from 1 */
export declare function samplesFrame(groups: unknown, draft: Draft): string | undefined;
/** aovEz(data, options) */
export declare const aovEzCode: RCodeFunction;
/** The all-pairs tests of PMCMRplus: (x, g, { levels }) */
export declare const allPairsCode: (fn: string) => RCodeFunction;
/** dunnettTest(x, g, options): one-sided only */
export declare const dunnettTestCode: RCodeFunction;
export declare const P_ADJUST: readonly ["holm", "hochberg", "hommel", "bonferroni", "BH", "BY", "fdr", "none"];
/** `p.adjust.method` where it is given */
export declare function pAdjustOption(options: Record<string, unknown>, draft: Draft): string | undefined;
/** pairwiseTTest(x, g, options) */
export declare const pairwiseTTestCode: RCodeFunction;
/** cohensD(x, y, options) and hedgesG */
export declare const standardizedDifferenceCode: (fn: "cohens_d" | "hedges_g") => RCodeFunction;
/** etaSquared(model, options), omegaSquared and epsilonSquared; the model as an R expression */
export declare const anovaEffectCode: (fn: "eta_squared" | "omega_squared" | "epsilon_squared") => RCodeFunction;
