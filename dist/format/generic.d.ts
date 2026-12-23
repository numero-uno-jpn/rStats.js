import type { Block, Text } from "./ir.js";
import { type Label } from "./sense.js";
import { type Ctx, type Obj } from "./shape.js";
import type { DataUsage } from "../internal/dataUsage.js";
type TableBlock = Extract<Block, {
    type: "table";
}>;
/** Lists of sentences shown as lists */
export declare const LIST_KEYS: Set<string>;
export interface GenericOptions {
    /** A family's layout came first: show only scalars, short vectors and small tables of what is left */
    brief: boolean;
    /** Show only these properties (the rest listed by name), unless `full` */
    only?: ReadonlySet<string>;
    /** Depth of nesting (0 at the top) */
    depth: number;
    /**
     * The result's counts of the observations used and left out (dataUsage, 1.46.0) are shown in a line of their own by
     * the walk (usageLine): the line of R's naprint (naDeleted) is then not shown, as the counts' line says it too
     */
    usageShown?: boolean;
}
/** The blocks of the properties of `x` not in `used` */
export declare function generic(x: Obj, used: ReadonlySet<string>, ctx: Ctx, g: GenericOptions): Block[];
/** The counts of a result's field dataUsage (1.46.0), when it has that shape (a property of the user's data does not count) */
export declare function dataUsageOf(x: Obj): DataUsage | undefined;
/**
 * The line of a result's counts (dataUsage, 1.46.0), in the words of the locale: "n = 48 (2 rows left out for missing
 * values: 1 row in x, 1 row in group)", "n = 50 (none left out)". The number used comes first (with its unit unless the
 * units are rows), then the units left out by reason, each with the variables that left them out (their counts when
 * there are several). Only the counts at the top are shown (not the parts: the samples, groups, fits or subjects).
 */
export declare function usageLine(u: DataUsage): Block;
export declare function anovaColumns(keys: readonly string[], rows: number): boolean;
/** A table of parallel columns */
export declare function columnsBlock(x: Obj, keys: readonly string[], n: number, rowNames: string[] | undefined, ctx: Ctx, title?: Text): TableBlock;
export declare function matrixBlock(v: readonly ArrayLike<number>[], rowNames: readonly string[] | undefined, colNames: readonly string[] | undefined, ctx: Ctx, title?: string | Label): TableBlock;
/** A table from an object: an analysis-of-variance table, a named matrix, or a table given by columns */
export declare function objectTable(v: Obj, ctx: Ctx, title?: string | Label): TableBlock | undefined;
/** A table from an array of row objects (the union of their keys; nested values shortly) */
export declare function rowsBlock(rows: readonly Obj[], ctx: Ctx, title?: string | Label): TableBlock;
export {};
