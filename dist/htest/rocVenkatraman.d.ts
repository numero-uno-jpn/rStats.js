/**
 * Venkatraman and Begg's paired test: E of the ranks of the two predictors, and the number of the `bootN`
 * permutations (each rank jittered by a uniform − ½, then exchanged between the predictors with probability ½) whose E
 * is at least E
 */
export declare function venkatramanPaired(values1: readonly number[], values2: readonly number[], isCase: readonly boolean[], bootN: number): {
    statistic: number;
    exceed: number;
};
/**
 * Venkatraman's unpaired test: E of the two curves (ranks within each), and the number of the `bootN` permutations
 * (ranks jittered by a uniform − ½, the jittered controls of both curves shuffled together, then the cases) whose E
 * is at least E. `mp` is the pooled proportion of cases, (m₁ + m₂)/(N₁ + N₂) (pROC: (m₁ + m₂)/(2 N₁))
 */
export declare function venkatramanUnpaired(values1: readonly number[], isCase1: readonly boolean[], values2: readonly number[], isCase2: readonly boolean[], bootN: number, mp: number): {
    statistic: number;
    exceed: number;
};
