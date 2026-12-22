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
