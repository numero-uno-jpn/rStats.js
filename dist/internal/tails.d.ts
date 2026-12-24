/** log(1 - e^(-x)) for x >= 0 (-Infinity at 0, NaN below) */
export declare function log1mexp(x: number): number;
/** A probability P of the lower tail and Q = 1 - P of the upper, given as log Q (<= 0), in the requested form */
export declare function fromLogUpper(logQ: number, lowerTail: boolean, logP: boolean): number;
/** The same from log P of the lower tail */
export declare function fromLogLower(logP0: number, lowerTail: boolean, logP: boolean): number;
