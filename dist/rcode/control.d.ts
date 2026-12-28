/** A formula of the variances: as R code and as a function of the values */
export interface VarianceRule {
    code(...columns: string[]): string;
    value(...columns: number[]): number;
}
/** The tolerance: a number (one digit) where the values are given, else an expression of the R names */
export declare function toleranceCode(rule: VarianceRule, columns: readonly unknown[]): string;
/** The control of an estimator of tau^2; "" for those that do not iterate */
export declare function controlCode(method: string, tolerance: string): string;
