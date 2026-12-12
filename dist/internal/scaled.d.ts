import { type DD } from "../special/dd.js";
/** (h + l) 2^e: a double-double mantissa h + l with 1 <= |h| < 2 (or h = 0, or h not finite with e = 0) */
export interface Sc {
    h: number;
    l: number;
    e: number;
}
/** The exponent of a finite nonzero double (exact, subnormals included) */
export declare function exponent(x: number): number;
/** 2^k for an integer k in [-1074, 1023] */
export declare const pow2: (k: number) => number;
/** x 2^k for |k| up to 2100, in two steps where 2^k itself is not a double (exact where the result is normal) */
export declare const scale: (x: number, k: number) => number;
/** The double-double hi + lo times 2^e, renormalised so that 1 <= |hi| < 2 */
export declare function norm(hi: number, lo: number, e: number): Sc;
export declare function sc(x: number): Sc;
/** The double nearest to s, rounded once (also where it is subnormal) */
export declare function num(s: Sc): number;
export declare const asSc: (x: Sc | number) => Sc;
/** The product of the factors, left to right */
export declare function mul(...xs: (Sc | number)[]): Sc;
export declare function div(a: Sc | number, b: Sc | number): Sc;
export declare function add(a: Sc | number, b: Sc | number): Sc;
export declare const neg: (a: Sc | number) => Sc;
export declare const sub: (a: Sc | number, b: Sc | number) => Sc;
export declare function sqrt(a: Sc | number): Sc;
/** a^p for an integer p >= 1 */
export declare const pow: (a: Sc | number, p: number) => Sc;
/** exp(x) as a scaled number: a product of exponentials of parts of x where exp(x) leaves the double range */
export declare function scExp(x: number): Sc;
/** log 2 as a double-double */
export declare const LN2_DD: DD;
/** exp(x) of a double-double as a scaled number: x = n log 2 + r with |r| <= log 2 / 2, exp(r) in double-double */
export declare function expSc(x: DD): Sc;
/** log of a scaled number in double-double */
export declare function logSc(s: Sc | number): DD;
/** log(1 + y) in double-double for a double-double y > -1 (a series for small y, where log of 1 + y would lose y) */
export declare function ddLog1p(y: DD): DD;
/** exp(x) - 1 in double-double (a series for tiny x, where exp(x) - 1 would lose x) */
export declare function ddExpm1(x: DD): DD;
/** log(1 - e^x) in double-double for x <= 0 (the two forms of log1mexp) */
export declare function ddLog1mExp(x: DD): DD;
/** The double nearest to a double-double */
export declare const ddNum: (x: DD) => number;
