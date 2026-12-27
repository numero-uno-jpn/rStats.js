import type { CoxphResult } from "./coxph.js";
/** The kinds of residual of this module */
export type CoxphMoreType = "martingale" | "deviance" | "schoenfeld" | "scaledsch" | "partial";
export declare const COXPH_MORE_TYPES: readonly string[];
/**
 * The residuals of type martingale, deviance, schoenfeld, scaledsch or partial, one row per observation used
 * (martingale, deviance: one column; partial: one column per term) or per event (Schoenfeld, in the order of the
 * strata and the event times; the rows of tied counting-process events in reverse order, as coxZph).
 */
export declare function coxphMoreRows(fit: CoxphResult, type: CoxphMoreType, weighted: boolean): number[][];
/**
 * A row vector times the model-based variance V (naiveVar of a robust fit, else var). Where V itself leaves the doubles
 * (a covariate near 1e200 has a variance near 1e-400) it is taken in the fit's units, var_ij = unit_ij 2^(-e_i - e_j).
 */
export declare function timesModelVariance(fit: CoxphResult): (row: readonly number[]) => number[];
/** Whether a variance of an estimated coefficient underflowed or overflowed */
export declare function varianceOutOfRange(fit: CoxphResult): boolean;
