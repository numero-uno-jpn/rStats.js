/**
 * Whether each column has one value within every risk set that has an event (the rows by stratum, then time). A row is at
 * risk at the times in (start, time]; without `start`, up to its time.
 */
export declare function constantInRiskSets(x: readonly (readonly number[])[], time: readonly number[], start: readonly number[] | undefined, event: readonly boolean[], stratum: readonly number[]): boolean[];
