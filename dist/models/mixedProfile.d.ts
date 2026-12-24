import { type Normalised } from "./mixedGlobal.js";
import { type MixedModelStructure } from "./mixedStructure.js";
/** The parameter of a profile: a fixed effect (`column` of X, `origin` what is subtracted from it already), sigma, a
 * standard deviation, or the correlation of the effects `first` < `second` of a term */
export type ProfileTarget = {
    kind: "beta";
    column: number;
    origin: number;
} | {
    kind: "sigma";
} | {
    kind: "sd";
    term: number;
    row: number;
} | {
    kind: "cor";
    term: number;
    first: number;
    second: number;
};
/**
 * A profiled deviance as a function of the parameter's value; `search`: from every start, not only from the solutions of other
 * points. `ceiling`: for a correlation, a value that it does not exceed anywhere, that of the model without one of the effects
 */
export type Profile = ((value: number, search: boolean) => number) & {
    ceiling?: () => number;
};
/** A standard deviation of 0, as a part of its scale: the criterion there differs from that at 0 by its square */
export declare const NEAR_ZERO = 0.000001;
/**
 * -2 log L profiled over everything but the target, as a function of the target's value (Infinity where no minimum was
 * found). `theta` and `sigma` are the ML estimate, `scale` the size of the target where it is a standard deviation
 */
export declare function lmerProfile(s: MixedModelStructure, theta: readonly number[], sigma: number, target: ProfileTarget, scale: number): Profile;
/** -2 log L of a structure at theta, sigma and the fixed effects at their estimates given theta */
export declare function lmerDeviance(s: MixedModelStructure, theta: readonly number[]): number;
/** Coordinates of the models in which a standard deviation or a correlation of a term has a given value */
export interface HeldCoordinates {
    /** The structure on the orthogonal bases of its terms, the two effects concerned first in theirs */
    normal: Normalised;
    /** theta of that structure at the estimate */
    hat: number[];
    /** theta at the coordinates x where the target is `value`; undefined outside the model (a standard deviation below 0) */
    at: (x: readonly number[], value: number) => number[] | undefined;
    /** Coordinates from which a minimum is looked for, first the estimate's */
    starts: (value: number) => number[][];
    /** The derivatives in the coordinates from those in theta */
    gradient: (x: readonly number[], value: number, g: readonly number[]) => number[];
}
/**
 * {@link HeldCoordinates} of a target of the terms. With the effect of a standard deviation v first in its term the first row of T
 * is (v, 0, ...) and all its other elements are free; for a correlation see the header. A standard deviation of 0 or a
 * correlation of 1 among the others is a point like others in these coordinates
 */
export declare function heldCoordinates(given: MixedModelStructure, thetaGiven: readonly number[], target: Extract<ProfileTarget, {
    kind: "sd" | "cor";
}>): HeldCoordinates;
/** The residual standard deviation `sigma` in the unit of the column of an effect */
export declare function sizeOf(s: MixedModelStructure, term: number, row: number, sigma: number): number;
