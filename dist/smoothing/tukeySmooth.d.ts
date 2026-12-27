/**
 * The kinds of Tukey's smoothers.
 *
 * @category Smoothing
 */
export type TukeySmoothKind = "3RS3R" | "3RSS" | "3RSR" | "3R" | "3" | "S";
/**
 * Options for {@link tukeySmooth}.
 *
 * @category Smoothing
 */
export interface TukeySmoothOptions {
    /** The smoother: `"3RS3R"` (default), `"3RSS"`, `"3RSR"`, `"3R"`, `"3"` or `"S"`. */
    kind?: TukeySmoothKind;
    /** Smooth twice ("twicing"): the smooth plus the smooth of the residuals. Default `false`. */
    twiceit?: boolean;
    /** The ends of the "3" stages: `"Tukey"` (default, Tukey's end-point rule) or `"copy"`. */
    endrule?: "Tukey" | "copy";
    /** Split also the 2-flats next to the ends (the missing outer neighbour taken as the inner one). Default `false`. */
    doEnds?: boolean;
}
/**
 * Result of {@link tukeySmooth}.
 *
 * @category Smoothing
 */
export interface TukeySmoothResult {
    /** The smoothed values. */
    y: number[];
    /** The number of passes of the "3" stages (R's `iter`). */
    iter: number;
    /** Whether a splitting stage changed a value (kind "S" only; R's `changed`, which R gets wrong in some cases). */
    changed?: boolean;
}
/**
 * Tukey's running-median smoothers (3RS3R, 3RSS, 3RSR, 3R, 3, S), with twicing. Equivalent to R's `smooth()`. R's
 * bookkeeping errors are not imitated: the stages after a splitting step always run, the end rule `"copy"` copies in
 * every kind, and `doEnds` is as given.
 *
 * @example
 * ```ts
 * tukeySmooth([4, 1, 3, 6, 6, 4, 1, 6, 2, 4, 2]).y; // [3, 3, 3, 3, 4, 4, 4, 4, 2, 2, 2]
 * ```
 *
 * @throws RangeError for missing values or an unknown kind.
 * @category Smoothing
 * @param x Numeric sequence to smooth with Tukey's running-median procedure.
 * @param options Smoother sequence, twicing, end-rule, and end-splitting settings.
 */
export declare function tukeySmooth(x: readonly number[], options?: TukeySmoothOptions): TukeySmoothResult;
