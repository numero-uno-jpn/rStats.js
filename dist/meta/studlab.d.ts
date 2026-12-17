/** Attach validated study labels to a meta-analysis result. Duplicate labels are intentionally permitted. */
export declare function attachStudyLabels<T extends {
    TE: number[];
}>(result: T, labels: readonly string[] | undefined, n: number, fn: string): T;
