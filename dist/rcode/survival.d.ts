import type { Draft, RCodeFunction } from "./types.js";
type Entry = RCodeFunction & {
    arity: number;
};
/** Surv() and strata() are found in a formula only with the package attached */
export declare function survivalPackage(draft: Draft): void;
/** The status of the forms with arrays: 0/1, 1/2 or true/false, or two values given by levels.status */
export declare function statusCode(status: unknown, levels: unknown, draft: Draft): string | undefined;
/** The list the formula takes its variables from, and Surv(): the forms with arrays */
export declare function arrays(time: unknown, status: unknown, start: unknown, levels: unknown, more: readonly (readonly [string, string | undefined])[], draft: Draft): {
    response: string;
    data: string;
} | undefined;
/** The columns of a matrix of covariates as x1, x2, ... in a list; an R expression stays a matrix x */
export declare function covariates(x: unknown, draft: Draft): {
    terms: string;
    columns: [string, string][];
} | undefined;
export declare const SURVIVAL: {
    survfit: Entry;
    survdiff: Entry;
    coxph: Entry;
    coxZph: Entry;
    coxphResiduals: Entry;
    survfitCoxph: Entry;
    cuminc: Entry;
    tmerge: Entry;
};
export {};
