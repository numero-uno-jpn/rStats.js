/**
 * The curve depends on the order of the times only: it is that of the ranks of the distinct times (1, 2, ..., never
 * merged), with the times put back.
 */
export declare function kaplanMeierUnmerged(time: readonly number[], status: readonly number[]): {
    time: number[];
    surv: number[];
    nRisk: number[];
    nEvent: number[];
};
