/** A number with `digits` significant digits (integers below 1e15 in full; NaN, Inf and -Inf as R prints them) */
export declare function formatNumber(x: number, digits?: number): string;
/**
 * A confidence level as percent, not rounded to the digits of the result: a stated level as it is (97.5, 99.999), the
 * achieved level of an exact interval (96.1181640625) to four significant digits, more where that would give 100
 */
export declare function formatLevel(level: number): string;
/** The smallest p-value printed as a number; below it "< 0.0001" (in the locale's words) */
export declare const P_FLOOR = 0.0001;
