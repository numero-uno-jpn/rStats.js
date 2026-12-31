import type { DataFrame } from "./modelFrame.js";
/** The data that `data` is a subset of; undefined when it is none */
export declare const wholeData: (data: DataFrame) => DataFrame | undefined;
/** `data`, made from the rows of `from`: a subset of the same data, or of `from` when that is none */
export declare function subsetOf(data: DataFrame, from: DataFrame): DataFrame;
/** A copy of the columns of the data of a fit, for its predictions and refits; a subset stays one of the same data */
export declare function snapshotOf(data: DataFrame): DataFrame;
