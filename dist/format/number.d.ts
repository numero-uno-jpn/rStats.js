/** A number with `digits` significant digits (integers below 1e15 in full; NaN, Inf and -Inf as R prints them) */
export declare function formatNumber(x: number, digits?: number): string;
/** The smallest p-value printed as a number; below it "< 0.0001" (in the locale's words) */
export declare const P_FLOOR = 0.0001;
