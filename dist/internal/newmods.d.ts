/** Throws unless newmods is a non-empty array of numbers or of rows of numbers */
export declare function checkNewmods(fn: string, newmods: unknown): void;
/**
 * The columns of the moderators as they were given, kept with a fit whose coefficients are not one for each of them in
 * the same order: an own column of 1 was taken to the front as the intercept, or redundant columns were dropped.
 *
 * @category Meta-analysis
 */
export interface GivenModerators {
    /** The names of the columns given, in their order ("column 1", ... where they had none). */
    names: string[];
    /** For each coefficient the 0-based position of its column among those given; -1 for an intercept the model added. */
    source: number[];
    /** The columns dropped as redundant: the position, and the coefficients that give the column from those kept. */
    dropped: {
        column: number;
        from: number[];
    }[];
}
/**
 * The record of a design whose columns are `keep` of `full` (rows of the columns as arranged for the fit, `source` their
 * positions among those given); undefined where the coefficients are the columns given, in order
 */
export declare function givenModerators(names: string[], full: readonly (readonly number[])[], source: readonly number[], keep: readonly number[]): GivenModerators | undefined;
/**
 * The rows of the model matrix that `newmods` stands for, in a fit with a {@link GivenModerators} record. A row with a
 * value for every column given is read in their order; one with a value for each moderator the model kept (with or
 * without a 1 in front) as those. A row that is neither is an error: metafor reads it in the order of the coefficients
 * (experiments/fix1492/J10/03-metafor.txt, 04-order-names.txt)
 */
export declare function rowsOfGiven(fn: string, newmods: readonly number[] | readonly (readonly number[])[], given: GivenModerators, hasIntercept: boolean): number[][];
