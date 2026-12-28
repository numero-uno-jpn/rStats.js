import type { RCodeFunction } from "./types.js";
/** refGrid(fit, options) */
export declare const refGridCode: RCodeFunction;
/** emmeans(fit or grid, specs, options) */
export declare const emmeansCode: RCodeFunction;
/** emtrends(fit, specs, options) */
export declare const emtrendsCode: RCodeFunction;
/** contrast(grid, method, options) */
export declare const contrastCode: RCodeFunction;
/** pairs(grid, options) */
export declare const pairsCode: RCodeFunction;
/** emmSummary(grid, options) */
export declare const emmSummaryCode: RCodeFunction;
/** emmConfint(grid, options) */
export declare const emmConfintCode: RCodeFunction;
/** emmTest(grid, options) */
export declare const emmTestCode: RCodeFunction;
/** jointTests(fit or grid, options) */
export declare const jointTestsCode: RCodeFunction;
/** regrid(grid, options) */
export declare const regridCode: RCodeFunction;
/** emmipData(object, formula, options): the data frame of emmip() */
export declare const emmipCode: RCodeFunction & {
    arity: number;
};
/** emmPlotData(grid, options): the data frame of plot() of the means */
export declare const emmPlotCode: RCodeFunction & {
    arity: number;
};
