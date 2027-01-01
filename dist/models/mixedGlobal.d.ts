import { type ColumnBasis } from "./mixedBasis.js";
import { type PartsAt } from "./mixedCondensed.js";
import { type MinimiserProblem } from "./mixedMinimiser.js";
import type { MixedModelStructure } from "./mixedStructure.js";
/**
 * What the criterion is minimised under: nothing (the fit), a given residual standard deviation, or a given standard
 * deviation of one random effect (`row`: that effect as a combination of the columns of the term `term`). The
 * log-likelihood is then a function of theta alone, sigma being `value` or `value` / |row T|, and the minimisation is
 * without constraints
 */
export type Target = {
    kind: "sigma";
    value: number;
} | {
    kind: "sd";
    value: number;
    term: number;
    row: readonly number[];
};
/** A structure on orthogonal bases: see the header. `logScale`: what log det X'V^-1 X loses by the basis of X */
export interface Normalised {
    structure: MixedModelStructure;
    bases: (ColumnBasis | undefined)[];
    logScale: number;
}
/** The structure on the bases of its terms and of X (columns dependent to rounding stay as given) */
export declare function normalised(s: MixedModelStructure): Normalised;
/** theta of the normalised structure from that of the given one */
export declare const toNormalised: (s: MixedModelStructure, n: Normalised, theta: readonly number[]) => number[];
/** ... and back */
export declare const fromNormalised: (s: MixedModelStructure, n: Normalised, theta: readonly number[]) => number[];
/** The criterion (-2 log L, or the REML criterion) of a structure under a target: the value, and the gradient if asked for */
export type Criterion = (theta: readonly number[], gradient: boolean) => {
    f: number;
    g?: number[];
} | undefined;
/** The criterion of `s` from its parts */
export declare function criterionOf(s: MixedModelStructure, reml: boolean, target?: Target, parts?: PartsAt): Criterion;
/**
 * How the criterion behaves as variances of random effects grow without end. Let D be the random effects whose variances
 * grow. The residual sum of squares tends to 0 only if y lies in the span of (X, Z_D), and is then of the order of
 * 1 / theta^2, so that the criterion changes by -(n - r) log theta^2, with r the rank of Z_D (ML), or by
 * -(n - r) log theta^2 with r the rank of (X, Z_D) (REML):
 * - "unbounded": y in the span and r < n for some D. The likelihood has no global maximum;
 * - "level": y in the span, with r = n only. The criterion tends to a limit, which may be below every minimum;
 * - "rises": in every other case it rises without end.
 * It is a property of the spans, the same for every origin and unit of the covariates. D runs over the terms, and in a
 * term with several columns over the whole of it, each column and a general combination of them.
 */
export declare function growthOfCriterion(s: MixedModelStructure, reml: boolean, parts?: PartsAt): "unbounded" | "level" | "rises";
/**
 * Where the criterion falls as variances grow without end, the theta (normalised: about the ratio of the random effects'
 * standard deviation to the residual one) at which it is compared with a local minimum. The fall is by log theta^2 only,
 * from a height that can be far above a local minimum, which is then an estimate as good as others (R reports it). It
 * is none where the criterion is lower at a ratio that data can have
 */
export declare const LARGEST = 10000;
/**
 * A quasi-Newton descent to about 1e-5 of a minimum, given up where it comes close to a point of `seen`: it only has to
 * tell which minimum is below
 */
export declare function descend(criterion: Criterion, start: readonly number[], seen: readonly {
    theta: number[];
    f: number;
}[], sameSign: (theta: readonly number[]) => number[]): {
    theta: number[];
    f: number;
} | undefined;
/** The minimisation problem of a criterion of theta (src/models/mixedMinimiser.ts) */
export declare function problemOf(s: MixedModelStructure, criterion: Criterion, failure?: string): MinimiserProblem;
/** Whether a point with large variances is no minimum but on a way on which the criterion falls, or stays, for ever */
export declare const isEndless: (value: (theta: readonly number[]) => number, { theta, f }: {
    theta: readonly number[];
    f: number;
}) => boolean;
/**
 * A theta near a minimum of the criterion clearly below `known`, or undefined where none is found (internal). With one scalar
 * random effect that is a proof; with several variance parameters it is not: the criterion is compared along rays (searchPoints)
 * and followed down from their valleys. `s` is a normalised structure; `starts` are further points
 */
export declare function lowerMinimum(s: MixedModelStructure, reml: boolean, known: {
    theta: readonly number[];
    f: number;
} | undefined, options?: {
    target?: Target | undefined;
    parts?: PartsAt;
    bounded?: boolean;
    starts?: readonly (readonly number[])[];
}): number[] | undefined;
/**
 * The global minimum of the criterion of a normalised structure under a target, from the search and the given starts, with
 * lmer's minimiser: where that does not converge, the lowest point reached
 */
export declare function globalMinimum(s: MixedModelStructure, target: Target | undefined, starts: readonly (readonly number[])[], parts?: PartsAt): {
    theta: number[];
    f: number;
} | undefined;
